/**
 * Gallery validation — API_SPEC §2.5 and §4.6.
 *
 * Image fields arrive as multipart text parts on upload, then as JSON on edit.
 * Video links arrive as a URL that is parsed and reduced to an id before it
 * reaches the service (DATA_MODEL §8.2).
 */

import { z } from 'zod';

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

const altText = z
  .string({ message: 'Describe the photo for people who cannot see it' })
  .trim()
  .min(1, 'Describe the photo for people who cannot see it')
  .max(200, 'Keep the description under 200 characters');

const caption = z
  .string()
  .trim()
  .max(200, 'Keep the caption under 200 characters')
  .transform((value) => (value === '' ? null : value))
  .nullable()
  .optional();

const categoryId = z
  .string()
  .transform((value) => (value === '' ? null : value))
  .nullable()
  .optional()
  .refine((value) => value == null || OBJECT_ID.test(value), 'Choose a category from the list');

/** The text parts of an upload (multipart `altText`, `caption`, `categoryId`). */
export const imageUploadFieldsSchema = z.object({ altText, caption, categoryId }).strict();

export const imageUpdateSchema = z
  .object({ altText: altText.optional(), caption, categoryId })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update' });

/** Publishing a photo requires an explicit permission confirmation (S17 "Risks"). */
export const publishSchema = z
  .object({
    permissionConfirmed: z.literal(true, {
      message: 'Confirm that the school has permission to publish this photo',
    }),
  })
  .strict();

export const reorderSchema = z
  .object({
    ids: z.array(z.string().regex(OBJECT_ID, 'Invalid id')).min(1).max(500),
  })
  .strict()
  .refine((value) => new Set(value.ids).size === value.ids.length, { message: 'Each photo may appear once' });

export const permanentDeleteSchema = z.object({ confirm: z.string().min(1).max(64) }).strict();

export const adminGalleryQuerySchema = z.object({
  trashed: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export const publicGalleryQuerySchema = z.object({
  category: z.string().trim().max(70).regex(/^[a-z0-9-]+$/).optional(),
});

export const videoCreateSchema = z
  .object({
    url: z.string({ message: 'Paste a YouTube link' }).trim().min(1, 'Paste a YouTube link').max(300),
    title: z.string({ message: 'Title is required' }).trim().min(1, 'Title is required').max(120),
  })
  .strict();

export const videoUpdateSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(120).optional(),
    order: z.number().int().min(0).max(10_000).optional(),
    isPublic: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update' });

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) fields[key] ??= 'is not a field that can be set';
      continue;
    }
    const path = issue.path.join('.') || '_';
    if (!(path in fields)) fields[path] = issue.message;
  }
  return fields;
}
