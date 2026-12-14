import { prisma } from "@/lib/prisma";

// Plain functions that only talk to the database.
// The select is explicit: passwordHash is included ONLY so the login
// action (server-side) can verify it. It is never sent to the browser.
export function findUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      role: true,
      isActive: true,
    },
  });
}
