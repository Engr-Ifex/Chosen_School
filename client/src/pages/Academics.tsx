import { Link } from 'react-router-dom';
import { SchoolPageSections } from '../components/site/SchoolPageSections';
import { buttonClasses } from '../components/ui/Button';
import { PageHeader } from '../components/site/PageHeader';
import { Container } from '../components/ui/Container';

/**
 * Academics: Primary or Secondary — FR-002, FR-003, DESIGN.md §4.3.
 *
 * One page component for both sections; the route decides which. Ends with
 * an admissions call to action. Class information appears only once the
 * school has entered it (DESIGN.md: no class lists until confirmed).
 */

const TITLES = { primary: 'Primary School', secondary: 'Secondary School' } as const;
const INTROS = {
  primary: 'Playgroup, KG1, KG2, Nursery 1, Nursery 2 and Basic 1 to Basic 5.',
  secondary: 'Junior Secondary JSS1 to JSS3, and Senior Secondary SS1 to SS3.',
} as const;

export default function Academics({ section }: { section: 'primary' | 'secondary' }) {
  const other = section === 'primary' ? 'secondary' : 'primary';
  return (
    <>
      <PageHeader eyebrow="Academics" title={TITLES[section]} intro={INTROS[section]} />
    <Container size="prose">
      <div className="py-8 sm:py-14">
        <div className="mt-8">
          <SchoolPageSections page={`academics-${section}`} />
        </div>

        <section aria-labelledby="apply-heading" className="relative mt-12 overflow-hidden rounded-[2rem] bg-brand px-6 py-8 text-white sm:px-10 sm:py-10">
          <div aria-hidden="true" className="absolute -top-14 -right-14 h-44 w-44 rounded-full bg-white/10" />
          <div className="relative">
            <h2 id="apply-heading" className="text-2xl font-black sm:text-3xl">
              Apply for a place
            </h2>
            <p className="mt-2 text-lg text-white/90">
              Apply online in a few minutes. You do not need an account, and the school will contact you about the next
              steps.
            </p>
            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link to="/admissions" className={buttonClasses('accent', 'lg')}>
                Apply for admission
              </Link>
              <Link to={`/academics/${other}`} className="font-bold text-white underline underline-offset-4 hover:text-white/85">
                See the {TITLES[other]}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </Container>
    </>
  );
}
