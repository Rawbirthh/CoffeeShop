import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth";

export const SESSION_COOKIE = "coffeeshop_session";

// Create a database session row, sign a JWT containing only sub + sid,
// and store that JWT in a server-set HttpOnly cookie. Never client storage.
export async function createSession(userId: number): Promise<void> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);

  // Create the new session first: if insert/signing fails, existing sessions
  // remain valid (fail closed without locking the admin out). Then revoke this
  // user's other active sessions so a fresh sign-in ends older ones. The user id
  // comes from the verified login, never from the browser.
  const session = await prisma.session.create({
    data: { userId, expiresAt },
  });

  const token = await signSessionToken({ userId, sessionId: session.id });

  await prisma.session.updateMany({
    where: { userId, revokedAt: null, id: { not: session.id } },
    data: { revokedAt: now },
  });
  await prisma.session.deleteMany({
    where: { expiresAt: { lt: now } },
  });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    expires: expiresAt,
  });
}

// Revoke the current database session and clear the cookie (logout).
export async function revokeCurrentSession(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = await verifySessionToken(token);

  if (payload) {
    await prisma.session.updateMany({
      where: { id: payload.sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  (await cookies()).delete(SESSION_COOKIE);
}

// Verify the JWT, then recheck the database session and the CURRENT
// user role/active state on every call. Role never comes from the token.
export async function getCurrentAdmin(): Promise<{ id: number } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const session = await prisma.session.findUnique({
    where: { id: payload.sessionId },
    include: {
      user: { select: { id: true, role: true, isActive: true } },
    },
  });

  if (!session || session.revokedAt || session.expiresAt <= new Date()) return null;
  if (session.user.id !== payload.userId) return null;
  if (!session.user.isActive || session.user.role !== "ADMIN") return null;

  return { id: session.user.id };
}

// Every protected admin page and Server Action calls this itself.
// redirect() throws on purpose — keep it outside any try/catch.
export async function requireAdmin(): Promise<{ id: number }> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/login");
  return admin;
}

// Server Actions already compare Origin with Host before running. Custom Route
// Handlers that mutate cookie-authenticated state must call this themselves.
// A trusted reverse proxy must preserve the public Host header; do not widen
// this by trusting a client-supplied X-Forwarded-For or X-Forwarded-Host.
export function assertSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false; // a malformed Origin fails closed
  }
}
