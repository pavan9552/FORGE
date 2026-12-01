import { NextResponse, type NextRequest } from 'next/server';
import { authMode, SESSION_COOKIE, verifySessionToken } from '@/lib/auth';

/**
 * Gatekeeper for the whole app (Next.js 16 "proxy", Node.js runtime).
 *  - Requires the owner session on every page and API route.
 *  - Blocks cross-site state-changing requests (CSRF) by checking Origin.
 *  - Leaves public: login, health check, Apple Health ingest (token-authenticated)
 *    and static assets (excluded via `matcher`).
 */
const PUBLIC_PAGES = new Set(['/login']);
const PUBLIC_API = new Set(['/api/auth/login', '/api/auth/status', '/api/health', '/api/integrations/apple-health']);

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser clients (curl, Shortcuts) send no Origin
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isApi = pathname.startsWith('/api/');
  const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);

  if (isApi && mutating && pathname !== '/api/integrations/apple-health' && !sameOrigin(req)) {
    return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 });
  }

  const mode = authMode();
  if (mode === 'disabled-dev') return NextResponse.next();

  if (PUBLIC_PAGES.has(pathname) || PUBLIC_API.has(pathname)) return NextResponse.next();

  if (mode === 'locked') {
    if (isApi) {
      return NextResponse.json(
        { error: 'FORGE is locked: set FORGE_PASSWORD_HASH and FORGE_SESSION_SECRET (see DEPLOYMENT.md).' },
        { status: 503 },
      );
    }
    return NextResponse.redirect(new URL('/login', req.url));
  }

  if (verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  if (isApi) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  const login = new URL('/login', req.url);
  const next = `${pathname}${search}`;
  if (next !== '/' && next !== '/login') login.searchParams.set('next', next);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    // Every API route is checked — including ones ending in .png/.jpg such as
    // /api/photos/file/<name>.png (private progress photos).
    '/api/:path*',
    // Legacy photo files that live under public/uploads are private too.
    '/uploads/:path*',
    // Pages, skipping static assets so CSS/JS/icons load on the login page.
    '/((?!api/|_next/static|_next/image|favicon\\.ico|icons/|manifest\\.json|sw\\.js|.*\\.(?:png|svg|ico|webp|woff2?)$).*)',
  ],
};
