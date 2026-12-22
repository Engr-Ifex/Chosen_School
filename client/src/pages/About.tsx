import { SchoolPageSections } from '../components/site/SchoolPageSections';
import { PageHeader } from '../components/site/PageHeader';
import { Container } from '../components/ui/Container';

/**
 * About — FR-002, DESIGN.md §4.2. History, mission and vision, as the school
 * supplies them. Nothing is invented here (ADR-030).
 */
export default function About() {
  return (
    <>
      <PageHeader eyebrow="About us" title="About Chosen School" intro="A tradition of learning, discipline and good character since 2010." />
    <Container size="prose">
      <div className="py-8 sm:py-14">
        <div className="mt-8">
          <SchoolPageSections page="about" />
        </div>
      </div>
    </Container>
    </>
  );
}
