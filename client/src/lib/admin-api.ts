/**
 * Admin API client.
 *
 * Every call is same-origin through the Vite proxy / Vercel rewrite, so cookies
 * travel automatically — `credentials` is left at the default `same-origin`
 * rather than being loosened to `include`, which would be a step toward the
 * credentialed CORS the architecture deliberately avoids (ADR-015).
 *
 * Mutations need `X-CSRF-Token`; reads do not.
 */

export interface AdminSession {
  admin: { email: string };
  csrfToken: string;
  expiresAt: string;
  idleExpiresAt: string;
}

export interface ApplicationListItem {
  id: string;
  student: {
    surname: string;
    firstName: string;
    middleName: string | null;
    dateOfBirth: string | null;
  };
  placement: { section: string; classApplyingFor: string; academicSession: string };
  guardian: { phone: string };
  submittedAt: string | null;
  hasPhoto: boolean;
}

export interface ListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApplicationDetail {
  id: string;
  student: Record<string, string | null>;
  guardian: Record<string, string | null>;
  placement: Record<string, string>;
  signature: { typedName: string; signedAt: string };
  healthInformation: string | null;
  photo: { contentType: string; width: number; height: number } | null;
  revisions: Array<{
    at: string;
    changedFields: string[];
    before?: Record<string, string | null>;
    after?: Record<string, string | null>;
  }>;
  submittedAt: string;
  deletedAt: string | null;
}

export interface ListParams {
  q?: string;
  section?: string;
  class?: string;
  session?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string; fields?: Record<string, string> };

const BASE = '/api/v1';

async function readError(response: Response): Promise<{ message: string; fields?: Record<string, string> }> {
  try {
    const body = (await response.json()) as {
      error?: { message?: string; fields?: Record<string, string> };
    };
    return {
      message: body.error?.message ?? 'Something went wrong. Please try again.',
      fields: body.error?.fields,
    };
  } catch {
    return { message: 'Something went wrong. Please try again.' };
  }
}

export async function fetchSession(): Promise<AdminSession | null> {
  try {
    const response = await fetch(`${BASE}/auth/session`);
    if (!response.ok) return null;
    return (await response.json()) as AdminSession;
  } catch {
    return null;
  }
}

export async function signIn(
  email: string,
  password: string,
): Promise<ApiResult<AdminSession>> {
  let response: Response;
  try {
    response = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server. Check your connection.' };
  }

  if (response.ok) {
    return { ok: true, data: (await response.json()) as AdminSession };
  }

  const error = await readError(response);
  return { ok: false, status: response.status, message: error.message, fields: error.fields };
}

export async function signOut(csrfToken: string): Promise<void> {
  try {
    await fetch(`${BASE}/auth/logout`, {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
    });
  } catch {
    // A failed logout still means the UI should return to the sign-in screen;
    // the session expires on its own.
  }
}

export async function fetchApplications(params: ListParams): Promise<ApiResult<{ data: ApplicationListItem[]; meta: ListMeta }>> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }

  let response: Response;
  try {
    response = await fetch(`${BASE}/admin/applications?${query.toString()}`);
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }

  if (!response.ok) {
    const error = await readError(response);
    return { ok: false, status: response.status, message: error.message, fields: error.fields };
  }

  return { ok: true, data: (await response.json()) as { data: ApplicationListItem[]; meta: ListMeta } };
}

export async function fetchApplication(id: string): Promise<ApiResult<ApplicationDetail>> {
  let response: Response;
  try {
    response = await fetch(`${BASE}/admin/applications/${encodeURIComponent(id)}`);
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }

  if (!response.ok) {
    const error = await readError(response);
    return { ok: false, status: response.status, message: error.message };
  }

  return { ok: true, data: (await response.json()) as ApplicationDetail };
}

export interface TrashItem {
  id: string;
  student: { surname: string; firstName: string; middleName: string | null };
  placement: { section: string; classApplyingFor: string };
  submittedAt: string | null;
  deletedAt: string | null;
}

/**
 * Every mutation carries the CSRF token from the session. The server rejects a
 * mutation without one, so passing it is not optional bookkeeping.
 */
async function mutate(
  path: string,
  method: 'POST' | 'DELETE',
  csrfToken: string,
  body?: unknown,
): Promise<ApiResult<null>> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        'X-CSRF-Token': csrfToken,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }

  if (!response.ok) {
    const error = await readError(response);
    return { ok: false, status: response.status, message: error.message };
  }

  return { ok: true, data: null };
}

export function trashApplication(id: string, csrfToken: string): Promise<ApiResult<null>> {
  return mutate(`/admin/applications/${encodeURIComponent(id)}`, 'DELETE', csrfToken);
}

