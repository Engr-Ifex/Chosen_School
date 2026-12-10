/**
 * The browser's only route to the API.
 *
 * Everything goes through `/api/v1`, which Vite proxies in development and
 * Vercel rewrites in production — so the browser sees one origin and no CORS
 * or cookie configuration is needed (docs/ARCHITECTURE.md §5).
 *
 * The result type is a discriminated union rather than exceptions, because the
 * caller must handle three genuinely different outcomes and one of them is
 * dangerous to get wrong:
 *
 *   - `validation` — the server rejected specific fields. Show them, keep input.
 *   - `failure`    — something went wrong. Show it, keep input, allow retry.
 *   - `unknown`    — the request may or may not have been saved.
 *
 * **A timeout is `unknown`, never success.** Treating a slow Render cold start
 * as success would show "submitted successfully" for a record that was never
 * written; treating it as failure invites a duplicate. The UI says so plainly.
 */

export interface FieldErrors {
  [fieldPath: string]: string;
}

export type SubmitResult =
  | { ok: true; id: string; submittedAt: string }
  | { ok: false; kind: 'validation'; message: string; fields: FieldErrors }
  | { ok: false; kind: 'failure'; message: string }
  | { ok: false; kind: 'unknown'; message: string };

export interface PlacementOptions {
  primary: string[];
  secondary: string[];
  sessions: string[];
  currentSession: string | null;
}

const BASE = '/api/v1';

/**
 * Render's free tier can take ~50 s to wake. The timeout is generous on
 * purpose: cutting off at 10 s would turn every cold start into a false
 * failure, which is worse than a slow spinner.
 */
const TIMEOUT_MS = 60_000;

interface ErrorEnvelope {
  error?: { code?: string; message?: string; fields?: FieldErrors };
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    return await fetch(`${BASE}${path}`, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}


/** Builds the multipart body the API expects when a photo is attached. */
function buildMultipart(body: unknown, photo: File): FormData {
  const form = new FormData();
  form.append('payload', JSON.stringify(body));
  form.append('photo', photo);
  return form;
}

export async function submitApplication(
  body: unknown,
  photo?: File | null,
): Promise<SubmitResult> {
  let response: Response;

  try {
    // A photo switches the request to multipart: the JSON fields travel as a
    // `payload` part and the file as `photo`. The Content-Type header is
    // deliberately not set — the browser must add its own boundary.
    const init: RequestInit = photo
      ? { method: 'POST', body: buildMultipart(body, photo) }
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        };

    response = await request('/public/applications', init);
  } catch {
    // Network failure or abort. We cannot know whether the request arrived.
    return {
      ok: false,
      kind: 'unknown',
      message:
        "We couldn't confirm whether your application was received. Please check your connection and try again.",
    };
  }

  if (response.status === 201) {
    try {
      const data = (await response.json()) as { id: string; submittedAt: string };
      if (typeof data?.id === 'string' && data.id.length > 0) {
        return { ok: true, id: data.id, submittedAt: data.submittedAt };
      }
    } catch {
      // A 201 with an unreadable body still means "created", but we cannot
      // prove it, and the promise is only kept on a real confirmation.
    }
    return {
      ok: false,
      kind: 'unknown',
      message: 'Your application may have been received, but we could not confirm it.',
    };
  }

  let envelope: ErrorEnvelope = {};
  try {
    envelope = (await response.json()) as ErrorEnvelope;
  } catch {
    // Non-JSON error body (a proxy page, for example).
  }

  const message = envelope.error?.message ?? 'Something went wrong. Please try again.';

  if (response.status === 422 && envelope.error?.fields) {
    return { ok: false, kind: 'validation', message, fields: envelope.error.fields };
  }

  return { ok: false, kind: 'failure', message };
}

export async function fetchPlacementOptions(): Promise<PlacementOptions | null> {
  try {
    const response = await request('/public/placement-options', { method: 'GET' });
    if (!response.ok) return null;
    const data = (await response.json()) as PlacementOptions;
    return {
      primary: data.primary ?? [],
      secondary: data.secondary ?? [],
      sessions: data.sessions ?? [],
      currentSession: data.currentSession ?? null,
    };
  } catch {
    return null;
  }
}

export type FormResult =
  | { ok: true; id: string }
  | { ok: false; kind: 'validation'; message: string; fields: FieldErrors }
  | { ok: false; kind: 'failure'; message: string }
  | { ok: false; kind: 'unknown'; message: string };

/**
 * Submits one of the public contact forms (enquiry or visit request).
 *
 * Same three-way outcome as the admission form: success is claimed only on a
 * `201` carrying an id, and a network failure is `unknown`, never success.
 */
