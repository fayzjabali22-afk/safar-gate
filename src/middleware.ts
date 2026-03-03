import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (SC-560-SYNC)
 * Protocol 30: Recognizing Staff Roles (Moderator/Support) in the Admin Zone.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;

  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) ? '/' + segments.slice(1).join('/') : pathname;

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';
  const isProtectedRoute = isAdminZone || ['/carrier', '/dashboard', '/history', '/chats', '/profile'].some(p => pathWithoutLocale.startsWith(p));

  if (!session) {
    if (isProtectedRoute && !isLoginRoute) {
      const targetLogin = isAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
      const loginUrl = new URL(targetLogin, request.url);
      loginUrl.searchParams.set('returnTo', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return intlMiddleware(request);
  }

  try {
    const payload = decodeJwt(session);
    const role = payload.role as string | undefined;
    const email = payload.email as string | undefined;

    const isRootOwner = email === 'owner@safar.com';
    // [SC-560] REINFORCED: Allowing staff roles to pass the admin guard
    const isAdminAllowed = isRootOwner || ['owner', 'admin', 'moderator', 'support'].includes(role || '');

    if (isAdminAllowed) {
      if (!isAdminZone && !['/profile', '/chats'].some(p => pathWithoutLocale.startsWith(p))) {
        return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      }
      if (isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      return intlMiddleware(request);
    }

    if (role === 'carrier') {
      if (isAdminZone || isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
    } 
    else if (role === 'traveler') {
      if (isAdminZone || isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
    } 
    else {
      const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
      response.cookies.delete('__session');
      return response;
    }

  } catch (error) {
    console.error("[Sovereign Middleware] JWT Rupture:", error);
    const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
    response.cookies.delete('__session');
    return response;
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
