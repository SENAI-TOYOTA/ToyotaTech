import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import {
  normalizeAuthResponse,
  normalizeAuthUser,
  normalizeProfile,
} from "@/lib/api/normalizers";
import {
  api,
  clearAuthTokenCookie,
  resolveAuthToken,
  resolveRefreshToken,
  setAuthTokenCookie,
  USER_STORAGE_KEY,
} from "@/store/api";
import type {
  AuthResponse,
  AuthUser,
  CheckEmailResponse,
  LoginPayload,
  ProfileResponse,
  RefreshTokenResponse,
  RegisterPayload,
  RegisterResponse,
  UserProfile,
} from "@/types/auth";

export { USER_STORAGE_KEY };

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
};

function persistAuthSession(
  token: string,
  user: AuthUser | null,
  refreshToken?: string | null,
) {
  setAuthTokenCookie(token, undefined, refreshToken ?? undefined);

  if (typeof window === "undefined" || !user) {
    return;
  }

  try {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage errors
  }
}

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    checkEmail: builder.mutation<CheckEmailResponse, { email: string }>({
      query: (payload) => ({
        url: "/auth/check-email",
        method: "POST",
        body: payload,
      }),
    }),
    login: builder.mutation<AuthResponse, LoginPayload>({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
      transformResponse: (response: unknown) => normalizeAuthResponse(response),
      invalidatesTags: ["Auth", "Profile", "Garage", "ProductionTracking"],
    }),
    register: builder.mutation<RegisterResponse, RegisterPayload>({
      query: (payload) => ({
        url: "/auth/register",
        method: "POST",
        body: payload,
      }),
    }),
    refreshSession: builder.mutation<
      RefreshTokenResponse,
      { refreshToken: string }
    >({
      query: (payload) => ({
        url: "/auth/refresh",
        method: "POST",
        body: payload,
      }),
    }),
    getMe: builder.query<{ user: AuthUser }, void>({
      query: () => ({
        url: "/me",
        method: "GET",
      }),
      transformResponse: (response: unknown) => ({
        user: normalizeAuthUser(response),
      }),
      providesTags: ["Auth"],
    }),
    getProfile: builder.query<ProfileResponse, void>({
      query: () => ({
        url: "/profile",
        method: "GET",
      }),
      transformResponse: (response: unknown) => ({
        profile: normalizeProfile(response),
      }),
      providesTags: ["Profile"],
    }),
    updateProfile: builder.mutation<ProfileResponse, Partial<UserProfile>>({
      query: (payload) => ({
        url: "/profile",
        method: "PUT",
        body: payload,
      }),
      transformResponse: (response: unknown) => ({
        profile: normalizeProfile(response),
      }),
      invalidatesTags: ["Profile", "Auth"],
    }),
  }),
  overrideExisting: false,
});

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: AuthUser | null;
        token: string;
        refreshToken?: string | null;
      }>,
    ) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      if (action.payload.refreshToken !== undefined) {
        state.refreshToken = action.payload.refreshToken;
      }
      state.isAuthenticated = Boolean(action.payload.token);
      persistAuthSession(
        action.payload.token,
        action.payload.user,
        state.refreshToken,
      );
    },
    tokenRefreshed: (state, action: PayloadAction<{ token: string }>) => {
      state.token = action.payload.token;
      state.isAuthenticated = Boolean(action.payload.token);
    },
    hydrateAuth: (state) => {
      const token = resolveAuthToken();
      const refreshToken = resolveRefreshToken();
      if (!token) {
        state.token = null;
        state.refreshToken = null;
        state.user = null;
        state.isAuthenticated = false;
        return;
      }

      let storedUser: AuthUser | null = null;
      if (typeof window !== "undefined") {
        try {
          const rawUser = window.localStorage.getItem(USER_STORAGE_KEY);
          if (rawUser) {
            storedUser = JSON.parse(rawUser) as AuthUser;
          }
        } catch {
          storedUser = null;
        }
      }

      state.token = token;
      state.refreshToken = refreshToken;
      state.user = storedUser ?? state.user;
      state.isAuthenticated = true;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      clearAuthTokenCookie();
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(authApi.endpoints.login.matchFulfilled, (state, { payload }) => {
        const resolvedToken = payload.accessToken || payload.token || null;
        state.token = resolvedToken;
        state.refreshToken = payload.refreshToken ?? state.refreshToken;
        state.user = payload.user;
        state.isAuthenticated = Boolean(resolvedToken);
        if (resolvedToken) {
          persistAuthSession(resolvedToken, payload.user, payload.refreshToken);
        }
      })
      .addMatcher(authApi.endpoints.getMe.matchFulfilled, (state, { payload }) => {
        state.user = payload.user;
        state.isAuthenticated = true;
      })
      .addMatcher(
        authApi.endpoints.updateProfile.matchFulfilled,
        (state, { payload }) => {
          if (state.user) {
            state.user = {
              ...state.user,
              name: payload.profile.fullName || state.user.name,
              profile: payload.profile,
            };
          }
        },
      );
  },
});

export const { setCredentials, tokenRefreshed, hydrateAuth, logout } =
  authSlice.actions;

export const {
  useCheckEmailMutation,
  useLoginMutation,
  useRegisterMutation,
  useRefreshSessionMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useGetProfileQuery,
  useLazyGetProfileQuery,
  useUpdateProfileMutation,
} = authApi;

export default authSlice.reducer;
