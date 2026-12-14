import * as argon2 from "argon2";
import { SignJWT, jwtVerify } from "jose";

// ---------------------------------------------------------------------------
// Password hashing — Argon2id only, parameters centralized here.
// OWASP minimum: 19 MiB memory, 2 iterations, parallelism 1.
// memoryCost is in KiB, so 19 MiB = 19 * 1024.
// ---------------------------------------------------------------------------

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19 * 1024,
  timeCost: 2,
  parallelism: 1,
} as const;

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false; // a malformed stored hash must fail closed, never throw open
  }
}

// ---------------------------------------------------------------------------
// JWT session tokens — jose, HS256 fixed in code.
// Claims are minimal: sub = user id, sid = database session id,
// plus the standard iss/aud/iat/exp. No email, role, or password data.
// ---------------------------------------------------------------------------

const ALLOWED_ALGORITHM = "HS256";
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60; // 8 hours, the project maximum

function jwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set. See .env.example.");
  const bytes = new TextEncoder().encode(secret);
  if (bytes.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes. See .env.example.");
  }
  return bytes;
}

function issuer(): string {
  return process.env.JWT_ISSUER ?? "coffeeshop";
}

function audience(): string {
  return process.env.JWT_AUDIENCE ?? "coffeeshop-admin";
}

export async function signSessionToken(input: {
  userId: number;
  sessionId: string;
}): Promise<string> {
  return new SignJWT({ sid: input.sessionId })
    .setProtectedHeader({ alg: ALLOWED_ALGORITHM })
    .setSubject(String(input.userId))
    .setIssuer(issuer())
    .setAudience(audience())
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(jwtSecret());
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<{ userId: number; sessionId: string } | null> {
  if (!token) return null;
  try {
    // jose validates signature, exp, iss, aud and (via maxTokenAge) iat here.
    // algorithms is an explicit allow-list — the token header never chooses it.
    const { payload } = await jwtVerify(token, jwtSecret(), {
      algorithms: [ALLOWED_ALGORITHM],
      issuer: issuer(),
      audience: audience(),
      maxTokenAge: SESSION_MAX_AGE_SECONDS,
    });

    if (typeof payload.sid !== "string" || payload.sid.length === 0) return null;
    const userId = Number(payload.sub);
    if (!payload.sub || !Number.isInteger(userId) || userId <= 0) return null;

    return { userId, sessionId: payload.sid };
  } catch {
    return null; // every verification failure fails closed
  }
}
