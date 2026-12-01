/**
 * Server-side storage locations.
 *
 * Production (Docker / server): set FORGE_DATA_DIR to a persistent volume
 * (e.g. /data). Everything FORGE writes at runtime lives under it:
 *   $FORGE_DATA_DIR/uploads/photos   progress photos
 *   $FORGE_DATA_DIR/local-ai.json    Local AI settings
 *   $FORGE_DATA_DIR/integrations.json Apple Health token hashes
 * (the SQLite database path is configured separately via DATABASE_URL).
 *
 * Local development (FORGE_DATA_DIR unset) keeps the original locations so
 * existing photos and settings continue to work.
 */
import { join, resolve } from 'path';

const explicitDataDir = process.env.FORGE_DATA_DIR?.trim();

export const DATA_DIR = explicitDataDir ? resolve(explicitDataDir) : resolve(process.cwd(), 'data');

export const UPLOAD_DIR = process.env.FORGE_UPLOAD_DIR?.trim()
  ? resolve(process.env.FORGE_UPLOAD_DIR.trim())
  : explicitDataDir
    ? join(DATA_DIR, 'uploads', 'photos')
    : resolve(process.cwd(), 'public', 'uploads', 'photos');
