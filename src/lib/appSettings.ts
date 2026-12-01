/**
 * Server-side JSON settings stored in the database (AppSetting table).
 * Replaces the old data/*.json files so FORGE works on hosts without a
 * writable disk (Vercel).
 */
import { prisma } from '@/lib/prisma';

export async function readSetting<T>(key: string): Promise<T | null> {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export async function writeSetting(key: string, value: unknown): Promise<void> {
  const json = JSON.stringify(value);
  await prisma.appSetting.upsert({ where: { key }, update: { value: json }, create: { key, value: json } });
}
