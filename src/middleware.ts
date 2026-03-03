import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (STERILIZED - SC-555-FINAL)
 * Hardened RBAC logic with Sovereign Immunity for the Root Owner.
 * Protocol 30: Backend-First Security.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;

  // 1. BYPASS STATIC ASSETS IMMEDIATELY
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) ? '/' + segments.slice(1).join('/') : pathname;

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';
  const isProtectedRoute = isAdminZone || ['/carrier', '/dashboard', '/history', '/chats', '/profile'].some(p => pathWithoutLocale.startsWith(p));

  // --- UNAUTHENTICATED GUARD ---
  if (!session) {
    if (isProtectedRoute && !isLoginRoute) {
      const targetLogin = isAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
      const loginUrl = new URL(targetLogin, request.url);
      loginUrl.setSearchParams && loginUrl.searchParams.set('returnTo', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return intlMiddleware(request);
  }

  // --- AUTHENTICATED ROLE GUARD (RBAC) ---
  try {
    const payload = decodeJwt(session);
    const role = payload.role as string | undefined;
    const email = payload.email as string | undefined;

    /**
     * [SC-555] SOVEREIGN IMMUNITY: 
     * Diplomatic immunity for the Root Owner email to bypass delayed token claims.
     * [ANTI-SLIP]: Force owner to Admin zone and prevent travelers from entering Admin.
     */
    const isRootOwner = email === 'owner@safar.com';

    if (isRootOwner || role === 'owner' || role === 'admin') {
      // Prevent Sovereign Slip: Keep Admin in Admin Zone
      if (!isAdminZone && !['/profile', '/chats'].some(p => pathWithoutLocale.startsWith(p))) {
        return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      }
      if (isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      return intlMiddleware(request);
    }

    // Standard User Routing (Strict Isolation)
    if (role === 'carrier') {
      if (isLoginRoute || isAdminZone) return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
    } else if (role === 'traveler') {
      if (isLoginRoute || isAdminZone) return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
    } else {
      // [SC-555]: No default fallback to 'traveler'. 
      // If session exists but no role recognized, purge and redirect to login.
      const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
      response.cookies.delete('__session');
      return response;
    }

  } catch (error) {
    // [Protocol 20] JWT Rupture recorded: execute bad session immediately
    console.error("[Sovereign Middleware] JWT Rupture recorded:", error);
    const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
    response.cookies.delete('__session');
    return response;
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
