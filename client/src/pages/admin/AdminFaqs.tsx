import { useCallback, useEffect, useId, useState } from 'react';
import { ConfirmPanel } from '../../components/a11y/RouteAnnouncer';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { RichTextEditor } from '../../components/admin/RichTextEditor';
import { useAdminSession } from '../../components/admin/SessionGate';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  createFaq,
  deleteFaq,
  fetchAdminFaqs,
  reorderFaqs,
  setFaqPublished,
  updateFaq,
  type AdminFaq,
  type ApiResult,
} from '../../lib/admin-api';

/**
 * FAQ management — FR-004, DESIGN.md §6.9. New questions start unpublished.
 * Answers use the same small editor and server sanitiser as announcements.
 */

function FaqEditor({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: { question: string; answer: string };
  submitLabel: string;
  onSubmit: (question: string, answer: string) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [question, setQuestion] = useState(initial.question);
  const [answer, setAnswer] = useState(initial.answer);
  const [busy, setBusy] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const uid = useId();
  const labelId = `answer-label-${uid}`;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        void onSubmit(question.trim(), answer).then((ok) => {
          setBusy(false);
          if (ok && !onCancel) {
            setQuestion('');
            setAnswer('');
            setEditorKey((key) => key + 1);
          }
        });
      }}
    >
      <Field id={`q-${labelId}`} label="Question" maxLength={300} value={question} onChange={(event) => setQuestion(event.target.value)} />
      <div className="flex flex-col gap-1.5">
        <span id={labelId} className="text-sm font-medium text-ink">
          Answer
        </span>
        <RichTextEditor key={editorKey} id={`a-${labelId}`} labelId={labelId} initialHtml={initial.answer} onChange={setAnswer} />
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy || !question.trim() || !answer.replace(/<[^>]*>/g, '').trim()}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export default function AdminFaqs() {
  const session = useAdminSession();
  const [items, setItems] = useState<AdminFaq[]>([]);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await fetchAdminFaqs();
    if (result.ok) setItems(result.data.data);
    else setNotice({ tone: 'danger', text: result.message });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<ApiResult<unknown>>, done: string): Promise<boolean> {
    setNotice(null);
    const result = await action();
    setNotice(result.ok ? { tone: 'success', text: done } : { tone: 'danger', text: result.message });
    await load();
    return result.ok;
  }

  function move(from: number, to: number) {
    if (!session) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    setItems(next);
    void run(() => reorderFaqs(next.map((faq) => faq.id), session.csrfToken), 'Order saved.');
  }

  return (
    <AdminLayout>
      <div className="max-w-3xl py-8">
        <h1 className="text-2xl font-semibold text-brand-dark">FAQs</h1>
        <p className="mt-1 text-sm text-muted">Only published answers appear on the public FAQ page.</p>

        <div aria-live="polite">
          {notice && (
            <p role={notice.tone === 'danger' ? 'alert' : 'status'} className={'mt-4 text-sm font-medium ' + (notice.tone === 'danger' ? 'text-danger' : 'text-success')}>
              {notice.text}
            </p>
          )}
        </div>

        {session && (
          <section aria-labelledby="new-faq" className="mt-6 rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <h2 id="new-faq" className="text-lg font-semibold text-brand-dark">
              Add a question
            </h2>
            <div className="mt-3">
              <FaqEditor
                initial={{ question: '', answer: '' }}
                submitLabel="Add (unpublished)"
                onSubmit={(question, answer) => run(() => createFaq(question, answer, session.csrfToken), 'Added. It is not public until you publish it.')}
              />
            </div>
          </section>
        )}

        <ul className="mt-6 space-y-3">
          {items.length === 0 && <li className="text-muted">No questions yet.</li>}
          {session &&
            items.map((faq, index) => (
              <li key={faq.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
                {editing === faq.id ? (
                  <FaqEditor
                    initial={{ question: faq.question, answer: faq.answer }}
                    submitLabel="Save"
                    onCancel={() => setEditing(null)}
                    onSubmit={(question, answer) =>
                      run(() => updateFaq(faq.id, { question, answer }, session.csrfToken), 'Saved.').then((ok) => {
                        if (ok) setEditing(null);
                        return ok;
                      })
                    }
                  />
                ) : (
                  <>
                    <StatusBadge tone={faq.isPublished ? 'success' : 'neutral'}>{faq.isPublished ? 'Published' : 'Not public'}</StatusBadge>
                    <h2 className="mt-2 text-base font-semibold text-ink">{faq.question}</h2>
                    <div className="rich-text mt-1 text-sm text-ink" dangerouslySetInnerHTML={{ __html: faq.answer }} />
                    {confirming === faq.id ? (
                      <ConfirmPanel label="Confirm delete" className="mt-3 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft p-3">
                        <p className="text-sm text-ink">Delete this question permanently? It cannot be recovered.</p>
                        <div className="mt-2 flex gap-2">
                          <Button size="sm" variant="danger" onClick={() => void run(() => deleteFaq(faq.id, session.csrfToken), 'Deleted.').then(() => setConfirming(null))}>
                            Delete
                          </Button>
                          <Button data-autofocus size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                            Cancel
                          </Button>
                        </div>
                      </ConfirmPanel>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant={faq.isPublished ? 'secondary' : 'primary'}
                          onClick={() => void run(() => setFaqPublished(faq.id, !faq.isPublished, session.csrfToken), faq.isPublished ? 'Unpublished.' : 'Published.')}
                        >
                          {faq.isPublished ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => setEditing(faq.id)}>
                          Edit<span className="sr-only"> {faq.question}</span>
                        </Button>
                        <Button size="sm" variant="ghost" aria-label={`Move “${faq.question}” up`} disabled={index === 0} onClick={() => move(index, index - 1)}>
                          ↑
                        </Button>
                        <Button size="sm" variant="ghost" aria-label={`Move “${faq.question}” down`} disabled={index === items.length - 1} onClick={() => move(index, index + 1)}>
                          ↓
                        </Button>
                        <Button data-confirm-trigger size="sm" variant="ghost" onClick={() => setConfirming(faq.id)}>
                          Delete
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
        </ul>
      </div>
    </AdminLayout>
  );
}
