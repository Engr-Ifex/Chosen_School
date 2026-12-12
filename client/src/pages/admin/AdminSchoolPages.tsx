import { useCallback, useEffect, useState } from 'react';
import { ConfirmPanel } from '../../components/a11y/RouteAnnouncer';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { RichTextEditor } from '../../components/admin/RichTextEditor';
import { useAdminSession } from '../../components/admin/SessionGate';
import { PAGE_SECTION_KEYS, SECTION_HEADINGS } from '../../components/site/SchoolPageSections';
import { Button } from '../../components/ui/Button';
import { fetchAdminSchoolPage, updateSchoolPage, type AdminSchoolPage } from '../../lib/admin-api';
import type { SchoolPageKey } from '../../lib/api';
import { formatInstant } from '../../lib/dates';

/**
 * School pages — FR-003, API_SPEC §4.11, ADR-030.
 *
 * One editor per fixed section. There is deliberately no way to add, remove,
 * rename or reorder sections: the page structure is fixed in code. Leaving a
 * section empty shows "not yet available" on the public page, which is the
 * honest state until the school supplies the text.
 */

const PAGES: Array<{ key: SchoolPageKey; label: string; path: string }> = [
  { key: 'about', label: 'About', path: '/about' },
  { key: 'academics-primary', label: 'Primary', path: '/academics/primary' },
  { key: 'academics-secondary', label: 'Secondary', path: '/academics/secondary' },
  { key: 'admissions', label: 'Admissions', path: '/admissions' },
];

const plainText = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();

export default function AdminSchoolPages() {
  const session = useAdminSession();
  const [page, setPage] = useState<SchoolPageKey>('about');
  const [stored, setStored] = useState<AdminSchoolPage | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editorGeneration, setEditorGeneration] = useState(0);
  const [pendingPage, setPendingPage] = useState<SchoolPageKey | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (key: SchoolPageKey) => {
    setStored(null);
    const result = await fetchAdminSchoolPage(key);
    if (result.ok) {
      setStored(result.data);
      setDrafts(Object.fromEntries(result.data.sections.map((section) => [section.key, section.body])));
      setEditorGeneration((value) => value + 1);
    } else {
      setNotice({ tone: 'danger', text: result.message });
    }
  }, []);

  useEffect(() => {
    void load(page);
  }, [load, page]);

  const original = Object.fromEntries((stored?.sections ?? []).map((section) => [section.key, section.body]));
  // The editor may normalise markup without a visible change; compare text and markup both.
  const changed = Object.keys(drafts).filter((key) => drafts[key] !== original[key] && !(plainText(drafts[key] ?? '') === '' && (original[key] ?? '') === ''));

  function choose(next: SchoolPageKey) {
    if (next === page) return;
    if (changed.length > 0) {
      setPendingPage(next);
      return;
    }
    setNotice(null);
    setPage(next);
  }

  async function save() {
    if (!session || changed.length === 0) return;
    setBusy(true);
    setNotice(null);
    const result = await updateSchoolPage(
      page,
      changed.map((key) => ({ key, body: drafts[key] ?? '' })),
      session.csrfToken,
    );
    setBusy(false);
    if (result.ok) {
      setStored(result.data);
      setDrafts(Object.fromEntries(result.data.sections.map((section) => [section.key, section.body])));
      setEditorGeneration((value) => value + 1);
      setNotice({ tone: 'success', text: 'Saved. The public page shows the new text.' });
    } else {
      setNotice({ tone: 'danger', text: result.message });
    }
  }

  const current = PAGES.find((entry) => entry.key === page)!;

  return (
    <AdminLayout>
      <div className="max-w-3xl py-8">
        <h1 className="text-2xl font-semibold text-brand-dark">School pages</h1>
        <p className="mt-1 text-sm text-muted">
          Edit the text of each section. The sections themselves are fixed. A section left empty shows
          “not yet available” on the website, so only enter text the school has approved.
        </p>

        <nav aria-label="Pages" className="mt-6 flex flex-wrap gap-2">
          {PAGES.map((entry) => (
            <Button key={entry.key} size="sm" variant={entry.key === page ? 'primary' : 'secondary'} aria-current={entry.key === page ? 'page' : undefined} onClick={() => choose(entry.key)}>
              {entry.label}
            </Button>
          ))}
        </nav>

        {pendingPage && (
          <ConfirmPanel label="Unsaved changes" className="mt-4 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft p-3">
            <p className="text-sm text-ink">You have unsaved changes on this page. Discard them?</p>
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  setPage(pendingPage);
                  setPendingPage(null);
                  setNotice(null);
                }}
              >
                Discard changes
              </Button>
              <Button data-autofocus size="sm" variant="ghost" onClick={() => setPendingPage(null)}>
                Keep editing
              </Button>
            </div>
          </ConfirmPanel>
        )}

        <div aria-live="polite">
          {notice && (
            <p role={notice.tone === 'danger' ? 'alert' : 'status'} className={'mt-4 text-sm font-medium ' + (notice.tone === 'danger' ? 'text-danger' : 'text-success')}>
              {notice.text}
            </p>
          )}
        </div>

        {!stored && <p className="mt-6 text-muted">Loading…</p>}
        {stored && (
          <form
            className="mt-6 space-y-8"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <p className="text-sm text-muted">
              {stored.updatedAt ? <>Last saved {formatInstant(stored.updatedAt)}. </> : <>Not saved yet. </>}
              <Link to={current.path} target="_blank" rel="noopener noreferrer" className="text-brand underline">
                View the public page<span className="sr-only"> (opens in a new tab)</span>
              </Link>
            </p>
            {PAGE_SECTION_KEYS[page].map((key) => {
              const labelId = `label-${page}-${key}`;
              return (
                <div key={`${page}-${key}-${editorGeneration}`} className="flex flex-col gap-1.5">
                  <span id={labelId} className="text-base font-semibold text-ink">
                    {SECTION_HEADINGS[key]}
                    {plainText(drafts[key] ?? '') === '' && <span className="ml-2 text-sm font-normal text-muted">(empty — shows “not yet available”)</span>}
                  </span>
                  <RichTextEditor
                    id={`editor-${page}-${key}`}
                    labelId={labelId}
                    initialHtml={original[key] ?? ''}
                    onChange={(html) => setDrafts((value) => ({ ...value, [key]: html }))}
                  />
                </div>
              );
            })}
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={busy || changed.length === 0}>
                {busy ? 'Saving…' : 'Save changes'}
              </Button>
              <span className="text-sm text-muted">{changed.length === 0 ? 'No unsaved changes.' : `${changed.length} section${changed.length === 1 ? '' : 's'} changed.`}</span>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}
