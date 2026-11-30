import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

import {
  HAS_REAL_BACKEND,
  inferDemoRoleFromEmail,
  PUBLIC_API_BASE_URL,
  REFRESH_TOKEN_COOKIE_KEY,
  SESSION_COOKIE,
  TOKEN_COOKIE_KEY,
} from "@/lib/auth/session";
import {
  buildProducaoStatusAtStep,
  MOCK_GARAGE_DATA,
  MOCK_TRACKING_STEPS,
} from "@/lib/mocks/garage";

export const TOKEN_STORAGE_KEY = "toyotatech.token";
export const REFRESH_TOKEN_STORAGE_KEY = "toyotatech.refreshToken";
export const USER_STORAGE_KEY = "toyotatech.user";
export const LEGACY_SESSION_STORAGE_KEY = "toyotatech.auth.session";
export { REFRESH_TOKEN_COOKIE_KEY, SESSION_COOKIE, TOKEN_COOKIE_KEY };

interface RootStateWithAuth {
  auth?: {
    token?: string | null;
    refreshToken?: string | null;
  };
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined" || !document.cookie) {
    return null;
  }
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

export function setAuthTokenCookie(
  token: string,
  maxAgeSeconds = 60 * 60 * 8,
  refreshToken?: string,
) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      if (refreshToken) {
        window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
      }
    } catch {
      // Ignore storage errors
    }
  }

  if (typeof document !== "undefined") {
    const encoded = encodeURIComponent(token);
    const secureFlag =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${TOKEN_COOKIE_KEY}=${encoded}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
    document.cookie = `token=${encoded}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
    if (refreshToken) {
      document.cookie = `${REFRESH_TOKEN_COOKIE_KEY}=${encodeURIComponent(refreshToken)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
    }
  }
}

export function clearAuthTokenCookie() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(USER_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  if (typeof document !== "undefined") {
    document.cookie = `${TOKEN_COOKIE_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
    document.cookie = `token=; Path=/; Max-Age=0; SameSite=Lax`;
    document.cookie = `${REFRESH_TOKEN_COOKIE_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
    document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}

export function resolveAuthToken(state?: unknown): string | null {
  const stateToken = (state as RootStateWithAuth | undefined)?.auth?.token;
  if (stateToken) {
    return stateToken;
  }

  if (typeof window !== "undefined") {
    const cookieToken =
      readCookie(TOKEN_COOKIE_KEY) ?? readCookie("token") ?? null;
    if (cookieToken) {
      return cookieToken;
    }

    try {
      const directToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);
      if (directToken) {
        return directToken;
      }

      const rawSession = window.localStorage.getItem(LEGACY_SESSION_STORAGE_KEY);
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as {
          token?: string;
          accessToken?: string;
        };
        if (parsed.token || parsed.accessToken) {
          return parsed.token ?? parsed.accessToken ?? null;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  return null;
}

export function resolveRefreshToken(state?: unknown): string | null {
  const stateRefresh = (state as RootStateWithAuth | undefined)?.auth
    ?.refreshToken;
  if (stateRefresh) {
    return stateRefresh;
  }

  if (typeof window !== "undefined") {
    const cookieRefresh = readCookie(REFRESH_TOKEN_COOKIE_KEY);
    if (cookieRefresh) {
      return cookieRefresh;
    }
    try {
      return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  return null;
}

export const HAS_CONFIGURED_API_URL = HAS_REAL_BACKEND;
export const API_BASE_URL = PUBLIC_API_BASE_URL;

function extractUrlAndMethod(args: string | FetchArgs): {
  url: string;
  method: string;
  body?: unknown;
} {
  if (typeof args === "string") {
    return { url: args, method: "GET" };
  }
  return {
    url: args.url,
    method: (args.method ?? "GET").toUpperCase(),
    body: args.body,
  };
}

function isPublicAuthEndpoint(url: string): boolean {
  return (
    url.includes("/auth/login") ||
    url.includes("/auth/register") ||
    url.includes("/auth/check-email") ||
    url.includes("/auth/refresh") ||
    url.includes("/auth/verify-email") ||
    url.includes("/auth/resend-verification")
  );
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = resolveAuthToken(getState());
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (!headers.has("Accept")) {
      headers.set("Accept", "application/json");
    }
    return headers;
  },
});

const anonymousBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers) => {
    if (!headers.has("Accept")) {
      headers.set("Accept", "application/json");
    }
    return headers;
  },
});

let simulatedStepCursor = 2;
let autoAdvanceSimulatedIoT = false;
let simulateApiError = false;
let localBackendUnavailable = false;
let localMockProfile = {
  fullName: "Cliente Toyota",
  birthDate: "14/08/1992",
  cpf: "38249102840",
};

let inFlightRefresh: Promise<{
  status: "refreshed" | "unauthorized" | "transient";
  accessToken?: string;
}> | null = null;

export function getSimulatedStepCursor(): number {
  return simulatedStepCursor;
}

export function setSimulatedStepCursor(stepIndex: number) {
  simulatedStepCursor = Math.max(
    0,
    Math.min(stepIndex, MOCK_TRACKING_STEPS.length),
  );
}

export function isAutoAdvanceEnabled(): boolean {
  return autoAdvanceSimulatedIoT;
}

export function setAutoAdvanceEnabled(enabled: boolean) {
  autoAdvanceSimulatedIoT = enabled;
}

export function isSimulateApiErrorEnabled(): boolean {
  return simulateApiError;
}

export function setSimulateApiError(enabled: boolean) {
  simulateApiError = enabled;
}

function extractRetryAfterSeconds(
  error: FetchBaseQueryError,
  responseHeaders?: Headers,
): number | null {
  if (
    error.data &&
    typeof error.data === "object" &&
    "retryAfter" in error.data &&
    typeof (error.data as { retryAfter?: unknown }).retryAfter === "number"
  ) {
    return (error.data as { retryAfter: number }).retryAfter;
  }

  const headerValue = responseHeaders?.get("Retry-After");
  if (headerValue) {
    const parsed = Number(headerValue);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.ceil(parsed);
    }
  }

  return null;
}

