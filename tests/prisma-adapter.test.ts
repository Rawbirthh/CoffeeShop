import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMariaDbMock, prismaClientMock } = vi.hoisted(() => ({
  prismaMariaDbMock: vi.fn(),
  prismaClientMock: vi.fn(),
}));

vi.mock("@prisma/adapter-mariadb", () => ({ PrismaMariaDb: prismaMariaDbMock }));
vi.mock("@/generated/prisma/client", () => ({ PrismaClient: prismaClientMock }));

const ORIGINAL_URL = process.env.DATABASE_URL;
const ORIGINAL_CA = process.env.TIDB_SSL_CA;

describe("Prisma adapter configuration", () => {
  beforeEach(() => {
    vi.resetModules();
    prismaMariaDbMock.mockReset();
    prismaClientMock.mockReset();
    prismaClientMock.mockImplementation(function () {
      return {};
    });
    delete (globalThis as { prisma?: unknown }).prisma;
  });

  afterEach(() => {
    if (ORIGINAL_URL === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = ORIGINAL_URL;
    if (ORIGINAL_CA === undefined) delete process.env.TIDB_SSL_CA;
    else process.env.TIDB_SSL_CA = ORIGINAL_CA;
  });

  it("uses a 10s connect timeout and the env CA on Vercel", async () => {
    process.env.DATABASE_URL = "mysql://user:p%40ss@gateway.example.com:4000/coffeeshop";
    process.env.TIDB_SSL_CA = "CERT\\nLINE";

    await import("@/lib/prisma");

    expect(prismaMariaDbMock).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "gateway.example.com",
        port: 4000,
        user: "user",
        password: "p@ss",
        database: "coffeeshop",
        connectTimeout: 10000,
        ssl: { ca: "CERT\nLINE", rejectUnauthorized: true },
      }),
    );
  });

  it("keeps the plain connection string when no CA is provided", async () => {
    process.env.DATABASE_URL = "mysql://user:pass@localhost:3306/coffeeshop";
    delete process.env.TIDB_SSL_CA;

    await import("@/lib/prisma");

    expect(prismaMariaDbMock).toHaveBeenCalledWith(process.env.DATABASE_URL);
  });
});