export function restoreApplication(id: string, csrfToken: string): Promise<ApiResult<null>> {
  return mutate(`/admin/applications/${encodeURIComponent(id)}/restore`, 'POST', csrfToken);
}

/**
 * Irreversible. `confirm` must equal the id — the server rejects anything else,
 * so a stray or replayed request cannot destroy the wrong record.
 */
export function deletePermanently(
  id: string,
  csrfToken: string,
): Promise<ApiResult<null>> {
  return mutate(
    `/admin/applications/${encodeURIComponent(id)}/permanent`,
    'DELETE',
    csrfToken,
    { confirm: id },
  );
}

export async function fetchTrash(page = 1): Promise<ApiResult<{ data: TrashItem[]; meta: ListMeta }>> {
  let response: Response;
  try {
    response = await fetch(`${BASE}/admin/trash?type=application&page=${page}`);
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }

  if (!response.ok) {
    const error = await readError(response);
    return { ok: false, status: response.status, message: error.message };
  }

  return { ok: true, data: (await response.json()) as { data: TrashItem[]; meta: ListMeta } };
}

/**
 * Saves an edit. The body carries only the fields that changed — the server
 * rejects immutable ones outright and writes a revision for whatever moved.
 */
export async function updateApplication(
  id: string,
  csrfToken: string,
  changes: Record<string, unknown>,
): Promise<ApiResult<ApplicationDetail>> {
  let response: Response;
  try {
    response = await fetch(`${BASE}/admin/applications/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify(changes),
    });
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }

  if (!response.ok) {
    const error = await readError(response);
    return { ok: false, status: response.status, message: error.message, fields: error.fields };
  }

  return { ok: true, data: (await response.json()) as ApplicationDetail };
}

/**
 * Downloads a PDF.
 *
 * Fetched rather than linked so an expired session surfaces as a message rather
 * than a browser tab full of JSON. The blob URL is revoked once the click has
 * been dispatched.
 */
export async function downloadPdf(path: string): Promise<ApiResult<null>> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`);
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }

  if (!response.ok) {
    const error = await readError(response);
    return { ok: false, status: response.status, message: error.message };
  }

  const disposition = response.headers.get('content-disposition') ?? '';
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] ?? 'application.pdf';

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  // Give the browser a moment to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);

  return { ok: true, data: null };
}

export function singlePdfPath(id: string): string {
  return `/admin/applications/${encodeURIComponent(id)}/pdf`;
}

export function bulkPdfPath(ids: string[]): string {
  return `/admin/applications/pdf?ids=${ids.map(encodeURIComponent).join(',')}`;
}

// ---------------------------------------------------------------------------
// Enquiry and visit-request inboxes — API_SPEC §4.4
// ---------------------------------------------------------------------------

export type InboxKind = 'enquiries' | 'visit-requests';
export type InboxStatus = 'new' | 'reviewed' | 'responded';

/** PRD wording for each status. There is no "confirmed": a visit request is not a booking. */
export const INBOX_STATUS_LABELS: Record<InboxStatus, string> = {
  new: 'New',
  reviewed: 'Reviewed',
  responded: 'Responded to',
};

export interface InboxListItem {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  section: string;
  status: InboxStatus;
  createdAt: string | null;
  archivedAt: string | null;
  /** Visit requests only. */
  preferredDate?: string | null;
  preferredTime?: string;
}

export interface InboxDetail extends InboxListItem {
  message: string | null;
  statusUpdatedAt: string | null;
  updatedAt: string | null;
}

export interface InboxListParams {
  q?: string;
  status?: InboxStatus | '';
  archived?: boolean;
  page?: number;
  pageSize?: number;
}

async function readJson<T>(response: Response): Promise<ApiResult<T>> {
  if (!response.ok) {
    const error = await readError(response);
    return { ok: false, status: response.status, message: error.message, fields: error.fields };
  }
  return { ok: true, data: (await response.json()) as T };
}

export async function fetchInbox(
  kind: InboxKind,
  params: InboxListParams,
): Promise<ApiResult<{ data: InboxListItem[]; meta: ListMeta }>> {
  const query = new URLSearchParams();
  if (params.q) query.set('q', params.q);
  if (params.status) query.set('status', params.status);
  if (params.archived) query.set('archived', 'true');
  if (params.page) query.set('page', String(params.page));
  if (params.pageSize) query.set('pageSize', String(params.pageSize));

  try {
    return await readJson(await fetch(`${BASE}/admin/${kind}?${query.toString()}`));
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }
}

