/**
 * The fixed sections of the school-information pages — ADR-030, DATA_MODEL §13.
 *
 * The administrator edits section bodies only. Adding, removing, renaming or
 * reordering a section is a code change and a new decision, never something
 * the dashboard can do. The order here is the order the public pages use.
 */

export const PAGE_SECTIONS = {
  about: ['history', 'mission', 'vision'],
  'academics-primary': ['introduction', 'classesOffered', 'teachingApproach', 'facilities', 'extracurricularActivities'],
  'academics-secondary': ['introduction', 'classesOffered', 'teachingApproach', 'facilities', 'extracurricularActivities'],
  admissions: ['requirements', 'process'],
} as const satisfies Record<string, readonly string[]>;

export type PageKey = keyof typeof PAGE_SECTIONS;

export const PAGE_KEYS = Object.keys(PAGE_SECTIONS) as PageKey[];

export function isPageKey(value: string): value is PageKey {
  return Object.prototype.hasOwnProperty.call(PAGE_SECTIONS, value);
}

/** Longest stored section body, after sanitising. */
export const SECTION_BODY_MAX = 20_000;