async function submitForm(path: string, body: unknown, noun: string): Promise<FormResult> {
  let response: Response;
  try {
    response = await request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return {
      ok: false,
      kind: 'unknown',
      message: `We couldn't confirm whether your ${noun} was received. Please check your connection and try again.`,
    };
  }

  if (response.status === 201) {
    try {
      const data = (await response.json()) as { id?: unknown };
      if (typeof data?.id === 'string' && data.id.length > 0) return { ok: true, id: data.id };
    } catch {
      // Fall through: a 201 we cannot read is not proof of saving.
    }
    return {
      ok: false,
      kind: 'unknown',
      message: `Your ${noun} may have been received, but we could not confirm it.`,
    };
  }

  let envelope: ErrorEnvelope = {};
  try {
    envelope = (await response.json()) as ErrorEnvelope;
  } catch {
    // Non-JSON error body.
  }

  const message = envelope.error?.message ?? 'Something went wrong. Please try again.';
  if (response.status === 422 && envelope.error?.fields) {
    return { ok: false, kind: 'validation', message, fields: envelope.error.fields };
  }
  return { ok: false, kind: 'failure', message };
}

export function submitEnquiry(body: unknown): Promise<FormResult> {
  return submitForm('/public/enquiries', body, 'enquiry');
}

export function submitVisitRequest(body: unknown): Promise<FormResult> {
  return submitForm('/public/visit-requests', body, 'visit request');
}

// ---------------------------------------------------------------------------
// News & Events — API_SPEC §2.4
// ---------------------------------------------------------------------------

export interface PublicItem {
  id: string;
  kind: 'announcement' | 'event';
  title: string;
  category: { id: string; name: string; slug: string } | null;
  /** Server-sanitised HTML (allowlist: p, h2, h3, strong, em, lists, links). */
  body: string;
  isUrgent: boolean;
  publishedAt: string | null;
  expiresAt: string | null;
  event: { startDate: string; endDate: string } | null;
}

export async function fetchPublicItems(
  kind: 'announcements' | 'events',
  page = 1,
): Promise<{ data: PublicItem[]; total: number; totalPages: number } | null> {
  try {
    const response = await request(`/public/${kind}?page=${page}`, { method: 'GET' });
    if (!response.ok) return null;
    const body = (await response.json()) as { data: PublicItem[]; meta: { total: number; totalPages: number } };
    return { data: body.data, total: body.meta.total, totalPages: body.meta.totalPages };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Gallery — API_SPEC §2.5
// ---------------------------------------------------------------------------

export interface PublicGalleryImage {
  id: string;
  /** Public bucket URL (or the local development stand-in). */
  url: string;
  width: number;
  height: number;
  altText: string;
  caption: string | null;
  category: { id: string; name: string; slug: string } | null;
}

export interface PublicGalleryVideo {
  id: string;
  /** The 11-character id only. The page builds the embed URL itself. */
  youtubeId: string;
  title: string;
}

export async function fetchGallery(): Promise<{ images: PublicGalleryImage[]; videos: PublicGalleryVideo[] } | null> {
  try {
    const response = await request('/public/gallery', { method: 'GET' });
    if (!response.ok) return null;
    return (await response.json()) as { images: PublicGalleryImage[]; videos: PublicGalleryVideo[] };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Site details, FAQs, testimonials — API_SPEC §2.2, §2.7
// ---------------------------------------------------------------------------

export interface PublicSite {
  name: string;
  shortName: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  /** Digits with country code, for wa.me. */
  whatsapp: string | null;
  mapUrl: string | null;
  social: Array<{ platform: string; url: string }>;
}

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await request(path, { method: 'GET' });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export const fetchSite = () => getJson<PublicSite>('/public/site');

export const fetchFaqs = async () =>
  (await getJson<{ data: Array<{ id: string; question: string; answer: string }> }>('/public/faqs'))?.data ?? null;

export const fetchTestimonials = async () =>
  (await getJson<{ data: Array<{ id: string; authorName: string; text: string }> }>('/public/testimonials'))?.data ?? null;

export const fetchTestimonialConsent = () => getJson<{ version: string; text: string }>('/public/testimonials/consent');

export function submitTestimonial(body: { authorName: string; text: string; consentGiven: true }): Promise<FormResult> {
  return submitForm('/public/testimonials', body, 'testimonial');
}

// ---------------------------------------------------------------------------
// School-information pages — API_SPEC §2.8, ADR-030
// ---------------------------------------------------------------------------

export type SchoolPageKey = 'about' | 'academics-primary' | 'academics-secondary' | 'admissions';

/** Section key → sanitised HTML body; an empty string means not yet supplied. */
export type SchoolPageContent = Record<string, string>;

export async function fetchSchoolPage(page: SchoolPageKey): Promise<SchoolPageContent | null> {
  const result = await getJson<{ sections: Array<{ key: string; body: string }> }>(`/public/pages/${page}`);
  return result ? Object.fromEntries(result.sections.map((section) => [section.key, section.body])) : null;
}
