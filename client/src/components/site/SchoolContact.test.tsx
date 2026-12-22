// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SchoolContact, splitPhones } from './SchoolContact';

describe('school phone numbers', () => {
  it('splits several numbers so each can be called', () => {
    expect(splitPhones('0800 000 0001, 0800 000 0002')).toEqual(['0800 000 0001', '0800 000 0002']);
    expect(splitPhones('0800 000 0001')).toEqual(['0800 000 0001']);
    expect(splitPhones('0800 000 0001 ; ')).toEqual(['0800 000 0001']);
  });

  it('renders one call link per number', () => {
    render(
      <SchoolContact
        site={{
          name: 'Chosen School',
          shortName: null,
          address: null,
          phone: '0800 000 0001, 0800 000 0002',
          email: null,
          whatsapp: null,
          mapUrl: null,
          social: [],
        }}
      />,
    );
    const links = screen.getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['tel:08000000001', 'tel:08000000002']);
  });
});
