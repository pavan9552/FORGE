import { NextRequest, NextResponse } from 'next/server';
import { authMode, SESSION_COOKIE, verifySessionToken } from '@/lib/auth';

/** Public: tells the login page whether login is configured and whether you're signed in. */
export async function GET(request: NextRequest) {
  const mode = authMode();
  return NextResponse.json(
    { mode, signedIn: mode === 'disabled-dev' || verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
