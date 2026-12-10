/**
 * School-information pages — API_SPEC §2.8, §4.11, ADR-030.
 *
 * Reads always return the page's complete key set in the defined order, with
 * an empty body for anything not yet saved, so the public page shows its
 * honest empty state even on an empty database. The document is created on
 * the first save; there is no seed step to remember in production.
 *
 * A save updates only the sections it names, each with its own array filter,
 * so two saves of different sections cannot overwrite each other.
 */

import { PAGE_SECTIONS, SECTION_BODY_MAX, type PageKey } from '../config/pages.js';
import { AppError } from '../errors.js';
import { isEmptyBody, sanitizeBody } from '../lib/sanitize.js';
import { AuditLog } from '../models/auditlog.js';
import { PageContent, type PageSectionShape } from '../models/pagecontent.js';
import type { PageUpdate } from '../schemas/pages.js';

interface StoredPage {
  sections: PageSectionShape[];
  updatedAt: Date;
}

async function load(page: PageKey) {
  const stored = await PageContent.findOne({ page }, { _id: 0, sections: 1, updatedAt: 1 }).lean<StoredPage>();
  const byKey = new Map((stored?.sections ?? []).map((section) => [section.key, section]));
  return {
    sections: PAGE_SECTIONS[page].map((key) => ({
      key,
      body: byKey.get(key)?.body ?? '',
      updatedAt: byKey.get(key)?.updatedAt?.toISOString() ?? null,
    })),
    updatedAt: stored?.updatedAt?.toISOString() ?? null,
  };
}

export async function publicPage(page: PageKey) {
  const { sections } = await load(page);
  return { page, sections: sections.map(({ key, body }) => ({ key, body })) };
}

export async function adminPage(page: PageKey) {
  return { page, ...(await load(page)) };
}

export async function updatePage(page: PageKey, input: PageUpdate, actorId: string) {
  const allowed: readonly string[] = PAGE_SECTIONS[page];
  const fields: Record<string, string> = {};
  const seen = new Set<string>();
  input.sections.forEach((section, index) => {
    // API_SPEC §4.11: an unknown key is refused, never silently dropped.
    if (!allowed.includes(section.key)) fields[`sections.${index}.key`] = 'is not a section of this page';
    else if (seen.has(section.key)) fields[`sections.${index}.key`] = 'appears more than once';
    seen.add(section.key);
  });

  const cleaned = input.sections.map((section) => {
    const body = sanitizeBody(section.body);
    return { key: section.key, body: isEmptyBody(body) ? '' : body };
  });
  cleaned.forEach((section, index) => {
    if (section.body.length > SECTION_BODY_MAX) fields[`sections.${index}.body`] = 'is too long';
  });
  if (Object.keys(fields).length > 0) throw new AppError('VALIDATION_ERROR', 'Some sections need correcting.', fields);

  const now = new Date();

  // Create the page with its complete, empty key set if it does not exist yet.
  try {
    await PageContent.updateOne(
      { page },
      { $setOnInsert: { page, sections: allowed.map((key) => ({ key, body: '', updatedAt: now })), updatedAt: now, updatedBy: null } },
      { upsert: true },
    );
  } catch (error) {
    // Two first saves at once: the unique index lets one insert; the other carries on.
    if ((error as { code?: number }).code !== 11000) throw error;
  }

  const set: Record<string, unknown> = { updatedAt: now, updatedBy: actorId };
  const arrayFilters = cleaned.map((section, index) => {
    set[`sections.$[s${index}].body`] = section.body;
    set[`sections.$[s${index}].updatedAt`] = now;
    return { [`s${index}.key`]: section.key };
  });
  await PageContent.updateOne({ page }, { $set: set }, { arrayFilters });

  try {
    await AuditLog.create({
      at: now,
      actorId,
      action: 'page.updated',
      targetType: 'pagecontent',
      targetId: null,
      meta: { page, sections: cleaned.map((section) => section.key).join(',') },
    });
  } catch {
    // An audit write must never undo the change it describes.
  }

  return adminPage(page);
}
