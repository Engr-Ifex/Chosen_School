import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '../brand/Logo';
import { Container } from '../ui/Container';

/**
 * Site header — DESIGN.md §3.1.
 *
 * Academics is a small disclosure menu (a button with `aria-expanded`, not a
 * hover menu), so it works by keyboard and touch. It closes on Escape, on a
 * click elsewhere, and when the page changes.
 */

const LINK = 'rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand-soft';

function AcademicsMenu() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const location = useLocation();
  const active = location.pathname.startsWith('/academics');

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={container} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="academics-menu"
        onClick={() => setOpen((value) => !value)}
        className={LINK + (active ? ' underline underline-offset-4' : '')}
      >
        Academics <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul id="academics-menu" className="absolute left-0 z-20 mt-1 min-w-40 rounded-[var(--radius-card)] border border-line bg-surface p-1 shadow-md">
          <li>
            <Link to="/academics/primary" className={'block ' + LINK}>
              Primary
            </Link>
          </li>
          <li>
            <Link to="/academics/secondary" className={'block ' + LINK}>
              Secondary
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <Link to="/" className="flex min-w-0 items-center gap-3 no-underline">
            <Logo height={44} alt="" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-lg font-semibold text-brand-dark">
                Chosen School
              </span>
              <span className="block truncate text-xs text-muted">Primary &amp; Secondary</span>
            </span>
          </Link>

          {/* Wraps on a phone: the links do not fit in 375 px on one line. */}
          <nav aria-label="Main" className="flex flex-wrap items-center gap-x-1 gap-y-2">
            <Link
              to="/"
              className="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand-soft"
            >
              Home
            </Link>
            <Link to="/about" className={LINK}>
              About
            </Link>
            <AcademicsMenu />
            <Link
              to="/news"
              className="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand-soft"
            >
              News &amp; Events
            </Link>
            <Link
              to="/gallery"
              className="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand-soft"
            >
              Gallery
            </Link>
            <Link
              to="/contact"
              className="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand-soft"
            >
              Contact
            </Link>
            <Link
              to="/admissions"
              className="rounded-[var(--radius-control)] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
            >
              Apply for admission
            </Link>
          </nav>
        </div>
      </Container>
    </header>
  );
}
