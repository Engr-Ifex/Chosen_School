/**
 * School-information pages, admin — API_SPEC §4.11, ADR-030.
 *
 * Behind the session guard, admin rate limit and CSRF/origin check in
 * `app.ts`. There is no route to add, remove or reorder sections.
 */

import { Router } from 'express';
import { AppError } from '../../errors.js';
import { toFieldErrors } from '../../schemas/content.js';
import { pageUpdateSchema } from '../../schemas/pages.js';
import { adminPage, updatePage } from '../../services/pages.js';
import { pageOf } from '../public/pages.js';

export function adminPagesRouter(): Router {
  const router = Router();
  router.get('/pages/:page', async (req, res) => {
    res.status(200).json(await adminPage(pageOf(req)));
  });
  router.patch('/pages/:page', async (req, res) => {
    const page = pageOf(req);
    const parsed = pageUpdateSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 'Some sections need correcting.', toFieldErrors(parsed.error));
    res.status(200).json(await updatePage(page, parsed.data, req.auth!.adminId.toString()));
  });
  return router;
}
