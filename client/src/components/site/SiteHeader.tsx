import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Logo } from '../brand/Logo';
import { Container } from '../ui/Container';
import { splitPhones, useSite } from './SchoolContact';

/**
 * Site header — DESIGN.md §3.1.
 *
 * Style A (ADR-043). From 1024 px: the full navigation as pills on one row,
 * with Academics as a small disclosure menu, and a gold "Apply". Below
 * that: the logo and a Menu button that opens the same links as large,
 * thumb-sized rows ending in a gold Apply button. The header's own Apply
 * stays in view at every width, sized to fit beside the logo and Menu on a
 * 360 px phone. A navy top bar with the phone and email
 * shows from 768 px. The header sticks to the top while scrolling.
 *
 * Menus are buttons with `aria-expanded`, not hover menus, so they work by
 * keyboard and touch. They close on Escape (returning focus to their button),
 * on a click elsewhere, and when the page changes. The current page is marked
 * with `aria-current` and a filled pill, not by text colour alone.
 */

const LINK =
  'rounded-full px-3.5 py-2 text-[15px] font-bold text-brand-dark transition-colors hover:bg-brand-soft';
const ACTIVE = ' bg-brand-soft text-brand';
const navClass = ({ isActive }: { isActive: boolean }) => LINK + (isActive ? ACTIVE : '');
const MENU_LINK =
  'flex min-h-12 items-center rounded-2xl px-4 text-lg font-bold text-brand-dark hover:bg-brand-soft';
const menuClass = ({ isActive }: { isActive: boolean }) => MENU_LINK + (isActive ? ' bg-brand-soft text-brand' : '');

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
        className={LINK + (active ? ACTIVE : '')}
      >
        Academics <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul id="academics-menu" className="absolute left-0 z-20 mt-2 min-w-48 rounded-2xl border border-cream-line bg-surface p-2 shadow-[0_12px_32px_rgba(18,59,93,0.14)]">
          {ACADEMICS.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} className={(state) => 'block ' + navClass(state)}>
                {link.label} School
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
  const links = [
    ...MAIN_LINKS,
    { to: '/academics/primary', label: 'Primary School' },
    { to: '/academics/secondary', label: 'Secondary School' },
    ...MORE_LINKS,
  ];
  return (
    <div ref={container} className="lg:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand-soft px-3 text-[15px] font-extrabold text-brand-dark hover:bg-[#dcebf7]"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        {/* Icon only on the narrowest phones, so the school name is never cut short. */}
        <span className="max-[389px]:sr-only">Menu</span>
      </button>
      {open && (
        <nav id="mobile-menu" aria-label="Main" className="absolute inset-x-0 top-full z-30 border-b border-cream-line bg-surface shadow-[0_16px_32px_rgba(18,59,93,0.14)]">
          <ul className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={'end' in link} className={menuClass}>
                  {link.label}
                </NavLink>
              </li>
            ))}
            <li className="mt-2">
              <NavLink to="/admissions" className="flex min-h-13 items-center justify-center rounded-full bg-accent px-5 text-lg font-extrabold text-brand-dark hover:bg-[#e5ac47]">
                Apply for admission
              </NavLink>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}

function TopBar() {
  const site = useSite();
  const phone = site?.phone ? splitPhones(site.phone)[0] : undefined;
  return (
    <section aria-label="Admissions and contact" className="hidden bg-brand-dark text-sm text-white md:block">
      <Container>
        <div className="flex items-center justify-between gap-4 py-2">
          <p className="font-semibold">Admission applications are open. Apply online, no account needed.</p>
          <p className="flex gap-5">
            {phone && (
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="text-white hover:underline">
                {phone}
              </a>
            )}
            {site?.email && (
              <a href={`mailto:${site.email}`} className="text-white hover:underline">
                {site.email}
              </a>
            )}
          </p>
        </div>
      </Container>
    </section>
  );
}

export function SiteHeader() {
  return (
    <>
      <TopBar />
      <header className="sticky top-0 z-30 border-b border-cream-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
        <Container>
          <div className="flex items-center justify-between gap-3 py-3">
            <Link to="/" className="flex min-w-0 items-center gap-2.5 no-underline">
              <Logo height={40} alt="" className="sm:h-[46px] sm:w-auto" />
              <span className="min-w-0 leading-tight">
                <span className="block truncate font-[family-name:var(--font-display)] text-base font-black text-brand-dark sm:text-xl">Chosen School</span>
                <span className="hidden truncate text-xs font-semibold text-muted sm:block">Primary &amp; Secondary</span>
              </span>
            </Link>

            <div className="flex flex-none items-center gap-2">
              <nav aria-label="Main" className="hidden items-center gap-x-0.5 lg:flex">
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
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-accent px-3.5 text-[15px] font-extrabold text-brand-dark hover:bg-[#e5ac47] sm:px-5"
              >
                Apply <span className="sr-only">for admission</span>
              </NavLink>
              <MobileMenu />
            </div>
          </div>
        </Container>
      </header>
    </>
  );
}
