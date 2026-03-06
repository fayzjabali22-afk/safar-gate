import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE REINFORCED SOVEREIGN BORDER GUARD (DIAMOND IMMUNITY - SC-674)
 * [SC-674]: Enforced Hard Deny for Admin Zones. Absolute isolation from Carrier/Traveler sectors.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;

  // 1. Static Assets & API Bypass
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) ? '/' + segments.slice(1).join('/') : pathname;

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';
  const isProtectedRoute = isAdminZone || ['/carrier', '/dashboard', '/history', '/chats', '/profile'].some(p => pathWithoutLocale.startsWith(p));

  // 2. ANONYMOUS GUARD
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

  // 3. AUTHENTICATED HIERARCHY GUARD (HARD DENY)
  try {
    const payload = decodeJwt(session);
    const role = payload.role as string | undefined;
    const email = (payload.email as string || '').toLowerCase().trim();
    const isDeactivated = payload.isDeactivated as boolean | undefined;

    // Security Kill-switch
    if (isDeactivated) {
      const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
      response.cookies.delete('__session');
      return response;
    }

    const isRootOwner = email === 'fayz@safar.com';
    const isAdminAllowed = isRootOwner || ['owner', 'admin', 'moderator', 'support', 'operations_manager', 'developer'].includes(role || '');

    // [SC-674] ADMIN ZONE HARD DENY: Absolute isolation from non-admin roles
    if (isAdminZone) {
      if (!isAdminAllowed) {
        // Force redirect unauthorized roles to their respective home sectors
        const fallback = role === 'carrier' ? `/${locale}/carrier` : `/${locale}/dashboard`;
        return NextResponse.redirect(new URL(fallback, request.url));
      }
      // Logins are blocked for already authenticated admins to prevent session loops
      if (isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      return intlMiddleware(request);
    }

    // CARRIER SECTOR PROTECTION
    if (role === 'carrier') {
      if (pathWithoutLocale.startsWith('/dashboard') || isLoginRoute) {
        return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
      }
    } 
    // TRAVELER SECTOR PROTECTION
    else if (role === 'traveler') {
      if (pathWithoutLocale.startsWith('/carrier') || isLoginRoute) {
        return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
      }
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
