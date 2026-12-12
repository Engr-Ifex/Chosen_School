import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmPanel } from '../../components/a11y/RouteAnnouncer';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { useAdminSession } from '../../components/admin/SessionGate';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  addGalleryVideo,
  deleteGalleryImagePermanently,
  deleteGalleryVideo,
  fetchCategories,
  fetchGalleryImages,
  fetchGalleryVideos,
  publishGalleryImage,
  reorderGallery,
  restoreGalleryImage,
  trashGalleryImage,
  unpublishGalleryImage,
  updateGalleryImage,
  updateGalleryVideo,
  uploadGalleryImage,
  type AdminGalleryImage,
  type AdminGalleryVideo,
  type ApiResult,
  type CategoryItem,
} from '../../lib/admin-api';
import { formatInstant } from '../../lib/dates';

/**
 * Gallery management — FR-030, FR-031, DESIGN.md §6.8, ADR-037.
 *
 * - New uploads are **not public**. They are previewed through an
 *   authenticated route, never a public link.
 * - **Publish asks for the permission confirmation** every time (S17 "Risks":
 *   "the approval step and the permission record are the control"). The server
 *   refuses to publish without it.
 * - Trash first; permanent delete only from the Trash, with a second click
 *   that names what is lost. There are no backups (ADR-036).
 * - Videos: paste a YouTube link; only the video id is kept. New videos start
 *   hidden, like photos.
 */

type Notice = { tone: 'success' | 'danger'; text: string } | null;

function UploadForm({ categories, csrf, onUploaded }: { categories: CategoryItem[]; csrf: string; onUploaded: (notice: Notice) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (!file) found.image = 'Choose a photo';
    if (!altText.trim()) found.altText = 'Describe the photo for people who cannot see it';
    setErrors(found);
    if (Object.keys(found).length > 0 || !file) return;

    setBusy(true);
    const result = await uploadGalleryImage(file, { altText: altText.trim(), caption: caption.trim(), categoryId }, csrf);
    setBusy(false);
    if (!result.ok) {
      setErrors(result.fields ?? {});
      onUploaded({ tone: 'danger', text: result.message });
      return;
    }
    setFile(null);
    setAltText('');
    setCaption('');
    if (fileRef.current) fileRef.current.value = '';
    onUploaded({ tone: 'success', text: 'Uploaded. It is not public until you publish it.' });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-6 rounded-[var(--radius-card)] border border-line bg-surface p-4">
      <h2 className="text-lg font-semibold text-brand-dark">Upload a photo</h2>
      <p className="mt-1 text-sm text-muted">JPEG, PNG or WebP, up to 5 MB. Location and camera details are removed automatically.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="gallery-file" className="text-sm font-medium text-ink">
            Photo (required)
          </label>
          <input
            ref={fileRef}
            id="gallery-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-invalid={errors.image ? true : undefined}
            aria-describedby={errors.image ? 'gallery-file-error' : undefined}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="text-sm"
          />
          {errors.image && (
            <p id="gallery-file-error" className="text-sm font-medium text-danger">
              {errors.image}
            </p>
          )}
        </div>
        <Select
          id="gallery-category"
          label="Category (optional)"
          placeholder="No category"
          options={categories.map((category) => ({ value: category.id, label: category.name }))}
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        />
        <Field
          id="gallery-alt"
          label="Description for screen readers (required)"
          hint="What the photo shows, e.g. “Pupils planting trees in the school garden”."
          maxLength={200}
          value={altText}
          error={errors.altText}
          onChange={(event) => setAltText(event.target.value)}
        />
        <Field id="gallery-caption" label="Caption (optional)" maxLength={200} value={caption} onChange={(event) => setCaption(event.target.value)} />
      </div>
      <div className="mt-4">
        <Button type="submit" disabled={busy}>
          {busy ? 'Uploading…' : 'Upload'}
        </Button>
      </div>
    </form>
  );
}

