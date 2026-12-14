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
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  const session = await prisma.session.create({
    data: { userId, expiresAt },
  });

  const token = await signSessionToken({ userId, sessionId: session.id });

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
