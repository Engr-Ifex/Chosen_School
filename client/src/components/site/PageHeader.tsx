import type { ReactNode } from 'react';
import { Container } from '../ui/Container';

/**
 * The band at the top of every inner page — ADR-043. A small pill label, the
 * page's one `<h1>`, an optional introduction, and soft decorative circles.
 */
export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="relative overflow-hidden border-b border-cream-line bg-surface">
      <div aria-hidden="true" className="absolute -top-16 -right-10 h-56 w-56 rounded-full bg-accent-soft" />
      <div aria-hidden="true" className="absolute -bottom-12 right-40 hidden h-28 w-28 rounded-full bg-brand-soft sm:block" />
      <Container className="relative">
        <div className="max-w-3xl py-10 sm:py-14">
          {eyebrow && (
            <p className="inline-block rounded-full bg-accent-soft px-3.5 py-1.5 text-xs font-extrabold tracking-[0.12em] text-accent-ink uppercase">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-4 text-4xl leading-[1.08] font-black text-brand-dark sm:text-5xl">{title}</h1>
          {intro && <div className="mt-4 text-lg leading-relaxed text-[#3d4b55]">{intro}</div>}
          {children}
        </div>
      </Container>
    </div>
  );
}

/** A white rounded card on the cream page. */
export const CARD = 'rounded-[var(--radius-card)] bg-surface';
