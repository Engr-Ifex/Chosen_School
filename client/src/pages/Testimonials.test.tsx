// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Faqs from './Faqs';
import Testimonials from './Testimonials';
import { SchoolContact } from '../components/site/SchoolContact';
import * as api from '../lib/api';
import { TESTIMONIAL_SUCCESS_MESSAGE } from '../lib/messages';

/**
 * Testimonials, FAQs and contact details at component level — FR-004,
 * FR-032, FR-034. What is public is decided and tested on the server; these
 * check the consent flow and that nothing missing is invented.
 */

vi.mock('../lib/api', () => ({
  fetchTestimonials: vi.fn(),
  fetchTestimonialConsent: vi.fn(),
  submitTestimonial: vi.fn(),
  fetchFaqs: vi.fn(),
}));

const consent = { version: 'draft-test', text: 'TEST consent wording from the server.' };

beforeEach(() => {
  vi.mocked(api.fetchTestimonials).mockResolvedValue([{ id: '1', authorName: 'Mrs O., parent', text: 'TEST A caring school.' }]);
  vi.mocked(api.fetchTestimonialConsent).mockResolvedValue(consent);
  vi.mocked(api.submitTestimonial).mockReset();
});
afterEach(cleanup);

describe('Testimonials page', () => {
  it('shows published testimonials with the name as approved', async () => {
    render(<MemoryRouter><Testimonials /></MemoryRouter>);
    expect(await screen.findByText('“TEST A caring school.”')).toBeTruthy();
    expect(screen.getByText('— Mrs O., parent')).toBeTruthy();
  });

  it('shows the consent wording fetched from the server, and refuses to send without it ticked', async () => {
    render(<MemoryRouter><Testimonials /></MemoryRouter>);
    expect(await screen.findByText(/TEST consent wording from the server\./)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: 'TEST Parent' } });
    fireEvent.change(screen.getByLabelText(/your testimonial/i), { target: { value: 'TEST Lovely teachers.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send testimonial' }));

    expect(await screen.findByText(/tick the box to give permission/i)).toBeTruthy();
    expect(api.submitTestimonial).not.toHaveBeenCalled();
  });

  it('confirms receipt only after the server saves, without promising publication', async () => {
    vi.mocked(api.submitTestimonial).mockResolvedValue({ ok: true, id: 'x' });
    render(<MemoryRouter><Testimonials /></MemoryRouter>);
    await screen.findByText(/TEST consent wording/);

    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: 'TEST Parent' } });
    fireEvent.change(screen.getByLabelText(/your testimonial/i), { target: { value: 'TEST Lovely teachers.' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Send testimonial' }));

    expect(await screen.findByText(TESTIMONIAL_SUCCESS_MESSAGE)).toBeTruthy();
    expect(api.submitTestimonial).toHaveBeenCalledWith({ authorName: 'TEST Parent', text: 'TEST Lovely teachers.', consentGiven: true });
  });
});

describe('FAQs page', () => {
  it('lists published questions as expandable answers', async () => {
    vi.mocked(api.fetchFaqs).mockResolvedValue([{ id: 'f', question: 'TEST When is resumption?', answer: '<p>On <strong>Monday</strong>.</p>' }]);
    const { container } = render(<MemoryRouter><Faqs /></MemoryRouter>);
    expect(await screen.findByText('TEST When is resumption?')).toBeTruthy();
    expect(container.querySelector('details summary')).toBeTruthy();
    expect(screen.getByText('Monday').tagName).toBe('STRONG');
  });
});

describe('SchoolContact', () => {
  it('shows only the details that exist, and a WhatsApp chat link', () => {
    render(
      <SchoolContact
        site={{ name: 'Chosen School', shortName: null, address: null, phone: '0803 000 0000', email: null, whatsapp: '2348030000000', mapUrl: null, social: [] }}
      />,
    );
    expect(screen.queryByText('Address')).toBeNull();
    expect(screen.queryByText('Email')).toBeNull();
    expect(screen.getByRole('link', { name: '0803 000 0000' }).getAttribute('href')).toBe('tel:08030000000');
    expect(screen.getByRole('link', { name: /WhatsApp/ }).getAttribute('href')).toBe('https://wa.me/2348030000000');
  });
});
