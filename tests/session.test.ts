import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  cookies: vi.fn(),
  redirect: vi.fn(),
  sessionCreate: vi.fn(),
  sessionFindUnique: vi.fn(),
  sessionUpdateMany: vi.fn(),
  signSessionToken: vi.fn(),
  verifySessionToken: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    session: {
      create: mocks.sessionCreate,
      findUnique: mocks.sessionFindUnique,
      updateMany: mocks.sessionUpdateMany,
    },
  },
}));
vi.mock("@/lib/auth", () => ({
  SESSION_MAX_AGE_SECONDS: 8 * 60 * 60,
  signSessionToken: mocks.signSessionToken,
  verifySessionToken: mocks.verifySessionToken,
}));

import {
  SESSION_COOKIE,
  createSession,
  getCurrentAdmin,
  requireAdmin,
  revokeCurrentSession,
} from "@/lib/session";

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

beforeEach(() => {
  vi.clearAllMocks();

  mocks.cookies.mockResolvedValue(mocks.cookieStore);
  mocks.cookieStore.get.mockReturnValue({ value: "signed-token" });
  mocks.signSessionToken.mockResolvedValue("signed-token");
  mocks.verifySessionToken.mockReturnValue({ userId: 7, sessionId: SESSION_ID });
  mocks.sessionCreate.mockResolvedValue({ id: SESSION_ID });
  mocks.sessionFindUnique.mockResolvedValue(liveSession());
  mocks.sessionUpdateMany.mockResolvedValue({ count: 1 });
});

describe("createSession", () => {
  it("stores a session row and sets the HttpOnly cookie with the approved flags", async () => {
    await createSession(7);

    expect(mocks.sessionCreate).toHaveBeenCalledWith({
      data: { userId: 7, expiresAt: expect.any(Date) },
    });
    expect(mocks.signSessionToken).toHaveBeenCalledWith({ userId: 7, sessionId: SESSION_ID });
    expect(mocks.cookieStore.set).toHaveBeenCalledWith(SESSION_COOKIE, "signed-token", {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: 8 * 60 * 60,
      expires: expect.any(Date),
    });
  });

  it("marks the cookie Secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      await createSession(7);
      expect(mocks.cookieStore.set.mock.calls[0][2]).toMatchObject({ secure: true });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("revokeCurrentSession", () => {
  it("revokes the matching unrevokeed row and clears the cookie", async () => {
    await revokeCurrentSession();

    expect(mocks.sessionUpdateMany).toHaveBeenCalledWith({
      where: { id: SESSION_ID, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mocks.cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
  });

  it("safely clears the cookie without a valid token", async () => {
    mocks.cookieStore.get.mockReturnValue(undefined);
    mocks.verifySessionToken.mockReturnValue(null);

    await revokeCurrentSession();

    expect(mocks.sessionUpdateMany).not.toHaveBeenCalled();
    expect(mocks.cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
  });
});

describe("getCurrentAdmin", () => {
  it("allows an active ADMIN with a live session", async () => {
    expect(await getCurrentAdmin()).toEqual({ id: 7 });
  });

  it.each([
    ["revoked", (session: ReturnType<typeof liveSession>) => ({ ...session, revokedAt: new Date() })],
    ["expired", (session: ReturnType<typeof liveSession>) => ({
      ...session,
      expiresAt: new Date(Date.now() - 1000),
    })],
    ["inactive", (session: ReturnType<typeof liveSession>) => ({
      ...session,
      user: { ...session.user, isActive: false },
    })],
    ["non-admin", (session: ReturnType<typeof liveSession>) => ({
      ...session,
      user: { ...session.user, role: "USER" },
    })],
    ["user/session mismatch", (session: ReturnType<typeof liveSession>) => ({
      ...session,
      user: { ...session.user, id: 99 },
    })],
  ])("denies a %s session", async (_label, change) => {
    mocks.sessionFindUnique.mockResolvedValue(change(liveSession()));
    expect(await getCurrentAdmin()).toBeNull();
  });

  it("denies a missing session row or an invalid token", async () => {
    mocks.sessionFindUnique.mockResolvedValue(null);
    expect(await getCurrentAdmin()).toBeNull();

    mocks.verifySessionToken.mockReturnValue(null);
    expect(await getCurrentAdmin()).toBeNull();
    expect(mocks.sessionFindUnique).toHaveBeenCalledTimes(1);
  });
});

describe("requireAdmin", () => {
  it("returns the admin id for an authorized request", async () => {
    expect(await requireAdmin()).toEqual({ id: 7 });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("redirects a guest to /login", async () => {
    mocks.sessionFindUnique.mockResolvedValue(null);

    await requireAdmin();

    expect(mocks.redirect).toHaveBeenCalledWith("/login");
  });
});
