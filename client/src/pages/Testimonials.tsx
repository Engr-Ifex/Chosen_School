import { PrivacyLine } from './Privacy';
import { useCallback, useEffect, useState } from 'react';
import { Confirmation } from '../components/a11y/RouteAnnouncer';
import { Button } from '../components/ui/Button';
import { Container } from '../components/ui/Container';
import { Field } from '../components/ui/Field';
import { Textarea } from '../components/ui/Textarea';
import { fetchTestimonialConsent, fetchTestimonials, submitTestimonial, type FieldErrors } from '../lib/api';
import { PageHeader } from '../components/site/PageHeader';
import { TESTIMONIAL_SUCCESS_MESSAGE } from '../lib/messages';

/**
 * Testimonials — FR-032, FR-033, DESIGN.md §4.10 and §5.7, ADR-038.
 *
 * Shows only approved and published testimonials (decided by the server). The
 * submission form is text only, with an explicit consent checkbox whose
 * wording is fetched from the server, so the text a parent reads is exactly
 * the version recorded with their testimonial. Submission never publishes.
 */

function SubmitForm() {
  const [consent, setConsent] = useState<{ version: string; text: string } | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [text, setText] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    void fetchTestimonialConsent().then(setConsent);
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found: FieldErrors = {};
    if (!authorName.trim()) found.authorName = 'Your name is required.';
    if (!text.trim()) found.text = 'Please write your testimonial.';
    if (!agreed) found.consentGiven = 'Tick the box to give permission to publish.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const result = await submitTestimonial({ authorName: authorName.trim(), text: text.trim(), consentGiven: true });
    setBusy(false);
    if (result.ok) {
      setDone(true);
      return;
    }
    if (result.kind === 'validation') setErrors(result.fields);
    setFormError(result.message);
  }

  if (done) {
    return (
      <Confirmation className="rounded-[var(--radius-card)] border border-success/30 bg-success-soft p-4">
        <p className="font-semibold text-success">Testimonial received</p>
        <p className="mt-1 text-base text-ink">{TESTIMONIAL_SUCCESS_MESSAGE}</p>
      </Confirmation>
    );
  }

  if (!consent) return <p className="text-muted">Loading the form…</p>;

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {formError && Object.keys(errors).length === 0 && (
        <div role="alert" className="rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft p-3">
          <p className="text-sm font-medium text-danger">{formError}</p>
        </div>
      )}
      <Field
        id="testimonial-name"
        label="Your name, as you would like it shown (required)"
        hint="For example “Mrs Adeyemi, parent”. The school may shorten it."
        maxLength={100}
        autoComplete="name"
        value={authorName}
        error={errors.authorName}
        onChange={(event) => setAuthorName(event.target.value)}
      />
      <Textarea
        id="testimonial-text"
        label="Your testimonial (required)"
        hint="Text only, up to 1,500 characters. Please do not include children’s full names."
        maxLength={1500}
        rows={6}
        value={text}
        error={errors.text}
        onChange={(event) => setText(event.target.value)}
      />
      <div>
        <label className="flex items-start gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="mt-1"
            checked={agreed}
            aria-invalid={errors.consentGiven ? true : undefined}
            aria-describedby={errors.consentGiven ? 'consent-error' : undefined}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          <span>{consent.text} (required)</span>
        </label>
        {errors.consentGiven && (
          <p id="consent-error" className="mt-1 text-sm font-medium text-danger">
            {errors.consentGiven}
          </p>
        )}
      </div>
      <PrivacyLine />
      <Button type="submit" disabled={busy}>
        {busy ? 'Sending…' : 'Send testimonial'}
      </Button>
    </form>
  );
}

export default function Testimonials() {
  const [items, setItems] = useState<Array<{ id: string; authorName: string; text: string }> | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const result = await fetchTestimonials();
    if (result) setItems(result);
    else setFailed(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <PageHeader eyebrow="Testimonials" title="What parents say" />
    <Container size="prose">
      <div className="py-8 sm:py-14">

        {failed && (
          <div role="alert" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft p-4">
            <p className="text-sm font-medium text-warning">We could not load the testimonials. Check your connection and try again.</p>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        )}
        {!failed && items === null && <p className="mt-8 text-muted">Loading…</p>}
        {items && items.length === 0 && <p className="mt-8 text-muted">No testimonials have been published yet.</p>}
        {items && items.length > 0 && (
          <ul className="mt-8 space-y-4">
            {items.map((item) => (
              <li key={item.id}>
                <figure className="rounded-[var(--radius-card)] border border-cream-line bg-surface shadow-[0_6px_24px_rgba(18,59,93,0.06)] p-5">
                  <blockquote className="whitespace-pre-line text-base text-ink">“{item.text}”</blockquote>
                  <figcaption className="mt-3 text-sm font-medium text-brand-dark">— {item.authorName}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        )}

        <section aria-labelledby="share-heading" className="mt-12 rounded-[var(--radius-card)] border border-cream-line bg-surface shadow-[0_6px_24px_rgba(18,59,93,0.06)] p-6 sm:p-8">
          <h2 id="share-heading" className="text-xl font-extrabold text-brand-dark">
            Share your experience
          </h2>
          <p className="mt-2 text-sm text-ink">
            Sending a testimonial does not mean it will be published. The school reads every one first.
          </p>
          <div className="mt-5">
            <SubmitForm />
          </div>
        </section>
      </div>
    </Container>
    </>
  );
}
