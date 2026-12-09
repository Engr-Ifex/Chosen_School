/**
 * Gallery — FR-030, FR-031, API_SPEC §2.5 and §4.6, ADR-037.
 *
 * The publication control, stated as the order of operations:
 *  - **Upload** → validated, re-encoded, stored in the private bucket under
 *    `gallery-staging/`. `isPublic = false`, no public object exists.
 *  - **Publish** → requires the permission confirmation; copies the staged
 *    object into the public bucket under a fresh key, then records it. If the
 *    record update loses a race, the public copy just made is deleted again.
 *  - **Unpublish** → deletes the public object **first**, then updates the
 *    record. If the delete fails, the request fails and the record still says
 *    published, so a public copy is never left behind under a record that
 *    claims there is none.
 *  - **Trash** → unpublishes first. **Permanent delete** (Trash only) → public
 *    object, staged object, document, audit entry: the DATA_MODEL §4.6 order.
 */

import { randomUUID } from 'node:crypto';
import { AppError } from '../errors.js';
import { getPublicStorage, getStorage, publicUrlFor } from '../lib/storage/index.js';
import { createLogger } from '../logger.js';
import { AuditLog, type AuditAction } from '../models/auditlog.js';
import { GalleryItem, PUBLIC_GALLERY_FILTER, type GalleryItemShape } from '../models/galleryitem.js';
import { GalleryVideo, parseYouTubeId } from '../models/galleryvideo.js';
import { assertCategory, categoryLookup, findCategoryBySlug } from './categories.js';
import { processPhoto } from './uploads.js';

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const logger = createLogger('warn');
const FIELDS =
  'stagingKey publicKey width height bytes altText caption categoryId order isPublic publishedAt permissionConfirmedAt deletedAt createdAt';

type Doc = Pick<
  GalleryItemShape,
  'stagingKey' | 'publicKey' | 'width' | 'height' | 'bytes' | 'altText' | 'caption' | 'order' | 'isPublic' | 'publishedAt' | 'permissionConfirmedAt' | 'deletedAt' | 'createdAt'
> & { _id: unknown; categoryId?: unknown };

type CategoryRef = { id: string; name: string; slug: string } | null;

function assertId(id: string): void {
  if (!OBJECT_ID.test(id)) {
    throw new AppError('VALIDATION_ERROR', 'That identifier is not valid.', { id: 'must be a 24-character identifier' });
  }
}

const notFound = () => new AppError('NOT_FOUND', 'That photo could not be found.');

async function audit(action: AuditAction, actorId: string, targetId: string, meta: Record<string, string | boolean> | null) {
  try {
    await AuditLog.create({ at: new Date(), actorId, action, targetType: 'galleryitem', targetId, meta });
  } catch {
    // An audit write must never undo the action it describes.
  }
}

/** Admin shape. The preview is the staged original, through an authenticated route. */
function toAdmin(doc: Doc, category: CategoryRef) {
  const id = String(doc._id);
  return {
    id,
    previewUrl: `/api/v1/admin/gallery/${id}/image`,
    publicUrl: doc.isPublic && doc.publicKey ? publicUrlFor(doc.publicKey) : null,
    width: doc.width,
    height: doc.height,
    bytes: doc.bytes,
    altText: doc.altText,
    caption: doc.caption ?? null,
    category,
    order: doc.order,
    isPublic: doc.isPublic,
    publishedAt: doc.publishedAt ?? null,
    permissionConfirmedAt: doc.permissionConfirmedAt ?? null,
    deletedAt: doc.deletedAt ?? null,
    createdAt: doc.createdAt,
  };
}

/** Public shape — API_SPEC §2.5. No keys, no admin dates. */
function toPublic(doc: Doc, category: CategoryRef) {
  return {
    id: String(doc._id),
    url: publicUrlFor(doc.publicKey!),
    width: doc.width,
    height: doc.height,
    altText: doc.altText,
    caption: doc.caption ?? null,
    category,
  };
}

