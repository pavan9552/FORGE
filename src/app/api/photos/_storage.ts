// Server-only helpers for progress photo file storage.
// Files live in public/uploads/photos (kept for backwards compatibility with old
// rows), but are always SERVED through GET /api/photos/file/[name] so that files
// added after `next build` are still reachable under `next start`.
import { join, resolve, sep, basename } from 'path';
import { UPLOAD_DIR as CONFIGURED_UPLOAD_DIR } from '@/lib/paths';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import { del as blobDel, get as blobGet, put as blobPut } from '@vercel/blob';

export const UPLOAD_DIR = CONFIGURED_UPLOAD_DIR;
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024; // 15MB
export const MAX_FILES_PER_UPLOAD = 10;

export const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export const PHOTO_TYPES = ['front', 'side', 'back', 'pose', 'progress', 'custom'] as const;

const SAFE_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export async function ensureUploadDir() {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

/** Check magic bytes so a renamed/mislabelled file can't slip through. */
export function sniffImageMime(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return 'image/png';
  if (
    buf.length >= 12 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) return 'image/webp';
  return null;
}

/**
 * Resolve a bare filename to an absolute path inside UPLOAD_DIR.
 * Returns null for anything that isn't a plain, safe filename with an allowed
 * image extension, or that would escape the uploads directory.
 */
export function resolveUploadFile(name: string): string | null {
  if (!SAFE_NAME_RE.test(name) || name.includes('..')) return null;
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (!EXT_TO_MIME[ext]) return null;
  const full = resolve(UPLOAD_DIR, name);
  if (!full.startsWith(UPLOAD_DIR + sep)) return null;
  return full;
}

/** Extract the stored filename from a row's path/url (old `/uploads/photos/x` or new `/api/photos/file/x`). */
export function fileNameFromStored(stored: string | null | undefined): string | null {
  if (!stored) return null;
  const name = basename(stored.split('?')[0]);
  return resolveUploadFile(name) ? name : null;
}

export function servedUrl(name: string) {
  return `/api/photos/file/${encodeURIComponent(name)}`;
}

/** Map a DB row to one whose url/thumbnailUrl go through the file-serving route. */
export function withServedUrls<T extends { url: string; thumbnailUrl?: string | null; path?: string }>(photo: T): T {
  const name = fileNameFromStored(photo.path) ?? fileNameFromStored(photo.url);
  if (!name) return photo;
  const thumbName = fileNameFromStored(photo.thumbnailUrl ?? undefined);
  return {
    ...photo,
    url: servedUrl(name),
    thumbnailUrl: thumbName ? servedUrl(thumbName) : photo.thumbnailUrl ?? null,
  };
}

// ---------------------------------------------------------------------------
// Storage backends
//  - Vercel / serverless: PRIVATE Vercel Blob (set BLOB_READ_WRITE_TOKEN). Files
//    are only readable with the store token, i.e. through our authenticated
//    /api/photos/file route.
//  - Self-hosted / local: files in UPLOAD_DIR on disk.
// ---------------------------------------------------------------------------

// Vercel connects Blob stores via OIDC by default (BLOB_STORE_ID + an
// auto-rotated VERCEL_OIDC_TOKEN, read by the SDK); a static read-write token
// is only added if you opt in. Either one means "use Blob".
export const usingBlobStorage = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const blobPath = (name: string) => `photos/${name}`;

/** True when `name` is a safe stored-photo filename (no paths, allowed image extension). */
export function isSafePhotoName(name: string): boolean {
  if (!SAFE_NAME_RE.test(name) || name.includes('..')) return false;
  return !!EXT_TO_MIME[name.split('.').pop()?.toLowerCase() ?? ''];
}

/** Store a new photo. Never overwrites an existing file. */
export async function storeFile(name: string, data: Buffer, mime: string): Promise<void> {
  if (!isSafePhotoName(name)) throw new Error('Invalid file name');
  if (usingBlobStorage()) {
    await blobPut(blobPath(name), data, { access: 'private', contentType: mime, addRandomSuffix: false, allowOverwrite: false });
    return;
  }
  await ensureUploadDir();
  await writeFile(join(UPLOAD_DIR, name), data, { flag: 'wx' });
}

/** Read a stored photo; null if it doesn't exist. */
export async function readStoredFile(name: string): Promise<{ body: ReadableStream<Uint8Array> | Buffer; size: number | null } | null> {
  if (!isSafePhotoName(name)) return null;
  if (usingBlobStorage()) {
    const res = await blobGet(blobPath(name), { access: 'private' });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    return { body: res.stream, size: res.blob?.size ?? null };
  }
  const full = resolveUploadFile(name);
  if (!full) return null;
  try {
    const data = await readFile(full);
    return { body: data, size: data.length };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw err;
  }
}

/** Delete a stored photo. Missing files are ignored; disk deletes never leave UPLOAD_DIR. */
export async function deleteUploadFile(name: string): Promise<boolean> {
  if (!isSafePhotoName(name)) return false;
  if (usingBlobStorage()) {
    await blobDel(blobPath(name));
    return true;
  }
  const full = resolveUploadFile(name);
  if (!full) return false;
  try {
    await unlink(full);
    return true;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw err;
  }
}

export function uploadPath(name: string) {
  return join(UPLOAD_DIR, name);
}
