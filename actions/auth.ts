"use server"; // everything exported here can be called from the browser, so it must defend itself

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { verifyPassword } from "@/lib/auth";
import { createSession, revokeCurrentSession } from "@/lib/session";
import { loginSchema } from "@/validations/auth";
import { findUserByEmail } from "@/models/user";

export type FormState = { errors?: Record<string, string[] | undefined> } | null;

// ---------------------------------------------------------------------------
// Login rate limiting (local-learning scope).
// In-memory fixed window: 5 failed attempts per 15 minutes per email+IP.
// LIMITATION: this only works in a single server process. A multi-instance
// production deployment needs a shared store (database/Redis) instead.
// ---------------------------------------------------------------------------
const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string): boolean {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    attempts.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

const INVALID_CREDENTIALS = { errors: { form: ["Invalid email or password."] } };

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  // 1. Validate first — never pass raw FormData to the model.
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }
  const { email, password } = parsed.data;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateKey = `${email.toLowerCase()}|${ip}`;
  if (isRateLimited(rateKey)) {
    return { errors: { form: ["Too many failed attempts. Try again later."] } };
  }

  // 2. Find the account and verify the Argon2id hash.
  const user = await findUserByEmail(email);

  // Generic failure for every bad case: unknown email, wrong password,
  // inactive account, or non-admin role. Never reveal which one it was.
  const passwordOk = user ? await verifyPassword(user.passwordHash, password) : false;
  if (!user || !passwordOk || !user.isActive || user.role !== "ADMIN") {
    recordFailedAttempt(rateKey);
    return INVALID_CREDENTIALS;
  }

  attempts.delete(rateKey);

  // 3. Create the DB session + HttpOnly cookie, then redirect.
  // redirect() throws on purpose, so it stays outside any try/catch.
  await createSession(user.id);
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await revokeCurrentSession(); // revokes the DB row and clears the cookie
  redirect("/login");
}
