/**
 * School-information pages end to end — API-P16, API-P17, API-A29 to API-A32,
 * API-A52, ADR-030.
 *
 * Opt-in, because it needs a real database:
 *
 *     RUN_DB_TESTS=1 npm test --workspace server
 */

import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { PAGE_SECTIONS } from '../config/pages.js';
import { connectDatabase, disconnectDatabase } from '../db.js';
import { hashPassword } from '../lib/password.js';
import { createLogger } from '../logger.js';
import { Admin } from '../models/admin.js';
import { AuditLog } from '../models/auditlog.js';
import { PageContent } from '../models/pagecontent.js';
import { RateLimit } from '../models/ratelimit.js';
import { Session } from '../models/session.js';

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

describe.skipIf(!run)('school-information pages', () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri(), 'chosen_school_test');
    await Promise.all([Admin.syncIndexes(), Session.syncIndexes(), PageContent.syncIndexes(), AuditLog.syncIndexes(), RateLimit.syncIndexes()]);
  }, 240_000);

  afterAll(async () => {
    await disconnectDatabase();
    await mongo.stop();
  });

  beforeEach(async () => {
    await Promise.all([Admin.deleteMany({}), Session.deleteMany({}), PageContent.deleteMany({}), AuditLog.deleteMany({}), RateLimit.deleteMany({})]);
    const hashed = await hashPassword(PASSWORD);
    await Admin.create({ email: EMAIL, passwordHash: hashed.hash, passwordAlgo: hashed.algo, passwordParams: hashed.params, passwordUpdatedAt: new Date() });
  });

  async function signedIn() {
    const agent = request.agent(app());
    const login = await agent.post('/api/v1/auth/login').send({ email: EMAIL, password: PASSWORD });
    const csrf = login.body.csrfToken as string;
    return {
      get: (path: string) => agent.get(path),
      patch: (path: string, body: object) => agent.patch(path).set('X-CSRF-Token', csrf).send(body),
    };
  }

  const publicAbout = async () => (await request(app()).get('/api/v1/public/pages/about')).body as { page: string; sections: Array<{ key: string; body: string }> };

  it('returns every page with its complete key set, in order, on an empty database (API-P16)', async () => {
    for (const [page, keys] of Object.entries(PAGE_SECTIONS)) {
      const response = await request(app()).get(`/api/v1/public/pages/${page}`);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ page, sections: keys.map((key) => ({ key, body: '' })) });
    }
  });

  it('404s for any other page (API-P17)', async () => {
    expect((await request(app()).get('/api/v1/public/pages/nonsense')).status).toBe(404);
    expect((await request(app()).get('/api/v1/public/pages/__proto__')).status).toBe(404);
    const admin = await signedIn();
    expect((await admin.patch('/api/v1/admin/pages/nonsense', { sections: [{ key: 'history', body: 'x' }] })).status).toBe(404);
  });

  it('saves one section, shows it publicly, and keeps the others empty and in order (API-A52)', async () => {
    const admin = await signedIn();
    const saved = await admin.patch('/api/v1/admin/pages/about', { sections: [{ key: 'mission', body: '<p>TEST To teach well.</p>' }] });
    expect(saved.status).toBe(200);
    expect(saved.body.sections.map((section: { key: string }) => section.key)).toEqual(['history', 'mission', 'vision']);

    const shown = await publicAbout();
    expect(shown.sections).toEqual([
      { key: 'history', body: '' },
      { key: 'mission', body: '<p>TEST To teach well.</p>' },
      { key: 'vision', body: '' },
    ]);

    // A second save of a different section leaves the first one alone.
    await admin.patch('/api/v1/admin/pages/about', { sections: [{ key: 'history', body: '<p>TEST Founded.</p>' }] });
    expect((await publicAbout()).sections.map((section) => section.body)).toEqual(['<p>TEST Founded.</p>', '<p>TEST To teach well.</p>', '']);

    const audit = await AuditLog.find({ action: 'page.updated' }, { _id: 0, meta: 1 }).sort({ _id: 1 }).lean();
    expect(audit.map((entry) => entry.meta)).toEqual([{ page: 'about', sections: 'mission' }, { page: 'about', sections: 'history' }]);
  });

  it('refuses an unknown section key, and stores nothing (API-A29)', async () => {
    const admin = await signedIn();
    const response = await admin.patch('/api/v1/admin/pages/about', {
      sections: [
        { key: 'mission', body: '<p>TEST</p>' },
        { key: 'awards', body: '<p>TEST</p>' },
      ],
    });
    expect(response.status).toBe(422);
    expect(response.body.error.fields).toHaveProperty(['sections.1.key']);
    expect(await PageContent.countDocuments()).toBe(0);
  });

  it('never stores a page missing a key: duplicates, empty lists and extra fields are refused (API-A30)', async () => {
    const admin = await signedIn();
    await admin.patch('/api/v1/admin/pages/admissions', { sections: [{ key: 'process', body: '<p>TEST step one</p>' }] });
    const before = await PageContent.findOne({ page: 'admissions' }).lean();

    expect((await admin.patch('/api/v1/admin/pages/admissions', { sections: [] })).status).toBe(422);
    expect((await admin.patch('/api/v1/admin/pages/admissions', { sections: [{ key: 'process', body: 'a' }, { key: 'process', body: 'b' }] })).status).toBe(422);
    expect((await admin.patch('/api/v1/admin/pages/admissions', { sections: [{ key: 'process', body: 'a', order: 0 }] })).status).toBe(422);
    expect((await admin.patch('/api/v1/admin/pages/admissions', { sections: [{ key: 'process', body: 'a' }], page: 'about' })).status).toBe(422);

    const after = await PageContent.findOne({ page: 'admissions' }).lean();
    expect(after).toEqual(before);
    expect(after!.sections.map((section) => section.key)).toEqual(['requirements', 'process']);
  });

  it('sanitises section bodies, and stores a body with no text as empty (API-A31, T-09)', async () => {
    const admin = await signedIn();
    await admin.patch('/api/v1/admin/pages/academics-primary', {
      sections: [
        { key: 'introduction', body: '<p onclick="x()">TEST Hello<script>alert(1)</script> <a href="javascript:alert(1)">link</a></p>' },
        { key: 'facilities', body: '<p> </p><p><br></p>' },
      ],
    });
    const body = (await request(app()).get('/api/v1/public/pages/academics-primary')).body;
    const intro = body.sections.find((section: { key: string }) => section.key === 'introduction').body as string;
    expect(intro).not.toMatch(/script|onclick|javascript/i);
    expect(intro).toContain('TEST Hello');
    expect(body.sections.find((section: { key: string }) => section.key === 'facilities').body).toBe('');
  });

  it('requires a session and a CSRF token to save (API-A32)', async () => {
    expect((await request(app()).patch('/api/v1/admin/pages/about').send({ sections: [{ key: 'history', body: 'x' }] })).status).toBe(401);
    expect((await request(app()).get('/api/v1/admin/pages/about')).status).toBe(401);
    expect(await PageContent.countDocuments()).toBe(0);
  });

  it('gives the admin when each section was last saved', async () => {
    const admin = await signedIn();
    await admin.patch('/api/v1/admin/pages/about', { sections: [{ key: 'vision', body: '<p>TEST</p>' }] });
    const response = await admin.get('/api/v1/admin/pages/about');
    expect(response.body.updatedAt).toEqual(expect.any(String));
    const vision = response.body.sections.find((section: { key: string }) => section.key === 'vision');
    expect(vision.updatedAt).toEqual(expect.any(String));
  });
});
