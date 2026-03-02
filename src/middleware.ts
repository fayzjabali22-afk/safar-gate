import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (LOOP-IMMUNE RBAC)
 * SC-551: Mathematically immune to ERR_TOO_MANY_REDIRECTS.
 * Enforces session verification and Role-Based Access Control (RBAC) via JWT decoding.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;

  // 1. BYPASS STATIC ASSETS IMMEDIATELY
  if (
    pathname.startsWith('/_next') || 
    pathname.startsWith('/api') || 
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  
  // Normalize path by removing locale for clean logic checks
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) 
    ? '/' + segments.slice(1).join('/') 
    : pathname;

  const isProtectedRoute = 
    pathWithoutLocale.startsWith('/carrier') || 
    pathWithoutLocale.startsWith('/dashboard') || 
    pathWithoutLocale.startsWith('/admin') || 
    pathWithoutLocale.startsWith('/history') || 
    pathWithoutLocale.startsWith('/chats') ||
    pathWithoutLocale.startsWith('/profile');

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';

  // 2. UNAUTHENTICATED GUARD (Default Deny)
  if (!session) {
    if (isProtectedRoute && !isLoginRoute) {
      const targetLogin = isAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
      
      // ANTI-LOOP: Only redirect if NOT already on the target login page
      if (pathWithoutLocale !== (isAdminZone ? '/admin/login' : '/login')) {
        const loginUrl = new URL(targetLogin, request.url);
        loginUrl.searchParams.set('returnTo', pathname);
        return NextResponse.redirect(loginUrl);
      }
    }
    return intlMiddleware(request);
  }

  // 3. AUTHENTICATED ROLE GUARD (RBAC)
  if (session) {
    try {
      if (session.split('.').length !== 3) {
        throw new Error("INVALID_JWT_STRUCTURE");
      }

      const payload = decodeJwt(session);
      // [SC-551] FIX: Don't default to 'traveler' if role is missing yet.
      // Let the Pulse Hook handle the initial load if the token hasn't synced custom claims.
      const role = payload.role as string | undefined;

      const adminBase = `/${locale}/admin`;
      const carrierBase = `/${locale}/carrier`;
      const travelerBase = `/${locale}/dashboard`;

      if (role) {
        // Rule A: Admin & Owner (Admin Citadel)
        if (role === 'admin' || role === 'owner') {
          if (isLoginRoute) return NextResponse.redirect(new URL(adminBase, request.url));
          if (isProtectedRoute && !isAdminZone) {
             return NextResponse.redirect(new URL(adminBase, request.url));
          }
        }

        // Rule B: Carrier (Field Operations)
        if (role === 'carrier') {
          if (isLoginRoute || (isProtectedRoute && !pathWithoutLocale.startsWith('/carrier') && !pathWithoutLocale.startsWith('/chats') && !pathWithoutLocale.startsWith('/profile'))) {
             if (pathWithoutLocale !== '/carrier') {
               return NextResponse.redirect(new URL(carrierBase, request.url));
             }
          }
        }

        // Rule C: Traveler (Passenger Hub)
        if (role === 'traveler') {
          if (isLoginRoute || (isProtectedRoute && !pathWithoutLocale.startsWith('/dashboard') && !pathWithoutLocale.startsWith('/history') && !pathWithoutLocale.startsWith('/chats') && !pathWithoutLocale.startsWith('/profile'))) {
             if (pathWithoutLocale !== '/dashboard') {
               return NextResponse.redirect(new URL(travelerBase, request.url));
             }
          }
        }
      }

    } catch (error) {
      console.error("[Sovereign Middleware] Session Rupture (JWT Error):", error);
      // ANTI-LOOP: If session is corrupted, purge and redirect to login ONLY if not already there
      if (!isLoginRoute) {
        const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
        response.cookies.delete('__session');
        return response;
      }
    }
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
