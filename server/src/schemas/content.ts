/**
 * Validation for FAQs, testimonials and settings — API_SPEC §2.2, §2.7,
 * §4.7, §4.8, §4.10. All admin bodies are strict: an unexpected key is an
 * error naming it, never silently dropped.
 */

import { z } from 'zod';
import { ACADEMIC_SESSION_PATTERN, isConsecutiveSession } from '../config/school.js';

const text = (label: string, max: number) =>
  z.string({ message: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);

// --- FAQs -------------------------------------------------------------------

export const faqCreateSchema = z
  .object({
    question: text('Question', 300),
    /** Editor HTML; sanitised by the service before storage. */
    answer: z.string({ message: 'Answer is required' }).max(50_000),
  })
  .strict();

export const faqUpdateSchema = z
  .object({ question: text('Question', 300).optional(), answer: z.string().max(50_000).optional() })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update' });

export const idListSchema = z
  .object({ ids: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).min(1).max(500) })
  .strict()
  .refine((value) => new Set(value.ids).size === value.ids.length, { message: 'Each item may appear once' });

// --- Testimonials -------------------------------------------------------------

/**
 * Public submission (FR-032). Text only, no photo. `consentGiven` must be
 * literally `true`; `false` or missing is a field error (API-P12). Status,
 * publication and notes are not fields here, so a visitor cannot set them.
 */
export const testimonialPublicSchema = z.object({
  authorName: text('Your name', 100),
  text: text('Testimonial', 1500),
  consentGiven: z.literal(true, { message: 'Tick the box to give permission to publish' }),
});

/** Administrator entry of a testimonial received another way (FR-033, ADR-038). */
export const testimonialAdminCreateSchema = z
  .object({
    authorName: text('Name', 100),
    text: text('Testimonial', 1500),
    adminNotes: z.string().trim().max(1000).optional(),
    permissionConfirmed: z.literal(true, { message: 'Confirm that the author gave permission to publish' }),
  })
  .strict();

export const testimonialUpdateSchema = z
  .object({
    authorName: text('Name', 100).optional(),
    text: text('Testimonial', 1500).optional(),
    adminNotes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update' });

export const testimonialListQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

// --- Settings ------------------------------------------------------------------

export const SOCIAL_PLATFORMS = ['facebook', 'instagram', 'x', 'youtube', 'tiktok', 'linkedin'] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? null : value))
    .nullable()
    .optional();

const httpsUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(500)
    .refine((value) => {
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    }, `${label} must be an https:// link`);

export const settingsUpdateSchema = z
  .object({
    school: z
      .object({
        name: text('School name', 160).optional(),
        shortName: optionalText(80),
        address: optionalText(300),
        phone: optionalText(30),
        email: z
          .string()
          .trim()
          .max(254)
          .transform((value) => (value === '' ? null : value))
          .nullable()
          .optional()
          .refine((value) => value == null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Email must be a valid address'),
        /** Digits only, with country code, for `wa.me/<number>` (e.g. 2348031234567). */
        whatsapp: z
          .string()
          .trim()
          .transform((value) => value.replace(/[\s+()-]/g, ''))
          .refine((value) => value === '' || /^\d{8,15}$/.test(value), 'WhatsApp number must be 8–15 digits including the country code')
          .transform((value) => (value === '' ? null : value))
          .nullable()
          .optional(),
        mapUrl: z.union([httpsUrl('Map link'), z.literal('').transform(() => null), z.null()]).optional(),
      })
      .strict()
      .optional(),
    social: z
      .array(z.object({ platform: z.enum(SOCIAL_PLATFORMS, { message: 'Choose a platform from the list' }), url: httpsUrl('Social link') }).strict())
      .max(10, 'At most 10 social links')
      .optional(),
    placement: z
      .object({
        academicSessions: z
          .array(z.string().trim().regex(ACADEMIC_SESSION_PATTERN, 'Sessions look like 2026/2027')
          .refine(isConsecutiveSession, 'The second year must follow the first, e.g. 2026/2027'))
          .min(1, 'Add at least one academic session')
          .max(10)
          .refine((list) => new Set(list).size === list.length, 'Each session may appear once')
          .optional(),
        currentSession: z.string().trim().regex(ACADEMIC_SESSION_PATTERN, 'Sessions look like 2026/2027')
          .refine(isConsecutiveSession, 'The second year must follow the first, e.g. 2026/2027').optional(),
      })
      // Class lists are fixed school data since the S04 correction: naming them here is refused.
      .strict()
      .optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update' });

export type SettingsUpdate = z.infer<typeof settingsUpdateSchema>;

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys') {
      const prefix = issue.path.join('.');
      for (const key of issue.keys) fields[prefix ? `${prefix}.${key}` : key] ??= 'is not a field that can be set';
      continue;
    }
    const path = issue.path.join('.') || '_';
    if (!(path in fields)) fields[path] = issue.message;
  }
  return fields;
}
