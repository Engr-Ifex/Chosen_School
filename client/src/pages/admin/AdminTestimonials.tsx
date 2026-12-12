import { useCallback, useEffect, useState } from 'react';
import { ConfirmPanel } from '../../components/a11y/RouteAnnouncer';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { useAdminSession } from '../../components/admin/SessionGate';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Select } from '../../components/ui/Select';
import { StatusBadge, type StatusTone } from '../../components/ui/StatusBadge';
import { Textarea } from '../../components/ui/Textarea';
import {
  createAdminTestimonial,
  deleteTestimonial,
  fetchAdminTestimonials,
  testimonialAction,
  updateTestimonial,
  type AdminTestimonial,
  type ApiResult,
  type TestimonialStatus,
} from '../../lib/admin-api';
import { formatInstant } from '../../lib/dates';

/**
 * Testimonial moderation — FR-032, FR-033, DESIGN.md §6.10, ADR-038.
 *
 * Approve and Publish are separate buttons: approval alone never puts parent
 * text on the site. The name shown publicly can be edited before publishing
 * (D-06). Private notes are never shown publicly. Testimonials received
 * another way can be added only with a permission confirmation.
 */

const STATUS: Record<TestimonialStatus, { label: string; tone: StatusTone }> = {
  pending: { label: 'Waiting for review', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'neutral' },
};

type Run = (action: () => Promise<ApiResult<unknown>>, done: string) => Promise<boolean>;

function Card({ item, csrf, run }: { item: AdminTestimonial; csrf: string; run: Run }) {
  const [editing, setEditing] = useState(false);
  const [authorName, setAuthorName] = useState(item.authorName);
  const [text, setText] = useState(item.text);
  const [notes, setNotes] = useState(item.adminNotes ?? '');
  const [confirming, setConfirming] = useState(false);
  const status = STATUS[item.status];

  return (
    <li className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
      <div className="flex flex-wrap gap-2">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        {item.isPublic && <StatusBadge tone="success">On the website</StatusBadge>}
        <StatusBadge tone="neutral">{item.source === 'public' ? 'Sent by a parent' : 'Added by the school'}</StatusBadge>
      </div>

      {editing ? (
        <form
          className="mt-3 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => updateTestimonial(item.id, { authorName: authorName.trim(), text: text.trim(), adminNotes: notes.trim() || null }, csrf), 'Saved.').then((ok) => ok && setEditing(false));
          }}
        >
          <Field id={`name-${item.id}`} label="Name shown on the website" hint="You can shorten it, e.g. “Mrs O., parent”." maxLength={100} value={authorName} onChange={(event) => setAuthorName(event.target.value)} />
          <Textarea id={`text-${item.id}`} label="Testimonial" maxLength={1500} rows={5} value={text} onChange={(event) => setText(event.target.value)} />
          <Textarea id={`notes-${item.id}`} label="Private notes (never shown publicly)" maxLength={1000} rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={!authorName.trim() || !text.trim()}>
              Save
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <blockquote className="mt-3 whitespace-pre-line text-base text-ink">“{item.text}”</blockquote>
          <p className="mt-2 text-sm font-medium text-brand-dark">— {item.authorName}</p>
          <p className="mt-1 text-xs text-muted">
            Received {formatInstant(item.createdAt)} · consent: {item.consentVersion}
            {item.publishedAt && <> · published {formatInstant(item.publishedAt)}</>}
          </p>
          {item.adminNotes && <p className="mt-2 rounded bg-brand-soft p-2 text-sm text-ink">Note: {item.adminNotes}</p>}
        </>
      )}

      {!editing && !confirming && (
        <div className="mt-3 flex flex-wrap gap-2">
          {item.status !== 'approved' && (
            <Button size="sm" onClick={() => void run(() => testimonialAction(item.id, 'approve', csrf), 'Approved. It is not public until you publish it.')}>
              Approve
            </Button>
          )}
          {item.status === 'approved' && !item.isPublic && (
            <Button size="sm" onClick={() => void run(() => testimonialAction(item.id, 'publish', csrf), 'Published on the website.')}>
              Publish
            </Button>
          )}
          {item.isPublic && (
            <Button size="sm" variant="secondary" onClick={() => void run(() => testimonialAction(item.id, 'unpublish', csrf), 'Removed from the website.')}>
              Unpublish
            </Button>
          )}
          {item.status !== 'rejected' && (
            <Button size="sm" variant="secondary" onClick={() => void run(() => testimonialAction(item.id, 'reject', csrf), 'Rejected.')}>
              Reject
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button data-confirm-trigger size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            Delete
          </Button>
        </div>
      )}

      {confirming && (
        <ConfirmPanel label="Confirm delete" className="mt-3 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft p-3">
          <p className="text-sm text-ink">Delete this testimonial permanently? It cannot be recovered.</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="danger" onClick={() => void run(() => deleteTestimonial(item.id, csrf), 'Deleted.')}>
              Delete
            </Button>
            <Button data-autofocus size="sm" variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </ConfirmPanel>
      )}
    </li>
  );
}

