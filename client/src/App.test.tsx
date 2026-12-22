// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('./lib/api', () => ({
  fetchPlacementOptions: vi.fn().mockResolvedValue({
    primary: ['Primary 1'],
    secondary: ['JSS 1'],
    sessions: ['2026/2027'],
    currentSession: '2026/2027',
  }),
  submitApplication: vi.fn(),
  // Requirements and process sections above the form (S19).
  fetchSchoolPage: vi.fn().mockResolvedValue({ requirements: '', process: '' }),
  // The footer reads the school's contact details.
  fetchSite: vi.fn().mockResolvedValue(null),
  // The home page shows the latest news, events and gallery photos (ADR-043).
  fetchPublicItems: vi.fn().mockResolvedValue({ data: [], total: 0, totalPages: 0 }),
  fetchGallery: vi.fn().mockResolvedValue({ images: [], videos: [] }),
}));

beforeEach(() => {
  window.history.pushState({}, '', '/');
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('routes', () => {
  it('serves the home page at /', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /building bright minds/i })).toBeTruthy();
  });

  it('serves the admission form at /admissions', async () => {
    window.history.pushState({}, '', '/admissions');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /apply for admission/i })).toBeTruthy();
  });

  it('serves a not-found page for an unknown route', () => {
    window.history.pushState({}, '', '/no-such-page');
    render(<App />);

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeTruthy();
  });
});
