import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';
import { SOVEREIGN_MASTER_EMAIL } from './lib/constants';

/**
 * @file src/middleware.ts
 * @description THE REINFORCED SOVEREIGN BORDER GUARD (STERILIZED - V7.2)
 * [V7.2]: Hardened Agent Prison logic. Prevents leaking from /agent to /admin.
 * Protocol 16: Structural Hygiene. Protocol 30: Dictatorship of the Token.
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
  
  // Arterial Path Whitelist
  const isProtectedRoute = isAdminZone || isAgentZone || ['/carrier', '/dashboard', '/history', '/chats', '/profile'].some(p => pathWithoutLocale.startsWith(p));

  if (!session) {
    if (isProtectedRoute && !isLoginRoute) {
      const targetLogin = isAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
      const loginUrl = new URL(targetLogin, request.url);
      loginUrl.searchParams.set('returnTo', pathname + search);
      return NextResponse.redirect(loginUrl);
    }
    return intlMiddleware(request);
  }

  try {
    const payload = decodeJwt(session);
    const role = (payload.role as string || '').toLowerCase();
    const email = (payload.email as string || '').toLowerCase().trim();
    const isDeactivated = !!payload.isDeactivated;

    if (isDeactivated) {
      const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
      response.cookies.delete('__session');
      return response;
    }

    const isRootOwner = email === SOVEREIGN_MASTER_EMAIL.toLowerCase();
    const isAdminAllowed = isRootOwner || ['owner', 'admin', 'operations_manager', 'developer'].includes(role);
    const isAgentAllowed = role === 'agent' || isAdminAllowed;

    // --- 🛡️ DOMAIN 1: ADMIN CITADEL ---
    if (isAdminZone) {
      // Agents (who are not admins) are strictly forbidden from the Citadel
      if (!isAdminAllowed || role === 'agent') {
        const fallback = role === 'agent' ? `/${locale}/agent` : `/${locale}/dashboard`;
        return NextResponse.redirect(new URL(fallback, request.url));
      }
      if (isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      return intlMiddleware(request);
    }

    // --- 🛰️ DOMAIN 2: AGENT NODE ---
    if (isAgentZone) {
      if (!isAgentAllowed) {
        return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
      }
      return intlMiddleware(request);
    }

    // --- 🚗 DOMAIN 3: FIELD OPERATIONS ---
    if (role === 'agent') {
        // [AGENT PRISON]: Agents must stay in their node or login portal
        if (pathWithoutLocale.startsWith('/dashboard') || pathWithoutLocale.startsWith('/carrier') || isLoginRoute) {
            return NextResponse.redirect(new URL(`/${locale}/agent`, request.url));
        }
    }

    if (role === 'carrier' && (pathWithoutLocale.startsWith('/dashboard') || isAgentZone || isLoginRoute)) {
      return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
    } 
    
    if (role === 'traveler' && (pathWithoutLocale.startsWith('/carrier') || isAgentZone || isLoginRoute)) {
      return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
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
