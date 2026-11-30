// Server-only helpers for progress photo file storage.
// Files live in public/uploads/photos (kept for backwards compatibility with old
// rows), but are always SERVED through GET /api/photos/file/[name] so that files
// added after `next build` are still reachable under `next start`.
import { join, resolve, sep, basename } from 'path';
import { mkdir, unlink } from 'fs/promises';

export const UPLOAD_DIR = resolve(process.cwd(), 'public', 'uploads', 'photos');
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

/** Delete a stored file; only ever touches files inside UPLOAD_DIR. Missing files are ignored. */
export async function deleteUploadFile(name: string): Promise<boolean> {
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
