/**
 * `pagecontents` — fixed school-information sections (FR-002, FR-003,
 * DATA_MODEL §13, ADR-030).
 *
 * One document per page, created on the first save. Every document holds the
 * page's complete key set in the defined order; validation refuses anything
 * else, so a public page can never render a half-built document. Bodies are
 * sanitised HTML; an empty string means the school has not supplied it.
 */

import { Schema, model } from 'mongoose';
import { PAGE_KEYS, PAGE_SECTIONS, SECTION_BODY_MAX, type PageKey } from '../config/pages.js';

export interface PageSectionShape {
  key: string;
  body: string;
  updatedAt: Date;
}

export interface PageContentShape {
  page: PageKey;
  sections: PageSectionShape[];
  updatedAt: Date;
  updatedBy: string | null;
}

const sectionSchema = new Schema<PageSectionShape>(
  {
    key: { type: String, required: true },
    body: { type: String, default: '', maxlength: SECTION_BODY_MAX },
    updatedAt: { type: Date, required: true },
  },
  { _id: false },
);

const pageContentSchema = new Schema<PageContentShape>(
  {
    page: { type: String, required: true, enum: PAGE_KEYS },
    sections: { type: [sectionSchema], required: true },
    updatedAt: { type: Date, required: true },
    updatedBy: { type: String, default: null },
  },
  { collection: 'pagecontents', autoIndex: false },
);

pageContentSchema.index({ page: 1 }, { unique: true });

/** True when `keys` is exactly the page's fixed set, in order. */
export function hasFixedKeys(page: PageKey, keys: readonly string[]): boolean {
  const expected = PAGE_SECTIONS[page];
  return keys.length === expected.length && expected.every((key, index) => keys[index] === key);
}

pageContentSchema.pre('validate', function () {
  if (!hasFixedKeys(this.page, this.sections.map((section) => section.key))) {
    this.invalidate('sections', 'must hold exactly the fixed sections of the page, in order');
  }
});

export const PageContent = model<PageContentShape>('PageContent', pageContentSchema);
