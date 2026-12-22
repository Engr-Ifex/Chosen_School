import { Link } from 'react-router-dom';
import { buttonClasses } from '../components/ui/Button';
import { Container } from '../components/ui/Container';

/**
 * Home page. The hero wording is the school's own (content checklist,
 * 21 December 2026); the welcome message was drafted at the owner's request.
 * The full home page design (docs/DESIGN.md §4.1) comes with the redesign.
 */
export default function Home() {
  return (
    <Container size="prose">
      <div className="py-16">
        <p className="text-xs font-semibold tracking-widest text-accent-ink uppercase">Welcome to Chosen School</p>
        <h1 className="mt-2 text-3xl font-semibold text-brand-dark">Building Bright Minds, Shaping Great Futures.</h1>

        <p className="mt-4 text-base text-ink">
          At Chosen School, we are committed to providing quality education in a nurturing environment where every
          child is encouraged to learn, grow, discover their potential, and achieve excellence. From early childhood to
          secondary education, we develop confident, disciplined, and responsible individuals equipped for a successful
          future.
        </p>
        <p className="mt-4 text-base font-semibold text-brand-dark">Our Motto: Work and Pray.</p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/admissions" className={buttonClasses()}>
            Apply for Admission
          </Link>
          <Link to="/about" className={buttonClasses('secondary')}>
            Explore Our School
          </Link>
        </div>

        <section aria-labelledby="welcome-heading" className="mt-14">
          <h2 id="welcome-heading" className="text-2xl font-semibold text-brand-dark">
            A welcome from our proprietor
          </h2>
          <div className="mt-3 space-y-3 text-base text-ink">
            <p>
              Thank you for visiting Chosen School. Choosing a school is one of the most important decisions a family
              makes, and we are glad you are considering us.
            </p>
            <p>
              Our school is a place where every child is known, cared for and challenged to do their best. From our
              youngest pupils in Playgroup and Nursery to our students preparing for their final examinations in Senior
              Secondary, we teach with patience and high expectations, and we work closely with parents at every step.
            </p>
            <p>
              Our motto, <em>Work and Pray</em>, sums up what we believe: that diligence and good character go hand in
              hand. We would be delighted to welcome you to the school in person.
            </p>
            <p className="font-medium text-brand-dark">Mr Adesoji Adedayo, Proprietor</p>
          </div>
        </section>

        <section aria-labelledby="glance-heading" className="mt-12 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <h2 id="glance-heading" className="text-xl font-semibold text-brand-dark">
            At a glance
          </h2>
          <ul className="mt-3 space-y-2 text-base text-ink">
            <li>
              <strong>Primary School:</strong> Playgroup, KG1, KG2, Nursery 1, Nursery 2 and Basic 1 to Basic 5
            </li>
            <li>
              <strong>Secondary School:</strong> JSS1 to JSS3 and SS1 to SS3
            </li>
            <li>
              <strong>School hours:</strong> 7:00 am to 3:00 pm, Monday to Friday
            </li>
          </ul>
        </section>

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
          <Link to="/news" className="font-medium text-brand underline hover:text-brand-hover">
            News &amp; Events
          </Link>
        </nav>
      </div>
    </Container>
  );
}
