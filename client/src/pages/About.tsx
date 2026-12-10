import { SchoolPageSections } from '../components/site/SchoolPageSections';
import { Container } from '../components/ui/Container';

/**
 * About — FR-002, DESIGN.md §4.2. History, mission and vision, as the school
 * supplies them. Nothing is invented here (ADR-030).
 */
export default function About() {
  return (
    <Container size="prose">
      <div className="py-10">
        <h1 className="text-3xl font-semibold text-brand-dark">About Chosen School</h1>
        <div className="mt-8">
          <SchoolPageSections page="about" />
        </div>
      </div>
    </Container>
  );
}
