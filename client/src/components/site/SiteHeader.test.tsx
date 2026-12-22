// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { RouteAnnouncer } from '../a11y/RouteAnnouncer';
import { SiteHeader } from './SiteHeader';

/**
 * The phone menu (DESIGN §3.1) and focus after navigation (WCAG 2.4.3) — S20.
 * jsdom applies no CSS, so these check behaviour and ARIA, not which
 * breakpoint shows what; layout was checked in a browser at 375 px.
 */

afterEach(cleanup);

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RouteAnnouncer />
      <SiteHeader />
      <main>
        <Routes>
          <Route path="/" element={<h1>Primary &amp; Secondary</h1>} />
          <Route path="/about" element={<h1>About Chosen School</h1>} />
        </Routes>
      </main>
    </MemoryRouter>,
  );
}

const nextFrames = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('SiteHeader menu', () => {
  it('opens and closes the phone menu with aria-expanded, and closes on Escape', () => {
    renderAt('/');
    const button = screen.getByRole('button', { name: 'Menu' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById('mobile-menu')).toBeNull();

    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const menu = document.getElementById('mobile-menu')!;
    // Seven pages and the Apply button.
    expect(menu.querySelectorAll('a')).toHaveLength(8);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.getElementById('mobile-menu')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('closes the phone menu after choosing a page, and moves focus to its heading', async () => {
    renderAt('/');
    await nextFrames();
    // First load: focus is left alone, as on an ordinary page.
    expect(document.activeElement).toBe(document.body);
    expect(document.title).toBe('Primary & Secondary — Chosen School');

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(document.getElementById('mobile-menu')!.querySelector('a[href="/about"]')!);
    await nextFrames();

    expect(document.getElementById('mobile-menu')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'About Chosen School' }));
    expect(document.title).toBe('About Chosen School — Chosen School');
  });

  it('keeps the full accessible name on the Apply link at every width', () => {
    renderAt('/');
    expect(screen.getByRole('link', { name: 'Apply for admission' })).toBeTruthy();
  });

  it('marks the current page with aria-current', () => {
    renderAt('/about');
    const current = document.querySelectorAll('[aria-current="page"]');
    expect([...current].map((element) => element.textContent)).toContain('About');
  });
});
