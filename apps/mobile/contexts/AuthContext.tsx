import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { ApiError } from "@/services/api";
import {
  fetchMe,
  login,
  refreshSession,
  register,
  setPassword as setPasswordService,
} from "@/services/auth";
import {
  deleteStoredSession,
  getSessionPersistence,
  getStoredSession,
  isSessionExpired,
  SessionPersistence,
  setStoredSession,
  StoredSession,
  subscribeSessionPersistence,
} from "@/services/sessionStorage";
import {
  clearSession as clearSessionOps,
  putSession,
  registerSessionOps,
  renewSession,
  subscribe,
} from "@/services/sessionStore";
import { AuthUser, RegisterResponse } from "@/types/auth";

function isTokenFederated(idToken: string): boolean {
  try {
    const parts = idToken.split(".");
    if (parts.length !== 3) return false;
    const payload = parts[1];
    const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded)) as Record<string, unknown>;

    if (Array.isArray(decoded.identities) && decoded.identities.length > 0) {
      return true;
    }
    const username = decoded["cognito:username"];
    if (
      typeof username === "string" &&
      username.toLowerCase().startsWith("google_")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoadingSession: boolean;
  isFederatedUser: boolean;
  sessionPersistence: SessionPersistence;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    name?: string
  ) => Promise<RegisterResponse>;
  signInWithTokens: (session: StoredSession) => Promise<void>;
  setPassword: (password: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const fallbackAuthValue: AuthContextValue = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoadingSession: false,
  isFederatedUser: false,
  sessionPersistence: getSessionPersistence(),
  signIn: async () => undefined,
  signUp: async () => ({
    message: "",
    requiresEmailVerification: false,
  }),
  signInWithTokens: async () => undefined,
  setPassword: async () => undefined,
  refreshUser: async () => undefined,
  signOut: async () => undefined,
};

let latestAuthValue: AuthContextValue = fallbackAuthValue;

const globalContextStore = globalThis as unknown as {
  __toyotatechAuthContext?: ReturnType<
    typeof createContext<AuthContextValue | null>
  >;
};

const AuthContext =
  globalContextStore.__toyotatechAuthContext ??
  (globalContextStore.__toyotatechAuthContext =
    createContext<AuthContextValue | null>(null));

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [sessionPersistence, setSessionPersistence] =
    useState<SessionPersistence>(getSessionPersistence);

  const clearSession = useCallback(async () => {
    await clearSessionOps();
    setUser(null);
  }, []);

  useEffect(() => {
    registerSessionOps({
      renew: async (currentSession) => {
        const refreshed = await refreshSession(
          { refreshToken: currentSession.refreshToken },
          { suppressErrorLog: true }
        );
        const renewed: StoredSession = {
          accessToken: refreshed.accessToken,
          idToken: refreshed.idToken,
          refreshToken: currentSession.refreshToken,
          expiresAt: refreshed.expiresAt,
        };
        await setStoredSession(renewed);
        return renewed;
      },
      drop: async () => {
        await deleteStoredSession();
      },
    });
    const unsubscribe = subscribe((next) => {
      setSession(next);
    });
    const unsubscribePersistence = subscribeSessionPersistence((next) => {
      setSessionPersistence(next);
    });
    return () => {
      registerSessionOps(null);
      unsubscribe();
      unsubscribePersistence();
    };
  }, []);

  const hydrateSession = useCallback(async () => {
    setIsLoadingSession(true);
    try {
      const storedSession = await getStoredSession();
      putSession(storedSession);
      if (!storedSession) {
        setUser(null);
        return;
      }

      const activeSession = isSessionExpired(storedSession)
        ? await renewSession()
        : storedSession;

      const meResult = await fetchMe(activeSession.accessToken, {
        suppressErrorLog: true,
      });
      setSession(activeSession);
      setUser(meResult.user);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        try {
          const refreshedSession = await renewSession();
          const meResult = await fetchMe(refreshedSession.accessToken, {
            suppressErrorLog: true,
          });
          setSession(refreshedSession);
          setUser(meResult.user);
        } catch {
          if (__DEV__) {
            console.warn(
              "[Auth] Stored session expired. Clearing local login."
            );
          }
          await clearSession();
        }
      } else {
        console.error("Failed to restore session:", error);
        await clearSession();
      }
    } finally {
      setIsLoadingSession(false);
    }
  }, [clearSession]);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const applySession = useCallback(
    async (nextSession: StoredSession) => {
      await setStoredSession(nextSession);
      putSession(nextSession);
      try {
        const meResult = await fetchMe(nextSession.accessToken);
        setUser(meResult.user);
      } catch (error) {
        await clearSession();
        throw error;
      }
    },
    [clearSession]
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await login({ email, password });
      const nextSession: StoredSession = {
        accessToken: result.accessToken,
        idToken: result.idToken,
        refreshToken: result.refreshToken,
        expiresAt: result.expiresAt,
      };
      await applySession(nextSession);
    },
    [applySession]
  );

  const signUp = useCallback(
    async (email: string, password: string, name?: string) => {
      return register({ email, password, name });
    },
    []
  );

  const signInWithTokens = useCallback(
    async (nextSession: StoredSession) => {
      await applySession(nextSession);
    },
    [applySession]
  );

  const setPassword = useCallback(
    async (password: string) => {
      if (!session?.accessToken) {
        throw new Error("Sessão inválida. Entre novamente.");
      }
      await setPasswordService(session.accessToken, { password });
    },
    [session?.accessToken]
  );

  const refreshUser = useCallback(async () => {
    if (!session?.accessToken) {
      setUser(null);
      return;
    }
    try {
      const meResult = await fetchMe(session.accessToken);
      setUser(meResult.user);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clearSession();
      }
      throw error;
    }
  }, [clearSession, session?.accessToken]);

  const signOut = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  const isFederatedUser = useMemo(() => {
    if (!session?.idToken) return false;
    return isTokenFederated(session.idToken);
  }, [session?.idToken]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token: session?.accessToken ?? null,
      isAuthenticated: Boolean(session && user),
      isLoadingSession,
      isFederatedUser,
      sessionPersistence,
      signIn,
      signUp,
      signInWithTokens,
      setPassword,
      refreshUser,
      signOut,
    }),
    [
      isFederatedUser,
      isLoadingSession,
      refreshUser,
      session,
      sessionPersistence,
      setPassword,
      signIn,
      signInWithTokens,
      signOut,
      signUp,
      user,
    ]
  );

  useEffect(() => {
    latestAuthValue = value;
  }, [value]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  return context ?? latestAuthValue;
}
