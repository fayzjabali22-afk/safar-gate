import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (DIAMOND IMMUNITY - SC-667)
 * [SC-667]: Master Email diplomatic immunity enforced at edge. Case-insensitive security.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;

  // Static Assets & API Bypass
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) ? '/' + segments.slice(1).join('/') : pathname;

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';
  const isProtectedRoute = isAdminZone || ['/carrier', '/dashboard', '/history', '/chats', '/profile'].some(p => pathWithoutLocale.startsWith(p));

  // 1. ANONYMOUS GUARD
  if (!session) {
    if (isProtectedRoute && !isLoginRoute) {
      const targetLogin = isAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
      const loginUrl = new URL(targetLogin, request.url);
      const fullPath = pathname + search;
      loginUrl.searchParams.set('returnTo', fullPath);
      return NextResponse.redirect(loginUrl);
    }
    return intlMiddleware(request);
  }

  // 2. AUTHENTICATED HIERARCHY GUARD
  try {
    const payload = decodeJwt(session);
    const role = payload.role as string | undefined;
    const email = (payload.email as string || '').toLowerCase().trim();
    const isDeactivated = payload.isDeactivated as boolean | undefined;

    if (isDeactivated) {
      const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
      response.cookies.delete('__session');
      return response;
    }

    // [SC-667] MASTER IMMUNITY: Case-insensitive check
    const isRootOwner = email === 'fayz@safar.com';
    const isAdminAllowed = isRootOwner || ['owner', 'admin', 'moderator', 'support', 'operations_manager', 'developer'].includes(role || '');

    // ADMIN ZONE ENFORCEMENT
    if (isAdminAllowed) {
      if (!isAdminZone && !['/profile', '/chats'].some(p => pathWithoutLocale.startsWith(p))) {
        return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      }
      if (isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      return intlMiddleware(request);
    }

    // CARRIER ZONE ENFORCEMENT
    if (role === 'carrier') {
      if (isAdminZone || isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
    } 
    // TRAVELER ZONE ENFORCEMENT
    else if (role === 'traveler') {
      if (isAdminZone || isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
    } 
    // FALLBACK: Unknown role purging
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
