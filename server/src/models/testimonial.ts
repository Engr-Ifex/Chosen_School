/**
 * `testimonials` — FR-032, FR-033, DATA_MODEL §11, ADR-038.
 *
 * Two rules enforced here, whatever code path writes:
 *  - **A public submission must carry consent** (`consentGiven = true`).
 *  - **Public = approved AND published.** Approval alone never publishes;
 *    the two are separate administrator actions (API_SPEC §4.8).
 *
 * `adminNotes` is private: never returned by a public endpoint, never exported.
 * `consentVersion` records which consent wording the author agreed to.
 */

import { Schema, model } from 'mongoose';

export const TESTIMONIAL_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type TestimonialStatus = (typeof TESTIMONIAL_STATUSES)[number];

export interface TestimonialShape {
  authorName: string;
  text: string;
  source: 'public' | 'admin';
  consentGiven: boolean;
  consentAt?: Date | null;
  consentVersion: string;
  status: TestimonialStatus;
  publishedAt?: Date | null;
  adminNotes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * The consent wording parents agree to — ADR-038. **Draft, not yet approved
 * by the school or counsel (D-07).** It states only what the system actually
 * does. Change the version whenever the wording changes. The public form
 * fetches this exact text from `GET /public/testimonials/consent`, so the
 * wording shown and the version recorded can never drift apart.
 */
export const TESTIMONIAL_CONSENT = {
  version: 'draft-2026-12-09',
  text:
    'I agree that Chosen School may publish this testimonial on its website, with the name I have given. ' +
    'I understand that the school reviews every testimonial first, may shorten or lightly edit it, and may decide ' +
    'not to publish it. I can ask the school to remove it at any time.',
} as const;

const testimonialSchema = new Schema<TestimonialShape>(
  {
    authorName: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 1500 },
    source: { type: String, required: true, enum: ['public', 'admin'] },
    consentGiven: { type: Boolean, required: true },
    consentAt: { type: Date, default: null },
    consentVersion: { type: String, required: true, maxlength: 40 },
    status: { type: String, required: true, enum: [...TESTIMONIAL_STATUSES], default: 'pending' },
    publishedAt: { type: Date, default: null },
    adminNotes: { type: String, trim: true, maxlength: 1000, default: null },
  },
  { collection: 'testimonials', timestamps: true, autoIndex: false },
);

testimonialSchema.pre('validate', function () {
  // DATA_MODEL §11: the machine-checkable part of the consent requirement.
  if (this.source === 'public' && this.consentGiven !== true) {
    this.invalidate('consentGiven', 'A public testimonial needs the author’s consent');
  }
  // Public means approved; a published, unapproved testimonial must not exist.
  if (this.publishedAt && this.status !== 'approved') {
    this.invalidate('publishedAt', 'Only an approved testimonial can be published');
  }
});

testimonialSchema.index({ status: 1, publishedAt: -1 });
testimonialSchema.index({ createdAt: -1 });

export const Testimonial = model<TestimonialShape>('Testimonial', testimonialSchema);

/** The public listing rule — DATA_MODEL §11, one definition. */
export const PUBLIC_TESTIMONIAL_FILTER = { status: 'approved', publishedAt: { $ne: null } } as const;