async function performSingleRefresh(
  refreshToken: string,
  apiCtx: Parameters<BaseQueryFn>[1],
  extraOptions: Parameters<BaseQueryFn>[2],
): Promise<{
  status: "refreshed" | "unauthorized" | "transient";
  accessToken?: string;
}> {
  if (!inFlightRefresh) {
    inFlightRefresh = (async () => {
      try {
        const refreshResult = await anonymousBaseQuery(
          {
            url: "/auth/refresh",
            method: "POST",
            body: { refreshToken },
          },
          apiCtx,
          extraOptions,
        );

        if (refreshResult.error) {
          const errStatus = refreshResult.error.status;
          if (typeof errStatus === "number" && errStatus >= 400 && errStatus < 500) {
            return { status: "unauthorized" as const };
          }
          return { status: "transient" as const };
        }

        const data = refreshResult.data as { accessToken?: string } | undefined;
        if (data?.accessToken) {
          setAuthTokenCookie(data.accessToken, undefined, refreshToken);
          apiCtx.dispatch({
            type: "auth/tokenRefreshed",
            payload: { token: data.accessToken },
          });
          return { status: "refreshed" as const, accessToken: data.accessToken };
        }

        return { status: "unauthorized" as const };
      } catch {
        return { status: "transient" as const };
      } finally {
        inFlightRefresh = null;
      }
    })();
  }

  return inFlightRefresh;
}

function forceSessionLogout(apiCtx: Parameters<BaseQueryFn>[1]) {
  clearAuthTokenCookie();
  apiCtx.dispatch({ type: "auth/logout" });
  apiCtx.dispatch(api.util.resetApiState());

  if (
    typeof window !== "undefined" &&
    !window.location.pathname.startsWith("/login")
  ) {
    const redirectPath = encodeURIComponent(window.location.pathname);
    window.location.assign(`/login?expired=1&redirect=${redirectPath}`);
  }
}

