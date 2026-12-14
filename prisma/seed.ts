import "dotenv/config";
import { stdin, stdout } from "node:process";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

// One-time first-admin creation.
// Run it yourself so the password is typed only in your own terminal:
//   pnpm run db:seed
// This script refuses to run again once any ADMIN account exists,
// and the password is never hard-coded, logged, or stored in .env.

// ONE input path for every prompt. Do not mix this with readline's
// rl.question(): readline keeps its own stdin 'data' listener and leaves
// stdin in flowing mode after close(), which swallows the hidden input.
function prompt(question: string, hidden = false): Promise<string> {
  stdout.write(question);
  const wasRaw = stdin.isRaw ?? false;
  if (hidden && typeof stdin.setRawMode === "function") stdin.setRawMode(true);

  return new Promise<string>((resolve, reject) => {
    let value = "";

    function cleanup() {
      stdin.off("data", onData);
      stdin.pause(); // release the event loop so the process can exit when done
      if (hidden && typeof stdin.setRawMode === "function") stdin.setRawMode(wasRaw);
      stdout.write("\n");
    }

    function onData(chunk: Buffer | string) {
      const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
      for (const character of text) {
        if (character === "\u0003") {
          // Ctrl+C: restore the terminal before giving up.
          cleanup();
          reject(new Error("Cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          // Backspace — works both in raw and cooked mode.
          value = value.slice(0, -1);
          continue;
        }
        if (!hidden) stdout.write(character); // echo visible answers (name/email)
        value += character;
      }
    }

    stdin.on("data", onData);
    stdin.resume(); // needed when stdin was paused by the runtime
  });
}

async function main() {
  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    select: { id: true },
  });
  if (existingAdmin) {
    console.error("An ADMIN account already exists. Seeding is one-time only; nothing was changed.");
    process.exitCode = 1;
    return;
  }

  const name = (await prompt("Admin display name: ")).trim();
  const email = (await prompt("Admin email: ")).trim().toLowerCase();

  if (!name) throw new Error("Display name is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");

  const password = await prompt("Admin password (hidden): ", true);
  const confirmation = await prompt("Repeat password (hidden): ", true);

  if (password !== confirmation) throw new Error("Passwords do not match.");
  if (password.length < 10) throw new Error("Password must be at least 10 characters.");

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw new Error("An account with that email already exists.");

  const passwordHash = await hashPassword(password);
  await prisma.user.create({
    data: { name, email, passwordHash, role: "ADMIN", isActive: true },
  });

  console.log(`Admin account created for ${email}. You can now log in at /login.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Seeding failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
