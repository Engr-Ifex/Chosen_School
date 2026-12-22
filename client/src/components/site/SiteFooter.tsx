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
];

export function SiteFooter() {
  const site = useSite();

  return (
    <footer className="mt-auto bg-brand-dark text-white">
      <Container>
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
          <div className="flex flex-col gap-4">
            <Logo variant="reverse" height={64} alt="" />
            <div>
              <p className="font-[family-name:var(--font-display)] text-xl font-black">{site?.name ?? 'Chosen School'}</p>
              <p className="text-sm text-white/75">Primary &amp; Secondary · Our motto: Work and Pray.</p>
            </div>
            <Link
              to="/admissions"
              className="inline-flex min-h-11 items-center self-start rounded-full bg-accent px-5 font-extrabold text-brand-dark hover:bg-[#e5ac47]"
            >
              Apply for admission
            </Link>
          </div>

          <nav aria-label="Footer">
            <h2 className="mb-3 text-sm font-extrabold tracking-[0.12em] text-white/75 uppercase">Explore</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-white underline-offset-4 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="mb-3 text-sm font-extrabold tracking-[0.12em] text-white/75 uppercase">Get in touch</h2>
            {site && hasContactDetails(site) ? (
              <SchoolContact site={site} tone="dark" />
            ) : (
              <p className="text-sm text-white/75">School contact details are added once the school supplies them.</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/15 py-5 text-sm text-white/75">
          <p>© {new Date().getFullYear()} {site?.name ?? 'Chosen School'}</p>
          <Link to="/privacy" className="text-white/90 underline-offset-4 hover:underline">
            Privacy notice
          </Link>
        </div>
      </Container>
    </footer>
  );
}
