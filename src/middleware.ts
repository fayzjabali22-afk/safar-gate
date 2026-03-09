import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';
import { SOVEREIGN_MASTER_EMAIL } from './lib/constants';

/**
 * @file src/middleware.ts
 * @description THE REINFORCED SOVEREIGN BORDER GUARD (DIAMOND IMMUNITY - SCR-702 V1.0)
 * [SCR-702]: Integrated Agent Zone protection and Proxy Pulse redirection.
 * [SC-701]: Updated Admin Zone whitelist to include 'agent' role.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = request.cookies.get('__session')?.value;

  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) ? '/' + segments.slice(1).join('/') : pathname;

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isAgentZone = pathWithoutLocale.startsWith('/agent');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';
  const isProtectedRoute = isAdminZone || isAgentZone || ['/carrier', '/dashboard', '/history', '/chats', '/profile'].some(p => pathWithoutLocale.startsWith(p));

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

    const isRootOwner = email === SOVEREIGN_MASTER_EMAIL.toLowerCase();
    const isAdminAllowed = isRootOwner || ['owner', 'admin', 'moderator', 'support', 'operations_manager', 'developer'].includes(role || '');
    const isAgentAllowed = role === 'agent' || isAdminAllowed;

    if (isAdminZone) {
      if (!isAdminAllowed) {
        const fallback = role === 'carrier' ? `/${locale}/carrier` : `/${locale}/dashboard`;
        return NextResponse.redirect(new URL(fallback, request.url));
      }
      if (isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      return intlMiddleware(request);
    }

    if (isAgentZone) {
      if (!isAgentAllowed) {
        const fallback = role === 'carrier' ? `/${locale}/carrier` : `/${locale}/dashboard`;
        return NextResponse.redirect(new URL(fallback, request.url));
      }
      return intlMiddleware(request);
    }

    if (role === 'carrier') {
      if (pathWithoutLocale.startsWith('/dashboard') || isAgentZone || isLoginRoute) {
        return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
      }
    } 
    else if (role === 'traveler') {
      if (pathWithoutLocale.startsWith('/carrier') || isAgentZone || isLoginRoute) {
        return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
      }
    }
    else if (role === 'agent') {
      if (pathWithoutLocale.startsWith('/dashboard') || pathWithoutLocale.startsWith('/carrier') || isLoginRoute) {
        return NextResponse.redirect(new URL(`/${locale}/agent`, request.url));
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