async function shaped<T>(docs: Doc[], shape: (doc: Doc, category: CategoryRef) => T): Promise<T[]> {
  const lookup = await categoryLookup(docs.map((doc) => doc.categoryId));
  return docs.map((doc) => shape(doc, doc.categoryId ? (lookup.get(String(doc.categoryId)) ?? null) : null));
}

async function loadAdmin(id: string) {
  const doc = await GalleryItem.findById(id).select(FIELDS).lean();
  if (!doc) throw notFound();
  const [one] = await shaped([doc as unknown as Doc], toAdmin);
  return one!;
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

export async function uploadImage(
  buffer: Buffer,
  fields: { altText: string; caption?: string | null; categoryId?: string | null },
) {
  if (fields.categoryId) await assertCategory(fields.categoryId, 'gallery');
  const processed = await processPhoto(buffer);
  const stagingKey = `gallery-staging/${randomUUID()}.webp`;

  await getStorage().put(stagingKey, processed.data, processed.contentType);

  try {
    const last = await GalleryItem.findOne({ deletedAt: null }).sort({ order: -1 }).select('order').lean();
    const doc = await GalleryItem.create({
      stagingKey,
      publicKey: null,
      contentType: processed.contentType,
      width: processed.width,
      height: processed.height,
      bytes: processed.bytes,
      altText: fields.altText,
      caption: fields.caption ?? null,
      categoryId: fields.categoryId ?? null,
      order: (last?.order ?? -1) + 1,
      isPublic: false,
    });
    return loadAdmin(String(doc._id));
  } catch (error) {
    // No record, so no orphan: remove the object we just stored.
    await getStorage().remove(stagingKey).catch(() => undefined);
    throw error;
  }
}

export async function listAdminImages(trashed: boolean) {
  const docs = await GalleryItem.find({ deletedAt: trashed ? { $ne: null } : null })
    .select(FIELDS)
    .sort(trashed ? { deletedAt: -1, _id: 1 } : { order: 1, _id: 1 })
    .lean();
  return shaped(docs as unknown as Doc[], toAdmin);
}

/** The staged original, for the admin preview route only. */
export async function readStagedImage(id: string) {
  assertId(id);
  const doc = await GalleryItem.findById(id).select('stagingKey').lean();
  if (!doc) throw notFound();
  const object = await getStorage().get(doc.stagingKey);
  if (!object) throw notFound();
  return object;
}

export async function updateImage(id: string, input: { altText?: string; caption?: string | null; categoryId?: string | null }) {
  assertId(id);
  if (input.categoryId) await assertCategory(input.categoryId, 'gallery');
  const set: Record<string, unknown> = {};
  if (input.altText !== undefined) set.altText = input.altText;
  if (input.caption !== undefined) set.caption = input.caption;
  if (input.categoryId !== undefined) set.categoryId = input.categoryId;
  const result = await GalleryItem.updateOne({ _id: id }, { $set: set }, { runValidators: true });
  if (result.matchedCount === 0) throw notFound();
  return loadAdmin(id);
}

export async function publishImage(id: string, actorId: string) {
  assertId(id);
  const doc = await GalleryItem.findById(id).select('stagingKey isPublic deletedAt').lean();
  if (!doc) throw notFound();
  if (doc.deletedAt) throw new AppError('CONFLICT', 'Restore this photo from the Trash before publishing it.');
  if (doc.isPublic) throw new AppError('CONFLICT', 'This photo is already published.');

  const staged = await getStorage().get(doc.stagingKey);
  if (!staged) throw new AppError('CONFLICT', 'The original file for this photo is missing. Upload it again.');

  const publicKey = `gallery/${randomUUID()}.webp`;
  await getPublicStorage().put(publicKey, staged.data, 'image/webp');

  const now = new Date();
  const updated = await GalleryItem.findOneAndUpdate(
    { _id: id, isPublic: false, deletedAt: null },
    { $set: { isPublic: true, publicKey, publishedAt: now, permissionConfirmedAt: now } },
    { new: true },
  )
    .select('_id')
    .lean();

  if (!updated) {
    // Someone else changed it first. Do not leave our copy public.
    await getPublicStorage().remove(publicKey).catch(() => undefined);
    throw new AppError('CONFLICT', 'This photo changed while you were publishing it. Reload and try again.');
  }

  await audit('gallery.image_published', actorId, id, { permissionConfirmed: true });
  return loadAdmin(id);
}

/** Deletes the public copy first; see the file header for why that order. */
async function unpublishInternal(id: string): Promise<boolean> {
  const doc = await GalleryItem.findById(id).select('publicKey isPublic').lean();
  if (!doc) throw notFound();
  if (!doc.isPublic) return false;

  if (doc.publicKey) await getPublicStorage().remove(doc.publicKey);
  await GalleryItem.updateOne({ _id: id }, { $set: { isPublic: false, publicKey: null } });
  return true;
}

export async function unpublishImage(id: string, actorId: string) {
  assertId(id);
  const changed = await unpublishInternal(id);
  if (!changed) throw new AppError('CONFLICT', 'This photo is not published.');
  await audit('gallery.image_unpublished', actorId, id, null);
  return loadAdmin(id);
}

export async function reorderImages(ids: string[]) {
  const count = await GalleryItem.countDocuments({ _id: { $in: ids }, deletedAt: null });
  if (count !== ids.length) {
    throw new AppError('VALIDATION_ERROR', 'Some photos in that order no longer exist. Reload and try again.', { ids: 'unknown or trashed photo' });
  }
  await GalleryItem.bulkWrite(ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: index } } } })));
  return listAdminImages(false);
}

