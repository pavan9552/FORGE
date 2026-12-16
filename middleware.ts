import { proxy } from '@/proxy';
import type { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export const config = {
  matcher: [
    '/api/:path*',
    '/uploads/:path*',
    '/((?!api/|_next/static|_next/image|favicon\\.ico|icons/|manifest\\.json|sw\\.js|.*\\.(?:png|svg|ico|webp|woff2?)$).*)',
  ],
};

export function middleware(request: NextRequest) {
  return proxy(request);
}