/**
 * Testimonials — FR-032, FR-033, API_SPEC §2.7 and §4.8, ADR-038.
 *
 * The workflow, as separate actions so one click can never put unreviewed
 * parent text on the site:
 *
 *   pending ──approve──► approved ──publish──► public
 *      │                    │  ◄──unpublish──┘
 *      └──reject──► rejected (also unpublished)
 *
 * Publishing anything not approved is `409` (API-A23). Every status change
 * that leaves `approved` also clears `publishedAt`, so "public" can never
 * outlive approval.
 */

import { AppError } from '../errors.js';
import { PUBLIC_TESTIMONIAL_FILTER, TESTIMONIAL_CONSENT, Testimonial, type TestimonialStatus } from '../models/testimonial.js';

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const FIELDS = 'authorName text source consentGiven consentAt consentVersion status publishedAt adminNotes createdAt updatedAt';

type Doc = {
  _id: unknown;
  authorName: string;
  text: string;
  source: 'public' | 'admin';
  consentAt?: Date | null;
  consentVersion: string;
  status: TestimonialStatus;
  publishedAt?: Date | null;
  adminNotes?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

const toAdmin = (doc: Doc) => ({
  id: String(doc._id),
  authorName: doc.authorName,
  text: doc.text,
  source: doc.source,
  consentAt: doc.consentAt ?? null,
  consentVersion: doc.consentVersion,
  status: doc.status,
  isPublic: doc.status === 'approved' && Boolean(doc.publishedAt),
  publishedAt: doc.publishedAt ?? null,
  adminNotes: doc.adminNotes ?? null,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

function assertId(id: string): void {
  if (!OBJECT_ID.test(id)) throw new AppError('VALIDATION_ERROR', 'That identifier is not valid.', { id: 'must be a 24-character identifier' });
}

const notFound = () => new AppError('NOT_FOUND', 'That testimonial could not be found.');

async function load(id: string) {
  const doc = await Testimonial.findById(id).select(FIELDS).lean();
  if (!doc) throw notFound();
  return toAdmin(doc as unknown as Doc);
}

/** Public submission. Stored pending; nothing is published automatically. */
export async function submitTestimonial(input: { authorName: string; text: string }): Promise<{ id: string }> {
  const doc = await Testimonial.create({
    authorName: input.authorName,
    text: input.text,
    source: 'public',
    consentGiven: true,
    consentAt: new Date(),
    consentVersion: TESTIMONIAL_CONSENT.version,
    status: 'pending',
    publishedAt: null,
  });
  return { id: String(doc._id) };
}

/** Administrator entry, only with the author's permission confirmed (FR-033). Starts pending too. */
export async function createAdminTestimonial(input: { authorName: string; text: string; adminNotes?: string }) {
  const doc = await Testimonial.create({
    authorName: input.authorName,
    text: input.text,
    source: 'admin',
    consentGiven: true,
    consentAt: new Date(),
    consentVersion: 'admin-confirmed',
    status: 'pending',
    adminNotes: input.adminNotes ?? null,
  });
  return load(String(doc._id));
}

export async function listTestimonials(status?: TestimonialStatus) {
  const docs = await Testimonial.find(status ? { status } : {}).select(FIELDS).sort({ createdAt: -1, _id: 1 }).lean();
  return docs.map((doc) => toAdmin(doc as unknown as Doc));
}

export async function updateTestimonial(id: string, input: { authorName?: string; text?: string; adminNotes?: string | null }) {
  assertId(id);
  const set: Record<string, unknown> = {};
  if (input.authorName !== undefined) set.authorName = input.authorName;
  if (input.text !== undefined) set.text = input.text;
  if (input.adminNotes !== undefined) set.adminNotes = input.adminNotes;
  const result = await Testimonial.updateOne({ _id: id }, { $set: set }, { runValidators: true });
  if (result.matchedCount === 0) throw notFound();
  return load(id);
}

/** One conditional update per transition, so a stale screen gets a `409`, not a surprise. */
async function transition(id: string, from: Record<string, unknown>, set: Record<string, unknown>, conflict: string) {
  assertId(id);
  const result = await Testimonial.updateOne({ _id: id, ...from }, { $set: set });
  if (result.matchedCount === 0) {
    if (!(await Testimonial.exists({ _id: id }))) throw notFound();
    throw new AppError('CONFLICT', conflict);
  }
  return load(id);
}

export const approveTestimonial = (id: string) =>
  transition(id, { status: { $in: ['pending', 'rejected'] } }, { status: 'approved' }, 'This testimonial is already approved.');

export const rejectTestimonial = (id: string) =>
  transition(id, { status: { $in: ['pending', 'approved'] } }, { status: 'rejected', publishedAt: null }, 'This testimonial is already rejected.');

export const publishTestimonial = (id: string) =>
  transition(
    id,
    { status: 'approved', publishedAt: null },
    { publishedAt: new Date() },
    'Only an approved testimonial that is not already public can be published. Approve it first.',
  );

export const unpublishTestimonial = (id: string) =>
  transition(id, { publishedAt: { $ne: null } }, { publishedAt: null }, 'This testimonial is not published.');

export async function deleteTestimonial(id: string): Promise<void> {
  assertId(id);
  if ((await Testimonial.deleteOne({ _id: id })).deletedCount === 0) throw notFound();
}

/** Public: approved AND published only. Name and text, never notes or consent details. */
export async function publicTestimonials() {
  const docs = await Testimonial.find(PUBLIC_TESTIMONIAL_FILTER).select('authorName text publishedAt').sort({ publishedAt: -1, _id: 1 }).lean();
  return docs.map((doc) => ({ id: String(doc._id), authorName: doc.authorName, text: doc.text }));
}
