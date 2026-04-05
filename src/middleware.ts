import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse, type NextRequest } from 'next/server';
import { decodeJwt } from 'jose';
import { SOVEREIGN_MASTER_EMAIL } from './lib/constants';

/**
 * @file src/middleware.ts
 * @description THE REINFORCED SOVEREIGN BORDER GUARD (REINFORCED - SCR-987)
 * [SCR-987]: OFFICIAL EMAIL FIREWALL - Mandates @safaryat.net for all staff roles.
 * Protocol 30: Dictatorship of the Token. Protocol 16: Sterilized.
 */

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.url ? new URL(request.url) : { pathname: '/', search: '' };
  const session = request.cookies.get('__session')?.value;

  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) ? '/' + segments.slice(1).join('/') : pathname;

  const isAdminZone = pathWithoutLocale.startsWith('/admin');
  const isLoginRoute = pathWithoutLocale === '/login' || pathWithoutLocale === '/admin/login';
  
  // Protected Arteries
  const isProtectedRoute = isAdminZone || ['/carrier', '/dashboard', '/history', '/chats', '/profile', '/agent'].some(p => pathWithoutLocale.startsWith(p));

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

    // 🛡️ [THE SOVEREIGN FIREWALL]: Enforce official email domain for Elite Staff
    const isOfficialEmail = email.endsWith('@safaryat.net');
    const staffRoles = ['agent', 'admin', 'operations_manager', 'owner', 'developer'];
    
    if (staffRoles.includes(role) && !isOfficialEmail) {
      const response = NextResponse.redirect(new URL(`/${locale}/login?error=OFFICIAL_EMAIL_REQUIRED`, request.url));
      response.cookies.delete('__session');
      return response;
    }

    // --- 🛡️ DOMAIN 1: AGENT CLOUD ---
    if (role === 'agent') {
      const isAllowedAgentPath = pathWithoutLocale.startsWith('/agent') || 
                               pathWithoutLocale.startsWith('/chats') || 
                               pathWithoutLocale.startsWith('/profile');
      
      if (!isAllowedAgentPath) {
        return NextResponse.redirect(new URL(`/${locale}/agent`, request.url));
      }
      return intlMiddleware(request);
    }

    const isRootOwner = email === SOVEREIGN_MASTER_EMAIL.toLowerCase();
    const isAdminAllowed = isRootOwner || ['owner', 'admin', 'operations_manager', 'developer'].includes(role);

    // --- 🛡️ DOMAIN 2: ADMIN CITADEL ---
    if (isAdminZone) {
      if (!isAdminAllowed) {
        return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
      }
      if (isLoginRoute) return NextResponse.redirect(new URL(`/${locale}/admin`, request.url));
      return intlMiddleware(request);
    }

    // --- 🚗 DOMAIN 3: OPERATIONS ---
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