function AddForm({ csrf, run }: { csrf: string; run: Run }) {
  const [authorName, setAuthorName] = useState('');
  const [text, setText] = useState('');
  const [permission, setPermission] = useState(false);

  return (
    <form
      className="mt-3 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void run(() => createAdminTestimonial({ authorName: authorName.trim(), text: text.trim() }, csrf), 'Added for review.').then((ok) => {
          if (ok) {
            setAuthorName('');
            setText('');
            setPermission(false);
          }
        });
      }}
    >
      <Field id="add-name" label="Name shown on the website" maxLength={100} value={authorName} onChange={(event) => setAuthorName(event.target.value)} />
      <Textarea id="add-text" label="Testimonial" maxLength={1500} rows={4} value={text} onChange={(event) => setText(event.target.value)} />
      <label className="flex items-start gap-2 text-sm text-ink">
        <input type="checkbox" className="mt-0.5" checked={permission} onChange={(event) => setPermission(event.target.checked)} />
        <span>The author has given permission for the school to publish this on its website.</span>
      </label>
      <Button type="submit" size="sm" disabled={!permission || !authorName.trim() || !text.trim()}>
        Add for review
      </Button>
    </form>
  );
}

export default function AdminTestimonials() {
  const session = useAdminSession();
  const [items, setItems] = useState<AdminTestimonial[]>([]);
  const [status, setStatus] = useState<TestimonialStatus | ''>('');
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const load = useCallback(async () => {
    const result = await fetchAdminTestimonials(status);
    if (result.ok) setItems(result.data.data);
    else setNotice({ tone: 'danger', text: result.message });
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const run: Run = async (action, done) => {
    setNotice(null);
    const result = await action();
    setNotice(result.ok ? { tone: 'success', text: done } : { tone: 'danger', text: result.message });
    await load();
    return result.ok;
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl py-8">
        <h1 className="text-2xl font-semibold text-brand-dark">Testimonials</h1>
        <p className="mt-1 text-sm text-muted">Approve, then publish. Nothing a parent sends appears on the website until you do both.</p>

        <div className="mt-6 max-w-xs">
          <Select
            id="testimonial-status"
            label="Show"
            placeholder="All"
            options={(Object.keys(STATUS) as TestimonialStatus[]).map((value) => ({ value, label: STATUS[value].label }))}
            value={status}
            onChange={(event) => setStatus(event.target.value as TestimonialStatus | '')}
          />
        </div>

        <div aria-live="polite">
          {notice && (
            <p role={notice.tone === 'danger' ? 'alert' : 'status'} className={'mt-4 text-sm font-medium ' + (notice.tone === 'danger' ? 'text-danger' : 'text-success')}>
              {notice.text}
            </p>
          )}
        </div>

        <ul className="mt-6 space-y-3">
          {items.length === 0 && <li className="text-muted">No testimonials here.</li>}
          {session && items.map((item) => <Card key={item.id} item={item} csrf={session.csrfToken} run={run} />)}
        </ul>

        {session && (
          <details className="mt-8 rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <summary className="cursor-pointer font-semibold text-brand-dark">Add a testimonial received another way</summary>
            <AddForm csrf={session.csrfToken} run={run} />
          </details>
        )}
      </div>
    </AdminLayout>
  );
}
