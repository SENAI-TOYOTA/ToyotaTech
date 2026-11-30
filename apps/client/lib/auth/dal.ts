import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { normalizeAuthUser } from "@/lib/api/normalizers";

import {
  decodeSession,
  HAS_REAL_BACKEND,
  inferDemoRoleFromEmail,
  isManagementRole,
  normalizeUserRole,
  PUBLIC_API_BASE_URL,
  SESSION_COOKIE,
  TOKEN_COOKIE_KEY,
  type SessionUser,
  type UserRole,
} from "./session";

function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

function decodeJwtPayload(token: string): SessionUser | null {
  try {
    const parts = token.split(".");
    if (parts.length >= 2) {
      const decoded = JSON.parse(decodeBase64Url(parts[1])) as {
        email?: string;
        name?: string;
        unique_name?: string;
        username?: string;
        role?: string;
        exp?: number;
        "custom:role"?: string;
        "cognito:groups"?: string[];
        groups?: string[];
      };

      if (
        typeof decoded.exp === "number" &&
        decoded.exp * 1000 <= Date.now()
      ) {
        return null;
      }

      const email = (
        decoded.email ??
        decoded.unique_name ??
        decoded.username ??
        "cliente@toyota.com.br"
      ).toLowerCase();

      const explicitRole = normalizeUserRole(
        decoded.role ??
          decoded["custom:role"] ??
          decoded["cognito:groups"] ??
          decoded.groups,
      );

      const resolvedRole: UserRole =
        explicitRole ??
        (HAS_REAL_BACKEND ? "cliente" : inferDemoRoleFromEmail(email));

      return {
        email,
        name: decoded.name ?? (email.includes("@") ? email.split("@")[0] : email),
        role: resolvedRole,
      };
    }
  } catch {
    // Fallback for opaque or local dev tokens below
  }

  if (!HAS_REAL_BACKEND && token.startsWith("dev-jwt-")) {
    try {
      const raw = Buffer.from(
        token.slice("dev-jwt-".length),
        "base64",
      ).toString("utf8");
      if (raw.includes("@")) {
        return {
          email: raw,
          name: raw.split("@")[0],
          role: inferDemoRoleFromEmail(raw),
          isDemo: true,
        };
      }
    } catch {
      return null;
    }
  }

  if (!HAS_REAL_BACKEND && token === "demo-mock-token") {
    return {
      email: "demo@toyotatech.com.br",
      name: "Cliente Toyota",
      role: "cliente",
      isDemo: true,
    };
  }

  return null;
}

type BackendMeResult =
  | { status: "ok"; user: SessionUser }
  | { status: "unauthorized" }
  | { status: "unavailable" };

async function validateTokenWithBackend(token: string): Promise<BackendMeResult> {
  if (!HAS_REAL_BACKEND || !PUBLIC_API_BASE_URL) {
    return { status: "unavailable" };
  }

  try {
    const response = await fetch(`${PUBLIC_API_BASE_URL}/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    if (response.status === 401 || response.status === 403) {
      return { status: "unauthorized" };
    }

    if (!response.ok) {
      return { status: "unavailable" };
    }

    const payload = (await response.json()) as unknown;
    const normalized = normalizeAuthUser(payload);

    return {
      status: "ok",
      user: {
        email: normalized.email,
        name: normalized.name,
        role: normalized.role ?? "cliente",
      },
    };
  } catch {
    return { status: "unavailable" };
  }
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const jwtCookie =
    cookieStore.get(TOKEN_COOKIE_KEY)?.value ??
    cookieStore.get("token")?.value;
  const sessionCookie = cookieStore.get(SESSION_COOKIE)?.value;
  const decodedSession = sessionCookie ? decodeSession(sessionCookie) : null;

  if (jwtCookie) {
    const decodedJwt = decodeJwtPayload(jwtCookie);

    if (HAS_REAL_BACKEND) {
      const backendCheck = await validateTokenWithBackend(jwtCookie);
      if (backendCheck.status === "ok") {
        return {
          ...backendCheck.user,
          role: backendCheck.user.role ?? decodedJwt?.role ?? "cliente",
        };
      }
      if (backendCheck.status === "unauthorized") {
        return null;
      }
      return decodedJwt;
    }

    if (decodedJwt) {
      return {
        ...decodedJwt,
        isDemo: decodedJwt.isDemo || decodedSession?.isDemo,
      };
    }
  }

  if (decodedSession) {
    if (HAS_REAL_BACKEND && decodedSession.isDemo) {
      return null;
    }
    return decodedSession;
  }

  return null;
});

export async function requireSession(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireAdminSession(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) {
    redirect("/login?redirect=/admin");
  }

  if (isManagementRole(user.role)) {
    return user;
  }

  if (!HAS_REAL_BACKEND && user.isDemo) {
    return {
      ...user,
      role: "gestor",
    };
  }

  redirect("/cliente?forbidden=admin");
}