export async function fetchInboxItem(kind: InboxKind, id: string): Promise<ApiResult<InboxDetail>> {
  try {
    return await readJson(await fetch(`${BASE}/admin/${kind}/${encodeURIComponent(id)}`));
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }
}

async function inboxMutation(
  kind: InboxKind,
  id: string,
  action: 'status' | 'archive' | 'unarchive',
  csrfToken: string,
  status?: InboxStatus,
): Promise<ApiResult<InboxDetail>> {
  const path = `${BASE}/admin/${kind}/${encodeURIComponent(id)}${action === 'status' ? '' : `/${action}`}`;
  try {
    const response = await fetch(path, {
      method: action === 'status' ? 'PATCH' : 'POST',
      headers: {
        'X-CSRF-Token': csrfToken,
        ...(action === 'status' ? { 'Content-Type': 'application/json' } : {}),
      },
      body: action === 'status' ? JSON.stringify({ status }) : undefined,
    });
    return await readJson(response);
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }
}

export function setInboxStatus(kind: InboxKind, id: string, status: InboxStatus, csrfToken: string) {
  return inboxMutation(kind, id, 'status', csrfToken, status);
}

export function archiveInboxItem(kind: InboxKind, id: string, csrfToken: string) {
  return inboxMutation(kind, id, 'archive', csrfToken);
}

export function unarchiveInboxItem(kind: InboxKind, id: string, csrfToken: string) {
  return inboxMutation(kind, id, 'unarchive', csrfToken);
}

/** Permanently deletes an archived enquiry or visit request — ADR-041. */
export function deleteInboxItem(kind: InboxKind, id: string, csrfToken: string) {
  return mutate(`/admin/${kind}/${encodeURIComponent(id)}/permanent`, 'DELETE', csrfToken, { confirm: id });
}

// ---------------------------------------------------------------------------
// Announcements, events and categories — API_SPEC §4.5, §4.9
// ---------------------------------------------------------------------------

export type AnnouncementKind = 'announcement' | 'event';

export interface CategoryItem {
  id: string;
  scope: 'announcement' | 'gallery';
  name: string;
  slug: string;
  order: number;
}

export interface AdminAnnouncement {
  id: string;
  kind: AnnouncementKind;
  title: string;
  category: { id: string; name: string; slug: string } | null;
  body: string;
  isUrgent: boolean;
  status: 'draft' | 'published';
  isExpired: boolean;
  isPublic: boolean;
  publishedAt: string | null;
  expiresAt: string | null;
  event: { startDate: string; endDate: string } | null;
  createdAt: string;
  updatedAt: string;
}

/** What the editor sends. `status` is never part of it: publishing is its own call. */
export interface AnnouncementInput {
  kind: AnnouncementKind;
  title: string;
  categoryId: string | null;
  body: string;
  isUrgent: boolean;
  expiresAt: string | null;
  event: { startDate: string; endDate: string } | null;
}

async function send<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  csrfToken?: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 204) return { ok: true, data: null as T };
    return await readJson<T>(response);
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }
}

export function fetchAnnouncements(params: { status?: string; kind?: string; page?: number }) {
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.kind) query.set('kind', params.kind);
  if (params.page) query.set('page', String(params.page));
  return send<{ data: AdminAnnouncement[]; meta: ListMeta }>(`/admin/announcements?${query.toString()}`, 'GET');
}

export const fetchAnnouncement = (id: string) =>
  send<AdminAnnouncement>(`/admin/announcements/${encodeURIComponent(id)}`, 'GET');

export const createAnnouncement = (input: AnnouncementInput, csrfToken: string) =>
  send<AdminAnnouncement>('/admin/announcements', 'POST', csrfToken, input);

export const updateAnnouncement = (id: string, input: Partial<AnnouncementInput>, csrfToken: string) =>
  send<AdminAnnouncement>(`/admin/announcements/${encodeURIComponent(id)}`, 'PATCH', csrfToken, input);

export const publishAnnouncement = (id: string, csrfToken: string) =>
  send<AdminAnnouncement>(`/admin/announcements/${encodeURIComponent(id)}/publish`, 'POST', csrfToken);

export const unpublishAnnouncement = (id: string, csrfToken: string) =>
  send<AdminAnnouncement>(`/admin/announcements/${encodeURIComponent(id)}/unpublish`, 'POST', csrfToken);

export const deleteAnnouncement = (id: string, csrfToken: string) =>
  send<null>(`/admin/announcements/${encodeURIComponent(id)}`, 'DELETE', csrfToken);

export type CategoryScope = 'announcement' | 'gallery';

