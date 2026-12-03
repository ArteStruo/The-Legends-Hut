/**
 * Developer tool: reset (or create) a super admin's password, e.g. when the
 * client is locked out. Touches only that one user; menu, orders and settings
 * are left alone.
 *
 * On Railway (runs once at container start, see docker-start.sh):
 *   RESET_SUPER_ADMIN=true
 *   RESET_SUPER_ADMIN_EMAIL=owner@example.com      (optional, defaults to SEED_SUPER_ADMIN_EMAIL)
 *   RESET_SUPER_ADMIN_PASSWORD=<new strong password>
 * Deploy, sign in, then DELETE all three variables.
 *
 * Locally:
 *   RESET_SUPER_ADMIN_PASSWORD=... npm run admin:reset -w @legends-hut/api
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const email = (process.env.RESET_SUPER_ADMIN_EMAIL || process.env.SEED_SUPER_ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.RESET_SUPER_ADMIN_PASSWORD ?? "";

function fail(message: string): never {
  console.error(`Super admin reset: ${message}`);
  process.exit(1);
}

if (!email || !email.includes("@")) fail("set RESET_SUPER_ADMIN_EMAIL (or SEED_SUPER_ADMIN_EMAIL) to the account's email.");
if (password.length < 12) fail("RESET_SUPER_ADMIN_PASSWORD must be at least 12 characters.");
if (password === process.env.SEED_SUPER_ADMIN_PASSWORD) {
  console.warn("Super admin reset: warning, the new password is the same as SEED_SUPER_ADMIN_PASSWORD.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

try {
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await prisma.user.findUnique({ where: { email } });

  const user = existing
    ? // A new password hash also signs this user out of every device.
      await prisma.user.update({ where: { email }, data: { passwordHash, role: "SUPER_ADMIN", isActive: true } })
    : await prisma.user.create({ data: { email, name: "Owner", role: "SUPER_ADMIN", passwordHash } });

  await prisma.auditLog.create({
    data: {
      userId: null,
      action: existing ? "user.reset_password_developer" : "user.create_developer",
      entity: "User",
      entityId: user.id,
      after: { email, role: "SUPER_ADMIN", isActive: true },
    },
  });

  console.log(
    existing
      ? `Super admin reset: new password set for ${email} (account active, role super admin, other sessions signed out).`
      : `Super admin reset: no account for ${email}, so a new super admin was created.`,
  );
  console.log("Super admin reset: now remove RESET_SUPER_ADMIN and RESET_SUPER_ADMIN_PASSWORD from the environment.");
} catch (e) {
  const err = e as Error & { code?: string };
  const reason = err.message || err.code || String(e);
  fail(
    err.code === "ECONNREFUSED" || /ECONNREFUSED/.test(String((e as { errors?: unknown }).errors ?? ""))
      ? `can't reach the database (${reason || "connection refused"}). Is DATABASE_URL right and the database running?`
      : reason,
  );
} finally {
  await prisma.$disconnect();
}
