import "server-only";

import { cookies } from "next/headers";
import {
  DEFAULT_SESSION_TOKEN_TTL_SECONDS,
  REMEMBER_ME_MAX_AGE_SECONDS,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type VerifiedSessionToken,
} from "@/lib/auth/session-token";

export async function createSessionCookie(
  session: VerifiedSessionToken,
  rememberMe: boolean,
): Promise<void> {
  const expiresInSeconds = rememberMe
    ? REMEMBER_ME_MAX_AGE_SECONDS
    : DEFAULT_SESSION_TOKEN_TTL_SECONDS;
  const token = await signSessionToken(session, { expiresInSeconds });
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(rememberMe ? { maxAge: REMEMBER_ME_MAX_AGE_SECONDS } : {}),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function readVerifiedSessionFromCookies(): Promise<VerifiedSessionToken | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(rawToken);
}
