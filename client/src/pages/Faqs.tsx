import { useCallback, useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/site/PageHeader';
import { fetchFaqs } from '../lib/api';

/**
 * FAQs — FR-004, DESIGN.md §4.9.
 *
 * Native `<details>`/`<summary>` for the expandable answers: keyboard and
 * screen-reader support (open/closed state announced) come from the browser,
 * with no script to get wrong. Answers are server-sanitised HTML.
 */
export default function Faqs() {
  const [items, setItems] = useState<Array<{ id: string; question: string; answer: string }> | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const result = await fetchFaqs();
    if (result) setItems(result);
    else setFailed(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <PageHeader eyebrow="Help" title="Frequently asked questions" intro="Quick answers for parents and guardians. Still unsure? The school is happy to help." />
    <Container size="prose">
      <div className="py-8 sm:py-14">

        {failed && (
          <div role="alert" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft p-4">
            <p className="text-sm font-medium text-warning">We could not load the questions. Check your connection and try again.</p>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        )}
        {!failed && items === null && <p className="mt-8 text-muted">Loading…</p>}
        {items && items.length === 0 && (
          <p className="mt-8 text-muted">No questions have been published yet. You can ask the school directly on the Contact page.</p>
        )}

        {items && items.length > 0 && (
          <div className="mt-8 divide-y divide-cream-line rounded-[var(--radius-card)] border border-cream-line bg-surface shadow-[0_6px_24px_rgba(18,59,93,0.06)]">
            {items.map((item) => (
              <details key={item.id} className="group p-4">
                <summary className="cursor-pointer list-none text-base font-semibold text-brand-dark marker:hidden">
                  <span className="flex items-start justify-between gap-3">
                    {item.question}
                    <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                {/* Sanitised on the server against a strict allowlist before storage. */}
                <div className="rich-text mt-3 text-[17px] text-[#33424d]" dangerouslySetInnerHTML={{ __html: item.answer }} />
              </details>
            ))}
          </div>
        )}
      </div>
    </Container>
    </>
  );
}
