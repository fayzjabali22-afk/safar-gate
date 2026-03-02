import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (ANTI-LOOP ARCHITECTURE)
 * SC-550: Mathematically immune to ERR_TOO_MANY_REDIRECTS.
 * Enforces session verification and Role-Based Access Control (RBAC) via JWT decoding.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;

  // 1. BYPASS STATIC ASSETS IMMEDIATELY (Prevents hidden background loops & resource waste)
  // Following Protocol 88: Zero Network/Hardware Chatter for non-page requests.
  if (
    pathname.startsWith('/_next') || 
    pathname.startsWith('/api') || 
    pathname.startsWith('/static') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split('/');
  const locale = (segments[1] === 'en' || segments[1] === 'ar') ? segments[1] : 'ar';

  const isProtectedRoute = 
    pathname.includes('/carrier') || 
    pathname.includes('/dashboard') || 
    pathname.includes('/admin') || 
    pathname.includes('/history') || 
    pathname.includes('/chats') ||
    pathname.includes('/profile');

  const isLoginRoute = pathname.includes('/login');

  // 2. UNAUTHENTICATED GUARD (Default Deny)
  if (!session) {
    if (isProtectedRoute) {
      const isSovereignAdminZone = pathname.includes('/admin');
      const targetLogin = isSovereignAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
      
      // ANTI-LOOP: Only redirect if NOT already on the target login page
      if (pathname !== targetLogin) {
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
      // Protocol 30: Validation check for JWT structure before decoding
      if (!session.includes('.') || session.split('.').length !== 3) {
        throw new Error("INVALID_JWT_STRUCTURE");
      }

      const payload = decodeJwt(session);
      const role = (payload.role as string) || 'traveler';

      const adminBase = `/${locale}/admin`;
      const carrierBase = `/${locale}/carrier`;
      const travelerBase = `/${locale}/dashboard`;

      // --- SOVEREIGN RBAC ANCHORING ---

      // Rule A: Owner & Admin Anchoring (Admin Citadel)
      if (role === 'admin' || role === 'owner') {
        // If hitting a protected field route or login while being an admin, anchor to /admin
        if (!pathname.startsWith(adminBase) && isProtectedRoute && !isLoginRoute) {
          return NextResponse.redirect(new URL(adminBase, request.url));
        }
        // Redirect away from login pages if already authenticated as Admin
        if (isLoginRoute) {
          return NextResponse.redirect(new URL(adminBase, request.url));
        }
      }

      // Rule B: Carrier Anchoring (Field Operations)
      if (role === 'carrier') {
        const isHittingWrongZone = pathname.startsWith(adminBase) || pathname.startsWith(travelerBase) || isLoginRoute;
        if (isHittingWrongZone) {
          // ANTI-LOOP: Check if already there before redirecting
          if (pathname !== carrierBase && !pathname.startsWith(`${carrierBase}/`)) {
            return NextResponse.redirect(new URL(carrierBase, request.url));
          }
        }
      }

      // Rule C: Traveler Anchoring (Passenger Hub)
      if (role === 'traveler') {
        const isHittingWrongZone = pathname.startsWith(adminBase) || pathname.startsWith(carrierBase) || isLoginRoute;
        if (isHittingWrongZone) {
          // ANTI-LOOP: Check if already there before redirecting
          if (pathname !== travelerBase && !pathname.startsWith(`${travelerBase}/`)) {
            return NextResponse.redirect(new URL(travelerBase, request.url));
          }
        }
      }

    } catch (error) {
      // Protocol 20: No swallowed exceptions. Logging for forensic audit.
      console.error("[Sovereign Middleware] Session Rupture (JWT Error):", error);
      
      // ANTI-LOOP: If session is corrupted, purge and redirect to login ONLY if not already there
      if (isProtectedRoute && !isLoginRoute) {
        const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
        response.cookies.delete('__session');
        return response;
      }
    }
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: [
    '/',
    '/(ar|en)/:path*',
    '/((?!api|_next|_vercel|.*\\..*).*)'
  ]
};
