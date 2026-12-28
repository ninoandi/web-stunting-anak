import { SignJWT, jwtVerify } from "jose";
import { isDatabaseUuid, type DatabaseUuid } from "@/types/identity";
import { isUserRole, type UserRole } from "@/types/user";

export const SESSION_COOKIE_NAME = "stuntedu_session";
export const REMEMBER_ME_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
export const DEFAULT_SESSION_TOKEN_TTL_SECONDS = 24 * 60 * 60;

export type VerifiedSessionToken = {
  userId: DatabaseUuid;
  role: UserRole;
};

export function getSessionSecret(): string {
  const secret =
    process.env.AUTH_SESSION_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SESSION_SECRET (atau SESSION_SECRET) wajib diatur di environment server dengan panjang minimal 32 karakter.",
    );
  }

  return secret;
}

function encodeSecret(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(
  payload: VerifiedSessionToken,
  options?: {
    secret?: string;
    expiresInSeconds?: number;
  },
): Promise<string> {
  const secret = options?.secret ?? getSessionSecret();
  const expiresInSeconds =
    options?.expiresInSeconds ?? DEFAULT_SESSION_TOKEN_TTL_SECONDS;
  const nowSeconds = Math.floor(Date.now() / 1000);

  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt(nowSeconds)
    .setExpirationTime(nowSeconds + expiresInSeconds)
    .sign(encodeSecret(secret));
}

export async function verifySessionToken(
  token: string | undefined,
  secretOverride?: string,
): Promise<VerifiedSessionToken | null> {
  if (!token) {
    return null;
  }

  try {
    const secret = secretOverride ?? getSessionSecret();
    const { payload } = await jwtVerify(token, encodeSecret(secret), {
      algorithms: ["HS256"],
    });

    if (!isDatabaseUuid(payload.sub) || !isUserRole(payload.role)) {
      return null;
    }

    return {
      userId: payload.sub,
      role: payload.role,
    };
  } catch {
    return null;
  }
}
