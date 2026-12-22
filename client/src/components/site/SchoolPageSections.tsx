import { useCallback, useEffect, useState } from 'react';
import { fetchSchoolPage, type SchoolPageContent, type SchoolPageKey } from '../../lib/api';
import { Button } from '../ui/Button';

/**
 * Fixed school-information sections — FR-002, FR-003, ADR-030.
 *
 * Each page renders a fixed list of slots, in code; the server only supplies
 * the text. A section the school has not supplied shows an honest "not yet
 * available" note, never placeholder prose (DESIGN.md §4.2). Bodies are
 * sanitised on the server against a strict allowlist before storage.
 */

/** Headings for every section key, shared by the public pages and the admin editor. */
export const SECTION_HEADINGS: Record<string, string> = {
  history: 'Our history',
  mission: 'Our mission',
  vision: 'Our vision',
  introduction: 'Introduction',
  classesOffered: 'Classes offered',
  teachingApproach: 'How we teach',
  facilities: 'Facilities',
  extracurricularActivities: 'Activities beyond the classroom',
  requirements: 'Admission requirements',
  process: 'How admission works',
};

export const PAGE_SECTION_KEYS: Record<SchoolPageKey, string[]> = {
  about: ['history', 'mission', 'vision'],
  'academics-primary': ['introduction', 'classesOffered', 'teachingApproach', 'facilities', 'extracurricularActivities'],
  'academics-secondary': ['introduction', 'classesOffered', 'teachingApproach', 'facilities', 'extracurricularActivities'],
  admissions: ['requirements', 'process'],
};

export const NOT_YET_AVAILABLE = 'This information is not yet available. Please contact the school if you have a question.';

export function useSchoolPage(page: SchoolPageKey) {
  const [content, setContent] = useState<SchoolPageContent | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const result = await fetchSchoolPage(page);
    if (result) setContent(result);
    else setFailed(true);
  }, [page]);

  useEffect(() => {
    setContent(null);
    void load();
  }, [load]);

  return { content, failed, retry: load };
}

export function SchoolPageSections({
  page,
  headingLevel = 2,
  compact = false,
}: {
  page: SchoolPageKey;
  headingLevel?: 2 | 3;
  /** Smaller headings and spacing, for sections shown above a form. */
  compact?: boolean;
}) {
  const { content, failed, retry } = useSchoolPage(page);
  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  if (failed) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft p-4">
        <p className="text-sm font-medium text-warning">We could not load this information. Check your connection and try again.</p>
        <Button variant="secondary" size="sm" onClick={() => void retry()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!content) return <p className="text-muted">Loading…</p>;

  return (
    <div className={compact ? 'space-y-5' : 'space-y-10'}>
      {PAGE_SECTION_KEYS[page].map((key) => {
        const body = content[key] ?? '';
        return (
          <section key={key} aria-labelledby={`section-${page}-${key}`}>
            <Heading id={`section-${page}-${key}`} className={compact ? 'text-lg font-extrabold text-brand-dark' : 'text-2xl font-black text-brand-dark'}>
              {SECTION_HEADINGS[key]}
            </Heading>
            {body ? (
              <div className="rich-text mt-3 text-[17px] text-[#33424d]" dangerouslySetInnerHTML={{ __html: body }} />
            ) : (
              <p className="mt-2 text-sm italic text-muted">{NOT_YET_AVAILABLE}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
