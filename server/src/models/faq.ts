/**
 * `faqs` — frequently asked questions (FR-004, DATA_MODEL §10).
 *
 * Unpublished by default. The answer is sanitised HTML (`lib/sanitize.ts`).
 * Hard delete: no personal data, and Trash is applications-only (Q11).
 */

import { Schema, model } from 'mongoose';

export interface FaqShape {
  question: string;
  answer: string;
  order: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const faqSchema = new Schema<FaqShape>(
  {
    question: { type: String, required: true, trim: true, minlength: 1, maxlength: 300 },
    answer: { type: String, required: true, minlength: 1, maxlength: 10_000 },
    order: { type: Number, required: true, default: 0 },
    isPublished: { type: Boolean, required: true, default: false },
  },
  { collection: 'faqs', timestamps: true, autoIndex: false },
);

faqSchema.index({ isPublished: 1, order: 1 });

export const Faq = model<FaqShape>('Faq', faqSchema);
