// @vitest-environment node
// Auth crypto runs on the server, not in a browser realm: jose rejects
// jsdom-realm Uint8Array keys, so these tests use the Node environment.
import { afterEach, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";

const ORIGINAL_SECRET = process.env.JWT_SECRET;
const TEST_SECRET = new TextEncoder().encode(ORIGINAL_SECRET!);

// Craft raw tokens so each failure mode can be tested in isolation.
function craftToken(claims: Record<string, unknown>, overrides: {
  expiresIn?: string;
  issuer?: string;
  audience?: string;
  issuedAt?: Date;
  algorithm?: string;
} = {}) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: overrides.algorithm ?? "HS256" })
    .setSubject("1")
    .setIssuer(overrides.issuer ?? "coffeeshop")
    .setAudience(overrides.audience ?? "coffeeshop-admin")
    .setIssuedAt(overrides.issuedAt)
    .setExpirationTime(overrides.expiresIn ?? "8h")
    .sign(TEST_SECRET);
}

afterEach(() => {
  // Tests that remove or shorten JWT_SECRET must not leak state into other cases.
  process.env.JWT_SECRET = ORIGINAL_SECRET;
});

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
    // Flip the first signature character: changing trailing base64url chars
    // can leave the decoded bytes (and therefore the signature) unchanged.
    const [header, payload, signature] = token.split(".");
    const first = signature[0] === "A" ? "B" : "A";
    const tampered = `${header}.${payload}.${first}${signature.slice(1)}`;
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

  it("rejects a token whose iat is in the future", async () => {
    const future = await craftToken({ sid: "session-123" }, {
      issuedAt: new Date(Date.now() + 60 * 60 * 1000),
    });
    await expect(verifySessionToken(future)).resolves.toBeNull();
  });

  it("rejects a token signed with an algorithm outside the allow-list", async () => {
    const otherAlgorithm = await craftToken({ sid: "session-123" }, { algorithm: "HS512" });
    await expect(verifySessionToken(otherAlgorithm)).resolves.toBeNull();
  });

  it("fails closed when JWT_SECRET is missing or too short", async () => {
    delete process.env.JWT_SECRET;
    await expect(signSessionToken({ userId: 7, sessionId: "s" })).rejects.toThrow(/JWT_SECRET/);

    const token = await craftToken({ sid: "session-123" });
    await expect(verifySessionToken(token)).resolves.toBeNull();

    process.env.JWT_SECRET = "too-short";
    await expect(signSessionToken({ userId: 7, sessionId: "s" })).rejects.toThrow(/32 bytes/);
    await expect(verifySessionToken(token)).resolves.toBeNull();
  });
});
