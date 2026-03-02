import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (ULTIMATE STABILITY - SC-554)
 * Hardened to handle manual path entry and strict RBAC enforcement.
 * [SC-554-FIX]: Explicit fallback for the root owner email to prevent lockouts.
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

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';
  
  const isProtectedRoute = 
    isAdminZone || 
    pathWithoutLocale.startsWith('/carrier') || 
    pathWithoutLocale.startsWith('/dashboard') || 
    pathWithoutLocale.startsWith('/history') || 
    pathWithoutLocale.startsWith('/chats') ||
    pathWithoutLocale.startsWith('/profile');

  // --- 1. UNAUTHENTICATED GUARD (Default Deny) ---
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

  // --- 2. AUTHENTICATED ROLE GUARD (RBAC) ---
  if (session) {
    try {
      if (session.split('.').length !== 3) {
        throw new Error("INVALID_JWT_STRUCTURE");
      }

      const payload = decodeJwt(session);
      const role = payload.role as string | undefined;
      const email = payload.email as string | undefined;

      const adminBase = `/${locale}/admin`;
      const carrierBase = `/${locale}/carrier`;
      const travelerBase = `/${locale}/dashboard`;

      // [SC-554-FIX] SOVEREIGN OVERRIDE: The root owner always has access to Admin Zone
      const isRootOwner = email === 'owner@safar.com';

      if (role || isRootOwner) {
        // Rule A: Admin & Owner (The Citadel)
        if (role === 'admin' || role === 'owner' || isRootOwner) {
          if (isLoginRoute) return NextResponse.redirect(new URL(adminBase, request.url));
          // If admin is outside admin zone, pull them back to safety
          if (isProtectedRoute && !isAdminZone) {
             // Exception for profile/chats
             if (pathWithoutLocale.startsWith('/profile') || pathWithoutLocale.startsWith('/chats')) {
                return intlMiddleware(request);
             }
             return NextResponse.redirect(new URL(adminBase, request.url));
          }
          return intlMiddleware(request);
        }

        // Rule B: Carrier (The Field)
        if (role === 'carrier') {
          if (isLoginRoute || (isProtectedRoute && !pathWithoutLocale.startsWith('/carrier') && !pathWithoutLocale.startsWith('/chats') && !pathWithoutLocale.startsWith('/profile'))) {
             if (pathWithoutLocale !== '/carrier') {
               return NextResponse.redirect(new URL(carrierBase, request.url));
             }
          }
        }

        // Rule C: Traveler (The Hub)
        if (role === 'traveler') {
          if (isLoginRoute || (isProtectedRoute && !pathWithoutLocale.startsWith('/dashboard') && !pathWithoutLocale.startsWith('/history') && !pathWithoutLocale.startsWith('/chats') && !pathWithoutLocale.startsWith('/profile'))) {
             if (pathWithoutLocale !== '/dashboard') {
               return NextResponse.redirect(new URL(travelerBase, request.url));
             }
          }
        }
      }

    } catch (error) {
      console.error("[Sovereign Middleware] JWT Error:", error);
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
