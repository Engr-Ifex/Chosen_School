/**
 * Admin FAQs, testimonials and settings — API_SPEC §4.7, §4.8, §4.10.
 *
 * Behind the session guard, admin rate limit and CSRF/origin check in
 * `app.ts`. Literal paths (`/faqs/reorder`) come before `/:id`.
 */

import { Router, type Request } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../../errors.js';
import {
  faqCreateSchema,
  faqUpdateSchema,
  idListSchema,
  settingsUpdateSchema,
  testimonialAdminCreateSchema,
  testimonialListQuerySchema,
  testimonialUpdateSchema,
  toFieldErrors,
} from '../../schemas/content.js';
import { createFaq, deleteFaq, listFaqs, reorderFaqs, setFaqPublished, updateFaq } from '../../services/faqs.js';
import { getAdminSettings, updateSettings } from '../../services/settings.js';
import {
  approveTestimonial,
  createAdminTestimonial,
  deleteTestimonial,
  listTestimonials,
  publishTestimonial,
  rejectTestimonial,
  unpublishTestimonial,
  updateTestimonial,
} from '../../services/testimonials.js';

function parse<T>(schema: ZodType<T>, value: unknown, message = 'Some details need correcting.'): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', message, toFieldErrors(parsed.error));
  return parsed.data;
}

const idOf = (req: Request): string => String(req.params.id);

export function adminContentRouter(): Router {
  const router = Router();

  // --- FAQs -----------------------------------------------------------------
  router.get('/faqs', async (_req, res) => {
    res.status(200).json({ data: await listFaqs() });
  });
  router.post('/faqs', async (req, res) => {
    res.status(201).json(await createFaq(parse(faqCreateSchema, req.body)));
  });
  router.post('/faqs/reorder', async (req, res) => {
    res.status(200).json({ data: await reorderFaqs(parse(idListSchema, req.body).ids) });
  });
  router.patch('/faqs/:id', async (req, res) => {
    res.status(200).json(await updateFaq(idOf(req), parse(faqUpdateSchema, req.body)));
  });
  router.post('/faqs/:id/publish', async (req, res) => {
    res.status(200).json(await setFaqPublished(idOf(req), true));
  });
  router.post('/faqs/:id/unpublish', async (req, res) => {
    res.status(200).json(await setFaqPublished(idOf(req), false));
  });
  router.delete('/faqs/:id', async (req, res) => {
    await deleteFaq(idOf(req));
    res.status(204).end();
  });

  // --- Testimonials -----------------------------------------------------------
  router.get('/testimonials', async (req, res) => {
    const { status } = parse(testimonialListQuerySchema, req.query, 'Some filters need correcting.');
    res.status(200).json({ data: await listTestimonials(status) });
  });
  router.post('/testimonials', async (req, res) => {
    // `permissionConfirmed` is checked by the schema; only the content is stored.
    const { authorName, text, adminNotes } = parse(testimonialAdminCreateSchema, req.body);
    res.status(201).json(await createAdminTestimonial({ authorName, text, adminNotes }));
  });
  router.patch('/testimonials/:id', async (req, res) => {
    res.status(200).json(await updateTestimonial(idOf(req), parse(testimonialUpdateSchema, req.body)));
  });
  router.post('/testimonials/:id/approve', async (req, res) => {
    res.status(200).json(await approveTestimonial(idOf(req)));
  });
  router.post('/testimonials/:id/reject', async (req, res) => {
    res.status(200).json(await rejectTestimonial(idOf(req)));
  });
  router.post('/testimonials/:id/publish', async (req, res) => {
    res.status(200).json(await publishTestimonial(idOf(req)));
  });
  router.post('/testimonials/:id/unpublish', async (req, res) => {
    res.status(200).json(await unpublishTestimonial(idOf(req)));
  });
  router.delete('/testimonials/:id', async (req, res) => {
    await deleteTestimonial(idOf(req));
    res.status(204).end();
  });

  // --- Settings ---------------------------------------------------------------
  router.get('/settings', async (_req, res) => {
    res.status(200).json(await getAdminSettings());
  });
  router.patch('/settings', async (req, res) => {
    const input = parse(settingsUpdateSchema, req.body, 'Some settings need correcting.');
    res.status(200).json(await updateSettings(input, req.auth!.adminId.toString()));
  });

  return router;
}
