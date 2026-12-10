/**
 * Request schema for school-information pages — API_SPEC §4.11.
 *
 * Whether each key belongs to the page is checked in the service, which knows
 * the page; here only the shape is checked. The raw body may be longer than
 * the stored limit, because sanitising usually shortens pasted HTML.
 */

import { z } from 'zod';

export const pageUpdateSchema = z
  .object({
    sections: z
      .array(z.object({ key: z.string().min(1).max(60), body: z.string().max(100_000) }).strict())
      .min(1, 'Save at least one section.')
      .max(10),
  })
  .strict();

export type PageUpdate = z.infer<typeof pageUpdateSchema>;