function ImageCard({
  image,
  index,
  count,
  trashed,
  csrf,
  categories,
  run,
  move,
}: {
  image: AdminGalleryImage;
  index: number;
  count: number;
  trashed: boolean;
  csrf: string;
  categories: CategoryItem[];
  run: (action: () => Promise<ApiResult<unknown>>, done: string) => Promise<boolean>;
  move: (from: number, to: number) => void;
}) {
  const [confirming, setConfirming] = useState<'publish' | 'delete' | null>(null);
  const [permission, setPermission] = useState(false);
  const [editing, setEditing] = useState(false);
  const [altText, setAltText] = useState(image.altText);
  const [caption, setCaption] = useState(image.caption ?? '');
  const [categoryId, setCategoryId] = useState(image.category?.id ?? '');
  const label = image.caption || image.altText;

  return (
    <li className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
      <img src={image.previewUrl} alt={image.altText} width={image.width} height={image.height} loading="lazy" className="aspect-[4/3] h-auto w-full bg-brand-soft object-cover" />
      <div className="p-3">
        <div className="flex flex-wrap gap-2">
          {trashed ? (
            <StatusBadge tone="neutral">In Trash</StatusBadge>
          ) : image.isPublic ? (
            <StatusBadge tone="success">Published</StatusBadge>
          ) : (
            <StatusBadge tone="neutral">Not public</StatusBadge>
          )}
          {image.category && <StatusBadge tone="info">{image.category.name}</StatusBadge>}
        </div>

        {editing ? (
          <form
            className="mt-3 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => updateGalleryImage(image.id, { altText: altText.trim(), caption: caption.trim(), categoryId }, csrf), 'Saved.').then((ok) => ok && setEditing(false));
            }}
          >
            <Field id={`alt-${image.id}`} label="Description (required)" maxLength={200} value={altText} onChange={(event) => setAltText(event.target.value)} />
            <Field id={`caption-${image.id}`} label="Caption" maxLength={200} value={caption} onChange={(event) => setCaption(event.target.value)} />
            <Select
              id={`cat-${image.id}`}
              label="Category"
              placeholder="No category"
              options={categories.map((category) => ({ value: category.id, label: category.name }))}
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={!altText.trim()}>
                Save
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="mt-2 text-sm font-medium text-ink">{label}</p>
            {image.caption && <p className="text-xs text-muted">Description: {image.altText}</p>}
            {image.isPublic && image.permissionConfirmedAt && (
              <p className="mt-1 text-xs text-muted">Permission confirmed {formatInstant(image.permissionConfirmedAt)}</p>
            )}
          </>
        )}

        {!editing && confirming === null && (
          <div className="mt-3 flex flex-wrap gap-2">
            {trashed ? (
              <>
                <Button size="sm" variant="secondary" onClick={() => void run(() => restoreGalleryImage(image.id, csrf), 'Restored. It is not public.')}>
                  Restore
                </Button>
                <Button data-confirm-trigger="delete" size="sm" variant="secondary" onClick={() => setConfirming('delete')}>
                  Delete permanently
                </Button>
              </>
            ) : (
              <>
                {image.isPublic ? (
                  <Button size="sm" variant="secondary" onClick={() => void run(() => unpublishGalleryImage(image.id, csrf), 'Removed from the public gallery.')}>
                    Unpublish
                  </Button>
                ) : (
                  <Button data-confirm-trigger="publish" size="sm" onClick={() => setConfirming('publish')}>
                    Publish
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                  Edit<span className="sr-only"> {label}</span>
                </Button>
                <Button size="sm" variant="ghost" aria-label={`Move ${label} earlier`} disabled={index === 0} onClick={() => move(index, index - 1)}>
                  ↑
                </Button>
                <Button size="sm" variant="ghost" aria-label={`Move ${label} later`} disabled={index === count - 1} onClick={() => move(index, index + 1)}>
                  ↓
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void run(() => trashGalleryImage(image.id, csrf), 'Moved to the Trash.')}>
                  Trash
                </Button>
              </>
            )}
          </div>
        )}

        {confirming === 'publish' && (
          <ConfirmPanel label="Confirm publishing" trigger="publish" className="mt-3 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft p-3">
            <label className="flex items-start gap-2 text-sm text-ink">
              <input type="checkbox" className="mt-0.5" checked={permission} onChange={(event) => setPermission(event.target.checked)} />
              <span>The school has permission to publish this photo, including from the parents of any child who can be identified in it.</span>
            </label>
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                disabled={!permission}
                onClick={() => void run(() => publishGalleryImage(image.id, csrf), 'Published. It is now on the public gallery.').then(() => setConfirming(null))}
              >
                Publish now
              </Button>
              <Button data-autofocus size="sm" variant="ghost" onClick={() => { setConfirming(null); setPermission(false); }}>
                Cancel
              </Button>
            </div>
          </ConfirmPanel>
        )}

        {confirming === 'delete' && (
          <ConfirmPanel label="Confirm permanent delete" trigger="delete" className="mt-3 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft p-3">
            <p className="text-sm text-ink">Delete this photo and its file for good? There are no backups, so it cannot be recovered.</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="danger" onClick={() => void run(() => deleteGalleryImagePermanently(image.id, csrf), 'Deleted permanently.')}>
                Delete permanently
              </Button>
              <Button data-autofocus size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                Cancel
              </Button>
            </div>
          </ConfirmPanel>
        )}
      </div>
    </li>
  );
}

