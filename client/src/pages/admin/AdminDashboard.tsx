import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/ui/Button';
import { fetchDashboard, type DashboardSummary } from '../../lib/admin-api';
import { formatDayRange, formatInstant } from '../../lib/dates';

/**
 * Dashboard — FR-017, DESIGN.md §6.2, API_SPEC §4.1, ROADMAP S21.
 *
 * Each card states what it counts (Q10 definitions) and links to the list it
 * summarises. A zero shows a next step rather than an empty card. Counts,
 * titles and dates only: no applicant or visitor detail appears here.
 */

function Card({
  label,
  value,
  definition,
  to,
  action,
  empty,
}: {
  label: string;
  value: number;
  definition: string;
  to: string;
  action: string;
  empty: string;
}) {
  return (
    <section className="flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-5" aria-label={label}>
      <h2 className="text-sm font-medium text-muted">{label}</h2>
      <p className="mt-1 text-4xl font-semibold text-brand-dark">{value}</p>
      <p className="mt-2 text-sm text-ink">{value === 0 ? empty : definition}</p>
      <Link to={to} className="mt-auto pt-4 text-sm font-medium text-brand underline hover:text-brand-hover">
        {action}
      </Link>
    </section>
  );
}

const QUICK_LINKS = [
  { to: '/admin/news/new', label: 'Write an announcement or event' },
  { to: '/admin/gallery', label: 'Add photos to the gallery' },
  { to: '/admin/testimonials', label: 'Review testimonials' },
  { to: '/admin/faqs', label: 'Edit FAQs' },
  { to: '/admin/pages', label: 'Edit school pages' },
  { to: '/admin/settings', label: 'Contact details and academic session' },
];

export default function AdminDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await fetchDashboard();
    if (result.ok) setSummary(result.data);
    else setError(result.message);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminLayout>
      <div className="py-8">
        <h1 className="text-2xl font-semibold text-brand-dark">Dashboard</h1>

        {error && (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft p-4">
            <p className="text-sm font-medium text-danger">{error}</p>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        )}
        {!summary && !error && <p className="mt-6 text-muted">Loading…</p>}

        {summary && (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Card
                label="Admission applications"
                value={summary.applications.total}
                definition={`${summary.applications.thisMonth} this month. Applications in the Trash are not counted.`}
                empty="None yet. Applications appear here when parents submit the admission form."
                to="/admin/applications"
                action="Open applications"
              />
              <Card
                label="New enquiries"
                value={summary.enquiries.new}
                definition="Marked New and not archived."
                empty="Nothing new. You are up to date."
                to="/admin/enquiries?status=new"
                action="Open new enquiries"
              />
              <Card
                label="Visit requests needing follow-up"
                value={summary.visitRequests.needsFollowUp}
                definition="Not yet marked Responded, not archived, and asking for today or a later date."
                empty="Nothing waiting. Requests for past dates are still in the list."
                to="/admin/visit-requests"
                action="Open visit requests"
              />
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section aria-labelledby="recent-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
                <h2 id="recent-heading" className="text-lg font-semibold text-brand-dark">
                  Recent announcements
                </h2>
                {summary.recentAnnouncements.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">
                    Nothing published.{' '}
                    <Link to="/admin/news/new" className="text-brand underline">
                      Write one
                    </Link>
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {summary.recentAnnouncements.map((item) => (
                      <li key={item.id} className="text-sm">
                        <Link to={`/admin/news/${item.id}`} className="font-medium text-brand underline hover:text-brand-hover">
                          {item.title}
                        </Link>
                        {item.publishedAt && <span className="text-muted"> · {formatInstant(item.publishedAt)}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby="events-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
                <h2 id="events-heading" className="text-lg font-semibold text-brand-dark">
                  Upcoming events
                </h2>
                {summary.upcomingEvents.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">
                    No upcoming events.{' '}
                    <Link to="/admin/news/new" className="text-brand underline">
                      Add one
                    </Link>
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {summary.upcomingEvents.map((item) => (
                      <li key={item.id} className="text-sm">
                        <Link to={`/admin/news/${item.id}`} className="font-medium text-brand underline hover:text-brand-hover">
                          {item.title}
                        </Link>
                        {item.startDate && item.endDate && <span className="text-muted"> · {formatDayRange(item.startDate, item.endDate)}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <nav aria-labelledby="quick-heading" className="mt-8">
              <h2 id="quick-heading" className="text-lg font-semibold text-brand-dark">
                Quick links
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {QUICK_LINKS.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-sm font-medium text-brand underline hover:text-brand-hover">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
