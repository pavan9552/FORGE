import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/** Public liveness/readiness check for Docker and uptime monitors. Exposes no user data. */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ status: 'error', database: 'unreachable' }, { status: 503 });
  }
}
