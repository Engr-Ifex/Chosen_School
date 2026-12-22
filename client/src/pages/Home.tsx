import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CARD } from '../components/site/PageHeader';
import { buttonClasses } from '../components/ui/Button';
import { Container } from '../components/ui/Container';
import { PhotoSlot, type PhotoTone } from '../components/ui/PhotoSlot';
import { fetchGallery, fetchPublicItems, type PublicGalleryImage, type PublicItem } from '../lib/api';
import { formatDay, SCHOOL_TIME_ZONE } from '../lib/dates';

/**
 * Home page — Style A, "warm and friendly" (ADR-043, DESIGN.md §4.1).
 *
 * The hero wording is the school's own (content checklist, 21 December 2026);
 * the welcome message was drafted at the owner's request. News, events and
 * gallery photos are live: each section falls back to a friendly line or a
 * photo slot, never to invented content. Photo slots stay until the school
 * supplies photographs (see PhotoSlot for how to add one).
 */

const FACTS = [
  { value: '2010', label: 'Founded' },
  { value: 'PG – SS3', label: 'Every stage' },
  { value: '16', label: 'Classes' },
  { value: '7am – 3pm', label: 'Monday to Friday' },
];

const STAGES: Array<{ title: string; classes: string; to: string; tone: PhotoTone; photo: string }> = [
  { title: 'Early Years', classes: 'Playgroup, KG1, KG2, Nursery 1 and Nursery 2.', to: '/academics/primary', tone: 'gold', photo: 'Photo: early years' },
  { title: 'Primary', classes: 'Basic 1 to Basic 5. A strong foundation for lifelong learning.', to: '/academics/primary', tone: 'blue', photo: 'Photo: primary pupils' },
  { title: 'Secondary', classes: 'JSS1 to SS3. Preparing students for examinations and beyond.', to: '/academics/secondary', tone: 'green', photo: 'Photo: secondary students' },
];

const SECTION_EYEBROW =
  'inline-block rounded-full bg-accent-soft px-3.5 py-1.5 text-xs font-extrabold tracking-[0.12em] text-accent-ink uppercase';
const H2 = 'text-3xl leading-tight font-black text-brand-dark sm:text-4xl';

function useHomeData() {
  const [announcements, setAnnouncements] = useState<PublicItem[] | null>(null);
  const [events, setEvents] = useState<PublicItem[] | null>(null);
  const [photos, setPhotos] = useState<PublicGalleryImage[]>([]);
  useEffect(() => {
    let active = true;
    void fetchPublicItems('announcements').then((result) => active && setAnnouncements(result?.data.slice(0, 2) ?? []));
    void fetchPublicItems('events').then((result) => active && setEvents(result?.data.slice(0, 3) ?? []));
    void fetchGallery().then((result) => active && setPhotos(result?.images.slice(0, 4) ?? []));
    return () => {
      active = false;
    };
  }, []);
  return { announcements, events, photos };
}

/** "18" and "FEB" for an event's date tile, in the school's time zone. */
function dateTile(iso: string): { day: string; month: string } {
  const date = new Date(iso);
  return {
    day: new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: SCHOOL_TIME_ZONE }).format(date),
    month: new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: SCHOOL_TIME_ZONE }).format(date).toUpperCase(),
  };
}

