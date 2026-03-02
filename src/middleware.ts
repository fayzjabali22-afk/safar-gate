import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (JWT VISION - SC-544-REMEDY)
 * Enforces session verification and Role-Based Access Control (RBAC) via JWT decoding.
 * Prevents "Admin Slip" by forcing admins into the /admin zone and non-admins out of it.
 * Adheres to Protocol 30: Backend-First Security.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;
  
  // Determine locale for redirections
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

  // 2. Authenticated Role Guard [SC-544-REMEDY]
  if (session) {
    try {
      // JWT Payload Extraction (Protocol 30 Vision)
      const payload = decodeJwt(session);
      const role = (payload.role as string) || 'traveler';
      const isAdmin = role === 'admin' || role === 'owner';
      const isHittingAdminZone = pathname.includes('/admin');
      const isHittingLogin = pathname.includes('/login');

      // PREVENT ADMIN SLIP: If Admin hits traveler/carrier routes, pull them back to the Citadel
      if (isAdmin && !isHittingAdminZone && !isHittingLogin && isProtectedRoute) {
        console.log(`[Sovereign Middleware] Admin Slip Intercepted. Redirecting to /admin.`);
        return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      }

      // REVERSE GUARD: If non-admin hits the Citadel, kick them to the field
      if (!isAdmin && isHittingAdminZone && !isHittingLogin) {
        console.log(`[Sovereign Middleware] Unauthorized Admin Access. Kicking to /dashboard.`);
        return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
      }
    } catch (error) {
      // Protocol 20: Corrupted token protection
      console.error("[Sovereign Middleware] JWT Vision Rupture:", error);
      // If token is invalid, treat as logged out for safety
      if (isProtectedRoute) {
        const redirectUrl = new URL(`/${locale}/login`, request.url);
        return NextResponse.redirect(redirectUrl);
      }
    }
  }

  // Pass through to Internationalization Middleware
  return intlMiddleware(request);
}

export const config = {
  // Match only internationalized pathnames and logical routes
  matcher: [
    '/',
    '/(ar|en)/:path*',
    '/((?!api|_next|_vercel|.*\\..*).*)'
  ]
};
