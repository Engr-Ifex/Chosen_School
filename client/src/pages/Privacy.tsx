import { Link } from 'react-router-dom';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/site/PageHeader';
import { hasContactDetails, SchoolContact, useSite } from '../components/site/SchoolContact';

/**
 * Privacy notice — ADR-040.
 *
 * Every statement here describes what the system actually does. If a form,
 * a provider or the deletion rule changes, change this page in the same
 * change (AGENTS.md §11). Drafted by the developer, not legally reviewed (D-11).
 */

export const PRIVACY_UPDATED = '21 December 2026';

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-xl font-extrabold text-brand-dark">
      {children}
    </h2>
  );
}

export default function Privacy() {
  const site = useSite();

  return (
    <>
      <PageHeader eyebrow="Your information" title="Privacy notice" intro={<p className="text-base text-muted">Last updated {PRIVACY_UPDATED}</p>} />
    <Container size="prose">
      <div className="space-y-8 py-10 text-base leading-relaxed text-ink sm:py-14">
        <div>
          <p>
            This notice explains what Chosen School does with the details you give us on this website. In short: we use
            them only for the reason you gave them, only the school can see them, and we delete them as soon as we have
            finished with them.
          </p>
        </div>

        <section aria-labelledby="privacy-what" className="space-y-3">
          <H2 id="privacy-what">What we collect, and why</H2>
          <p>
            <strong>Admission form.</strong> The child&apos;s name, date of birth, gender, and, if you choose to give
            them, religion, ethnicity, state of origin, previous school, last class attended, health information and a
            photograph. The parent or guardian&apos;s name, home address, phone number, and, if given, email,
            occupation and office address. The section and class applied for, and the name you type to complete the
            form. We use these only to consider the application and contact you about it.
          </p>
          <p>
            <strong>Contact form and visit requests.</strong> Your name, phone number, the section you are asking about,
            your message, and, if given, your email. For a visit, the date and time you would prefer. We use these only
            to reply to you or arrange the visit.
          </p>
          <p>
            <strong>Testimonials.</strong> Your name and what you write. We publish a testimonial only if you tick the
            box giving permission, and only after the school has reviewed it.
          </p>
          <p>
            We do not ask for or keep anything else. There are no accounts for parents, no payments, no newsletters and
            no advertising.
          </p>
        </section>

        <section aria-labelledby="privacy-who" className="space-y-3">
          <H2 id="privacy-who">Who can see it</H2>
          <p>
            Only the school&apos;s administrator, through a password-protected dashboard. We do not sell your details or
            share them with anyone else. A published testimonial, with the name you gave, can be read by anyone visiting
            this website.
          </p>
        </section>

        <section aria-labelledby="privacy-when" className="space-y-3">
          <H2 id="privacy-when">When we delete it</H2>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <strong>Applications</strong>, including any photograph, are deleted permanently once the school has told
              you its admission decision. If your child is admitted, the details are first copied into the school&apos;s
              own records.
            </li>
            <li>
              <strong>Messages and visit requests</strong> are deleted permanently once we have replied or the visit has
              been dealt with.
            </li>
            <li>
              <strong>Testimonials</strong> that are not published are deleted. A published testimonial stays on the
              website until you ask us to remove it.
            </li>
          </ul>
          <p>
            Deleted details cannot be recovered: this website keeps no backup copies.
          </p>
        </section>

        <section aria-labelledby="privacy-where" className="space-y-3">
          <H2 id="privacy-where">Where it is stored</H2>
          <p>
            The website is run on services provided by Vercel and Render. Details are stored in a MongoDB Atlas database
            and photographs in Supabase Storage, where admission photographs are kept private. These providers&apos;
            servers may be outside Nigeria. Information is sent to and from the website over an encrypted connection.
          </p>
        </section>

        <section aria-labelledby="privacy-cookies" className="space-y-3">
          <H2 id="privacy-cookies">Cookies</H2>
          <p>
            The public website sets no cookies and uses no analytics or tracking. The only cookie is the one that keeps
            the school&apos;s administrator signed in. Videos in the gallery load from YouTube only when you choose to
            play one.
          </p>
          <p>
            To protect the forms from abuse, the website briefly records the internet address a form was sent from. It
            is removed automatically.
          </p>
        </section>

        <section aria-labelledby="privacy-rights" className="space-y-3">
          <H2 id="privacy-rights">Your choices</H2>
          <p>
            You can ask the school at any time to show you the details it holds about you or your child, to correct
            them, or to delete them. You can also make a complaint to the Nigeria Data Protection Commission.
          </p>
        </section>

        <section aria-labelledby="privacy-contact" className="space-y-3">
          <H2 id="privacy-contact">Contact us</H2>
          {site && hasContactDetails(site) ? (
            <SchoolContact site={site} tone="light" />
          ) : (
            <p>
              Use the{' '}
              <Link to="/contact" className="font-medium text-brand underline hover:text-brand-hover">
                contact page
              </Link>
              .
            </p>
          )}
        </section>
      </div>
    </Container>
    </>
  );
}

/** One line beside a form's submit button, linking to this page. */
export function PrivacyLine() {
  return (
    <p className="text-sm text-muted">
      How we use and delete these details:{' '}
      <Link to="/privacy" className="font-medium text-brand underline hover:text-brand-hover">
        privacy notice
      </Link>
      .
    </p>
  );
}
