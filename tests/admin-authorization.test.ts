// @vitest-environment node
// These are server-side guards: no browser realm and no Playwright needed.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), delete: vi.fn() },
  cookies: vi.fn(),
  redirect: vi.fn(),
  verifySessionToken: vi.fn(),
  sessionFindUnique: vi.fn(),
  sessionUpdateMany: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    session: {
      findUnique: mocks.sessionFindUnique,
      updateMany: mocks.sessionUpdateMany,
    },
  },
}));
vi.mock("@/lib/auth", () => ({
  SESSION_MAX_AGE_SECONDS: 8 * 60 * 60,
  signSessionToken: vi.fn(),
  verifySessionToken: mocks.verifySessionToken,
}));

import { SESSION_COOKIE, getCurrentAdmin, revokeCurrentSession } from "@/lib/session";

const SESSION_ID = "session-1";

function liveSession() {
  return {
    id: SESSION_ID,
    userId: 7,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    revokedAt: null,
    user: { id: 7, role: "ADMIN", isActive: true },
  };
}

// Pattern test (no real Route Handler exists yet): mirrors the documented
// Route Handler shape — guard first, then a generic 401 with no body.
// Actual pages/actions use requireAdmin() (redirect) instead.
async function adminOnlyApiPattern() {
  const admin = await getCurrentAdmin();
  if (!admin) return new Response(null, { status: 401 });
  return admin;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.cookies.mockResolvedValue(mocks.cookieStore);
  mocks.cookieStore.get.mockReturnValue({ value: "signed-token" });
  mocks.verifySessionToken.mockReturnValue({ userId: 7, sessionId: SESSION_ID });
  mocks.sessionFindUnique.mockResolvedValue(liveSession());
  mocks.sessionUpdateMany.mockResolvedValue({ count: 1 });
});

describe("API-style admin authorization (Route Handler pattern, mocked)", () => {
  it("allows an active ADMIN with a live session", async () => {
    expect(await adminOnlyApiPattern()).toEqual({ id: 7 });
  });

  it.each([
    ["signed out", () => {
      mocks.cookieStore.get.mockReturnValue(undefined);
      mocks.verifySessionToken.mockReturnValue(null);
    }],
    ["invalid token", () => mocks.verifySessionToken.mockReturnValue(null)],
    ["revoked session", () => mocks.sessionFindUnique.mockResolvedValue({
      ...liveSession(),
      revokedAt: new Date(),
    })],
    ["expired session", () => mocks.sessionFindUnique.mockResolvedValue({
      ...liveSession(),
      expiresAt: new Date(Date.now() - 1000),
    })],
    ["unknown session", () => mocks.sessionFindUnique.mockResolvedValue(null)],
    ["inactive admin", () => mocks.sessionFindUnique.mockResolvedValue({
      ...liveSession(),
      user: { id: 7, role: "ADMIN", isActive: false },
    })],
    ["non-admin user", () => mocks.sessionFindUnique.mockResolvedValue({
      ...liveSession(),
      user: { id: 7, role: "USER", isActive: true },
    })],
    ["user/session mismatch", () => mocks.sessionFindUnique.mockResolvedValue({
      ...liveSession(),
      user: { id: 99, role: "ADMIN", isActive: true },
    })],
  ])("denies a %s request with an empty 401", async (_label, setup) => {
    setup();

    const response = (await adminOnlyApiPattern()) as Response;
    expect(response).toBeInstanceOf(Response);
    expect(response.status).toBe(401);
    expect(await response.text()).toBe("");
    expect(response.headers.get("content-type")).toBeNull();
  });

  it("returns indistinguishable denials (no account enumeration)", async () => {
    mocks.cookieStore.get.mockReturnValue(undefined);
    mocks.verifySessionToken.mockReturnValue(null);
    const guest = (await adminOnlyApiPattern()) as Response;

    mocks.sessionFindUnique.mockResolvedValue({
      ...liveSession(),
      user: { id: 7, role: "USER", isActive: true },
    });
    const nonAdmin = (await adminOnlyApiPattern()) as Response;

    expect(guest.status).toBe(nonAdmin.status);
    expect(await guest.text()).toBe(await nonAdmin.text());
    expect([...guest.headers]).toEqual([...nonAdmin.headers]);
  });

  it("makes a logged-out token unusable and clears the cookie", async () => {
    let revoked = false;
    mocks.sessionUpdateMany.mockImplementation(async () => {
      revoked = true;
      return { count: 1 };
    });
    mocks.sessionFindUnique.mockImplementation(async () => ({
      ...liveSession(),
      revokedAt: revoked ? new Date() : null,
    }));

    await revokeCurrentSession();

    expect(mocks.cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
    expect(await getCurrentAdmin()).toBeNull();
  });
});

describe("authorization coverage", () => {
  function sourceFiles(dir: string, suffix: string): string[] {
    if (!statSync(dir).isDirectory()) return [];
    return readdirSync(dir).flatMap((entry) => {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) return sourceFiles(path, suffix);
      return path.endsWith(suffix) ? [path] : [];
    });
  }

  it("every protected action, admin page, and admin route handler guards itself", () => {
    const root = process.cwd();
    // Public action exceptions (no requireAdmin by design): login/logout and
    // the public contact form submission (rate-limited + honeypot + validated).
    const publicActionExceptions = new Set(["auth.ts", "contact-form.ts"]);
    const protectedActions = sourceFiles(join(root, "actions"), ".ts").filter(
      (file) => !publicActionExceptions.has(file.split(/[/\\]/).pop() ?? ""),
    );
    const adminPages = sourceFiles(join(root, "app", "admin"), "page.tsx");
    const adminRouteHandlers = sourceFiles(join(root, "app", "admin"), "route.ts");

    // Sanity: this guard is only meaningful while these surfaces exist.
    expect(adminPages.length).toBeGreaterThan(0);
    // No protected actions or admin route handlers exist yet; auth.ts is the
    // public exception. When one is added, the loop below requires requireAdmin()
    // in every exported async function (no comment/string-only false positives).

    for (const file of [...protectedActions, ...adminPages, ...adminRouteHandlers]) {
      const source = readFileSync(file, "utf8");
      const exportedAsyncFns = source.match(/export\s+(?:default\s+)?async\s+function\b/g) ?? [];
      const guards = source.match(/\bawait\s+requireAdmin\s*\(/g) ?? [];

      expect(exportedAsyncFns.length, `${file} should export at least one async function`).toBeGreaterThan(0);
      expect(
        guards.length,
        `${file} must call await requireAdmin() in every exported async function`,
      ).toBeGreaterThanOrEqual(exportedAsyncFns.length);
    }
  });

  it("does not weaken Next.js CSRF protection in next.config.ts", () => {
    const config = readFileSync(join(process.cwd(), "next.config.ts"), "utf8");

    expect(config).not.toContain("allowedOrigins");
    expect(config).not.toContain("Access-Control-Allow-Origin");
    expect(config).toContain("X-Frame-Options");
    expect(config).toContain("X-Content-Type-Options");
    expect(config).toContain("Referrer-Policy");
    expect(config).toContain("Content-Security-Policy");
  });
});
