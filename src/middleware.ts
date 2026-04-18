import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { NextResponse, type NextRequest } from "next/server";
import { decodeJwt } from "jose";
import { SOVEREIGN_MASTER_EMAIL, ELITE_ROLES, PROTECTED_ROUTES } from "./lib/constants";

/**
 * @file src/middleware.ts
 * @description THE REINFORCED SOVEREIGN BORDER GUARD (STERILIZED - V17.0 - SCR-081)
 * [SCR-081]: Hardened Role Enforcement. Prevents cross-role access.
 * Protocol 30: Dictatorship of the Token.
 */

const intlMiddleware = createMiddleware(routing);

function parseSovereignPath(url: string) {
  const { pathname, search } = new URL(url);
  const segments = pathname.split("/").filter(Boolean);
  const locale = routing.locales.includes(segments[0] as any) ? segments[0] : routing.defaultLocale;
  const pathWithoutLocale = routing.locales.includes(segments[0] as any) ? "/" + segments.slice(1).join("/") : pathname;

  return { pathname, search, locale, pathWithoutLocale };
}

export default function middleware(request: NextRequest) {
  const { pathname, search, locale, pathWithoutLocale } = parseSovereignPath(request.url);
  const session = request.cookies.get("__session")?.value;

  // 1. 🛡️ Static & API Bypass
  if (pathname.startsWith("/_next") || pathname.startsWith("/api") || pathname.includes(".")) {
    return NextResponse.next();
  }

  const isAdminZone = pathWithoutLocale.startsWith("/admin");
  const isLoginRoute = pathWithoutLocale === "/login" || pathWithoutLocale === "/admin/login";
  const isProtectedRoute = PROTECTED_ROUTES.some((p) => pathWithoutLocale.startsWith(p));

  // 2. 🛡️ Anonymous Access Control with Smart Role Inference
  if (!session) {
    if (isProtectedRoute && !isLoginRoute) {
      const target = isAdminZone ? `/${locale}/admin/login` : `/${locale}/login`;
      const redirectUrl = new URL(target, request.url);
      
      // Preserve return path
      redirectUrl.searchParams.set("returnTo", pathname + search);
      
      // [SCR-081] ROBUST INFERENCE: Default to traveler unless specifically in carrier territory.
      if (!isAdminZone) {
        if (pathWithoutLocale.startsWith('/carrier')) {
          redirectUrl.searchParams.set("role", "carrier");
        } else {
          redirectUrl.searchParams.set("role", "traveler");
        }
      }

      return NextResponse.redirect(redirectUrl);
    }
    return intlMiddleware(request);
  }

  try {
    const payload = decodeJwt(session);
    const email = ((payload.email as string) || "").toLowerCase().trim();
    const role = ((payload.role as string) || "").toLowerCase();

    // [SCR-2026-045] MW_AUDIT
    console.log(`MW_AUDIT: [${email}] [${role}] [Target: ${pathWithoutLocale}]`);

    // 3. 🛡️ Security Check (Deactivated Account)
    if (!!payload.isDeactivated) {
      const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
      response.cookies.delete("__session");
      return response;
    }

    // 4. 🛡️ The Sovereign Firewall (Official Email for Staff)
    const isRootOwner = email === SOVEREIGN_MASTER_EMAIL.toLowerCase();
    const isOfficialEmail = email.endsWith("@safaryat.net") || email.endsWith("@safar-gate.com");

    if (ELITE_ROLES.includes(role as any) && !isOfficialEmail && !isRootOwner) {
      const response = NextResponse.redirect(new URL(`/${locale}/login?error=OFFICIAL_EMAIL_REQUIRED`, request.url));
      response.cookies.delete("__session");
      return response;
    }

    // 5. 🛡️ Absolute Role Enforcement (CROSS-ROLE BLOCKING)
    const hasAdminPower = isRootOwner || ["owner", "admin", "developer"].includes(role);

    if (isAdminZone && !hasAdminPower) {
      return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
    }

    // ✅ FORCE CARRIER TO CARRIER HUB
    if (role === "carrier") {
        if (pathWithoutLocale === "/chats") {
            return NextResponse.redirect(new URL(`/${locale}/carrier/chats`, request.url));
        }
        // [SCR-081]: Prevent carriers from seeing the public dashboard to avoid state confusion
        if (pathWithoutLocale === "/dashboard" || pathWithoutLocale === "/") {
            return NextResponse.redirect(new URL(`/${locale}/carrier`, request.url));
        }
    }

    // ✅ FORCE TRAVELER TO TRAVELER HUB
    if (role === "traveler") {
        if (pathWithoutLocale.startsWith("/carrier")) {
            return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
        }
    }

  } catch (error) {
    console.error(`MW_CRASH: Auth rupture for session.`, error);
    const response = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
    response.cookies.delete("__session");
    return response;
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
