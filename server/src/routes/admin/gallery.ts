/**
 * Admin gallery — API_SPEC §4.6, ADR-037.
 *
 * Mounted behind the session guard, admin rate limit and CSRF/origin check in
 * `app.ts`. Literal paths (`/videos`, `/reorder`) are registered before
 * `/:id`, or `:id` would capture them.
 */

import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import type { ZodType } from 'zod';
import { AppError } from '../../errors.js';
import {
  adminGalleryQuerySchema,
  imageUpdateSchema,
  imageUploadFieldsSchema,
  permanentDeleteSchema,
  publishSchema,
  reorderSchema,
  toFieldErrors,
  videoCreateSchema,
  videoUpdateSchema,
} from '../../schemas/gallery.js';
import {
  addVideo,
  deleteImagePermanently,
  deleteVideo,
  listAdminImages,
  listVideos,
  publishImage,
  readStagedImage,
  reorderImages,
  restoreImage,
  trashImage,
  unpublishImage,
  updateImage,
  updateVideo,
  uploadImage,
} from '../../services/gallery.js';
import { MAX_PHOTO_BYTES } from '../../services/uploads.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 5 },
}).single('image');

/** Multipart parsing with the project's error envelope instead of Multer's. */
function parseUpload(req: Request, res: Response, next: NextFunction): void {
  upload(req, res, (error: unknown) => {
    if (!error) return next();
    const code = (error as { code?: string }).code;
    next(
      code === 'LIMIT_FILE_SIZE'
        ? new AppError('PAYLOAD_TOO_LARGE', 'The photo must be 5 MB or smaller.')
        : new AppError('VALIDATION_ERROR', 'The upload could not be read.'),
    );
  });
}

function parse<T>(schema: ZodType<T>, value: unknown, message = 'Some details need correcting.'): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', message, toFieldErrors(parsed.error));
  return parsed.data;
}

const actor = (req: Request): string => req.auth!.adminId.toString();
const idOf = (req: Request): string => String(req.params.id);

export function adminGalleryRouter(): Router {
  const router = Router();

  // --- videos -------------------------------------------------------------
  router.get('/gallery/videos', async (_req, res) => {
    res.status(200).json({ data: await listVideos(false) });
  });

  router.post('/gallery/videos', async (req, res) => {
    res.status(201).json(await addVideo(parse(videoCreateSchema, req.body)));
  });

  router.patch('/gallery/videos/:id', async (req, res) => {
    res.status(200).json(await updateVideo(idOf(req), parse(videoUpdateSchema, req.body)));
  });

  router.delete('/gallery/videos/:id', async (req, res) => {
    await deleteVideo(idOf(req));
    res.status(204).end();
  });

  // --- images -------------------------------------------------------------
  router.get('/gallery', async (req, res) => {
    const { trashed } = parse(adminGalleryQuerySchema, req.query, 'Some filters need correcting.');
    res.status(200).json({ data: await listAdminImages(trashed) });
  });

  router.post('/gallery', parseUpload, async (req, res) => {
    if (!req.file) {
      throw new AppError('VALIDATION_ERROR', 'Choose a photo to upload.', { image: 'is required' });
    }
    const fields = parse(imageUploadFieldsSchema, req.body ?? {});
    res.status(201).json(await uploadImage(req.file.buffer, fields));
  });

  router.post('/gallery/reorder', async (req, res) => {
    const { ids } = parse(reorderSchema, req.body);
    res.status(200).json({ data: await reorderImages(ids) });
  });

  /** The staged original, for admin previews. Never cached, never a redirect. */
  router.get('/gallery/:id/image', async (req, res) => {
    const object = await readStagedImage(idOf(req));
    res.setHeader('Content-Type', object.contentType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(object.data);
  });

  router.patch('/gallery/:id', async (req, res) => {
    res.status(200).json(await updateImage(idOf(req), parse(imageUpdateSchema, req.body)));
  });

  router.post('/gallery/:id/publish', async (req, res) => {
    parse(publishSchema, req.body ?? {}, 'Confirm permission before publishing.');
    res.status(200).json(await publishImage(idOf(req), actor(req)));
  });

  router.post('/gallery/:id/unpublish', async (req, res) => {
    res.status(200).json(await unpublishImage(idOf(req), actor(req)));
  });

  router.delete('/gallery/:id', async (req, res) => {
    res.status(200).json(await trashImage(idOf(req), actor(req)));
  });

  router.post('/gallery/:id/restore', async (req, res) => {
    res.status(200).json(await restoreImage(idOf(req)));
  });

  router.delete('/gallery/:id/permanent', async (req, res) => {
    const { confirm } = parse(permanentDeleteSchema, req.body ?? {}, 'The confirmation did not match this photo.');
    await deleteImagePermanently(idOf(req), confirm, actor(req));
    res.status(204).end();
  });

  return router;
}
