import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (JWT VISION - SC-548-REMEDY-HOTFIX)
 * Enforces session verification and Role-Based Access Control (RBAC) via JWT decoding.
 * [FIX]: Explicitly defines zones for Owner, Carrier, and Traveler to prevent redirect loops.
 * [FIX]: Added robustness against malformed/truncated JWTs to prevent JSON parsing crashes.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;
  
  const segments = pathname.split('/');
  const locale = (segments[1] === 'en' || segments[1] === 'ar') ? segments[1] : 'ar';

  // [SC-548-FIX]: Define strictly protected zones
  const isProtectedRoute = 
    pathname.includes('/carrier') || 
    pathname.includes('/dashboard') || 
    pathname.includes('/admin') || 
    pathname.includes('/history') || 
    pathname.includes('/chats') ||
    pathname.includes('/profile');

  // [SC-548-FIX]: Define public auth zones to break redirect loops
  const isHittingLogin = pathname.includes('/login');

  // 1. Unauthenticated Guard
  if (isProtectedRoute && !session && !isHittingLogin) {
    const isSovereignAdminZone = pathname.includes('/admin');
    const targetLogin = isSovereignAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
    const loginUrl = new URL(targetLogin, request.url);
    loginUrl.searchParams.set('returnTo', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Authenticated Role Guard (RBAC)
  if (session) {
    try {
      if (!session.includes('.') || session.split('.').length !== 3) {
          throw new Error("INVALID_JWT_STRUCTURE");
      }

      const payload = decodeJwt(session);
      const role = (payload.role as string) || 'traveler';
      
      const isHittingAdminZone = pathname.includes('/admin');
      const isHittingCarrierZone = pathname.includes('/carrier');
      const isHittingTravelerZone = pathname.includes('/dashboard') || pathname.includes('/history');

      // Let login flows proceed to be handled by the UI Logic (fixes loops during auth setup)
      if (isHittingLogin) return intlMiddleware(request);

      // --- SOVEREIGN RBAC ENFORCEMENT ---
      
      // Rule 1: Admins/Owners are anchored to the Admin Citadel
      const isAdmin = role === 'admin' || role === 'owner';
      if (isAdmin && !isHittingAdminZone && isProtectedRoute) {
        return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      }

      // Rule 2: Carriers are anchored to the Carrier Field Operations
      if (role === 'carrier' && !isHittingCarrierZone && isProtectedRoute) {
        return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
      }

      // Rule 3: Travelers are anchored to the Traveler Dashboard
      if (role === 'traveler' && (isHittingAdminZone || isHittingCarrierZone)) {
        return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
      }

    } catch (error) {
      console.error("[Sovereign Middleware] JWT Vision Rupture:", error);
      if (isProtectedRoute) {
        const redirectUrl = new URL(`/${locale}/login`, request.url);
        const response = NextResponse.redirect(redirectUrl);
        response.cookies.set('__session', '', { maxAge: 0 });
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