const baseQueryWithFallback: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, apiCtx, extraOptions) => {
  if (simulateApiError) {
    return {
      error: {
        status: 503,
        data: {
          message:
            "Não foi possível conectar ao servidor Toyota Tech. Verifique sua conexão ou tente novamente.",
        },
      },
    };
  }

  const { url, method, body } = extractUrlAndMethod(args);
  let result: Awaited<ReturnType<typeof rawBaseQuery>> | null = null;

  const shouldTryNetwork = HAS_CONFIGURED_API_URL && !localBackendUnavailable;

  if (shouldTryNetwork) {
    const isPublic = isPublicAuthEndpoint(url);
    const tokenBeforeCall = isPublic ? null : resolveAuthToken(apiCtx.getState());
    result = isPublic
      ? await anonymousBaseQuery(args, apiCtx, extraOptions)
      : await rawBaseQuery(args, apiCtx, extraOptions);

    if (result.error) {
      const status = result.error.status;

      if (status === 401 && !isPublic && tokenBeforeCall) {
        const currentToken = resolveAuthToken(apiCtx.getState());
        if (currentToken && currentToken !== tokenBeforeCall) {
          return rawBaseQuery(args, apiCtx, extraOptions);
        }

        const refreshToken = resolveRefreshToken(apiCtx.getState());
        if (refreshToken) {
          const refreshOutcome = await performSingleRefresh(
            refreshToken,
            apiCtx,
            extraOptions,
          );
          if (refreshOutcome.status === "refreshed") {
            return rawBaseQuery(args, apiCtx, extraOptions);
          }
          if (refreshOutcome.status === "transient") {
            return result;
          }
        }

        forceSessionLogout(apiCtx);
        return {
          error: {
            status: 401,
            data: {
              message: "Sua sessão expirou. Entre novamente para continuar.",
            },
          },
        };
      }

      if (status === 403 && !isPublic) {
        return {
          error: {
            status: 403,
            data: {
              message: "Você não tem permissão para acessar este recurso.",
            },
          },
        };
      }

      if (status === 429) {
        const retryAfter = extractRetryAfterSeconds(
          result.error,
          result.meta?.response?.headers,
        );
        return {
          error: {
            status: 429,
            data: {
              retryAfter,
              message: retryAfter
                ? `Muitas tentativas em sequência. Aguarde ${retryAfter} segundos para tentar novamente.`
                : "Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.",
            },
          },
        };
      }

      if (status !== "FETCH_ERROR" && status !== "TIMEOUT_ERROR") {
        return result;
      }

      localBackendUnavailable = true;
    } else {
      return result;
    }
  }

  if (method === "POST" && url.includes("/auth/check-email")) {
    return {
      data: {
        exists: true,
        nextRoute: "/login",
        isFederated: false,
      },
    };
  }

  if (method === "POST" && url.includes("/auth/login")) {
    const payload = (body ?? {}) as { email?: string; name?: string };
    const email = (payload.email ?? "cliente@toyota.com.br")
      .trim()
      .toLowerCase();
    const name = payload.name?.trim() || email.split("@")[0];
    const role = inferDemoRoleFromEmail(email);
    const mockJwt = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${btoa(
      JSON.stringify({ sub: "usr_demo_toyota_01", email, name, role }),
    )}.toyotatech_sig`;

    return {
      data: {
        token: mockJwt,
        accessToken: mockJwt,
        user: {
          id: "usr_demo_toyota_01",
          sub: "usr_demo_toyota_01",
          email,
          name,
          role,
          isVerified: true,
          profile: localMockProfile,
        },
      },
    };
  }

  if (method === "POST" && url.includes("/auth/register")) {
    return {
      data: {
        message: "Conta criada com sucesso.",
        requiresEmailVerification: false,
      },
    };
  }

  if (method === "POST" && url.includes("/auth/refresh")) {
    const currentToken = resolveAuthToken(apiCtx.getState()) ?? "demo-mock-token";
    return {
      data: {
        accessToken: currentToken,
        expiresAt: Math.floor(Date.now() / 1000) + 3600,
      },
    };
  }

  if (url === "/me" || url.includes("/auth/me")) {
    return {
      data: {
        user: {
          id: "usr_demo_toyota_01",
          sub: "usr_demo_toyota_01",
          email: "cliente@toyota.com.br",
          name: localMockProfile.fullName,
          role: "cliente",
          isVerified: true,
          profileComplete: true,
          profile: localMockProfile,
        },
      },
    };
  }

  if (url === "/profile" || url.startsWith("/profile?")) {
    if (method === "PUT") {
      const updates = (body ?? {}) as Partial<typeof localMockProfile>;
      localMockProfile = {
        fullName: updates.fullName ?? localMockProfile.fullName,
        birthDate: updates.birthDate ?? localMockProfile.birthDate,
        cpf: updates.cpf ?? localMockProfile.cpf,
      };
    }
    return {
      data: {
        profile: localMockProfile,
      },
    };
  }

  if (
    url.includes("/garage/current") ||
    url.includes("/garage/resolve") ||
    url.includes("/garage/link") ||
    url.includes("/api/garagem") ||
    url.includes("/api/veiculo")
  ) {
    return {
      data: {
        garage: {
          ...MOCK_GARAGE_DATA,
          tracking: buildProducaoStatusAtStep(simulatedStepCursor),
        },
      },
    };
  }

  if (url.includes("/garage/status") || url.includes("/api/producao/")) {
    let vin = MOCK_GARAGE_DATA.vehicle.chassi;
    if (url.includes("chassi=")) {
      const queryPart = url.split("?")[1] ?? "";
      const params = new URLSearchParams(queryPart);
      const queried = params.get("chassi")?.trim();
      if (queried) {
        vin = queried;
      }
    } else if (url.includes("/api/producao/")) {
      const vinMatch = url.split("/api/producao/")[1];
      if (vinMatch) {
        vin = decodeURIComponent(vinMatch);
      }
    }

    const currentStatus = buildProducaoStatusAtStep(simulatedStepCursor, vin);

    if (autoAdvanceSimulatedIoT) {
      simulatedStepCursor =
        simulatedStepCursor >= MOCK_TRACKING_STEPS.length
          ? 0
          : simulatedStepCursor + 1;
    }

    return { data: { tracking: currentStatus } };
  }

  return (
    result ?? {
      error: {
        status: 404,
        data: { message: "Endpoint não encontrado no fallback local." },
      },
    }
  );
};

export const api = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithFallback,
  tagTypes: ["Auth", "Profile", "Garage", "ProductionTracking"],
  endpoints: () => ({}),
});

export default api;
