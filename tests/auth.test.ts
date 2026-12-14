// @vitest-environment node
// Auth crypto runs on the server, not in a browser realm: jose rejects
// jsdom-realm Uint8Array keys, so these tests use the Node environment.
import { describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";

const TEST_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

// Craft raw tokens so each failure mode can be tested in isolation.
function craftToken(claims: Record<string, unknown>, overrides: {
  expiresIn?: string;
  issuer?: string;
  audience?: string;
} = {}) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("1")
    .setIssuer(overrides.issuer ?? "coffeeshop")
    .setAudience(overrides.audience ?? "coffeeshop-admin")
    .setIssuedAt()
    .setExpirationTime(overrides.expiresIn ?? "8h")
    .sign(TEST_SECRET);
}

describe("password hashing (Argon2id)", () => {
  it("hashes with Argon2id and never stores the plaintext", async () => {
    const hash = await hashPassword("correct-horse-battery-staple");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(hash).not.toContain("correct-horse-battery-staple");
  });

  it("accepts the correct password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct-horse-battery-staple");
    await expect(verifyPassword(hash, "correct-horse-battery-staple")).resolves.toBe(true);
    await expect(verifyPassword(hash, "wrong-password")).resolves.toBe(false);
  });

  it("rejects a malformed stored hash instead of throwing", async () => {
    await expect(verifyPassword("not-a-real-hash", "anything")).resolves.toBe(false);
  });
});

describe("session JWT", () => {
  it("round-trips a valid token with only sub + sid claims", async () => {
    const token = await signSessionToken({ userId: 7, sessionId: "session-123" });
    await expect(verifySessionToken(token)).resolves.toEqual({
      userId: 7,
      sessionId: "session-123",
    });
  });

  it("rejects a tampered token", async () => {
    const token = await signSessionToken({ userId: 7, sessionId: "session-123" });
    const tampered = token.slice(0, -2) + "xx";
    await expect(verifySessionToken(tampered)).resolves.toBeNull();
  });

  it("rejects an expired token", async () => {
    const token = await craftToken({ sid: "session-123" }, { expiresIn: "-10s" });
    await expect(verifySessionToken(token)).resolves.toBeNull();
  });

  it("rejects the wrong issuer and the wrong audience", async () => {
    const wrongIssuer = await craftToken({ sid: "s" }, { issuer: "someone-else" });
    const wrongAudience = await craftToken({ sid: "s" }, { audience: "someone-else" });
    await expect(verifySessionToken(wrongIssuer)).resolves.toBeNull();
    await expect(verifySessionToken(wrongAudience)).resolves.toBeNull();
  });

  it("rejects tokens missing sid or sub, and empty input", async () => {
    const noSid = await craftToken({});
    await expect(verifySessionToken(noSid)).resolves.toBeNull();
    await expect(verifySessionToken(undefined)).resolves.toBeNull();
    await expect(verifySessionToken("")).resolves.toBeNull();
    await expect(verifySessionToken("not.a.jwt")).resolves.toBeNull();
  });
});
