import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * @file src/middleware.ts
 * @description THE SOVEREIGN BORDER GUARD (PROTOCOL 30 - SC-544-SYNC)
 * Enforces session verification via cookies before allowing access to protected routes.
 * [FIX]: Added smart redirection for Admin vs User login zones.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Define Sovereign Protected Zones
  const isProtectedRoute = 
    pathname.includes('/carrier') || 
    pathname.includes('/dashboard') || 
    pathname.includes('/admin') || 
    pathname.includes('/history') || 
    pathname.includes('/chats') ||
    pathname.includes('/profile');

  // Read the Sovereign Session Cookie
  const session = request.cookies.get('__session')?.value;

  if (isProtectedRoute && !session) {
    // Protocol 30: Default Deny. If no session cookie, kick to login immediately.
    const segments = pathname.split('/');
    const locale = segments[1] === 'en' ? 'en' : 'ar';
    
    // [FIX]: Determine the correct login portal based on the target zone
    const isSovereignAdminZone = pathname.includes('/admin');
    const targetLogin = isSovereignAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
    
    const loginUrl = new URL(targetLogin, request.url);
    // Preserving return path for better UX after login
    loginUrl.searchParams.set('returnTo', pathname);
    
    return NextResponse.redirect(loginUrl);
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
