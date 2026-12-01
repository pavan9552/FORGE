import { NextRequest, NextResponse } from 'next/server';
import { authMode, clientIp, cookieSecure, createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE_S, verifyPassword } from '@/lib/auth';
import { clearLoginFailures, loginBlockedFor, recordLoginFailure } from '@/lib/loginThrottle';

export async function POST(request: NextRequest) {
  const mode = authMode();
  if (mode === 'disabled-dev') return NextResponse.json({ ok: true, mode });
  if (mode === 'locked') {
    return NextResponse.json({ error: 'Login is not configured on this server. See DEPLOYMENT.md.' }, { status: 503 });
  }

  const ip = clientIp(request.headers);
  const wait = await loginBlockedFor(ip);
  if (wait > 0) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${Math.ceil(wait / 60)} min.` },
      { status: 429, headers: { 'Retry-After': String(wait) } },
    );
  }

  let password = '';
  try {
    const body = (await request.json()) as { password?: unknown };
    password = typeof body.password === 'string' ? body.password : '';
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  if (!password || password.length > 512) return NextResponse.json({ error: 'Enter your password' }, { status: 400 });

  const ok = await verifyPassword(password, process.env.FORGE_PASSWORD_HASH!.trim());
  if (!ok) {
    await recordLoginFailure(ip);
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  }

  await clearLoginFailures(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_S,
  });
  return res;
}
