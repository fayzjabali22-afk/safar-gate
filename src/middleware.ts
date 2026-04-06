import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';
import { SOVEREIGN_MASTER_EMAIL } from './lib/constants';

/**
 * @file src/middleware.ts
 * @description THE REINFORCED SOVEREIGN BORDER GUARD (STERILIZED - SCR-987)
 * Protocol 16: Diamond Sterilization Applied.
 * Protocol 30: Dictatorship of the Token.
 */

const intlMiddleware = createMiddleware(routing);

// 🛠️ [Helper: URL Parser] - التطهير الهيكلي لمنع التكرار
function parseSovereignPath(url: string) {
  const { pathname, search } = new URL(url);
  const segments = pathname.split('/').filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) 
    ? '/' + segments.slice(1).join('/') 
    : pathname;
    
  return { pathname, search, locale, pathWithoutLocale };
}

export default function middleware(request: NextRequest) {
  const { pathname, search, locale, pathWithoutLocale } = parseSovereignPath(request.url);
  const session = request.cookies.get('__session')?.value;

  // 1. 🛡️ [Static & API Bypass] - حماية الموارد (P88)
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';
  const isProtectedRoute = isAdminZone || ['/carrier', '/dashboard', '/history', '/chats', '/profile', '/agent'].some(p => pathWithoutLocale.startsWith(p));

  // 2. 🛡️ [Anonymous Access Control]
  if (!session) {
    if (isProtectedRoute && !isLoginRoute) {
      const target = isAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
      const redirectUrl = new URL(target, request.url);
      redirectUrl.searchParams.set('returnTo', pathname + search);
      return NextResponse.redirect(redirectUrl);
    }
    return intlMiddleware(request);
  }

  try {
    const payload = decodeJwt(session);
    const email = (payload.email as string || '').toLowerCase().trim();
    const role = (payload.role as string || '').toLowerCase();
    
    // 3. 🛡️ [Security Check: Deactivation]
    if (!!payload.isDeactivated) {
      const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
      response.cookies.delete('__session');
      return response;
    }

    // 4. 🛡️ [The Sovereign Firewall]: Official Domain Enforcement
    // [SCR-987]: Elite roles MUST use @safaryat.net
    const isOfficialEmail = email.endsWith('@safaryat.net');
    const eliteRoles = ['agent', 'admin', 'operations_manager', 'owner', 'developer'];
    
    if (eliteRoles.includes(role) && !isOfficialEmail) {
      const response = NextResponse.redirect(new URL(`/${locale}/login?error=OFFICIAL_EMAIL_REQUIRED`, request.url));
      response.cookies.delete('__session');
      return response;
    }

    // 5. 🛡️ [Domain Isolation Logic]
    
    // AGENT CLOUD
    if (role === 'agent') {
      const isAgentZone = ['/agent', '/chats', '/profile'].some(p => pathWithoutLocale.startsWith(p));
      if (!isAgentZone) return NextResponse.redirect(new URL(`/${locale}/agent`, request.url));
      return intlMiddleware(request);
    }

    // ADMIN CITADEL
    const isRootOwner = email === SOVEREIGN_MASTER_EMAIL.toLowerCase();
    const hasAdminPower = isRootOwner || ['owner', 'admin', 'operations_manager', 'developer'].includes(role);

    if (isAdminZone) {
      if (!hasAdminPower) return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
      if (isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      return intlMiddleware(request);
    }

    // CARRIER & TRAVELER AUTO-ROUTING
    if (role === 'carrier' && (pathWithoutLocale === '/' || pathWithoutLocale.startsWith('/dashboard'))) {
      return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
    } 
    
    if (role === 'traveler' && (pathWithoutLocale === '/' || pathWithoutLocale.startsWith('/carrier'))) {
      return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
    }

  } catch (error) {
    const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
    response.cookies.delete('__session');
    return response;
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
