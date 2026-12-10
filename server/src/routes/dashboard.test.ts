/**
 * Admin dashboard — API-A53 to API-A56, FR-017, ROADMAP S21.
 *
 * Records are inserted straight into the collections with only the fields
 * the counts read, so the boundaries are explicit and nothing resembling
 * personal data is created. The service is called with a fixed clock to test
 * the school-time (UTC+1) edges.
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
import { Announcement } from '../models/announcement.js';
import { Application } from '../models/application.js';
import { Enquiry } from '../models/enquiry.js';
import { RateLimit } from '../models/ratelimit.js';
import { Session } from '../models/session.js';
import { VisitRequest } from '../models/visitrequest.js';
import { dashboardSummary, schoolMonthStart } from '../services/dashboard.js';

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

const utc = (iso: string) => new Date(iso);
const day = (date: string) => new Date(`${date}T00:00:00.000Z`);

describe('schoolMonthStart', () => {
  it('starts the month at local midnight, UTC+1', () => {
    // 00:30 UTC on 1 Dec is already 01:30 on 1 Dec at the school.
    expect(schoolMonthStart(utc('2026-12-01T00:30:00Z')).toISOString()).toBe('2026-11-30T23:00:00.000Z');
    // 23:30 UTC on 30 Nov is 00:30 on 1 Dec at the school.
    expect(schoolMonthStart(utc('2026-11-30T23:30:00Z')).toISOString()).toBe('2026-11-30T23:00:00.000Z');
    // 22:30 UTC on 30 Nov is still 23:30 on 30 Nov at the school.
    expect(schoolMonthStart(utc('2026-11-30T22:30:00Z')).toISOString()).toBe('2026-10-31T23:00:00.000Z');
  });
});

describe.skipIf(!run)('admin dashboard', () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri(), 'chosen_school_test');
    await Promise.all([Admin.syncIndexes(), Session.syncIndexes(), RateLimit.syncIndexes()]);
  }, 240_000);

  afterAll(async () => {
    await disconnectDatabase();
    await mongo.stop();
  });

  beforeEach(async () => {
    await Promise.all([
      Admin.deleteMany({}),
      Session.deleteMany({}),
      RateLimit.deleteMany({}),
      Application.deleteMany({}),
      Enquiry.deleteMany({}),
      VisitRequest.deleteMany({}),
      Announcement.deleteMany({}),
    ]);
  });

  // "Now" is 10:00 on 10 December 2026 at the school.
  const NOW = utc('2026-12-10T09:00:00Z');

  it('counts applications, excluding trashed ones, with this month in school time (API-A53)', async () => {
    await Application.collection.insertMany([
      { submittedAt: utc('2026-12-05T10:00:00Z'), deletedAt: null },
      { submittedAt: utc('2026-11-30T23:30:00Z'), deletedAt: null }, // 00:30 on 1 Dec, school time
      { submittedAt: utc('2026-11-30T22:30:00Z'), deletedAt: null }, // 23:30 on 30 Nov, school time
      { submittedAt: utc('2026-12-06T10:00:00Z'), deletedAt: utc('2026-12-07T10:00:00Z') }, // trashed
    ]);
    const summary = await dashboardSummary(NOW);
    expect(summary.applications).toEqual({ total: 3, thisMonth: 2 });
  });

  it('counts only unarchived new enquiries (API-A54)', async () => {
    await Enquiry.collection.insertMany([
      { status: 'new', archivedAt: null, createdAt: NOW },
      { status: 'reviewed', archivedAt: null, createdAt: NOW },
      { status: 'responded', archivedAt: null, createdAt: NOW },
      { status: 'new', archivedAt: NOW, createdAt: NOW },
    ]);
    expect((await dashboardSummary(NOW)).enquiries).toEqual({ new: 1 });
  });

  it('counts unarchived, unresponded visit requests dated today or later, school time (API-A55)', async () => {
    await VisitRequest.collection.insertMany([
      { status: 'new', archivedAt: null, preferredDate: day('2026-12-09') }, // yesterday
      { status: 'new', archivedAt: null, preferredDate: day('2026-12-10') }, // today
      { status: 'reviewed', archivedAt: null, preferredDate: day('2026-12-17') }, // next week
      { status: 'responded', archivedAt: null, preferredDate: day('2026-12-17') },
      { status: 'new', archivedAt: NOW, preferredDate: day('2026-12-17') },
    ]);
    expect((await dashboardSummary(NOW)).visitRequests).toEqual({ needsFollowUp: 2 });

    // 23:30 UTC on 10 Dec is already 11 Dec at the school, so "today" moves on.
    expect((await dashboardSummary(utc('2026-12-10T23:30:00Z'))).visitRequests).toEqual({ needsFollowUp: 1 });
  });

  it('lists visible announcements newest first and events still running or ahead', async () => {
    await Announcement.collection.insertMany([
      { kind: 'announcement', title: 'TEST older', status: 'published', publishedAt: utc('2026-12-01T09:00:00Z'), expiresAt: null },
      { kind: 'announcement', title: 'TEST newer', status: 'published', publishedAt: utc('2026-12-08T09:00:00Z'), expiresAt: null },
      { kind: 'announcement', title: 'TEST expired', status: 'published', publishedAt: utc('2026-12-02T09:00:00Z'), expiresAt: utc('2026-12-09T00:00:00Z') },
      { kind: 'announcement', title: 'TEST draft', status: 'draft', publishedAt: null, expiresAt: null },
      { kind: 'event', title: 'TEST running', status: 'published', publishedAt: NOW, expiresAt: null, event: { startDate: day('2026-12-08'), endDate: day('2026-12-10') } },
      { kind: 'event', title: 'TEST ahead', status: 'published', publishedAt: NOW, expiresAt: null, event: { startDate: day('2026-12-20'), endDate: day('2026-12-20') } },
      { kind: 'event', title: 'TEST over', status: 'published', publishedAt: NOW, expiresAt: null, event: { startDate: day('2026-12-01'), endDate: day('2026-12-09') } },
    ]);
    const summary = await dashboardSummary(NOW);
    expect(summary.recentAnnouncements.map((item) => item.title)).toEqual(['TEST newer', 'TEST older']);
    expect(summary.upcomingEvents.map((item) => item.title)).toEqual(['TEST running', 'TEST ahead']);
  });

  it('is 401 without a session, and returns counts and titles only (API-A56)', async () => {
    expect((await request(app()).get('/api/v1/admin/dashboard')).status).toBe(401);

    const hashed = await hashPassword(PASSWORD);
    await Admin.create({ email: EMAIL, passwordHash: hashed.hash, passwordAlgo: hashed.algo, passwordParams: hashed.params, passwordUpdatedAt: new Date() });
    await Enquiry.collection.insertOne({ status: 'new', archivedAt: null, name: 'TEST Private Person', phone: '08000000000', createdAt: NOW });
    const agent = request.agent(app());
    await agent.post('/api/v1/auth/login').send({ email: EMAIL, password: PASSWORD });

    const response = await agent.get('/api/v1/admin/dashboard');
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(Object.keys(response.body).sort()).toEqual(['applications', 'enquiries', 'recentAnnouncements', 'upcomingEvents', 'visitRequests']);
    expect(response.body.enquiries).toEqual({ new: 1 });
    expect(JSON.stringify(response.body)).not.toMatch(/Private Person|08000000000/);
  });
});
