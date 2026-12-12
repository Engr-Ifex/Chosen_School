import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Logo } from '../brand/Logo';
import { Container } from '../ui/Container';

/**
 * Site header — DESIGN.md §3.1.
 *
 * From 768 px: the full navigation on one row, with Academics as a small
 * disclosure menu. Below that: the logo, the Apply action (kept visible, as
 * DESIGN asks) and a Menu button that opens the same links as a list.
 *
 * Menus are buttons with `aria-expanded`, not hover menus, so they work by
 * keyboard and touch. They close on Escape (returning focus to their button),
 * on a click elsewhere, and when the page changes. The current page is marked
 * with `aria-current` and an underline, not by colour alone.
 */

const LINK = 'rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand-soft';
const navClass = ({ isActive }: { isActive: boolean }) => LINK + (isActive ? ' underline decoration-2 underline-offset-4' : '');

const MAIN_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
] as const;
const MORE_LINKS = [
  { to: '/news', label: 'News & Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
] as const;
const ACADEMICS = [
  { to: '/academics/primary', label: 'Primary' },
  { to: '/academics/secondary', label: 'Secondary' },
] as const;

/** Open/close state shared by both menus: closes on route change, Escape and outside click. */
function useDisclosure() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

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

  return { open, setOpen, container, button };
}

function AcademicsMenu() {
  const { open, setOpen, container, button } = useDisclosure();
  const { pathname } = useLocation();
  const active = pathname.startsWith('/academics');

  return (
    <div ref={container} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="academics-menu"
        onClick={() => setOpen((value) => !value)}
        className={LINK + (active ? ' underline decoration-2 underline-offset-4' : '')}
      >
        Academics <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul id="academics-menu" className="absolute left-0 z-20 mt-1 min-w-40 rounded-[var(--radius-card)] border border-line bg-surface p-1 shadow-md">
          {ACADEMICS.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} className={(state) => 'block ' + navClass(state)}>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MobileMenu() {
  const { open, setOpen, container, button } = useDisclosure();
  return (
    <div ref={container} className="md:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((value) => !value)}
        className={LINK + ' border border-line'}
      >
        Menu
      </button>
      {open && (
        <nav id="mobile-menu" aria-label="Main" className="absolute inset-x-0 top-full z-20 border-b border-line bg-surface shadow-md">
          <ul className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
            {MAIN_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={'end' in link} className={(state) => 'block ' + navClass(state)}>
                  {link.label}
                </NavLink>
              </li>
            ))}
            {ACADEMICS.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className={(state) => 'block ' + navClass(state)}>
                  {link.label === 'Primary' ? 'Primary School' : 'Secondary School'}
                </NavLink>
              </li>
            ))}
            {MORE_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className={(state) => 'block ' + navClass(state)}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="relative border-b border-line bg-surface">
      <Container>
        <div className="flex items-center justify-between gap-3 py-4">
          <Link to="/" className="flex min-w-0 items-center gap-3 no-underline">
            <Logo height={44} alt="" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-lg font-semibold text-brand-dark">Chosen School</span>
              <span className="block truncate text-xs text-muted">Primary &amp; Secondary</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <nav aria-label="Main" className="hidden items-center gap-x-1 md:flex">
              {MAIN_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} end={'end' in link} className={navClass}>
                  {link.label}
                </NavLink>
              ))}
              <AcademicsMenu />
              {MORE_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} className={navClass}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <NavLink
              to="/admissions"
              className="whitespace-nowrap rounded-[var(--radius-control)] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
            >
              Apply <span className="sr-only sm:not-sr-only">for admission</span>
            </NavLink>
            <MobileMenu />
          </div>
        </div>
      </Container>
    </header>
  );
}
