/**
 * School-information pages, public read — API_SPEC §2.8, ADR-030.
 * Any page outside the fixed four is a 404.
 */

import { Router, type Request } from 'express';
import { isPageKey, type PageKey } from '../../config/pages.js';
import { AppError } from '../../errors.js';
import { publicPage } from '../../services/pages.js';

export function pageOf(req: Request): PageKey {
  const page = String(req.params.page);
  if (!isPageKey(page)) throw new AppError('NOT_FOUND', 'That page does not exist.');
  return page;
}

export function publicPagesRouter(): Router {
  const router = Router();
  router.get('/pages/:page', async (req, res) => {
    const page = pageOf(req);
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.status(200).json(await publicPage(page));
  });
  return router;
}
