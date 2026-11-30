/**
 * Apple Health → FORGE via Apple Shortcuts.
 *
 * Browsers (and PWAs) cannot read HealthKit. The supported approach is an iOS
 * Shortcut that reads Health samples and POSTs them to FORGE with a
 * per-profile token. FORGE never talks to HealthKit directly.
 *
 * Tokens are stored hashed (SHA-256) in data/integrations.json.
 */
import { promises as fs } from 'fs';
import path from 'path';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';

const FILE = path.join(process.cwd(), 'data', 'integrations.json');

interface TokenRecord {
  profileId: string;
  tokenHash: string;
  createdAt: string;
  lastUsedAt: string | null;
  lastPayload: Record<string, unknown> | null;
}

interface Store {
  appleHealth: TokenRecord[];
}

async function read(): Promise<Store> {
  try {
    const s = JSON.parse(await fs.readFile(FILE, 'utf8')) as Partial<Store>;
    return { appleHealth: Array.isArray(s.appleHealth) ? s.appleHealth : [] };
  } catch {
    return { appleHealth: [] };
  }
}

async function write(store: Store) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(store, null, 2), 'utf8');
}

const hash = (t: string) => createHash('sha256').update(t).digest('hex');

export async function getStatus(profileId: string) {
  const rec = (await read()).appleHealth.find((r) => r.profileId === profileId);
  return rec ? { connected: true, createdAt: rec.createdAt, lastUsedAt: rec.lastUsedAt, lastPayload: rec.lastPayload } : { connected: false };
}

/** Creates (or rotates) the token for a profile. The plain token is returned once. */
export async function rotateToken(profileId: string): Promise<string> {
  const token = `fh_${randomBytes(24).toString('base64url')}`;
  const store = await read();
  store.appleHealth = store.appleHealth.filter((r) => r.profileId !== profileId);
  store.appleHealth.push({ profileId, tokenHash: hash(token), createdAt: new Date().toISOString(), lastUsedAt: null, lastPayload: null });
  await write(store);
  return token;
}

export async function revokeToken(profileId: string) {
  const store = await read();
  store.appleHealth = store.appleHealth.filter((r) => r.profileId !== profileId);
  await write(store);
}

/** Resolves a bearer token to its profileId (constant-time compare). */
export async function resolveToken(token: string): Promise<string | null> {
  if (!token.startsWith('fh_')) return null;
  const h = Buffer.from(hash(token), 'hex');
  for (const r of (await read()).appleHealth) {
    const other = Buffer.from(r.tokenHash, 'hex');
    if (other.length === h.length && timingSafeEqual(other, h)) return r.profileId;
  }
  return null;
}

export async function markUsed(profileId: string, payload: Record<string, unknown>) {
  const store = await read();
  const rec = store.appleHealth.find((r) => r.profileId === profileId);
  if (!rec) return;
  rec.lastUsedAt = new Date().toISOString();
  rec.lastPayload = payload;
  await write(store);
}