export async function trashImage(id: string, actorId: string) {
  assertId(id);
  const wasPublic = await unpublishInternal(id);
  if (wasPublic) await audit('gallery.image_unpublished', actorId, id, { reason: 'trashed' });
  const result = await GalleryItem.updateOne({ _id: id, deletedAt: null }, { $set: { deletedAt: new Date() } });
  if (result.matchedCount === 0) throw new AppError('CONFLICT', 'This photo is already in the Trash.');
  return loadAdmin(id);
}

export async function restoreImage(id: string) {
  assertId(id);
  // Restored photos stay unpublished: publishing again needs a fresh confirmation.
  const result = await GalleryItem.updateOne({ _id: id, deletedAt: { $ne: null } }, { $set: { deletedAt: null } });
  if (result.matchedCount === 0) {
    if (!(await GalleryItem.exists({ _id: id }))) throw notFound();
    throw new AppError('CONFLICT', 'This photo is not in the Trash.');
  }
  return loadAdmin(id);
}

/**
 * Permanent delete, from the Trash only, with the id typed back as `confirm`.
 * Order: public object, staged object, document, audit (DATA_MODEL §4.6). If
 * an object delete fails, nothing further happens and the record remains, so
 * no file is ever orphaned.
 */
export async function deleteImagePermanently(id: string, confirm: string, actorId: string): Promise<void> {
  assertId(id);
  if (confirm !== id) {
    throw new AppError('VALIDATION_ERROR', 'The confirmation did not match this photo.', { confirm: 'must equal the photo id' });
  }
  const doc = await GalleryItem.findById(id).select('stagingKey publicKey deletedAt').lean();
  if (!doc) throw notFound();
  if (!doc.deletedAt) throw new AppError('CONFLICT', 'Move this photo to the Trash before deleting it permanently.');

  if (doc.publicKey) await getPublicStorage().remove(doc.publicKey);
  await getStorage().remove(doc.stagingKey);
  await GalleryItem.deleteOne({ _id: id });

  try {
    await AuditLog.create({
      at: new Date(),
      actorId,
      action: 'gallery.image_deleted',
      targetType: 'galleryitem',
      targetId: id,
      meta: { hadPublicCopy: Boolean(doc.publicKey) },
    });
  } catch (error) {
    logger.error('audit_write_failed', { action: 'gallery.image_deleted', error: error instanceof Error ? error.message : 'unknown' });
  }
}

