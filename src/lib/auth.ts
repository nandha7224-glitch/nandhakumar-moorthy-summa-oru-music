import "server-only";

import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { and, eq, gt } from "drizzle-orm";

import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import type { SessionUser } from "@/lib/types";

export const SESSION_COOKIE = "nl_session";
const SESSION_DAYS = 30;

/* ----------------------------- passwords ----------------------------- */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored || !stored.includes(":")) return false;
  const [salt, key] = stored.split(":");
  try {
    const derived = scryptSync(password, salt, 64);
    const expected = Buffer.from(key, "hex");
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/* ----------------------------- sessions ------------------------------ */

async function isSecureRequest(): Promise<boolean> {
  try {
    const h = await headers();
    const proto = h.get("x-forwarded-proto") ?? "";
    return proto.split(",")[0].trim() === "https";
  } catch {
    return false;
  }
}

export async function createSession(userId: number): Promise<string> {
  const token = `${randomUUID()}.${randomBytes(24).toString("hex")}`;
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ token, userId, expiresAt });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: await isSecureRequest(),
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.token, token)).catch(() => undefined);
  }
  store.delete(SESSION_COOKIE);
}

export async function getSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = await getSessionToken();
  if (!token) return null;
  try {
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        avatarUrl: users.avatarUrl,
        provider: users.provider,
        emailVerified: users.emailVerified,
        personalize: users.personalize,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
      .limit(1);
    return rows[0] ?? null;
  } catch {
    return null;
  }
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Account features (playlists, likes) require a verified email address. */
export async function requireVerifiedUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.emailVerified) redirect("/verify-email");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");
  return user;
}

/* ------------------------- email verification ------------------------ */

export async function issueVerifyToken(userId: number): Promise<string> {
  const token = randomBytes(20).toString("hex");
  await db.update(users).set({ verifyToken: token }).where(eq(users.id, userId));
  return token;
}

export async function confirmVerifyToken(token: string): Promise<number | null> {
  if (!token) return null;
  const rows = await db.select({ id: users.id }).from(users).where(eq(users.verifyToken, token)).limit(1);
  const row = rows[0];
  if (!row) return null;
  await db.update(users).set({ emailVerified: true, verifyToken: null }).where(eq(users.id, row.id));
  return row.id;
}

/* -------------------------- password reset --------------------------- */

export async function createPasswordReset(userId: number): Promise<string> {
  const token = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await db.insert(passwordResets).values({ token, userId, expiresAt });
  return token;
}

export async function consumePasswordReset(token: string): Promise<number | null> {
  const rows = await db
    .select()
    .from(passwordResets)
    .where(eq(passwordResets.token, token))
    .limit(1);
  const row = rows[0];
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) return null;
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.token, token));
  return row.userId;
}
