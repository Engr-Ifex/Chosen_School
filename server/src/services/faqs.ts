/**
 * FAQs — FR-004, API_SPEC §4.7. Created unpublished; answers sanitised before
 * storage; manual order; hard delete.
 */

import { AppError } from '../errors.js';
import { isEmptyBody, sanitizeBody } from '../lib/sanitize.js';
import { Faq } from '../models/faq.js';

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const FIELDS = 'question answer order isPublished createdAt updatedAt';

type Doc = { _id: unknown; question: string; answer: string; order: number; isPublished: boolean; createdAt: Date; updatedAt: Date };

const toAdmin = (doc: Doc) => ({
  id: String(doc._id),
  question: doc.question,
  answer: doc.answer,
  order: doc.order,
  isPublished: doc.isPublished,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

function assertId(id: string): void {
  if (!OBJECT_ID.test(id)) throw new AppError('VALIDATION_ERROR', 'That identifier is not valid.', { id: 'must be a 24-character identifier' });
}

const notFound = () => new AppError('NOT_FOUND', 'That question could not be found.');

function cleanAnswer(raw: string): string {
  const answer = sanitizeBody(raw);
  if (isEmptyBody(answer)) throw new AppError('VALIDATION_ERROR', 'Some details need correcting.', { answer: 'Answer is required' });
  return answer;
}

async function load(id: string) {
  const doc = await Faq.findById(id).select(FIELDS).lean();
  if (!doc) throw notFound();
  return toAdmin(doc as unknown as Doc);
}

export async function listFaqs() {
  const docs = await Faq.find().select(FIELDS).sort({ order: 1, _id: 1 }).lean();
  return docs.map((doc) => toAdmin(doc as unknown as Doc));
}

export async function createFaq(input: { question: string; answer: string }) {
  const last = await Faq.findOne().sort({ order: -1 }).select('order').lean();
  const doc = await Faq.create({ question: input.question, answer: cleanAnswer(input.answer), order: (last?.order ?? -1) + 1, isPublished: false });
  return load(String(doc._id));
}

export async function updateFaq(id: string, input: { question?: string; answer?: string }) {
  assertId(id);
  const set: Record<string, unknown> = {};
  if (input.question !== undefined) set.question = input.question;
  if (input.answer !== undefined) set.answer = cleanAnswer(input.answer);
  const result = await Faq.updateOne({ _id: id }, { $set: set }, { runValidators: true });
  if (result.matchedCount === 0) throw notFound();
  return load(id);
}

/** Publish / unpublish. Setting the state it already has is a `409`, not a silent success. */
export async function setFaqPublished(id: string, isPublished: boolean) {
  assertId(id);
  const result = await Faq.updateOne({ _id: id, isPublished: !isPublished }, { $set: { isPublished } });
  if (result.matchedCount === 0) {
    if (!(await Faq.exists({ _id: id }))) throw notFound();
    throw new AppError('CONFLICT', isPublished ? 'This question is already published.' : 'This question is not published.');
  }
  return load(id);
}

export async function reorderFaqs(ids: string[]) {
  if ((await Faq.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw new AppError('VALIDATION_ERROR', 'Some questions no longer exist. Reload and try again.', { ids: 'unknown question' });
  }
  await Faq.bulkWrite(ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: index } } } })));
  return listFaqs();
}

export async function deleteFaq(id: string): Promise<void> {
  assertId(id);
  if ((await Faq.deleteOne({ _id: id })).deletedCount === 0) throw notFound();
}

/** Public: published only, in order, question and answer only. */
export async function publicFaqs() {
  const docs = await Faq.find({ isPublished: true }).select('question answer').sort({ order: 1, _id: 1 }).lean();
  return docs.map((doc) => ({ id: String(doc._id), question: doc.question, answer: doc.answer }));
}
