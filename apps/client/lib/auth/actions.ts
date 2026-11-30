"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { normalizeAuthResponse } from "@/lib/api/normalizers";

import {
  encodeSession,
  HAS_REAL_BACKEND,
  inferDemoRoleFromEmail,
  PUBLIC_API_BASE_URL,
  REFRESH_TOKEN_COOKIE_KEY,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  TOKEN_COOKIE_KEY,
  type SessionUser,
} from "./session";

export interface AuthFormState {
  error: string | null;
  email: string;
  name?: string;
}

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function persistSession(
  user: SessionUser,
  tokens?: { accessToken?: string; refreshToken?: string },
) {
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  cookieStore.set(SESSION_COOKIE, encodeSession(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  if (tokens?.accessToken) {
    cookieStore.set(TOKEN_COOKIE_KEY, tokens.accessToken, {
      httpOnly: false,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  }

  if (tokens?.refreshToken) {
    cookieStore.set(REFRESH_TOKEN_COOKIE_KEY, tokens.refreshToken, {
      httpOnly: false,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  }
}

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = readField(formData, "email").trim().toLowerCase();
  const password = readField(formData, "password");
  const name = readField(formData, "name").trim().slice(0, 80);

  if (!EMAIL_PATTERN.test(email) || password.length < 8) {
    return {
      email,
      name,
      error: "Informe um e-mail válido e uma senha com pelo menos 8 caracteres.",
    };
  }

  if (HAS_REAL_BACKEND && PUBLIC_API_BASE_URL) {
    try {
      const response = await fetch(`${PUBLIC_API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      });

      const payload = (await response.json().catch(() => ({}))) as {
        message?: string;
        retryAfter?: number;
      };

      if (!response.ok) {
        if (response.status === 429) {
          const retryAfter =
            typeof payload.retryAfter === "number"
              ? payload.retryAfter
              : Number(response.headers.get("Retry-After") || 0) || null;
          return {
            email,
            name,
            error: retryAfter
              ? `Muitas tentativas em sequência. Aguarde ${retryAfter} segundos para tentar novamente.`
              : "Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.",
          };
        }
        return {
          email,
          name,
          error: payload.message || "Credenciais inválidas.",
        };
      }

      const normalized = normalizeAuthResponse(payload);
      await persistSession(
        {
          email: normalized.user.email,
          name: normalized.user.name || name,
          role: normalized.user.role ?? "cliente",
        },
        {
          accessToken: normalized.accessToken,
          refreshToken: normalized.refreshToken,
        },
      );
      redirect("/cliente");
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "digest" in error &&
        String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
      ) {
        throw error;
      }
      return {
        email,
        name,
        error:
          "Não foi possível conectar ao servidor de autenticação. Tente novamente.",
      };
    }
  }

  await persistSession({
    email,
    name,
    role: inferDemoRoleFromEmail(email),
    isDemo: true,
  });
  redirect("/cliente");
}

export async function signInDemoAction() {
  if (HAS_REAL_BACKEND) {
    redirect("/login");
  }

  await persistSession({
    email: "demo@toyotatech.com.br",
    name: "Cliente Toyota",
    role: "cliente",
    isDemo: true,
  });
  redirect("/cliente");
}

export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = readField(formData, "name").trim();
  const email = readField(formData, "email").trim().toLowerCase();
  const password = readField(formData, "password");
  const requiresVerification = readField(formData, "requiresVerification") === "1";

  if (!EMAIL_PATTERN.test(email)) {
    return { name, email, error: "Informe um e-mail válido." };
  }
  if (!STRONG_PASSWORD.test(password)) {
    return {
      name,
      email,
      error:
        "A senha precisa ter ao menos 8 caracteres, com uma letra maiúscula, uma minúscula e um número.",
    };
  }

  const params = new URLSearchParams({ email, cadastro: "ok" });
  if (name) {
    params.set("nome", name);
  }
  if (requiresVerification) {
    params.set("verify", "1");
  }
  redirect(`/login?${params.toString()}`);
}

export async function signOutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(TOKEN_COOKIE_KEY);
  cookieStore.delete(REFRESH_TOKEN_COOKIE_KEY);
  cookieStore.delete("token");
  redirect("/");
}
