import { Link } from 'react-router-dom';
import { Logo } from '../brand/Logo';
import { Container } from '../ui/Container';
import { hasContactDetails, SchoolContact, useSite } from './SchoolContact';

/**
 * Site footer — DESIGN.md §3 (footer).
 *
 * School identity, quick links, and the official contact details and social
 * links the administrator has entered in Settings (FR-034, FR-035). Until the
 * school supplies them, an honest note replaces them: nothing is invented.
 */

const LINKS = [
  { to: '/about', label: 'About' },
  { to: '/academics/primary', label: 'Primary' },
  { to: '/academics/secondary', label: 'Secondary' },
  { to: '/admissions', label: 'Admissions' },
  { to: '/news', label: 'News & Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/testimonials', label: 'Testimonials' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy' },
];

export function SiteFooter() {
  const site = useSite();

  return (
    <footer className="mt-auto bg-brand-dark text-white">
      <Container>
        <div className="grid gap-8 py-8 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-start gap-3">
            <Logo variant="reverse" height={44} alt="" />
            <div className="leading-tight">
              <p className="font-semibold">{site?.name ?? 'Chosen School'}</p>
              <p className="text-sm text-white/70">Primary &amp; Secondary</p>
            </div>
          </div>

          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-white underline-offset-2 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            {site && hasContactDetails(site) ? (
              <SchoolContact site={site} tone="dark" />
            ) : (
              <p className="text-sm text-white/70">School contact details are added once the school supplies them.</p>
            )}
          </div>
        </div>
      </Container>
    </footer>
  );
}
