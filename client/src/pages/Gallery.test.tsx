// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Gallery from './Gallery';
import * as api from '../lib/api';

/**
 * Public gallery — FR-030, FR-031 at component level. What is public is
 * decided and tested on the server (API-P05); this checks the page renders it
 * accessibly and that **no YouTube content loads before a click**.
 */

vi.mock('../lib/api', () => ({ fetchGallery: vi.fn() }));
const fetchGallery = vi.mocked(api.fetchGallery);

const image = (id: string, altText: string): api.PublicGalleryImage => ({
  id,
  url: `/files/${id}.webp`,
  width: 800,
  height: 600,
  altText,
  caption: null,
  category: null,
});

beforeEach(() => fetchGallery.mockReset());
afterEach(cleanup);

describe('Gallery page', () => {
  it('shows photos with their descriptions and sizes', async () => {
    fetchGallery.mockResolvedValue({ images: [image('a', 'TEST pupils planting trees')], videos: [] });
    render(<MemoryRouter><Gallery /></MemoryRouter>);

    const img = (await screen.findByAltText('TEST pupils planting trees')) as HTMLImageElement;
    expect(img.getAttribute('width')).toBe('800');
    expect(img.getAttribute('height')).toBe('600');
  });

  it('opens a photo in a viewer that closes with Escape', async () => {
    fetchGallery.mockResolvedValue({ images: [image('a', 'TEST one'), image('b', 'TEST two')], videos: [] });
    render(<MemoryRouter><Gallery /></MemoryRouter>);

    fireEvent.click((await screen.findByAltText('TEST one')).closest('button')!);
    const dialog = screen.getByRole('dialog', { name: 'Photo 1 of 2' });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('dialog', { name: 'Photo 2 of 2' })).toBeTruthy();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('loads nothing from YouTube until the visitor clicks play', async () => {
    fetchGallery.mockResolvedValue({ images: [], videos: [{ id: 'v', youtubeId: 'dQw4w9WgXcQ', title: 'TEST Carol service' }] });
    const { container } = render(<MemoryRouter><Gallery /></MemoryRouter>);

    const play = await screen.findByRole('button', { name: /Play: TEST Carol service/ });
    expect(container.querySelector('iframe')).toBeNull();
    // No thumbnail either: nothing on the page points at YouTube yet.
    expect(container.innerHTML).not.toMatch(/youtube|ytimg/);

    fireEvent.click(play);
    const frame = container.querySelector('iframe')!;
    expect(frame.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0');
    expect(frame.getAttribute('title')).toBe('TEST Carol service');
  });

  it('explains an empty gallery', async () => {
    fetchGallery.mockResolvedValue({ images: [], videos: [] });
    render(<MemoryRouter><Gallery /></MemoryRouter>);
    expect(await screen.findByText(/no photos or videos to show yet/i)).toBeTruthy();
  });
});
