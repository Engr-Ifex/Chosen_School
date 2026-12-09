/**
 * Gallery end to end — API-P05, API-A24, API-A43 to API-A47, F-13, E2E-11 at
 * API level, ADR-037 (stage then publish).
 *
 * Opt-in, because it needs a real database:
 *
 *     RUN_DB_TESTS=1 npm test --workspace server
 *
 * Storage is the local driver, pointed at a temporary directory before any
 * module loads, so the tests can check which files exist in the private root
 * and in the public stand-in folder: the whole point of ADR-037.
 */

import { access, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const storageRoot = await mkdtemp(join(tmpdir(), 'chosen-gallery-'));
process.env.STORAGE_DIR = storageRoot;

const { createApp } = await import('../app.js');
const { connectDatabase, disconnectDatabase } = await import('../db.js');
const { hashPassword } = await import('../lib/password.js');
const { createLogger } = await import('../logger.js');
const { Admin } = await import('../models/admin.js');
const { AuditLog } = await import('../models/auditlog.js');
const { Category } = await import('../models/category.js');
const { GalleryItem } = await import('../models/galleryitem.js');
const { GalleryVideo } = await import('../models/galleryvideo.js');
const { RateLimit } = await import('../models/ratelimit.js');
const { Session } = await import('../models/session.js');

const run = process.env.RUN_DB_TESTS === '1';
const EMAIL = 'admin@example.test';
const PASSWORD = 'a-very-long-test-password';

const app = () =>
  createApp({
    logger: createLogger('error'),
    trustProxyHops: 0,
    isProduction: false,
    appOrigin: 'http://localhost:5173',
    sessionCookieName: 'cs_test_session',
  });

const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );
const privateFile = (key: string) => join(storageRoot, key);
const publicFile = (key: string) => join(storageRoot, 'public', key);

async function jpeg(): Promise<Buffer> {
  return sharp({ create: { width: 120, height: 80, channels: 3, background: '#2a6f4f' } }).jpeg().toBuffer();
}

