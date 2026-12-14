import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma 7 reads CLI/migration settings from here instead of schema.prisma.
// Prisma ORM 7 does NOT load .env by itself: the dotenv/config import above
// loads your .env file into process.env so env("DATABASE_URL") can resolve.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
