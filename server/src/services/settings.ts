/**
 * Site settings — FR-034, FR-035, API_SPEC §2.2 and §4.10, DATA_MODEL §12.
 *
 * A singleton (`key: 'site'`), created on the first save. Missing contact
 * details stay null and are omitted on the public site: never invented.
 * Every save writes a `settings.updated` audit entry naming which sections
 * changed (never the values).
 */

import { DEFAULT_ACADEMIC_SESSION } from '../config/school.js';
import { AppError } from '../errors.js';
import { AuditLog } from '../models/auditlog.js';
import { SETTINGS_KEY, Settings } from '../models/settings.js';
import type { SettingsUpdate } from '../schemas/content.js';

const EMPTY_SCHOOL = { name: 'Chosen School', shortName: null, address: null, phone: null, email: null, whatsapp: null, mapUrl: null };

type SchoolFields = typeof EMPTY_SCHOOL | { [K in keyof typeof EMPTY_SCHOOL]: string | null };

async function current() {
  return Settings.findOne({ key: SETTINGS_KEY }).select('school social placement updatedAt').lean();
}

function shapeSchool(school: Partial<SchoolFields> | undefined) {
  const merged = { ...EMPTY_SCHOOL, ...(school ?? {}) };
  return {
    name: merged.name || 'Chosen School',
    shortName: merged.shortName ?? null,
    address: merged.address ?? null,
    phone: merged.phone ?? null,
    email: merged.email ?? null,
    whatsapp: merged.whatsapp ?? null,
    mapUrl: merged.mapUrl ?? null,
  };
}

export async function getAdminSettings() {
  const doc = await current();
  return {
    school: shapeSchool(doc?.school as Partial<SchoolFields> | undefined),
    social: (doc?.social ?? []).map(({ platform, url }) => ({ platform, url })),
    placement: {
      academicSessions: doc?.placement?.academicSessions?.length ? doc.placement.academicSessions : [DEFAULT_ACADEMIC_SESSION],
      currentSession: doc?.placement?.currentSession ?? DEFAULT_ACADEMIC_SESSION,
    },
    updatedAt: doc?.updatedAt ?? null,
  };
}

/** Public — API_SPEC §2.2: contact details and social links only. */
export async function getPublicSite() {
  const { school, social } = await getAdminSettings();
  return { ...school, social, logoUrl: null };
}

export async function updateSettings(input: SettingsUpdate, actorId: string) {
  const before = await getAdminSettings();
  const set: Record<string, unknown> = { updatedAt: new Date(), updatedBy: actorId };
  const changed: string[] = [];

  if (input.school) {
    for (const [field, value] of Object.entries(input.school)) {
      if (value !== undefined) set[`school.${field}`] = value;
    }
    // Required by the schema; carried over so a first save of other fields is valid.
    if (set['school.name'] === undefined) set['school.name'] = before.school.name;
    changed.push('school');
  }

  if (input.social) {
    set.social = input.social;
    changed.push('social');
  }

  if (input.placement) {
    const sessions = input.placement.academicSessions ?? before.placement.academicSessions;
    const currentSession = input.placement.currentSession ?? before.placement.currentSession;
    // API_SPEC §4.10: the current session must be one of the listed sessions.
    if (!sessions.includes(currentSession)) {
      throw new AppError('VALIDATION_ERROR', 'Some settings need correcting.', {
        'placement.currentSession': 'must be one of the academic sessions listed',
      });
    }
    set['placement.academicSessions'] = sessions;
    set['placement.currentSession'] = currentSession;
    changed.push('placement');
  }

  await Settings.updateOne({ key: SETTINGS_KEY }, { $set: set, $setOnInsert: { key: SETTINGS_KEY } }, { upsert: true, runValidators: true });

  try {
    await AuditLog.create({ at: new Date(), actorId, action: 'settings.updated', targetType: 'settings', targetId: null, meta: { sections: changed.join(',') } });
  } catch {
    // An audit write must never undo the change it describes.
  }

  return getAdminSettings();
}