export default function Home() {
  const { announcements, events, photos } = useHomeData();

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-accent-soft/70" />
        <Container className="relative">
          <div className="grid items-center gap-10 py-8 sm:py-14 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-20">
            <div className="flex flex-col gap-5">
              <p className={`${SECTION_EYEBROW} self-start`}>Welcome to Chosen School</p>
              <h1 className="text-[2.5rem] leading-[1.06] font-black text-brand-dark sm:text-5xl lg:text-[3.6rem]">
                Building bright minds, shaping <span className="text-brand">great futures.</span>
              </h1>
              <p className="text-lg leading-relaxed text-[#3d4b55]">
                At Chosen School, we are committed to providing quality education in a nurturing environment where every
                child is encouraged to learn, grow, discover their potential, and achieve excellence. From early childhood
                to secondary education, we develop confident, disciplined, and responsible individuals equipped for a
                successful future.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/admissions" className={buttonClasses('primary', 'lg')}>
                  Apply for Admission
                </Link>
                <Link to="/about" className={buttonClasses('secondary', 'lg')}>
                  Explore Our School
                </Link>
              </div>
              <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-support">Our motto: Work and Pray.</p>
            </div>

            <div className="relative">
              <div aria-hidden="true" className="absolute -right-6 -bottom-6 hidden h-40 w-40 rounded-full bg-brand-soft sm:block" />
              <PhotoSlot label="Main photo: pupils learning in class" className="relative aspect-[4/3] rounded-[2rem] lg:aspect-[5/4]" />
              <div className="absolute bottom-4 left-4 rounded-2xl bg-surface px-4 py-3 shadow-[0_10px_30px_rgba(18,59,93,0.16)] sm:bottom-6 sm:left-6">
                <p className="text-xs font-bold text-muted">School hours</p>
                <p className="font-[family-name:var(--font-display)] text-lg font-black text-brand-dark">7:00 am – 3:00 pm</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Facts */}
      <Container>
        <dl className={`${CARD} grid grid-cols-2 gap-6 p-6 shadow-[0_6px_24px_rgba(18,59,93,0.06)] sm:p-8 lg:grid-cols-4`}>
          {FACTS.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse">
              <dt className="text-sm font-semibold text-[#3d4b55]">{fact.label}</dt>
              <dd className="font-[family-name:var(--font-display)] text-2xl font-black text-brand sm:text-3xl">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </Container>

      {/* Stages */}
      <section aria-labelledby="stages-heading" className="py-14 sm:py-20">
        <Container>
          <div className="flex flex-col gap-3">
            <p className={`${SECTION_EYEBROW} self-start`}>Academics</p>
            <h2 id="stages-heading" className={H2}>
              One school, every stage
            </h2>
          </div>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {STAGES.map((stage) => (
              <li key={stage.title}>
                <Link
                  to={stage.to}
                  className={`${CARD} group flex h-full flex-col overflow-hidden text-ink no-underline shadow-[0_6px_24px_rgba(18,59,93,0.06)] transition-transform hover:-translate-y-1`}
                >
                  <PhotoSlot label={stage.photo} tone={stage.tone} className="aspect-[16/10]" />
                  <span className="flex flex-1 flex-col gap-2 p-6">
                    <span className="font-[family-name:var(--font-display)] text-2xl font-black text-brand-dark">{stage.title}</span>
                    <span className="leading-relaxed text-[#3d4b55]">{stage.classes}</span>
                    <span className="mt-auto pt-2 font-extrabold text-brand group-hover:underline">
                      Learn more <span aria-hidden="true">→</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Welcome */}
      <section aria-labelledby="welcome-heading" className="bg-surface py-14 sm:py-20">
        <Container>
          <div className="grid items-center gap-10 lg:grid-cols-[320px_1fr] lg:gap-16">
            <div className="relative mx-auto w-48 sm:w-60 lg:w-full">
              <div aria-hidden="true" className="absolute -top-4 -left-4 h-24 w-24 rounded-full bg-accent-soft" />
              <PhotoSlot label="Photo: Mr Adesoji Adedayo" tone="blue" className="relative aspect-[4/5] rounded-[2rem]" />
            </div>
            <div className="flex flex-col gap-5">
              <p className={`${SECTION_EYEBROW} self-start`}>A welcome from our proprietor</p>
              <h2 id="welcome-heading" className="text-2xl leading-snug font-black text-brand-dark sm:text-3xl">
                “Every child is known, cared for and challenged to do their best.”
              </h2>
              <div className="space-y-4 text-lg leading-relaxed text-[#3d4b55]">
                <p>
                  Thank you for visiting Chosen School. Choosing a school is one of the most important decisions a family
                  makes, and we are glad you are considering us.
                </p>
                <p>
                  From our youngest pupils in Playgroup and Nursery to our students preparing for their final examinations
                  in Senior Secondary, we teach with patience and high expectations, and we work closely with parents at
                  every step.
                </p>
                <p>
                  Our motto, <em>Work and Pray</em>, sums up what we believe: that diligence and good character go hand in
                  hand. We would be delighted to welcome you to the school in person.
                </p>
              </div>
              <p>
                <span className="block font-[family-name:var(--font-display)] text-lg font-black text-brand-dark">Mr Adesoji Adedayo</span>
                <span className="text-muted">Proprietor</span>
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* News and events */}
      <section aria-labelledby="news-heading" className="py-14 sm:py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-3">
              <p className={`${SECTION_EYEBROW} self-start`}>What’s happening</p>
              <h2 id="news-heading" className={H2}>
                News &amp; events
              </h2>
            </div>
            <Link to="/news" className="font-extrabold text-brand hover:text-brand-hover">
              See all news <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <div className="flex flex-col gap-4">
              {announcements === null ? (
                <p className="text-muted">Loading the latest news…</p>
              ) : announcements.length === 0 ? (
                <p className={`${CARD} p-6 text-[#3d4b55]`}>There is no news at the moment. Please check back soon.</p>
              ) : (
                announcements.map((item) => (
                  <article key={item.id} className={`${CARD} flex flex-col gap-3 p-6 shadow-[0_6px_24px_rgba(18,59,93,0.06)]`}>
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      {item.category && (
                        <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-extrabold text-accent-ink">{item.category.name}</span>
                      )}
                      {item.publishedAt && <span className="text-muted">{formatDay(item.publishedAt, false)}</span>}
                    </p>
                    <h3 className="text-xl leading-snug font-extrabold text-brand-dark">
                      <Link to="/news" className="text-brand-dark hover:text-brand">
                        {item.title}
                      </Link>
                    </h3>
                  </article>
                ))
              )}
            </div>
            <div className="flex flex-col gap-5 rounded-[var(--radius-card)] bg-brand-dark p-6 text-white sm:p-8">
              <h3 className="text-xl font-extrabold">Coming up</h3>
              {events === null ? (
                <p className="text-white/80">Loading events…</p>
              ) : events.length === 0 ? (
                <p className="text-white/80">There are no upcoming events at the moment.</p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {events.map((item) => {
                    const tile = item.event ? dateTile(item.event.startDate) : null;
                    return (
                      <li key={item.id} className="flex items-center gap-4">
                        {tile && (
                          <span aria-hidden="true" className="flex h-14 w-14 flex-none flex-col items-center justify-center rounded-2xl bg-accent leading-none font-black text-brand-dark">
                            <span className="text-xl">{tile.day}</span>
                            <span className="text-[11px]">{tile.month}</span>
                          </span>
                        )}
                        <span className="flex flex-col">
                          <span className="font-bold">{item.title}</span>
                          {item.event && <span className="text-sm text-white/80">{formatDay(item.event.startDate)}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* Life at school */}
      <section aria-labelledby="life-heading" className="pb-14 sm:pb-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="life-heading" className={H2}>
              Life at Chosen School
            </h2>
            <Link to="/gallery" className="font-extrabold text-brand hover:text-brand-hover">
              Visit the gallery <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((index) => {
              const photo = photos[index];
              const tones: PhotoTone[] = ['cream', 'blue', 'green', 'gold'];
              return (
                <PhotoSlot
                  key={photo?.id ?? index}
                  label="School photo"
                  tone={tones[index]}
                  src={photo?.url}
                  alt={photo?.altText}
                  className="aspect-square rounded-3xl"
                />
              );
            })}
          </div>
        </Container>
      </section>

      {/* Admissions band */}
      <section aria-labelledby="join-heading" className="pb-16 sm:pb-24">
        <Container>
          <div className="relative overflow-hidden rounded-[2rem] bg-brand px-6 py-10 text-white sm:px-12 sm:py-14">
            <div aria-hidden="true" className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10" />
            <div aria-hidden="true" className="absolute right-24 -bottom-20 hidden h-40 w-40 rounded-full bg-accent/30 sm:block" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <h2 id="join-heading" className="text-3xl font-black sm:text-4xl">
                  Ready to join us?
                </h2>
                <p className="mt-3 text-lg text-white/90">
                  Apply online in a few minutes, with no account needed, or come and see the school for yourself.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/admissions" className={buttonClasses('accent', 'lg')}>
                  Apply for Admission
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex min-h-14 items-center justify-center rounded-full border-2 border-white px-7 text-[17px] font-bold text-white hover:bg-white/10"
                >
                  Book a visit
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
