export const SESSION_COOKIE = "toyotatech.session";
export const TOKEN_COOKIE_KEY = "toyotatech.token";
export const REFRESH_TOKEN_COOKIE_KEY = "toyotatech.refreshToken";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

export type UserRole =
  | "cliente"
  | "operador"
  | "supervisor"
  | "admin"
  | "gestor";

export const MANAGEMENT_ROLES: readonly UserRole[] = [
  "admin",
  "supervisor",
  "operador",
  "gestor",
];

export const HAS_REAL_BACKEND = Boolean(
  process.env.NEXT_PUBLIC_API_URL?.trim(),
);

export const PUBLIC_API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL?.trim() || ""
).replace(/\/$/, "");

export interface SessionUser {
  email: string;
  name: string;
  role?: UserRole;
  isDemo?: boolean;
}

const VALID_ROLES: Record<string, UserRole> = {
  cliente: "cliente",
  customer: "cliente",
  user: "cliente",
  operador: "operador",
  operator: "operador",
  supervisor: "supervisor",
  gestor: "gestor",
  manager: "gestor",
  admin: "admin",
  administrator: "admin",
};

export function normalizeUserRole(raw: unknown): UserRole | null {
  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    return VALID_ROLES[normalized] ?? null;
  }

  if (Array.isArray(raw)) {
    const mapped = raw
      .map((entry) => normalizeUserRole(entry))
      .filter((entry): entry is UserRole => entry !== null);

    const priority: UserRole[] = [
      "admin",
      "supervisor",
      "operador",
      "gestor",
      "cliente",
    ];
    for (const candidate of priority) {
      if (mapped.includes(candidate)) {
        return candidate;
      }
    }
  }

  return null;
}

export function isManagementRole(role?: string | null): boolean {
  const normalized = normalizeUserRole(role);
  return normalized !== null && MANAGEMENT_ROLES.includes(normalized);
}

export function inferDemoRoleFromEmail(email: string): UserRole {
  const lower = email.toLowerCase();
  if (lower.includes("admin")) return "admin";
  if (lower.includes("supervisor")) return "supervisor";
  if (lower.includes("operador")) return "operador";
  if (lower.includes("gestor")) return "gestor";
  return "cliente";
}

export function encodeSession(user: SessionUser): string {
  return Buffer.from(JSON.stringify(user), "utf8").toString("base64url");
}

export function decodeSession(raw: string | undefined): SessionUser | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    ) as Partial<SessionUser>;

    if (typeof parsed.email !== "string" || !parsed.email.includes("@")) {
      return null;
    }

    const explicitRole = normalizeUserRole(parsed.role);
    const resolvedRole: UserRole =
      explicitRole ??
      (HAS_REAL_BACKEND ? "cliente" : inferDemoRoleFromEmail(parsed.email));

    return {
      email: parsed.email,
      name: parsed.name?.trim() || "",
      role: resolvedRole,
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

export function getDisplayName(user: SessionUser): string {
  return user.name || user.email.split("@")[0];
}

export function getInitials(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) {
    return "T";
  }
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}
