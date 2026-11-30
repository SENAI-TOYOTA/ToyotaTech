import type { UserRole } from "@/lib/auth/session";

export interface UserProfile {
  fullName: string;
  birthDate: string;
  cpf: string;
}

export interface AuthUser {
  id?: string;
  sub?: string;
  email: string;
  name: string;
  role?: UserRole;
  isVerified?: boolean;
  profileComplete?: boolean;
  profile?: UserProfile;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
  cpf?: string;
}

export interface CheckEmailResponse {
  exists: boolean;
  nextRoute: string;
  isFederated?: boolean;
}

export interface RefreshTokenResponse {
  accessToken: string;
  idToken?: string;
  expiresAt?: number;
}

export interface ProfileResponse {
  profile: UserProfile;
}

export interface AuthResponse {
  token?: string;
  accessToken: string;
  idToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  user: AuthUser;
}

export type LoginResponse = AuthResponse;

export interface RegisterResponse {
  message: string;
  requiresEmailVerification?: boolean;
}

