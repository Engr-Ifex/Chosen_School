/**
 * `galleryitems` — public gallery photographs (FR-030, DATA_MODEL §8.1, ADR-037).
 *
 * Stage-then-publish: the original always lives in the **private** bucket
 * (`stagingKey`). A public copy exists **only while published** (`publicKey`),
 * so an unpublished photo has nothing anyone could fetch. `isPublic` and
 * `publicKey` are changed together by the service, never separately.
 *
 * No relationship to admission photographs: different bucket prefix,
 * different collection, and no code path moves one into the other.
 */

import { Schema, model, type Types } from 'mongoose';

export interface GalleryItemShape {
  stagingKey: string;
  publicKey?: string | null;
  contentType: 'image/webp';
  width: number;
  height: number;
  bytes: number;
  altText: string;
  caption?: string | null;
  categoryId?: Types.ObjectId | null;
  order: number;
  isPublic: boolean;
  publishedAt?: Date | null;
  permissionConfirmedAt?: Date | null;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const gallerySchema = new Schema<GalleryItemShape>(
  {
    stagingKey: { type: String, required: true, match: /^gallery-staging\/[0-9a-f-]{36}\.webp$/ },
    publicKey: { type: String, default: null, match: /^gallery\/[0-9a-f-]{36}\.webp$/ },
    contentType: { type: String, required: true, enum: ['image/webp'] },
    width: { type: Number, required: true, min: 1 },
    height: { type: Number, required: true, min: 1 },
    bytes: { type: Number, required: true, min: 1 },
    altText: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    caption: { type: String, trim: true, maxlength: 200, default: null },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    order: { type: Number, required: true, default: 0 },
    isPublic: { type: Boolean, required: true, default: false },
    publishedAt: { type: Date, default: null },
    permissionConfirmedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { collection: 'galleryitems', timestamps: true, autoIndex: false },
);

gallerySchema.pre('validate', function () {
  // The two must agree: public means a public copy exists, and only then.
  if (this.isPublic !== Boolean(this.publicKey)) {
    this.invalidate('publicKey', 'A published image must have a public copy, and only a published one');
  }
});

// §8.1
gallerySchema.index({ isPublic: 1, categoryId: 1, order: 1 });
gallerySchema.index({ deletedAt: 1 });

export const GalleryItem = model<GalleryItemShape>('GalleryItem', gallerySchema);

/** The public listing rule — one definition, like announcements. */
export const PUBLIC_GALLERY_FILTER = { isPublic: true, publicKey: { $ne: null }, deletedAt: null } as const;
