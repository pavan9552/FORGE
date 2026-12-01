/**
 * Failed-login throttling stored in the database, so it holds across every
 * server instance (on Vercel each request may hit a different instance).
 *   - 5 failures per client address per 15 minutes
 *   - 50 failures in total per 15 minutes (backstop against forged addresses)
 */
import { prisma } from '@/lib/prisma';

const WINDOW_MS = 15 * 60 * 1000;
const PER_IP = 5;
const GLOBAL = 50;
const GLOBAL_KEY = 'global';

async function remaining(key: string, limit: number, nowMs: number): Promise<number> {
  const row = await prisma.loginThrottle.findUnique({ where: { key } });
  if (!row) return 0;
  const age = nowMs - row.firstAt.getTime();
  if (age > WINDOW_MS) return 0;
  return row.count >= limit ? Math.ceil((WINDOW_MS - age) / 1000) : 0;
}

/** Seconds until another attempt is allowed (0 = allowed). */
export async function loginBlockedFor(ip: string, nowMs = Date.now()): Promise<number> {
  const [global, perIp] = await Promise.all([remaining(GLOBAL_KEY, GLOBAL, nowMs), remaining(`ip:${ip}`, PER_IP, nowMs)]);
  return Math.max(global, perIp);
}

async function bump(key: string, nowMs: number) {
  const now = new Date(nowMs);
  const windowStart = new Date(nowMs - WINDOW_MS);
  // Reset an expired window, otherwise increment atomically.
  await prisma.loginThrottle.deleteMany({ where: { key, firstAt: { lt: windowStart } } });
  await prisma.loginThrottle.upsert({
    where: { key },
    update: { count: { increment: 1 } },
    create: { key, count: 1, firstAt: now },
  });
}

export async function recordLoginFailure(ip: string, nowMs = Date.now()) {
  await Promise.all([bump(GLOBAL_KEY, nowMs), bump(`ip:${ip}`, nowMs)]);
  // Keep the table small: drop expired per-address rows.
  await prisma.loginThrottle.deleteMany({ where: { key: { startsWith: 'ip:' }, firstAt: { lt: new Date(nowMs - WINDOW_MS) } } });
}

export async function clearLoginFailures(ip: string) {
  await prisma.loginThrottle.deleteMany({ where: { key: `ip:${ip}` } });
}