// ---------------------------------------------------------------------------
// Videos
// ---------------------------------------------------------------------------

type VideoDoc = { _id: unknown; youtubeId: string; title: string; order: number; isPublic: boolean; publishedAt?: Date | null };

const toVideo = (doc: VideoDoc) => ({
  id: String(doc._id),
  youtubeId: doc.youtubeId,
  title: doc.title,
  order: doc.order,
  isPublic: doc.isPublic,
  publishedAt: doc.publishedAt ?? null,
});

const VIDEO_FIELDS = 'youtubeId title order isPublic publishedAt';

export async function listVideos(publicOnly: boolean) {
  const docs = await GalleryVideo.find(publicOnly ? { isPublic: true } : {}).select(VIDEO_FIELDS).sort({ order: 1, _id: 1 }).lean();
  return docs.map((doc) => toVideo(doc as unknown as VideoDoc));
}

export async function addVideo(input: { url: string; title: string }) {
  const youtubeId = parseYouTubeId(input.url);
  if (!youtubeId) {
    throw new AppError('VALIDATION_ERROR', 'That is not a YouTube video link.', {
      url: 'Use a youtube.com or youtu.be link to a single video',
    });
  }
  const last = await GalleryVideo.findOne().sort({ order: -1 }).select('order').lean();
  try {
    // New videos are not public until the administrator says so, like photos.
    const doc = await GalleryVideo.create({ youtubeId, title: input.title, order: (last?.order ?? -1) + 1, isPublic: false });
    return toVideo(doc.toObject() as unknown as VideoDoc);
  } catch (error) {
    if ((error as { code?: number }).code === 11000) throw new AppError('CONFLICT', 'That video is already in the gallery.');
    throw error;
  }
}

export async function updateVideo(id: string, input: { title?: string; order?: number; isPublic?: boolean }) {
  assertId(id);
  const set: Record<string, unknown> = {};
  if (input.title !== undefined) set.title = input.title;
  if (input.order !== undefined) set.order = input.order;
  if (input.isPublic !== undefined) {
    set.isPublic = input.isPublic;
    if (input.isPublic) set.publishedAt = new Date();
  }
  const doc = await GalleryVideo.findByIdAndUpdate(id, { $set: set }, { new: true, runValidators: true }).select(VIDEO_FIELDS).lean();
  if (!doc) throw new AppError('NOT_FOUND', 'That video could not be found.');
  return toVideo(doc as unknown as VideoDoc);
}

export async function deleteVideo(id: string): Promise<void> {
  assertId(id);
  const result = await GalleryVideo.deleteOne({ _id: id });
  if (result.deletedCount === 0) throw new AppError('NOT_FOUND', 'That video could not be found.');
}

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

export async function publicGallery(options: { category?: string }) {
  const filter: Record<string, unknown> = { ...PUBLIC_GALLERY_FILTER };
  if (options.category) {
    const categoryId = await findCategoryBySlug('gallery', options.category);
    if (!categoryId) return { images: [], videos: await listVideos(true).then((v) => v.map(({ id, youtubeId, title }) => ({ id, youtubeId, title }))) };
    filter.categoryId = categoryId;
  }
  const docs = await GalleryItem.find(filter).select(FIELDS).sort({ order: 1, _id: 1 }).lean();
  const videos = await listVideos(true);
  return {
    images: await shaped(docs as unknown as Doc[], toPublic),
    videos: videos.map(({ id, youtubeId, title }) => ({ id, youtubeId, title })),
  };
}
