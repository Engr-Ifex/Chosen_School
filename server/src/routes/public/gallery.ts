/**
 * Public gallery — `GET /api/v1/public/gallery`. Contract: API_SPEC §2.5.
 *
 * Returns only published, untrashed photos (`PUBLIC_GALLERY_FILTER`) and
 * published video ids. Image URLs point at the public bucket. In development,
 * where storage is the local driver, a second route serves the local stand-in
 * for that bucket. It is never mounted in production, where Supabase serves
 * the files itself.
 */

import { Router } from 'express';
import { AppError } from '../../errors.js';
import { getPublicStorage, servesPublicFilesLocally } from '../../lib/storage/index.js';
import { publicGalleryQuerySchema, toFieldErrors } from '../../schemas/gallery.js';
import { publicGallery } from '../../services/gallery.js';

const PUBLIC_KEY = /^gallery\/[0-9a-f-]{36}\.webp$/;

export function publicGalleryRouter(): Router {
  const router = Router();

  router.get('/gallery', async (req, res) => {
    const parsed = publicGalleryQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 'Some filters need correcting.', toFieldErrors(parsed.error));
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.status(200).json(await publicGallery(parsed.data));
  });

  // Development only: serves the local public folder, never the private one.
  router.get('/gallery/files/gallery/:file', async (req, res) => {
    if (!servesPublicFilesLocally()) throw new AppError('NOT_FOUND', 'The requested resource does not exist.');
    const key = `gallery/${String(req.params.file)}`;
    if (!PUBLIC_KEY.test(key)) throw new AppError('NOT_FOUND', 'The requested resource does not exist.');
    const object = await getPublicStorage().get(key);
    if (!object) throw new AppError('NOT_FOUND', 'The requested resource does not exist.');
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(object.data);
  });

  return router;
}
