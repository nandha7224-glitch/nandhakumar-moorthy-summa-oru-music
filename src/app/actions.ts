"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";
import {
  confirmVerifyToken,
  consumePasswordReset,
  createPasswordReset,
  createSession,
  destroySession,
  hashPassword,
  issueVerifyToken,
  verifyPassword,
  requireUser,
} from "@/lib/auth";

export type AuthState = { error?: string; message?: string; resetPath?: string } | null;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function signUpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");

  if (name.length < 2) return { error: "Please tell us your name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  if (password.length < 6) return { error: "Password must be at least 6 characters long." };

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) return { error: "That email already has an account. Please sign in instead." };

  const inserted = await db
    .insert(users)
    .values({ name, email, passwordHash: hashPassword(password), emailVerified: false })
    .returning({ id: users.id });

  await createSession(inserted[0].id);
  await issueVerifyToken(inserted[0].id);
  revalidatePath("/", "layout");
  // account features stay locked until the email address is verified
  redirect(`/verify-email?next=${encodeURIComponent(next.startsWith("/") ? next : "/")}`);
}

export async function updatePersonalizeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const enabled = formData.get("personalize") === "on";
  await db.update(users).set({ personalize: enabled }).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  redirect("/profile?saved=1");
}

export async function verifyEmailAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const token = String(formData.get("token") ?? "").trim();
  const next = String(formData.get("next") ?? "/");
  if (!token) return { error: "Paste the verification token from your email." };
  const userId = await confirmVerifyToken(token);
  if (!userId) return { error: "That verification link is invalid or has already been used." };
  revalidatePath("/", "layout");
  redirect(next.startsWith("/") ? next : "/");
}

export async function resendVerificationAction(_prev: AuthState, _formData: FormData): Promise<AuthState> {
  const user = await requireUser();
  if (user.emailVerified) return { message: "Your email is already verified." };
  await issueVerifyToken(user.id);
  revalidatePath("/verify-email");
  return { message: "A fresh verification link has been created." };
}

export async function signInAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");

  if (!EMAIL_RE.test(email) || !password) return { error: "Enter your email and password." };

  const rows = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const account = rows[0];
  if (!account || !verifyPassword(password, account.passwordHash)) {
    return { error: "Incorrect email or password." };
  }

  await createSession(account.id);
  revalidatePath("/", "layout");
  redirect(next.startsWith("/") ? next : "/");
}

export async function signOutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/welcome");
}

export async function requestPasswordResetAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };

  const rows = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (!rows.length) return { error: "No NANDHA LISTERN account uses that email." };

  const token = await createPasswordReset(rows[0].id);
  return {
    message: "Reset link created. It is valid for 60 minutes.",
    resetPath: `/reset-password?token=${token}`,
  };
}

export async function resetPasswordAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 6) return { error: "Password must be at least 6 characters long." };
  if (password !== confirm) return { error: "Those passwords do not match." };

  const userId = await consumePasswordReset(token);
  if (!userId) return { error: "This reset link is invalid or has expired. Please request a new one." };

  await db.update(users).set({ passwordHash: hashPassword(password) }).where(eq(users.id, userId));
  await createSession(userId);
  revalidatePath("/", "layout");
  redirect("/");
}
