import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUserByEmail: vi.fn(),
  verifyPassword: vi.fn(),
  createSession: vi.fn(),
  revokeCurrentSession: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/models/user", () => ({ findUserByEmail: mocks.findUserByEmail }));
vi.mock("@/lib/auth", () => ({ verifyPassword: mocks.verifyPassword }));
vi.mock("@/lib/session", () => ({
  createSession: mocks.createSession,
  revokeCurrentSession: mocks.revokeCurrentSession,
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const ADMIN = {
  id: 42,
  email: "admin@example.com",
  passwordHash: "$argon2id$stored-hash",
  role: "ADMIN",
  isActive: true,
};

const INVALID_CREDENTIALS = { errors: { form: ["Invalid email or password."] } };

function loginForm(email: string, password = "correct-password") {
  const formData = new FormData();
  formData.set("email", email);
  formData.set("password", password);
  return formData;
}

let auth: typeof import("@/actions/auth");

beforeEach(async () => {
  // The rate limiter is module state, so give every test a fresh module.
  vi.resetModules();
  vi.clearAllMocks();

  mocks.findUserByEmail.mockResolvedValue({ ...ADMIN });
  mocks.verifyPassword.mockResolvedValue(true);
  mocks.createSession.mockResolvedValue(undefined);
  mocks.revokeCurrentSession.mockResolvedValue(undefined);

  auth = await import("@/actions/auth");
});

describe("login action", () => {
  it("signs in a valid admin with a normalized email", async () => {
    const state = await auth.login(null, loginForm("  ADMIN@Example.com  "));

    expect(state).toBeUndefined(); // mocked redirect does not throw
    expect(mocks.findUserByEmail).toHaveBeenCalledWith("admin@example.com");
    expect(mocks.verifyPassword).toHaveBeenCalledWith(ADMIN.passwordHash, "correct-password");
    expect(mocks.createSession).toHaveBeenCalledWith(ADMIN.id);
    expect(mocks.redirect).toHaveBeenCalledWith("/admin");
  });

  it("rejects a wrong password without creating a session", async () => {
    mocks.verifyPassword.mockResolvedValue(false);

    expect(await auth.login(null, loginForm("admin@example.com", "wrong"))).toEqual(
      INVALID_CREDENTIALS,
    );
    expect(mocks.createSession).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("returns the same generic error for an unknown email", async () => {
    mocks.findUserByEmail.mockResolvedValue(null);

    expect(await auth.login(null, loginForm("nobody@example.com"))).toEqual(INVALID_CREDENTIALS);
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it.each([
    ["inactive", { isActive: false, role: "ADMIN" }],
    ["non-admin", { isActive: true, role: "USER" }],
  ])("rejects an %s account with the same generic error", async (_label, overrides) => {
    mocks.findUserByEmail.mockResolvedValue({ ...ADMIN, ...overrides });

    expect(await auth.login(null, loginForm("admin@example.com"))).toEqual(INVALID_CREDENTIALS);
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("ignores role and active flags supplied by the form", async () => {
    mocks.findUserByEmail.mockResolvedValue({ ...ADMIN, role: "USER" });
    const formData = loginForm("admin@example.com");
    formData.set("role", "ADMIN");
    formData.set("isActive", "true");

    expect(await auth.login(null, formData)).toEqual(INVALID_CREDENTIALS);
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("rejects malformed input before touching the database", async () => {
    const formData = new FormData();
    formData.set("email", "not-an-email");
    formData.set("password", "x");

    const state = await auth.login(null, formData);
    expect(state?.errors?.email).toBeDefined();
    expect(mocks.findUserByEmail).not.toHaveBeenCalled();
  });

  it("throttles the sixth failed attempt for the same email", async () => {
    mocks.verifyPassword.mockResolvedValue(false);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await auth.login(null, loginForm("admin@example.com"));
    }
    expect(mocks.verifyPassword).toHaveBeenCalledTimes(5);
    mocks.verifyPassword.mockClear();

    expect(await auth.login(null, loginForm("admin@example.com"))).toEqual({
      errors: { form: ["Too many failed attempts. Try again later."] },
    });
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
  });

  it("does not let a client-supplied forwarded-for value rotate the throttle key", async () => {
    mocks.verifyPassword.mockResolvedValue(false);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await auth.login(null, loginForm("admin@example.com"));
    }
    mocks.verifyPassword.mockClear();

    const formData = loginForm("admin@example.com");
    formData.set("x-forwarded-for", "198.51.100.99");
    expect(await auth.login(null, formData)).toEqual({
      errors: { form: ["Too many failed attempts. Try again later."] },
    });
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
  });

  it("clears the throttle counter after a successful login", async () => {
    mocks.verifyPassword.mockResolvedValue(false);
    await auth.login(null, loginForm("admin@example.com"));
    await auth.login(null, loginForm("admin@example.com"));

    mocks.verifyPassword.mockResolvedValue(true);
    await auth.login(null, loginForm("admin@example.com"));

    mocks.verifyPassword.mockResolvedValue(false);
    mocks.verifyPassword.mockClear();
    expect(await auth.login(null, loginForm("admin@example.com"))).toEqual(INVALID_CREDENTIALS);
    expect(mocks.verifyPassword).toHaveBeenCalledTimes(1);
  });
});

describe("logout action", () => {
  it("revokes the session and redirects to login", async () => {
    await auth.logout();

    expect(mocks.revokeCurrentSession).toHaveBeenCalledOnce();
    expect(mocks.redirect).toHaveBeenCalledWith("/login");
  });
});

describe("public registration", () => {
  it("has no sign-up or account-escalation export", async () => {
    expect(auth).not.toHaveProperty("register");
    expect(auth).not.toHaveProperty("signUp");
    expect(auth).not.toHaveProperty("createAdmin");
  });
});
