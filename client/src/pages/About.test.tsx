// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import About from './About';
import Academics from './Academics';
import { NOT_YET_AVAILABLE } from '../components/site/SchoolPageSections';
import { SiteHeader } from '../components/site/SiteHeader';
import * as api from '../lib/api';

/**
 * School-information pages at component level — FR-002, FR-003, ADR-030.
 * The key set and sanitising are tested on the server; these check the fixed
 * slots, the honest empty state, and the Academics menu.
 */

// fetchSite: the header's top bar shows the school's phone and email.
vi.mock('../lib/api', () => ({ fetchSchoolPage: vi.fn(), fetchSite: vi.fn().mockResolvedValue(null) }));

beforeEach(() => vi.mocked(api.fetchSchoolPage).mockReset());
afterEach(cleanup);

describe('About page', () => {
  it('renders supplied sections, and "not yet available" for the rest, in fixed order', async () => {
    vi.mocked(api.fetchSchoolPage).mockResolvedValue({ history: '<p>TEST Founded by the community.</p>', mission: '', vision: '' });
    render(<MemoryRouter><About /></MemoryRouter>);

    expect(await screen.findByText('TEST Founded by the community.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Our history', 'Our mission', 'Our vision']);
    expect(screen.getAllByText(NOT_YET_AVAILABLE)).toHaveLength(2);
    expect(api.fetchSchoolPage).toHaveBeenCalledWith('about');
  });

  it('offers a retry when the content cannot be loaded, instead of claiming it is missing', async () => {
    vi.mocked(api.fetchSchoolPage).mockResolvedValueOnce(null).mockResolvedValue({ history: '', mission: '', vision: '' });
    render(<MemoryRouter><About /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findAllByText(NOT_YET_AVAILABLE)).toHaveLength(3);
  });
});

describe('Academics page', () => {
  it('loads the section for its route and links to admissions', async () => {
    vi.mocked(api.fetchSchoolPage).mockResolvedValue({});
    render(<MemoryRouter><Academics section="secondary" /></MemoryRouter>);
    expect(await screen.findAllByText(NOT_YET_AVAILABLE)).toHaveLength(5);
    expect(api.fetchSchoolPage).toHaveBeenCalledWith('academics-secondary');
    expect(screen.getByRole('link', { name: 'Apply for admission' }).getAttribute('href')).toBe('/admissions');
  });
});

describe('Academics menu', () => {
  it('opens on click, lists both sections, and closes on Escape', () => {
    render(<MemoryRouter><SiteHeader /></MemoryRouter>);
    const toggle = screen.getByRole('button', { name: /academics/i });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'Primary School' }).getAttribute('href')).toBe('/academics/primary');
    expect(screen.getByRole('link', { name: 'Secondary School' }).getAttribute('href')).toBe('/academics/secondary');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: 'Primary School' })).toBeNull();
  });
});
