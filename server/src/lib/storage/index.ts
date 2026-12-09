/**
 * Storage factory — the one place drivers are chosen (ROADMAP S13, S17).
 *
 * Two buckets, two accessors, deliberately separate so a caller cannot mix
 * them up:
 *  - `getStorage()` — the **private** bucket: admission photographs and staged
 *    gallery uploads. Never reachable by URL; read only through admin routes.
 *  - `getPublicStorage()` — the **public** gallery bucket. Anything in it can be
 *    fetched by anyone, so the only writer is the publish step (ADR-037).
 *
 * The server calls `configureStorage()` once at boot. Tests that never
 * configure it get local drivers under `STORAGE_DIR`, touching no network.
 */

import { join } from 'node:path';
import type { StorageConfig } from './config.js';
import { createLocalDriver, storageRoot } from './local.js';
import { createSupabaseDriver } from './supabase.js';
import type { StorageDriver } from './types.js';

let privateDriver: StorageDriver | null = null;
let publicDriver: StorageDriver | null = null;
let driverName: StorageConfig['driver'] = 'local';
let publicBase: string | null = null;

/** Where the local stand-in for the public bucket keeps its files. */
const localPublicRoot = (): string => join(storageRoot, 'public');

export function configureStorage(config: StorageConfig): void {
  driverName = config.driver;
  if (config.driver === 'supabase') {
    const common = { url: config.url, serviceKey: config.serviceKey };
    privateDriver = createSupabaseDriver({ ...common, bucket: config.privateBucket });
    publicDriver = createSupabaseDriver({ ...common, bucket: config.publicBucket });
    publicBase = `${config.url}/storage/v1/object/public/${encodeURIComponent(config.publicBucket)}`;
  } else {
    privateDriver = createLocalDriver();
    publicDriver = createLocalDriver(localPublicRoot());
    publicBase = null;
  }
}

export function getStorage(): StorageDriver {
  privateDriver ??= createLocalDriver();
  return privateDriver;
}

export function getPublicStorage(): StorageDriver {
  publicDriver ??= createLocalDriver(localPublicRoot());
  return publicDriver;
}

/**
 * The URL a browser uses for a published gallery image. On Supabase that is
 * the public bucket itself; locally, a development-only route serves the
 * local public folder (`routes/public/gallery.ts`).
 */
export function publicUrlFor(key: string): string {
  const path = key.split('/').map(encodeURIComponent).join('/');
  return publicBase ? `${publicBase}/${path}` : `/api/v1/public/gallery/files/${path}`;
}

/** True when public images are served by this API (local driver), not by Supabase. */
export function servesPublicFilesLocally(): boolean {
  return publicBase === null;
}

/** For the startup log: which driver is in use. Never the key. */
export function storageDriverName(): StorageConfig['driver'] {
  return driverName;
}

export type { StorageDriver, StoredObject } from './types.js';
