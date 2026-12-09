/**
 * Public FAQs, testimonials and site details — API_SPEC §2.2, §2.7.
 *
 * The testimonial form is origin-checked and limited to 3 per hour per IP
 * (§1.8), before the body is validated. Its response is `{ id }` only.
 * `/testimonials/consent` serves the wording parents agree to, with its
 * version, so the form always shows the text the server will record.
 */

import { Router } from 'express';
import { AppError } from '../../errors.js';
import { checkOriginAndCsrf } from '../../middleware/csrf.js';
import { byIp, LIMITS, rateLimit } from '../../middleware/rate-limit.js';
import { TESTIMONIAL_CONSENT } from '../../models/testimonial.js';
import { testimonialPublicSchema, toFieldErrors } from '../../schemas/content.js';
import { publicFaqs } from '../../services/faqs.js';
import { getPublicSite } from '../../services/settings.js';
import { publicTestimonials, submitTestimonial } from '../../services/testimonials.js';

export function publicContentRouter(options: { appOrigin: string }): Router {
  const router = Router();
  const shortCache = (res: import('express').Response) => res.setHeader('Cache-Control', 'public, max-age=60');

  router.get('/site', async (_req, res) => {
    shortCache(res);
    res.status(200).json(await getPublicSite());
  });

  router.get('/faqs', async (_req, res) => {
    shortCache(res);
    res.status(200).json({ data: await publicFaqs() });
  });

  router.get('/testimonials', async (_req, res) => {
    // Revalidated every time (cheap: ETag gives a 304 when unchanged), so an
    // unpublished testimonial, e.g. after consent is withdrawn, disappears at once.
    res.setHeader('Cache-Control', 'no-cache');
    res.status(200).json({ data: await publicTestimonials() });
  });

  router.get('/testimonials/consent', (_req, res) => {
    shortCache(res);
    res.status(200).json(TESTIMONIAL_CONSENT);
  });

  router.post(
    '/testimonials',
    checkOriginAndCsrf({ appOrigin: options.appOrigin, requireToken: false }),
    rateLimit({ name: 'submit:testimonial', ...LIMITS.testimonialSubmit, keyFor: byIp }),
    async (req, res) => {
      const parsed = testimonialPublicSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError('VALIDATION_ERROR', 'Some details need correcting.', toFieldErrors(parsed.error));
      }
      const { id } = await submitTestimonial({ authorName: parsed.data.authorName, text: parsed.data.text });
      res.status(201).json({ id });
    },
  );

  return router;
}
