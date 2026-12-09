/**
 * FAQs, testimonials and settings end to end — API-P06, API-P12, API-A23,
 * API-A28, API-A48 to API-A51, E2E-12 at API level, ADR-038.
 *
 * Opt-in, because it needs a real database:
 *
 *     RUN_DB_TESTS=1 npm test --workspace server
 */

import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../db.js';
import { hashPassword } from '../lib/password.js';
import { createLogger } from '../logger.js';
import { Admin } from '../models/admin.js';
import { AuditLog } from '../models/auditlog.js';
import { Faq } from '../models/faq.js';
import { RateLimit } from '../models/ratelimit.js';
import { Session } from '../models/session.js';
import { Settings } from '../models/settings.js';
import { TESTIMONIAL_CONSENT, Testimonial } from '../models/testimonial.js';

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

const testimonial = { authorName: 'TEST Parent', text: 'TEST A caring school.', consentGiven: true };

describe.skipIf(!run)('FAQs, testimonials and settings', () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri(), 'chosen_school_test');
    await Promise.all([
      Admin.syncIndexes(),
      Session.syncIndexes(),
      Faq.syncIndexes(),
      Testimonial.syncIndexes(),
      Settings.syncIndexes(),
      AuditLog.syncIndexes(),
      RateLimit.syncIndexes(),
    ]);
  }, 240_000);

  afterAll(async () => {
    await disconnectDatabase();
    await mongo.stop();
  });

  beforeEach(async () => {
    await Promise.all([
      Admin.deleteMany({}),
      Session.deleteMany({}),
      Faq.deleteMany({}),
      Testimonial.deleteMany({}),
      Settings.deleteMany({}),
      AuditLog.deleteMany({}),
      RateLimit.deleteMany({}),
    ]);
    const hashed = await hashPassword(PASSWORD);
    await Admin.create({ email: EMAIL, passwordHash: hashed.hash, passwordAlgo: hashed.algo, passwordParams: hashed.params, passwordUpdatedAt: new Date() });
  });

  async function signedIn() {
    const agent = request.agent(app());
    const login = await agent.post('/api/v1/auth/login').send({ email: EMAIL, password: PASSWORD });
    const csrf = login.body.csrfToken as string;
    return {
      agent,
      post: (path: string, body?: object) => agent.post(path).set('X-CSRF-Token', csrf).send(body ?? {}),
      patch: (path: string, body: object) => agent.patch(path).set('X-CSRF-Token', csrf).send(body),
      del: (path: string) => agent.delete(path).set('X-CSRF-Token', csrf),
    };
  }

  const publicTestimonials = async () => (await request(app()).get('/api/v1/public/testimonials')).body.data as Array<Record<string, unknown>>;

  describe('testimonials', () => {
    it('refuses a submission without consent and stores nothing (API-P12)', async () => {
      const response = await request(app()).post('/api/v1/public/testimonials').send({ ...testimonial, consentGiven: false });
      expect(response.status).toBe(422);
      expect(response.body.error.fields).toHaveProperty('consentGiven');
      expect(await Testimonial.countDocuments()).toBe(0);
    });

    it('stores a submission as pending, with the consent version, returning only the id', async () => {
      const response = await request(app()).post('/api/v1/public/testimonials').send({ ...testimonial, status: 'approved', publishedAt: new Date() });
      expect(response.status).toBe(201);
      expect(Object.keys(response.body)).toEqual(['id']);
      const stored = await Testimonial.findById(response.body.id).lean();
      expect(stored).toMatchObject({ status: 'pending', publishedAt: null, source: 'public', consentGiven: true, consentVersion: TESTIMONIAL_CONSENT.version });
      expect(await publicTestimonials()).toEqual([]);
    });

    it('is public only after approve AND publish (E2E-12, API-P06, API-A23)', async () => {
      const id = (await request(app()).post('/api/v1/public/testimonials').send(testimonial)).body.id as string;
      const admin = await signedIn();

      const early = await admin.post(`/api/v1/admin/testimonials/${id}/publish`);
      expect(early.status).toBe(409);

      const approved = await admin.post(`/api/v1/admin/testimonials/${id}/approve`);
      expect(approved.body).toMatchObject({ status: 'approved', isPublic: false });
      expect(await publicTestimonials()).toEqual([]);

      const published = await admin.post(`/api/v1/admin/testimonials/${id}/publish`);
      expect(published.body.isPublic).toBe(true);
      expect(await publicTestimonials()).toEqual([{ id, authorName: 'TEST Parent', text: 'TEST A caring school.' }]);

      expect((await admin.post(`/api/v1/admin/testimonials/${id}/unpublish`)).body.isPublic).toBe(false);
      expect(await publicTestimonials()).toEqual([]);
    });

    it('lets the admin edit the displayed name and keeps private notes private (ADR-038)', async () => {
      const id = (await request(app()).post('/api/v1/public/testimonials').send({ ...testimonial, authorName: 'TEST Adaeze Okafor' })).body.id as string;
      const admin = await signedIn();
      await admin.patch(`/api/v1/admin/testimonials/${id}`, { authorName: 'Mrs O., parent', adminNotes: 'TEST checked by phone' });
      await admin.post(`/api/v1/admin/testimonials/${id}/approve`);
      await admin.post(`/api/v1/admin/testimonials/${id}/publish`);

      const shown = await publicTestimonials();
      expect(shown[0]).toEqual({ id, authorName: 'Mrs O., parent', text: 'TEST A caring school.' });
      expect(JSON.stringify(shown)).not.toContain('checked by phone');
    });

    it('rejecting a published testimonial removes it from the site', async () => {
      const id = (await request(app()).post('/api/v1/public/testimonials').send(testimonial)).body.id as string;
      const admin = await signedIn();
      await admin.post(`/api/v1/admin/testimonials/${id}/approve`);
      await admin.post(`/api/v1/admin/testimonials/${id}/publish`);
      const rejected = await admin.post(`/api/v1/admin/testimonials/${id}/reject`);
      expect(rejected.body).toMatchObject({ status: 'rejected', isPublic: false, publishedAt: null });
      expect(await publicTestimonials()).toEqual([]);
    });

    it('needs a permission confirmation for an admin-entered testimonial (API-A48)', async () => {
      const admin = await signedIn();
      const missing = await admin.post('/api/v1/admin/testimonials', { authorName: 'TEST', text: 'TEST text' });
      expect(missing.status).toBe(422);
      expect(missing.body.error.fields).toHaveProperty('permissionConfirmed');

      const ok = await admin.post('/api/v1/admin/testimonials', { authorName: 'TEST', text: 'TEST text', permissionConfirmed: true });
      expect(ok.status).toBe(201);
      expect(ok.body).toMatchObject({ source: 'admin', consentVersion: 'admin-confirmed', status: 'pending' });
    });

    it('limits public submissions to 3 per hour per IP, and refuses cross-site posts', async () => {
      for (let i = 0; i < 3; i += 1) expect((await request(app()).post('/api/v1/public/testimonials').send(testimonial)).status).toBe(201);
      expect((await request(app()).post('/api/v1/public/testimonials').send(testimonial)).status).toBe(429);
      expect((await request(app()).post('/api/v1/public/testimonials').set('Origin', 'https://attacker.example').send(testimonial)).status).toBe(403);
    });

    it('serves the consent wording with its version', async () => {
      const response = await request(app()).get('/api/v1/public/testimonials/consent');
      expect(response.body).toEqual(TESTIMONIAL_CONSENT);
    });
  });

  describe('FAQs', () => {
    it('creates unpublished, sanitises the answer, and shows it only once published (API-A49)', async () => {
      const admin = await signedIn();
      const created = await admin.post('/api/v1/admin/faqs', { question: 'TEST When is resumption?', answer: '<p>Monday <script>alert(1)</script></p>' });
      expect(created.status).toBe(201);
      expect(created.body).toMatchObject({ isPublished: false, answer: '<p>Monday </p>' });
      expect((await request(app()).get('/api/v1/public/faqs')).body.data).toEqual([]);

      await admin.post(`/api/v1/admin/faqs/${created.body.id}/publish`);
      expect((await request(app()).get('/api/v1/public/faqs')).body.data).toEqual([
        { id: created.body.id, question: 'TEST When is resumption?', answer: '<p>Monday </p>' },
      ]);
      expect((await admin.post(`/api/v1/admin/faqs/${created.body.id}/publish`)).status).toBe(409);

      await admin.post(`/api/v1/admin/faqs/${created.body.id}/unpublish`);
      expect((await request(app()).get('/api/v1/public/faqs')).body.data).toEqual([]);
    });

    it('reorders and deletes', async () => {
      const admin = await signedIn();
      const a = (await admin.post('/api/v1/admin/faqs', { question: 'TEST A', answer: '<p>a</p>' })).body;
      const b = (await admin.post('/api/v1/admin/faqs', { question: 'TEST B', answer: '<p>b</p>' })).body;
      const reordered = await admin.post('/api/v1/admin/faqs/reorder', { ids: [b.id, a.id] });
      expect(reordered.body.data.map((item: { id: string }) => item.id)).toEqual([b.id, a.id]);
      expect((await admin.del(`/api/v1/admin/faqs/${a.id}`)).status).toBe(204);
      expect(await Faq.countDocuments()).toBe(1);
    });
  });

  describe('settings', () => {
    it('saves partial contact details on an empty database and shows them publicly only after saving (API-A50)', async () => {
      const before = (await request(app()).get('/api/v1/public/site')).body;
      expect(before).toMatchObject({ name: 'Chosen School', address: null, phone: null, social: [] });

      const admin = await signedIn();
      const saved = await admin.patch('/api/v1/admin/settings', {
        school: { phone: '0803 000 0000', whatsapp: '+234 803 000 0000' },
        social: [{ platform: 'facebook', url: 'https://facebook.com/example' }],
      });
      expect(saved.status).toBe(200);
      expect(saved.body.school).toMatchObject({ phone: '0803 000 0000', whatsapp: '2348030000000', address: null });

      const after = (await request(app()).get('/api/v1/public/site')).body;
      expect(after).toMatchObject({ phone: '0803 000 0000', whatsapp: '2348030000000', address: null });
      expect(after.social).toEqual([{ platform: 'facebook', url: 'https://facebook.com/example' }]);
      expect(await AuditLog.countDocuments({ action: 'settings.updated' })).toBe(1);
    });

    it('refuses editing class lists, which are fixed school data (API-A28)', async () => {
      const admin = await signedIn();
      const response = await admin.patch('/api/v1/admin/settings', { placement: { primaryClasses: [] } });
      expect(response.status).toBe(422);
      expect(response.body.error.fields).toHaveProperty('placement.primaryClasses');
    });

    it('validates academic sessions and moves the admission form on (API-A51, ARCHITECTURE Q17)', async () => {
      const admin = await signedIn();
      expect((await admin.patch('/api/v1/admin/settings', { placement: { academicSessions: ['2026/2028'] } })).status).toBe(422);
      expect((await admin.patch('/api/v1/admin/settings', { placement: { academicSessions: ['2026/2027'], currentSession: '2027/2028' } })).status).toBe(422);
      expect((await admin.patch('/api/v1/admin/settings', { placement: { academicSessions: ['2026/2027', '2026/2027'] } })).status).toBe(422);

      const ok = await admin.patch('/api/v1/admin/settings', { placement: { academicSessions: ['2026/2027', '2027/2028'], currentSession: '2027/2028' } });
      expect(ok.status).toBe(200);
      const options = (await request(app()).get('/api/v1/public/placement-options')).body;
      expect(options.currentSession).toBe('2027/2028');
    });

    it('refuses non-https social or map links and unknown platforms', async () => {
      const admin = await signedIn();
      expect((await admin.patch('/api/v1/admin/settings', { social: [{ platform: 'facebook', url: 'http://facebook.com/x' }] })).status).toBe(422);
      expect((await admin.patch('/api/v1/admin/settings', { social: [{ platform: 'myspace', url: 'https://myspace.com/x' }] })).status).toBe(422);
      expect((await admin.patch('/api/v1/admin/settings', { school: { mapUrl: 'javascript:alert(1)' } })).status).toBe(422);
    });
  });

  it('requires a session for every admin content route', async () => {
    for (const [method, path] of [
      ['get', '/api/v1/admin/faqs'],
      ['get', '/api/v1/admin/testimonials'],
      ['post', '/api/v1/admin/testimonials/507f1f77bcf86cd799439011/publish'],
      ['get', '/api/v1/admin/settings'],
      ['patch', '/api/v1/admin/settings'],
    ] as const) {
      expect((await request(app())[method](path)).status, `${method} ${path}`).toBe(401);
    }
  });
});
