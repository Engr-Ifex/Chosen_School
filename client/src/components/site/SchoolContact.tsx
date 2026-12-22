import { useEffect, useState } from 'react';
import { fetchSite, type PublicSite } from '../../lib/api';

/**
 * Official school details — FR-034, FR-035.
 *
 * Shows only what the administrator has entered in Settings. Anything missing
 * is simply omitted, never invented. The WhatsApp link opens a chat with the
 * official number; nothing is sent automatically. Social links are plain
 * links: no embedded feeds, no third-party scripts.
 *
 * The site details are fetched once per page load and shared, so the footer
 * and the Contact page do not each make their own request.
 */

let cached: Promise<PublicSite | null> | null = null;

export function useSite(): PublicSite | null {
  const [site, setSite] = useState<PublicSite | null>(null);
  useEffect(() => {
    cached ??= fetchSite();
    let active = true;
    void cached.then((value) => {
      if (active) setSite(value);
    });
    return () => {
      active = false;
    };
  }, []);
  return site;
}

const PLATFORM_LABELS: Record<string, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  x: 'X (Twitter)',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
};

export function hasContactDetails(site: PublicSite | null): boolean {
  return Boolean(site && (site.address || site.phone || site.email || site.whatsapp || site.mapUrl || site.social.length));
}

/** "0813 435 8316, 0806 127 4046" → two numbers. Commas, semicolons or slashes separate them. */
export function splitPhones(value: string): string[] {
  return value
    .split(/[,;/]/)
    .map((part) => part.trim())
    .filter((part) => part.replace(/\D/g, '').length > 0);
}

export function SchoolContact({ site, tone = 'light' }: { site: PublicSite; tone?: 'light' | 'dark' }) {
  const link = tone === 'dark' ? 'text-white underline hover:text-white/80' : 'text-brand underline hover:text-brand-hover';
  const label = tone === 'dark' ? 'text-white/70' : 'text-muted';

  return (
    <div className="space-y-3 text-sm">
      {site.address && (
        <p>
          <span className={`block ${label}`}>Address</span>
          <span className="whitespace-pre-line">{site.address}</span>
          {site.mapUrl && (
            <>
              {' '}
              <a className={link} href={site.mapUrl} target="_blank" rel="noopener noreferrer">
                View on a map<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </>
          )}
        </p>
      )}
      {!site.address && site.mapUrl && (
        <p>
          <a className={link} href={site.mapUrl} target="_blank" rel="noopener noreferrer">
            Find us on a map<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      )}
      {site.phone && (
        <p>
          <span className={`block ${label}`}>Phone</span>
          {/* Several numbers may be entered, separated by commas: one call link each. */}
          {splitPhones(site.phone).map((number, index) => (
            <span key={number}>
              {index > 0 && ', '}
              <a className={link} href={`tel:${number.replace(/[^\d+]/g, '')}`}>
                {number}
              </a>
            </span>
          ))}
        </p>
      )}
      {site.email && (
        <p>
          <span className={`block ${label}`}>Email</span>
          <a className={link} href={`mailto:${site.email}`}>
            {site.email}
          </a>
        </p>
      )}
      {site.whatsapp && (
        <p>
          <a className={link} href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer">
            Chat with the school on WhatsApp<span className="sr-only"> (opens WhatsApp; nothing is sent until you send it)</span>
          </a>
        </p>
      )}
      {site.social.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Official social accounts">
          {site.social.map((entry) => (
            <li key={entry.url}>
              <a className={link} href={entry.url} target="_blank" rel="noopener noreferrer">
                {PLATFORM_LABELS[entry.platform] ?? entry.platform}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
