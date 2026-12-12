import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Page titles and focus after navigation — WCAG 2.4.2, 2.4.3; ROADMAP S20.
 *
 * A single-page app does not reload, so a screen reader hears nothing when a
 * link changes the page, and every tab keeps the same title. After each
 * navigation this sets `document.title` from the page's `<h1>` and moves focus
 * to it, which announces the new page. The first load is left alone: focus
 * starts at the top of the document, as on any ordinary page.
 *
 * Some headings appear only once data has loaded, so it looks for a few
 * frames before giving up.
 */

const SITE = 'Chosen School';

export function RouteAnnouncer() {
  const { pathname } = useLocation();
  // The path focus was last handled for. Comparing paths, rather than a
  // "first load" flag, also survives StrictMode running effects twice.
  const handled = useRef<string | null>(null);

  useEffect(() => {
    const moveFocus = handled.current !== null && handled.current !== pathname;
    handled.current = pathname;
    let frame = 0;
    let handle = 0;

    const apply = () => {
      const heading = document.querySelector<HTMLElement>('main h1');
      if (!heading) {
        if (frame++ < 30) handle = requestAnimationFrame(apply);
        return;
      }
      const text = heading.textContent?.trim();
      document.title = text && text !== SITE ? `${text} — ${SITE}` : SITE;
      if (moveFocus) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: false });
      }
    };

    handle = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(handle);
  }, [pathname]);

  return null;
}

/** "Skip to main content" — the first thing a keyboard user reaches (WCAG 2.4.1). */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[var(--radius-control)] focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-dark focus:shadow-md"
    >
      Skip to main content
    </a>
  );
}

/**
 * A success message that replaces a form. The submit button that had focus
 * disappears with the form, so a screen reader would hear nothing; taking
 * focus when it appears makes it announced (found in the S20 keyboard pass).
 */
export function Confirmation({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1} role="status" className={className}>
      {children}
    </div>
  );
}

/**
 * An inline "are you sure?" panel (the admin delete and publish
 * confirmations). Its trigger is hidden while it is open, which would drop
 * keyboard focus and leave the question unannounced (found in S20). So:
 *  - on opening, focus moves to the element marked `data-autofocus` — the
 *    safe choice, Cancel — and the alertdialog is announced with it;
 *  - on closing, if focus was lost with the panel, it returns to what had it
 *    before, if that is still on the page, or else to the nearest element
 *    marked `data-confirm-trigger` (the button that opened it). After
 *    a delete the trigger is gone too, and the page's status message speaks.
 */
export function ConfirmPanel({
  label,
  className,
  trigger = 'true',
  children,
}: {
  label: string;
  className: string;
  /** Matches the trigger's `data-confirm-trigger` value, where one card has several. */
  trigger?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    // Still on the page if the trigger stayed visible (the School pages picker).
    const previous = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    const target = panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel;
    target.focus();
    const ancestors: HTMLElement[] = [];
    for (let node = panel.parentElement; node && node.tagName !== 'MAIN'; node = node.parentElement) ancestors.push(node);

    return () => {
      const lost = !document.activeElement || document.activeElement === document.body;
      if (!lost) return;
      if (previous?.isConnected) {
        previous.focus();
        return;
      }
      for (const node of ancestors) {
        const opener = node.isConnected ? node.querySelector<HTMLElement>(`[data-confirm-trigger="${trigger}"]`) : null;
        if (opener) {
          opener.focus();
          return;
        }
      }
    };
  }, []);

  return (
    <div ref={ref} role="alertdialog" aria-label={label} tabIndex={-1} className={className}>
      {children}
    </div>
  );
}
