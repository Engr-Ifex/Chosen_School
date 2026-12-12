import { Link } from 'react-router-dom';
import { buttonClasses } from '../components/ui/Button';
import { Container } from '../components/ui/Container';

/**
 * Home page — a deliberate placeholder.
 *
 * The real home page (docs/DESIGN.md §4.1) needs hero copy, an introduction and
 * school content that has not been supplied. Rather than invent it, this page
 * does the one thing it can do honestly: point a parent at the admission form.
 */
export default function Home() {
  return (
    <Container size="prose">
      <div className="py-16">
        <p className="text-xs font-semibold tracking-widest text-accent-ink uppercase">
          Chosen School
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-brand-dark">Primary &amp; Secondary</h1>

        <p className="mt-4 text-base text-ink">
          This website is being tested. The online application form is a demonstration for now —
          to apply for a place, contact the school.
        </p>

        <div className="mt-8">
          <Link to="/admissions" className={buttonClasses()}>
            Apply for admission
          </Link>
        </div>

        <nav aria-label="Explore the school" className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-base">
          <Link to="/about" className="font-medium text-brand underline hover:text-brand-hover">
            About the school
          </Link>
          <Link to="/academics/primary" className="font-medium text-brand underline hover:text-brand-hover">
            Primary School
          </Link>
          <Link to="/academics/secondary" className="font-medium text-brand underline hover:text-brand-hover">
            Secondary School
          </Link>
        </nav>
      </div>
    </Container>
  );
}