describe.skipIf(!run)('gallery', () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri(), 'chosen_school_test');
    await Promise.all([
      Admin.syncIndexes(),
      Session.syncIndexes(),
      GalleryItem.syncIndexes(),
      GalleryVideo.syncIndexes(),
      Category.syncIndexes(),
      AuditLog.syncIndexes(),
      RateLimit.syncIndexes(),
    ]);
  }, 240_000);

  afterAll(async () => {
    await disconnectDatabase();
    await mongo.stop();
    await rm(storageRoot, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await Promise.all([
      Admin.deleteMany({}),
      Session.deleteMany({}),
      GalleryItem.deleteMany({}),
      GalleryVideo.deleteMany({}),
      Category.deleteMany({}),
      AuditLog.deleteMany({}),
      RateLimit.deleteMany({}),
    ]);
    const hashed = await hashPassword(PASSWORD);
    await Admin.create({
      email: EMAIL,
      passwordHash: hashed.hash,
      passwordAlgo: hashed.algo,
      passwordParams: hashed.params,
      passwordUpdatedAt: new Date(),
    });
  });

  async function signedIn() {
    const agent = request.agent(app());
    const login = await agent.post('/api/v1/auth/login').send({ email: EMAIL, password: PASSWORD });
    const csrf = login.body.csrfToken as string;
    return {
      agent,
      csrf,
      upload: async (fields: Record<string, string> = { altText: 'TEST pupils at assembly' }) => {
        let req = agent.post('/api/v1/admin/gallery').set('X-CSRF-Token', csrf);
        for (const [key, value] of Object.entries(fields)) req = req.field(key, value);
        return req.attach('image', await jpeg(), 'photo.jpg');
      },
      post: (path: string, body?: object) => agent.post(path).set('X-CSRF-Token', csrf).send(body ?? {}),
      patch: (path: string, body: object) => agent.patch(path).set('X-CSRF-Token', csrf).send(body),
      del: (path: string, body?: object) => agent.delete(path).set('X-CSRF-Token', csrf).send(body ?? {}),
    };
  }

  const publicImages = async () => (await request(app()).get('/api/v1/public/gallery')).body.images as Array<{ id: string; url: string }>;

  it('stages an upload privately: not public, no public file (API-P05, E2E-11)', async () => {
    const admin = await signedIn();
    const uploaded = await admin.upload();

    expect(uploaded.status).toBe(201);
    expect(uploaded.body).toMatchObject({ isPublic: false, publicUrl: null, width: 120, height: 80 });

    const doc = await GalleryItem.findById(uploaded.body.id).lean();
    expect(doc?.stagingKey).toMatch(/^gallery-staging\/[0-9a-f-]{36}\.webp$/);
    expect(await exists(privateFile(doc!.stagingKey))).toBe(true);
    expect(await exists(join(storageRoot, 'public', 'gallery'))).toBe(false);

    expect(await publicImages()).toEqual([]);
    // Present for the admin (API-A24).
    expect((await admin.agent.get('/api/v1/admin/gallery')).body.data).toHaveLength(1);
  });

  it('requires alt text, and refuses an SVG', async () => {
    const admin = await signedIn();
    const noAlt = await admin.upload({});
    expect(noAlt.status).toBe(422);
    expect(noAlt.body.error.fields).toHaveProperty('altText');

    const svg = await admin.agent
      .post('/api/v1/admin/gallery')
      .set('X-CSRF-Token', admin.csrf)
      .field('altText', 'x')
      .attach('image', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'x.svg');
    expect(svg.status).toBe(415);
    expect(await GalleryItem.countDocuments()).toBe(0);
  });

  it('publishes only with the permission confirmation, copying to the public bucket (API-A43)', async () => {
    const admin = await signedIn();
    const { body } = await admin.upload();

    const unconfirmed = await admin.post(`/api/v1/admin/gallery/${body.id}/publish`);
    expect(unconfirmed.status).toBe(422);
    expect(unconfirmed.body.error.fields).toHaveProperty('permissionConfirmed');

    const published = await admin.post(`/api/v1/admin/gallery/${body.id}/publish`, { permissionConfirmed: true });
    expect(published.status).toBe(200);
    expect(published.body.isPublic).toBe(true);
    expect(published.body.permissionConfirmedAt).not.toBeNull();

    const doc = await GalleryItem.findById(body.id).lean();
    expect(doc?.publicKey).toMatch(/^gallery\/[0-9a-f-]{36}\.webp$/);
    expect(await exists(publicFile(doc!.publicKey!))).toBe(true);
    expect(await exists(privateFile(doc!.stagingKey))).toBe(true);

    const images = await publicImages();
    expect(images).toHaveLength(1);
    const file = await request(app()).get(images[0]!.url);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('image/webp');

    const audit = await AuditLog.findOne({ action: 'gallery.image_published' }).lean();
    expect(audit?.meta).toEqual({ permissionConfirmed: true });

    expect((await admin.post(`/api/v1/admin/gallery/${body.id}/publish`, { permissionConfirmed: true })).status).toBe(409);
  });

  it('unpublishing deletes the public copy and keeps the original (F-13)', async () => {
    const admin = await signedIn();
    const { body } = await admin.upload();
    await admin.post(`/api/v1/admin/gallery/${body.id}/publish`, { permissionConfirmed: true });
    const url = (await publicImages())[0]!.url;
    const { publicKey, stagingKey } = (await GalleryItem.findById(body.id).lean())!;

    const unpublished = await admin.post(`/api/v1/admin/gallery/${body.id}/unpublish`);
    expect(unpublished.body).toMatchObject({ isPublic: false, publicUrl: null });

    expect(await exists(publicFile(publicKey!))).toBe(false);
    expect(await exists(privateFile(stagingKey))).toBe(true);
    expect(await publicImages()).toEqual([]);
    expect((await request(app()).get(url)).status).toBe(404);
    expect((await admin.post(`/api/v1/admin/gallery/${body.id}/unpublish`)).status).toBe(409);
  });

  it('serves the admin preview only with a session, and never from the public route (API-A44)', async () => {
    const admin = await signedIn();
    const { body } = await admin.upload();

    expect((await request(app()).get(`/api/v1/admin/gallery/${body.id}/image`)).status).toBe(401);
    const preview = await admin.agent.get(`/api/v1/admin/gallery/${body.id}/image`);
    expect(preview.status).toBe(200);
    expect(preview.headers['cache-control']).toBe('private, no-store');

    const { stagingKey } = (await GalleryItem.findById(body.id).lean())!;
    const name = stagingKey.split('/')[1];
    expect((await request(app()).get(`/api/v1/public/gallery/files/gallery/${name}`)).status).toBe(404);
    expect((await request(app()).get(`/api/v1/public/gallery/files/${stagingKey}`)).status).toBe(404);
  });

  it('trashing a published photo unpublishes it; restore keeps it unpublished (API-A45)', async () => {
    const admin = await signedIn();
    const { body } = await admin.upload();
    await admin.post(`/api/v1/admin/gallery/${body.id}/publish`, { permissionConfirmed: true });
    const { publicKey } = (await GalleryItem.findById(body.id).lean())!;

    const trashed = await admin.del(`/api/v1/admin/gallery/${body.id}`);
    expect(trashed.body).toMatchObject({ isPublic: false });
    expect(trashed.body.deletedAt).not.toBeNull();
    expect(await exists(publicFile(publicKey!))).toBe(false);
    expect(await publicImages()).toEqual([]);
    expect((await admin.agent.get('/api/v1/admin/gallery?trashed=true')).body.data).toHaveLength(1);

    const restored = await admin.post(`/api/v1/admin/gallery/${body.id}/restore`);
    expect(restored.body).toMatchObject({ isPublic: false, deletedAt: null });
  });

  it('deletes permanently only from the Trash, with confirmation, removing the file (API-A46)', async () => {
    const admin = await signedIn();
    const { body } = await admin.upload();
    const { stagingKey } = (await GalleryItem.findById(body.id).lean())!;

    expect((await admin.del(`/api/v1/admin/gallery/${body.id}/permanent`, { confirm: body.id })).status).toBe(409);
    await admin.del(`/api/v1/admin/gallery/${body.id}`);
    expect((await admin.del(`/api/v1/admin/gallery/${body.id}/permanent`, { confirm: 'wrong' })).status).toBe(422);

    const gone = await admin.del(`/api/v1/admin/gallery/${body.id}/permanent`, { confirm: body.id });
    expect(gone.status).toBe(204);
    expect(await GalleryItem.countDocuments()).toBe(0);
    expect(await exists(privateFile(stagingKey))).toBe(false);
    expect(await AuditLog.countDocuments({ action: 'gallery.image_deleted' })).toBe(1);
  });

  it('edits captions and alt text, and reorders', async () => {
    const admin = await signedIn();
    const a = (await admin.upload({ altText: 'TEST first' })).body;
    const b = (await admin.upload({ altText: 'TEST second' })).body;

    const edited = await admin.patch(`/api/v1/admin/gallery/${a.id}`, { caption: 'Sports day', altText: 'TEST relay race' });
    expect(edited.body).toMatchObject({ caption: 'Sports day', altText: 'TEST relay race' });

    const reordered = await admin.post('/api/v1/admin/gallery/reorder', { ids: [b.id, a.id] });
    expect(reordered.body.data.map((i: { id: string }) => i.id)).toEqual([b.id, a.id]);
  });

  it('filters the public gallery by category and protects a category in use', async () => {
    const admin = await signedIn();
    const category = (await admin.post('/api/v1/admin/categories', { scope: 'gallery', name: 'Sports' })).body;
    const inCat = (await admin.upload({ altText: 'TEST relay', categoryId: category.id })).body;
    const other = (await admin.upload({ altText: 'TEST classroom' })).body;
    for (const id of [inCat.id, other.id]) await admin.post(`/api/v1/admin/gallery/${id}/publish`, { permissionConfirmed: true });

    const filtered = await request(app()).get('/api/v1/public/gallery?category=sports');
    expect(filtered.body.images.map((i: { id: string }) => i.id)).toEqual([inCat.id]);
    expect((await admin.del(`/api/v1/admin/categories/${category.id}`)).status).toBe(409);
  });

  describe('videos', () => {
    it('stores only the id, starts unpublished, and appears publicly once made public (API-A47)', async () => {
      const admin = await signedIn();
      const added = await admin.post('/api/v1/admin/gallery/videos', {
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&utm_source=x',
        title: 'TEST Carol service',
      });
      expect(added.status).toBe(201);
      expect(added.body).toMatchObject({ youtubeId: 'dQw4w9WgXcQ', isPublic: false });

      const stored = await GalleryVideo.findById(added.body.id).lean();
      expect(JSON.stringify(stored)).not.toContain('utm_source');
      expect(JSON.stringify(stored)).not.toContain('youtube.com');

      expect((await request(app()).get('/api/v1/public/gallery')).body.videos).toEqual([]);
      await admin.patch(`/api/v1/admin/gallery/videos/${added.body.id}`, { isPublic: true });
      expect((await request(app()).get('/api/v1/public/gallery')).body.videos).toEqual([
        { id: added.body.id, youtubeId: 'dQw4w9WgXcQ', title: 'TEST Carol service' },
      ]);

      expect((await admin.post('/api/v1/admin/gallery/videos', { url: 'https://youtu.be/dQw4w9WgXcQ', title: 'Again' })).status).toBe(409);
    });

    it('rejects a link that is not a YouTube video', async () => {
      const admin = await signedIn();
      const response = await admin.post('/api/v1/admin/gallery/videos', {
        url: 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
        title: 'x',
      });
      expect(response.status).toBe(422);
      expect(response.body.error.fields).toHaveProperty('url');
    });

    it('deletes a video', async () => {
      const admin = await signedIn();
      const added = await admin.post('/api/v1/admin/gallery/videos', { url: 'https://youtu.be/dQw4w9WgXcQ', title: 'TEST' });
      expect((await admin.del(`/api/v1/admin/gallery/videos/${added.body.id}`)).status).toBe(204);
      expect(await GalleryVideo.countDocuments()).toBe(0);
    });
  });

  it('requires a session for every admin gallery route', async () => {
    for (const [method, path] of [
      ['get', '/api/v1/admin/gallery'],
      ['post', '/api/v1/admin/gallery'],
      ['post', '/api/v1/admin/gallery/507f1f77bcf86cd799439011/publish'],
      ['get', '/api/v1/admin/gallery/videos'],
    ] as const) {
      expect((await request(app())[method](path)).status, `${method} ${path}`).toBe(401);
    }
  });
});
