// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminDashboard from './AdminDashboard';
import * as adminApi from '../../lib/admin-api';

/**
 * Dashboard at component level — FR-017, DESIGN.md §6.2. The counts are
 * tested against the database on the server (API-A53 to A56); these check
 * that each card links to the list it counts and that zeros offer a next step.
 */

vi.mock('../../lib/admin-api', () => ({
  fetchDashboard: vi.fn(),
  fetchSession: vi.fn(),
  signOut: vi.fn(),
}));

const SUMMARY: adminApi.DashboardSummary = {
  applications: { total: 12, thisMonth: 3 },
  enquiries: { new: 2 },
  visitRequests: { needsFollowUp: 0 },
  recentAnnouncements: [{ id: 'a1', title: 'TEST Resumption date', publishedAt: '2026-12-08T09:00:00.000Z' }],
  upcomingEvents: [],
};

beforeEach(() => vi.mocked(adminApi.fetchDashboard).mockResolvedValue({ ok: true, data: SUMMARY } as never));
afterEach(cleanup);

const renderPage = () =>
  render(
    <MemoryRouter>
      <AdminDashboard />
    </MemoryRouter>,
  );

describe('AdminDashboard', () => {
  it('shows each count with its definition, linked to the list it counts', async () => {
    renderPage();
    const applications = await screen.findByRole('region', { name: 'Admission applications' });
    expect(within(applications).getByText('12')).toBeTruthy();
    expect(within(applications).getByText(/3 this month/)).toBeTruthy();
    expect(within(applications).getByRole('link').getAttribute('href')).toBe('/admin/applications');

    const enquiries = screen.getByRole('region', { name: 'New enquiries' });
    expect(within(enquiries).getByRole('link').getAttribute('href')).toBe('/admin/enquiries?status=new');
  });

  it('turns a zero into a next step, not an empty card', async () => {
    renderPage();
    const visits = await screen.findByRole('region', { name: 'Visit requests needing follow-up' });
    expect(within(visits).getByText('0')).toBeTruthy();
    expect(within(visits).getByText(/Nothing waiting/)).toBeTruthy();
    expect(screen.getByText(/No upcoming events/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'TEST Resumption date' }).getAttribute('href')).toBe('/admin/news/a1');
  });

  it('offers a retry when the summary cannot be loaded', async () => {
    vi.mocked(adminApi.fetchDashboard).mockResolvedValueOnce({ ok: false, kind: 'server', message: 'Something went wrong.' } as never);
    renderPage();
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
  });
});
