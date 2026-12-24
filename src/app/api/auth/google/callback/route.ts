import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { OAUTH_STATE_COOKIE } from "@/app/api/auth/google/route";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const origin = (process.env.NEXT_PUBLIC_APP_URL || url.origin).replace(/\/$/, "");

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", url.origin));
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const store = await cookies();
  const expectedState = store.get(OAUTH_STATE_COOKIE)?.value;
  store.delete(OAUTH_STATE_COOKIE);

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(new URL("/login?error=google_failed", url.origin));
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) throw new Error("token exchange failed");
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) throw new Error("missing access token");

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileRes.ok) throw new Error("profile fetch failed");
    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
      sub?: string;
      email_verified?: boolean;
    };
    const email = (profile.email ?? "").toLowerCase();
    if (!email) throw new Error("missing email");

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const verified = profile.email_verified !== false;
    let userId: number;
    if (existing.length) {
      userId = existing[0].id;
      const patch: { avatarUrl?: string; emailVerified?: boolean } = {};
      if (!existing[0].avatarUrl && profile.picture) patch.avatarUrl = profile.picture;
      if (verified && !existing[0].emailVerified) patch.emailVerified = true;
      if (Object.keys(patch).length) {
        await db.update(users).set(patch).where(eq(users.id, userId));
      }
    } else {
      const inserted = await db
        .insert(users)
        .values({
          email,
          name: profile.name || email.split("@")[0],
          provider: "google",
          avatarUrl: profile.picture ?? null,
          emailVerified: verified,
        })
        .returning({ id: users.id });
      userId = inserted[0].id;
    }

    await createSession(userId);
    return NextResponse.redirect(new URL("/", url.origin));
  } catch {
    return NextResponse.redirect(new URL("/login?error=google_failed", url.origin));
  }
}
