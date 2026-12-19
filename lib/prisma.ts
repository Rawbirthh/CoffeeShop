import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

// Prisma 7 + MySQL: the client needs a driver adapter.
// PrismaMariaDb accepts the same connection string as DATABASE_URL.
const connectionString = process.env.DATABASE_URL ?? "";
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

function createAdapter() {
  const ca = process.env.TIDB_SSL_CA?.replace(/\\n/g, "\n").trim();
  if (!ca) return new PrismaMariaDb(connectionString);

  // Vercel has no local CA file, so build the pool config from the URL + CA.
  const url = new URL(connectionString);
  return new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port) || 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    // Vercel and TiDB can be in different regions; the driver's 1s default is too short.
    connectTimeout: 10000,
    ssl: { ca, rejectUnauthorized: true },
  });
}

// Keep one client across hot reloads in development (Next.js re-imports modules).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter: createAdapter() });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