export const fetchCategories = (scope: CategoryScope = 'announcement') =>
  send<{ data: CategoryItem[] }>(`/admin/categories?scope=${scope}`, 'GET');

export const createCategory = (name: string, csrfToken: string, scope: CategoryScope = 'announcement') =>
  send<CategoryItem>('/admin/categories', 'POST', csrfToken, { scope, name });

export const renameCategory = (id: string, name: string, csrfToken: string) =>
  send<CategoryItem>(`/admin/categories/${encodeURIComponent(id)}`, 'PATCH', csrfToken, { name });

export const deleteCategory = (id: string, csrfToken: string) =>
  send<null>(`/admin/categories/${encodeURIComponent(id)}`, 'DELETE', csrfToken);

// ---------------------------------------------------------------------------
// Gallery — API_SPEC §4.6, ADR-037
// ---------------------------------------------------------------------------

export interface AdminGalleryImage {
  id: string;
  /** Authenticated preview of the staged original. Same-origin, session cookie. */
  previewUrl: string;
  publicUrl: string | null;
  width: number;
  height: number;
  bytes: number;
  altText: string;
  caption: string | null;
  category: { id: string; name: string; slug: string } | null;
  order: number;
  isPublic: boolean;
  publishedAt: string | null;
  permissionConfirmedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
}

export interface AdminGalleryVideo {
  id: string;
  youtubeId: string;
  title: string;
  order: number;
  isPublic: boolean;
  publishedAt: string | null;
}

export const fetchGalleryImages = (trashed = false) =>
  send<{ data: AdminGalleryImage[] }>(`/admin/gallery${trashed ? '?trashed=true' : ''}`, 'GET');

/** Multipart upload; the browser sets the boundary, so no Content-Type here. */
export async function uploadGalleryImage(
  file: File,
  fields: { altText: string; caption: string; categoryId: string },
  csrfToken: string,
): Promise<ApiResult<AdminGalleryImage>> {
  const form = new FormData();
  form.append('altText', fields.altText);
  if (fields.caption) form.append('caption', fields.caption);
  if (fields.categoryId) form.append('categoryId', fields.categoryId);
  form.append('image', file);
  try {
    const response = await fetch(`${BASE}/admin/gallery`, { method: 'POST', headers: { 'X-CSRF-Token': csrfToken }, body: form });
    return await readJson<AdminGalleryImage>(response);
  } catch {
    return { ok: false, status: 0, message: 'Could not reach the server.' };
  }
}

const galleryPath = (id: string, suffix = '') => `/admin/gallery/${encodeURIComponent(id)}${suffix}`;

export const updateGalleryImage = (id: string, input: { altText?: string; caption?: string; categoryId?: string }, csrf: string) =>
  send<AdminGalleryImage>(galleryPath(id), 'PATCH', csrf, input);

/** `permissionConfirmed` must be true: the server refuses to publish without it. */
export const publishGalleryImage = (id: string, csrf: string) =>
  send<AdminGalleryImage>(galleryPath(id, '/publish'), 'POST', csrf, { permissionConfirmed: true });

export const unpublishGalleryImage = (id: string, csrf: string) =>
  send<AdminGalleryImage>(galleryPath(id, '/unpublish'), 'POST', csrf);

export const trashGalleryImage = (id: string, csrf: string) => send<AdminGalleryImage>(galleryPath(id), 'DELETE', csrf);

export const restoreGalleryImage = (id: string, csrf: string) =>
  send<AdminGalleryImage>(galleryPath(id, '/restore'), 'POST', csrf);

export const deleteGalleryImagePermanently = (id: string, csrf: string) =>
  send<null>(galleryPath(id, '/permanent'), 'DELETE', csrf, { confirm: id });

export const reorderGallery = (ids: string[], csrf: string) =>
  send<{ data: AdminGalleryImage[] }>('/admin/gallery/reorder', 'POST', csrf, { ids });

export const fetchGalleryVideos = () => send<{ data: AdminGalleryVideo[] }>('/admin/gallery/videos', 'GET');

export const addGalleryVideo = (url: string, title: string, csrf: string) =>
  send<AdminGalleryVideo>('/admin/gallery/videos', 'POST', csrf, { url, title });

export const updateGalleryVideo = (id: string, input: { title?: string; isPublic?: boolean; order?: number }, csrf: string) =>
  send<AdminGalleryVideo>(`/admin/gallery/videos/${encodeURIComponent(id)}`, 'PATCH', csrf, input);

export const deleteGalleryVideo = (id: string, csrf: string) =>
  send<null>(`/admin/gallery/videos/${encodeURIComponent(id)}`, 'DELETE', csrf);

