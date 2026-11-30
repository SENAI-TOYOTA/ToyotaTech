import { NextResponse, type NextRequest } from "next/server";

import {
  HAS_REAL_BACKEND,
  isManagementRole,
  normalizeUserRole,
  SESSION_COOKIE,
  TOKEN_COOKIE_KEY,
} from "@/lib/auth/session";

function decodeBase64UrlEdge(segment: string): Record<string, unknown> | null {
  try {
    const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const json = atob(padded);
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function inspectJwtToken(rawToken: string): {
  expired: boolean;
  role: string | null;
} {
  const parts = rawToken.split(".");
  if (parts.length < 2) {
    return { expired: false, role: null };
  }

  const payload = decodeBase64UrlEdge(parts[1]);
  if (!payload) {
    return { expired: false, role: null };
  }

  const expired =
    typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
  const role = normalizeUserRole(
    payload.role ??
      payload["custom:role"] ??
      payload["cognito:groups"] ??
      payload.groups,
  );

  return { expired, role };
}

export function middleware(request: NextRequest) {
  const jwtCookie =
    request.cookies.get(TOKEN_COOKIE_KEY)?.value ??
    request.cookies.get("token")?.value;
  const sessionCookie = request.cookies.get(SESSION_COOKIE)?.value;

  if (!jwtCookie && !sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAdminRoute =
    request.nextUrl.pathname === "/admin" ||
    request.nextUrl.pathname.startsWith("/admin/");

  if (jwtCookie) {
    const { expired, role } = inspectJwtToken(jwtCookie);
    if (expired && !sessionCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("expired", "1");
      loginUrl.searchParams.set("redirect", request.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (isAdminRoute && HAS_REAL_BACKEND && !isManagementRole(role)) {
      const clientUrl = new URL("/cliente", request.url);
      clientUrl.searchParams.set("forbidden", "admin");
      return NextResponse.redirect(clientUrl);
    }
  } else if (isAdminRoute && HAS_REAL_BACKEND && sessionCookie) {
    const sessionPayload = decodeBase64UrlEdge(sessionCookie);
    const role = normalizeUserRole(sessionPayload?.role);
    if (!isManagementRole(role)) {
      const clientUrl = new URL("/cliente", request.url);
      clientUrl.searchParams.set("forbidden", "admin");
      return NextResponse.redirect(clientUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/cliente/:path*",
    "/acompanhamento",
    "/financiamento",
    "/garagem",
    "/perfil",
    "/loja",
    "/servicos/:path*",
    "/concessionarias",
    "/recompensas",
    "/noticias",
    "/notificacoes",
    "/admin/:path*",
    "/admin",
  ],
};