function Videos({ csrf, run }: { csrf: string; run: (action: () => Promise<ApiResult<unknown>>, done: string) => Promise<boolean> }) {
  const [videos, setVideos] = useState<AdminGalleryVideo[]>([]);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');

  const load = useCallback(async () => {
    const result = await fetchGalleryVideos();
    if (result.ok) setVideos(result.data.data);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(action: () => Promise<ApiResult<unknown>>, done: string) {
    const ok = await run(action, done);
    await load();
    return ok;
  }

  return (
    <section aria-labelledby="videos-heading" className="mt-10">
      <h2 id="videos-heading" className="text-xl font-semibold text-brand-dark">
        Videos
      </h2>
      <p className="mt-1 text-sm text-muted">YouTube links only. Videos are never uploaded to this site.</p>
      <form
        className="mt-4 grid gap-3 md:grid-cols-[2fr_2fr_auto] md:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          void act(() => addGalleryVideo(url.trim(), title.trim(), csrf), 'Video added. It is not public until you show it.').then((ok) => {
            if (ok) {
              setUrl('');
              setTitle('');
            }
          });
        }}
      >
        <Field id="video-url" label="YouTube link" placeholder="https://www.youtube.com/watch?v=…" value={url} onChange={(event) => setUrl(event.target.value)} />
        <Field id="video-title" label="Title" maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} />
        <Button type="submit" disabled={!url.trim() || !title.trim()}>
          Add video
        </Button>
      </form>
      <ul className="mt-4 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface">
        {videos.length === 0 && <li className="p-4 text-muted">No videos yet.</li>}
        {videos.map((video) => (
          <li key={video.id} className="flex flex-wrap items-center gap-2 p-3">
            <span className="flex-1 text-base text-ink">{video.title}</span>
            <StatusBadge tone={video.isPublic ? 'success' : 'neutral'}>{video.isPublic ? 'Shown' : 'Hidden'}</StatusBadge>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void act(() => updateGalleryVideo(video.id, { isPublic: !video.isPublic }, csrf), video.isPublic ? 'Video hidden.' : 'Video shown on the gallery.')}
            >
              {video.isPublic ? 'Hide' : 'Show'}
              <span className="sr-only"> {video.title}</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void act(() => deleteGalleryVideo(video.id, csrf), 'Video removed.')}>
              Remove<span className="sr-only"> {video.title}</span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AdminGallery() {
  const session = useAdminSession();
  const [images, setImages] = useState<AdminGalleryImage[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [trashed, setTrashed] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(async () => {
    const result = await fetchGalleryImages(trashed);
    if (result.ok) setImages(result.data.data);
    else setNotice({ tone: 'danger', text: result.message });
  }, [trashed]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void fetchCategories('gallery').then((result) => {
      if (result.ok) setCategories(result.data.data);
    });
  }, []);

  async function run(action: () => Promise<ApiResult<unknown>>, done: string): Promise<boolean> {
    setNotice(null);
    const result = await action();
    if (result.ok) setNotice({ tone: 'success', text: done });
    else setNotice({ tone: 'danger', text: result.message });
    await load();
    return result.ok;
  }

  function move(from: number, to: number) {
    if (!session) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    setImages(next);
    void run(() => reorderGallery(next.map((image) => image.id), session.csrfToken), 'Order saved.');
  }

  return (
    <AdminLayout>
      <div className="py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-brand-dark">Gallery{trashed && <span className="ml-2 text-base font-normal text-muted">— Trash</span>}</h1>
            <p className="mt-1 text-sm text-muted">Photos stay private until you publish them.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/gallery/categories" className="rounded-[var(--radius-control)] border border-line px-4 py-2 text-sm font-medium text-brand-dark hover:bg-brand-soft">
              Categories
            </Link>
            <Button variant={trashed ? 'primary' : 'secondary'} size="sm" aria-pressed={trashed} onClick={() => setTrashed(!trashed)}>
              {trashed ? 'Back to photos' : 'Trash'}
            </Button>
          </div>
        </div>

        <div aria-live="polite">
          {notice && (
            <p role={notice.tone === 'danger' ? 'alert' : 'status'} className={'mt-4 text-sm font-medium ' + (notice.tone === 'danger' ? 'text-danger' : 'text-success')}>
              {notice.text}
            </p>
          )}
        </div>

        {session && !trashed && (
          <UploadForm
            categories={categories}
            csrf={session.csrfToken}
            onUploaded={(next) => {
              setNotice(next);
              void load();
            }}
          />
        )}

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.length === 0 && <li className="text-muted">{trashed ? 'The Trash is empty.' : 'No photos yet.'}</li>}
          {session &&
            images.map((image, index) => (
              <ImageCard
                key={image.id}
                image={image}
                index={index}
                count={images.length}
                trashed={trashed}
                csrf={session.csrfToken}
                categories={categories}
                run={run}
                move={move}
              />
            ))}
        </ul>

        {session && !trashed && <Videos csrf={session.csrfToken} run={run} />}
      </div>
    </AdminLayout>
  );
}