// ---------------------------------------------------------------------------
// FAQs, testimonials, settings — API_SPEC §4.7, §4.8, §4.10
// ---------------------------------------------------------------------------

export interface AdminFaq {
  id: string;
  question: string;
  answer: string;
  order: number;
  isPublished: boolean;
}

export const fetchAdminFaqs = () => send<{ data: AdminFaq[] }>('/admin/faqs', 'GET');
export const createFaq = (question: string, answer: string, csrf: string) => send<AdminFaq>('/admin/faqs', 'POST', csrf, { question, answer });
export const updateFaq = (id: string, input: { question?: string; answer?: string }, csrf: string) =>
  send<AdminFaq>(`/admin/faqs/${encodeURIComponent(id)}`, 'PATCH', csrf, input);
export const setFaqPublished = (id: string, published: boolean, csrf: string) =>
  send<AdminFaq>(`/admin/faqs/${encodeURIComponent(id)}/${published ? 'publish' : 'unpublish'}`, 'POST', csrf);
export const reorderFaqs = (ids: string[], csrf: string) => send<{ data: AdminFaq[] }>('/admin/faqs/reorder', 'POST', csrf, { ids });
export const deleteFaq = (id: string, csrf: string) => send<null>(`/admin/faqs/${encodeURIComponent(id)}`, 'DELETE', csrf);

export type TestimonialStatus = 'pending' | 'approved' | 'rejected';

export interface AdminTestimonial {
  id: string;
  authorName: string;
  text: string;
  source: 'public' | 'admin';
  consentAt: string | null;
  consentVersion: string;
  status: TestimonialStatus;
  isPublic: boolean;
  publishedAt: string | null;
  adminNotes: string | null;
  createdAt: string;
}

export const fetchAdminTestimonials = (status?: TestimonialStatus | '') =>
  send<{ data: AdminTestimonial[] }>(`/admin/testimonials${status ? `?status=${status}` : ''}`, 'GET');
export const createAdminTestimonial = (input: { authorName: string; text: string; adminNotes?: string }, csrf: string) =>
  send<AdminTestimonial>('/admin/testimonials', 'POST', csrf, { ...input, permissionConfirmed: true });
export const updateTestimonial = (id: string, input: { authorName?: string; text?: string; adminNotes?: string | null }, csrf: string) =>
  send<AdminTestimonial>(`/admin/testimonials/${encodeURIComponent(id)}`, 'PATCH', csrf, input);
export const testimonialAction = (id: string, action: 'approve' | 'reject' | 'publish' | 'unpublish', csrf: string) =>
  send<AdminTestimonial>(`/admin/testimonials/${encodeURIComponent(id)}/${action}`, 'POST', csrf);
export const deleteTestimonial = (id: string, csrf: string) => send<null>(`/admin/testimonials/${encodeURIComponent(id)}`, 'DELETE', csrf);

export interface AdminSettings {
  school: {
    name: string;
    shortName: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    whatsapp: string | null;
    mapUrl: string | null;
  };
  social: Array<{ platform: string; url: string }>;
  placement: { academicSessions: string[]; currentSession: string };
  updatedAt: string | null;
}

export const fetchAdminSettings = () => send<AdminSettings>('/admin/settings', 'GET');
export const updateSettings = (input: Partial<Omit<AdminSettings, 'updatedAt'>>, csrf: string) =>
  send<AdminSettings>('/admin/settings', 'PATCH', csrf, input);

// ---------------------------------------------------------------------------
// School-information pages — API_SPEC §4.11
// ---------------------------------------------------------------------------

export interface AdminSchoolPage {
  page: string;
  sections: Array<{ key: string; body: string; updatedAt: string | null }>;
  updatedAt: string | null;
}

export const fetchAdminSchoolPage = (page: string) => send<AdminSchoolPage>(`/admin/pages/${encodeURIComponent(page)}`, 'GET');
export const updateSchoolPage = (page: string, sections: Array<{ key: string; body: string }>, csrf: string) =>
  send<AdminSchoolPage>(`/admin/pages/${encodeURIComponent(page)}`, 'PATCH', csrf, { sections });

// ---------------------------------------------------------------------------
// Dashboard — API_SPEC §4.1
// ---------------------------------------------------------------------------

export interface DashboardSummary {
  applications: { total: number; thisMonth: number };
  enquiries: { new: number };
  visitRequests: { needsFollowUp: number };
  recentAnnouncements: Array<{ id: string; title: string; publishedAt: string | null }>;
  upcomingEvents: Array<{ id: string; title: string; startDate: string | null; endDate: string | null }>;
}

export const fetchDashboard = () => send<DashboardSummary>('/admin/dashboard', 'GET');
