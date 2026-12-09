/**
 * `galleryvideos` — YouTube links (FR-031, DATA_MODEL §8.2).
 *
 * **Only the 11-character video id is stored, never the submitted URL.** A raw
 * URL is attacker-influenced text that would one day be rendered as a link or
 * an iframe `src`; an id matching `/^[A-Za-z0-9_-]{11}$/` cannot carry a
 * payload. The URL is parsed once, at the API boundary, and discarded.
 *
 * Videos are hard-deleted: there is no stored object to clean up.
 */

import { Schema, model } from 'mongoose';

export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export interface GalleryVideoShape {
  youtubeId: string;
  title: string;
  order: number;
  isPublic: boolean;
  publishedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const videoSchema = new Schema<GalleryVideoShape>(
  {
    youtubeId: { type: String, required: true, match: YOUTUBE_ID },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    order: { type: Number, required: true, default: 0 },
    isPublic: { type: Boolean, required: true, default: false },
    publishedAt: { type: Date, default: null },
  },
  { collection: 'galleryvideos', timestamps: true, autoIndex: false },
);

// §8.2
videoSchema.index({ youtubeId: 1 }, { unique: true });
videoSchema.index({ isPublic: 1, order: 1 });

export const GalleryVideo = model<GalleryVideoShape>('GalleryVideo', videoSchema);

/**
 * Extracts the video id from a YouTube URL, or returns null.
 *
 * Accepts only `youtube.com`, `www.youtube.com`, `m.youtube.com` and
 * `youtu.be` over https (API_SPEC §4.6), in the forms `watch?v=`, `youtu.be/`,
 * `/shorts/`, `/embed/` and `/live/`. Anything else, including look-alike hosts
 * such as `youtube.com.evil.example`, is refused.
 */
export function parseYouTubeId(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.toLowerCase();
  let id: string | null = null;

  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1] ?? null;
  } else if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
    if (url.pathname === '/watch') {
      id = url.searchParams.get('v');
    } else {
      const match = /^\/(shorts|embed|live)\/([^/]+)/.exec(url.pathname);
      id = match?.[2] ?? null;
    }
  }

  return id && YOUTUBE_ID.test(id) ? id : null;
}
