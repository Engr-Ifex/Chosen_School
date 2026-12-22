/**
 * Loads the school's content (`school-content.ts`) through the same services
 * the admin dashboard uses, so it is sanitised, validated and audited exactly
 * as if typed in by the administrator.
 *
 *   npm run load-content:dev                      # local: show what would change
 *   npm run load-content:dev -- --apply           # local: write it
 *   npm run load-content -- --force               # production: show what would change
 *   npm run load-content -- --force --apply       # production: write it
 *
 * Safe to run more than once:
 *  - Settings are set to the school's details; social links are merged by
 *    platform, so a link added in the dashboard for another platform is kept.
 *  - A page section is written only while it is empty, unless `--overwrite`.
 *  - An FAQ, announcement or event is added only if none has the same
 *    question or title. Added items are published.
 *
 * Without `--apply` nothing is written.
 */

import { loadConfig } from '../config.js';
import { connectDatabase, disconnectDatabase } from '../db.js';
import { Admin } from '../models/admin.js';
import { Announcement } from '../models/announcement.js';
import { Faq } from '../models/faq.js';
import type { PageKey } from '../config/pages.js';
import { announcementCreateSchema } from '../schemas/announcement.js';
import { settingsUpdateSchema } from '../schemas/content.js';
import { createAnnouncement, publishAnnouncement } from '../services/announcements.js';
import { createCategory, listCategories } from '../services/categories.js';
import { createFaq, setFaqPublished } from '../services/faqs.js';
import { adminPage, updatePage } from '../services/pages.js';
import { getAdminSettings, updateSettings } from '../services/settings.js';
import { ANNOUNCEMENTS, CATEGORY_NAME, FAQS, PAGES, SETTINGS } from './school-content.js';

const apply = process.argv.includes('--apply');
const overwrite = process.argv.includes('--overwrite');

function say(line: string): void {
  process.stdout.write(`${line}\n`);
}

async function loadSettings(actorId: string): Promise<void> {
  const before = await getAdminSettings();
  const others = before.social.filter((entry) => !SETTINGS.social.some((s) => s.platform === entry.platform));
  const input = settingsUpdateSchema.parse({
    school: SETTINGS.school,
    social: [...SETTINGS.social, ...others],
    placement: SETTINGS.placement,
  });

  for (const [field, value] of Object.entries(SETTINGS.school)) {
    const old = (before.school as Record<string, unknown>)[field] ?? null;
    say(old === value ? `  settings  ${field}: unchanged` : `  settings  ${field}: ${JSON.stringify(old)} -> ${JSON.stringify(value)}`);
  }
  say(`  settings  social: ${input.social!.map((s) => s.platform).join(', ')}`);
  say(`  settings  current session: ${SETTINGS.placement.currentSession}`);
  if (apply) await updateSettings(input, actorId);
}

async function loadPages(actorId: string): Promise<void> {
  for (const [page, sections] of Object.entries(PAGES) as Array<[PageKey, Record<string, string>]>) {
    const current = await adminPage(page);
    const existing = new Map(current.sections.map((s: { key: string; body: string }) => [s.key, s.body]));
    const toWrite = Object.entries(sections)
      .filter(([key]) => overwrite || !existing.get(key))
      .map(([key, body]) => ({ key, body }));
    for (const key of Object.keys(sections)) {
      const writing = toWrite.some((s) => s.key === key);
      say(`  page      ${page}.${key}: ${writing ? (existing.get(key) ? 'replace' : 'add') : 'kept (already has text; --overwrite to replace)'}`);
    }
    if (apply && toWrite.length > 0) await updatePage(page, { sections: toWrite }, actorId);
  }
}

async function loadFaqs(): Promise<void> {
  for (const faq of FAQS) {
    const exists = await Faq.exists({ question: faq.question });
    say(`  faq       ${faq.question}: ${exists ? 'kept (exists)' : 'add and publish'}`);
    if (apply && !exists) {
      const created = await createFaq(faq);
      await setFaqPublished(created.id, true);
    }
  }
}

async function loadAnnouncements(actorId: string): Promise<void> {
  let categoryId: string | null = null;
  const categories = await listCategories('announcement');
  const found = categories.find((c) => c.name.toLowerCase() === CATEGORY_NAME.toLowerCase());
  if (found) {
    categoryId = found.id;
    say(`  category  ${CATEGORY_NAME}: exists`);
  } else {
    say(`  category  ${CATEGORY_NAME}: add`);
    if (apply) categoryId = (await createCategory({ scope: 'announcement', name: CATEGORY_NAME })).id;
  }

  for (const item of ANNOUNCEMENTS) {
    const exists = await Announcement.exists({ title: item.title });
    say(`  ${item.kind.padEnd(9)} ${item.title}: ${exists ? 'kept (exists)' : 'add and publish'}`);
    if (apply && !exists) {
      const input = announcementCreateSchema.parse({
        kind: item.kind,
        title: item.title,
        body: item.body,
        categoryId: item.category ? categoryId : null,
        expiresAt: item.expiresAt,
        event: item.event,
      });
      const created = await createAnnouncement(input);
      await publishAnnouncement(created.id, actorId);
    }
  }
}

async function main(): Promise<void> {
  const config = loadConfig(process.env, { storage: false });
  if (config.nodeEnv === 'production' && !process.argv.includes('--force')) {
    process.stderr.write('Refusing: NODE_ENV is production. Pass --force if you mean to load content into production.\n');
    process.exit(1);
  }

  await connectDatabase(config.mongoUri, config.mongoDbName);
  try {
    const admin = await Admin.findOne().select('_id').lean();
    if (!admin) {
      process.stderr.write('No administrator account exists. Run provision-admin first.\n');
      process.exitCode = 1;
      return;
    }
    const actorId = String(admin._id);

    say(apply ? 'Writing the school content:' : 'Dry run (nothing written). Add --apply to write:');
    await loadSettings(actorId);
    await loadPages(actorId);
    await loadFaqs();
    await loadAnnouncements(actorId);
    say(apply ? 'Done.' : 'Nothing was written.');
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`load-content failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
