import { Link } from 'react-router-dom';
import { SchoolPageSections } from '../components/site/SchoolPageSections';
import { buttonClasses } from '../components/ui/Button';
import { Container } from '../components/ui/Container';

/**
 * Academics: Primary or Secondary — FR-002, FR-003, DESIGN.md §4.3.
 *
 * One page component for both sections; the route decides which. Ends with
 * an admissions call to action. Class information appears only once the
 * school has entered it (DESIGN.md: no class lists until confirmed).
 */

const TITLES = { primary: 'Primary School', secondary: 'Secondary School' } as const;

export default function Academics({ section }: { section: 'primary' | 'secondary' }) {
  const other = section === 'primary' ? 'secondary' : 'primary';
  return (
    <Container size="prose">
      <div className="py-10">
        <p className="text-sm font-medium text-muted">Academics</p>
        <h1 className="text-3xl font-semibold text-brand-dark">{TITLES[section]}</h1>
        <div className="mt-8">
          <SchoolPageSections page={`academics-${section}`} />
        </div>

        <section aria-labelledby="apply-heading" className="mt-12 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <h2 id="apply-heading" className="text-xl font-semibold text-brand-dark">
            Apply for a place
          </h2>
          <p className="mt-2 text-base text-ink">
            The online form is a demonstration while this website is being tested. To apply for a place, contact the
            school.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Link to="/admissions" className={buttonClasses()}>
              Apply for admission
            </Link>
            <Link to={`/academics/${other}`} className="text-sm font-medium text-brand underline hover:text-brand-hover">
              See the {TITLES[other]}
            </Link>
          </div>
        </section>
      </div>
    </Container>
  );
}
