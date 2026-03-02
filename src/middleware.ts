import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (JWT VISION - SC-548-REMEDY)
 * Enforces session verification and Role-Based Access Control (RBAC) via JWT decoding.
 * [FIX]: Added robustness against malformed/truncated JWTs to prevent JSON parsing crashes.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;
  
  const segments = pathname.split('/');
  const locale = (segments[1] === 'en' || segments[1] === 'ar') ? segments[1] : 'ar';

  const isProtectedRoute = 
    pathname.includes('/carrier') || 
    pathname.includes('/dashboard') || 
    pathname.includes('/admin') || 
    pathname.includes('/history') || 
    pathname.includes('/chats') ||
    pathname.includes('/profile');

  // 1. Unauthenticated Guard
  if (isProtectedRoute && !session) {
    const isSovereignAdminZone = pathname.includes('/admin');
    const targetLogin = isSovereignAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
    const loginUrl = new URL(targetLogin, request.url);
    loginUrl.searchParams.set('returnTo', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Authenticated Role Guard
  if (session) {
    try {
      // [FIX]: Ensure JWT structure is valid (3 segments) before decoding to prevent 'Unexpected end of JSON input'
      if (!session.includes('.') || session.split('.').length !== 3) {
          throw new Error("INVALID_JWT_STRUCTURE");
      }

      const payload = decodeJwt(session);
      const role = (payload.role as string) || 'traveler';
      const isAdmin = role === 'admin' || role === 'owner';
      const isHittingAdminZone = pathname.includes('/admin');
      const isHittingLogin = pathname.includes('/login');

      // Admin Lock-in: Admins are forced to stay in /admin
      if (isAdmin && !isHittingAdminZone && !isHittingLogin && isProtectedRoute) {
        return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      }

      // Guest Repulsion: Travelers/Carriers cannot hit /admin
      if (!isAdmin && isHittingAdminZone && !isHittingLogin) {
        return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
      }
    } catch (error) {
      console.error("[Sovereign Middleware] JWT Vision Rupture (Possible Truncation):", error);
      if (isProtectedRoute) {
        const redirectUrl = new URL(`/${locale}/login`, request.url);
        // [FIX]: Clear corrupted cookie to allow clean re-login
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
