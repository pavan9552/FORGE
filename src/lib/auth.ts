/**
 * Owner authentication for a self-hosted, single-user FORGE.
 *
 * Configuration (environment, never committed):
 *   FORGE_PASSWORD_HASH   scrypt hash created with `node scripts/hash-password.mjs`
 *   FORGE_SESSION_SECRET  ≥32 random characters used to sign session cookies
 *   FORGE_COOKIE_SECURE   "false" only when serving plain HTTP on a trusted LAN
 *
 * Behaviour:
 *   - Both variables set  → every page and API requires a signed session cookie.
 *   - Neither set, development → auth is off (local dev convenience).
 *   - Neither set, production  → the app refuses to serve data ("locked") instead
 *     of running unprotected. Half-configured is treated as locked too.
 */
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;

export const SESSION_COOKIE = 'forge_session';
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days

export type AuthMode = 'enabled' | 'disabled-dev' | 'locked';

export function authMode(): AuthMode {
  const hash = process.env.FORGE_PASSWORD_HASH?.trim();
  const secret = process.env.FORGE_SESSION_SECRET?.trim();
  if (hash && secret && secret.length >= 32) return 'enabled';
  if (!hash && !secret && process.env.NODE_ENV !== 'production') return 'disabled-dev';
  return 'locked';
}

export function cookieSecure(): boolean {
  return process.env.FORGE_COOKIE_SECURE?.trim().toLowerCase() !== 'false' && process.env.NODE_ENV === 'production';
}

// ---------------------------------------------------------------------------
// Password hashing — format: scrypt:N:r:p:saltB64:hashB64
// (':' not '$': Next.js expands $VARS inside .env values, which would corrupt the hash.)
// ---------------------------------------------------------------------------

export async function hashPassword(password: string): Promise<string> {
  const N = 2 ** 15, r = 8, p = 1;
  const salt = randomBytes(16);
  const hash = await scrypt(password.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 64 * 1024 * 1024 });
  return ['scrypt', N, r, p, salt.toString('base64'), hash.toString('base64')].join(':');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, nS, rS, pS, saltB64, hashB64] = parts;
  const N = Number(nS), r = Number(rS), p = Number(pS);
  if (![N, r, p].every(Number.isInteger) || N < 2 ** 14 || N > 2 ** 20) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(password.normalize('NFKC'), Buffer.from(saltB64, 'base64'), expected.length, { N, r, p, maxmem: 256 * 1024 * 1024 });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// ---------------------------------------------------------------------------
// Signed session tokens — base64url(JSON payload) + "." + base64url(HMAC-SHA256)
// ---------------------------------------------------------------------------

interface SessionPayload {
  v: 1;
  iat: number; // seconds
  exp: number; // seconds
  /** First 8 chars of the password hash: changing the password logs out every session. */
  pw: string;
}

const b64url = (b: Buffer) => b.toString('base64url');

function sign(data: string): string {
  return b64url(createHmac('sha256', process.env.FORGE_SESSION_SECRET!.trim()).update(data).digest());
}

function passwordFingerprint(): string {
  const hash = process.env.FORGE_PASSWORD_HASH?.trim() ?? '';
  return createHmac('sha256', 'forge-pw').update(hash).digest('hex').slice(0, 8);
}

export function createSessionToken(nowMs = Date.now()): string {
  const iat = Math.floor(nowMs / 1000);
  const payload: SessionPayload = { v: 1, iat, exp: iat + SESSION_MAX_AGE_S, pw: passwordFingerprint() };
  const body = b64url(Buffer.from(JSON.stringify(payload)));
  return `${body}.${sign(body)}`;
}

export function verifySessionToken(token: string | undefined | null, nowMs = Date.now()): boolean {
  if (!token || authMode() !== 'enabled') return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const body = token.slice(0, dot);
  const sig = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(sign(body));
  if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) return false;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    return p.v === 1 && typeof p.exp === 'number' && p.exp * 1000 > nowMs && p.pw === passwordFingerprint();
  } catch {
    return false;
  }
}

export function clientIp(headers: Headers): string {
  // Behind the bundled Caddy proxy the client address arrives in X-Forwarded-For.
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'local';
}
