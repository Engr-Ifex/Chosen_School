import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../brand/Logo';
import { SkipLink } from '../a11y/RouteAnnouncer';
import { Button } from '../ui/Button';
import { Container } from '../ui/Container';
import { signOut } from '../../lib/admin-api';
import { useAdminSession } from './SessionGate';

/**
 * Admin shell — DESIGN.md §3.3.
 *
 * Labelled text links (never icon-only), in DESIGN's order. From 1024 px they
 * sit in one row; below that a Menu button shows them as a list, so "Sign out"
 * is never pushed off a phone screen. The current section is marked with
 * `aria-current` and an underline, not by colour alone.
 *
 * DESIGN asks for a sidebar on desktop; a top bar with the same items and
 * order is what is built (recorded in ROADMAP S20).
 */

const LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/applications', label: 'Applications' },
  { to: '/admin/enquiries', label: 'Enquiries' },
  { to: '/admin/visit-requests', label: 'Visit requests' },
  { to: '/admin/news', label: 'News & events' },
  { to: '/admin/gallery', label: 'Gallery' },
  { to: '/admin/faqs', label: 'FAQs' },
  { to: '/admin/testimonials', label: 'Testimonials' },
  { to: '/admin/pages', label: 'School pages' },
  { to: '/admin/settings', label: 'Settings' },
  { to: '/admin/trash', label: 'Trash' },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  'block rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand-soft' +
  (isActive ? ' bg-brand-soft underline decoration-2 underline-offset-4' : '');

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = useAdminSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  async function handleSignOut() {
    if (session) await signOut(session.csrfToken);
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <SkipLink />
      <header className="border-b border-line bg-surface">
        <Container>
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Logo height={36} alt="" />
              <div className="min-w-0 leading-tight">
                <p className="text-sm font-semibold text-brand-dark">Chosen School</p>
                <p className="text-xs text-muted">Administration</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden max-w-48 truncate text-sm text-muted md:inline">{session?.admin.email}</span>
              <Button variant="secondary" size="sm" onClick={() => void handleSignOut()}>
                Sign out
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="lg:hidden"
                aria-expanded={menuOpen}
                aria-controls="admin-nav"
                onClick={() => setMenuOpen((value) => !value)}
              >
                Menu
              </Button>
            </div>
          </div>

          <nav id="admin-nav" aria-label="Admin" className={(menuOpen ? 'block' : 'hidden') + ' pb-3 lg:block'}>
            <ul className="flex flex-col gap-1 lg:flex-row lg:flex-wrap lg:gap-1">
              {LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={link.end} className={linkClass}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </header>

      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Container>{children}</Container>
      </main>
    </div>
  );
}
