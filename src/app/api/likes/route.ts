import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { favourites } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  if (!user.emailVerified) {
    return NextResponse.json({ error: "verify_email", message: "Verify your email address to save favourites." }, { status: 403 });
  }

  let songId = 0;
  try {
    const body = (await request.json()) as { songId?: number };
    songId = Number(body.songId);
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (!Number.isFinite(songId) || songId <= 0) {
    return NextResponse.json({ error: "invalid song" }, { status: 400 });
  }

  const existing = await db
    .select({ songId: favourites.songId })
    .from(favourites)
    .where(and(eq(favourites.userId, user.id), eq(favourites.songId, songId)))
    .limit(1);

  let liked: boolean;
  if (existing.length) {
    await db.delete(favourites).where(and(eq(favourites.userId, user.id), eq(favourites.songId, songId)));
    liked = false;
  } else {
    await db.insert(favourites).values({ userId: user.id, songId }).onConflictDoNothing();
    liked = true;
  }

  const rows = await db
    .select({ songId: favourites.songId })
    .from(favourites)
    .where(eq(favourites.userId, user.id));

  return NextResponse.json({ liked, likedIds: rows.map((row) => row.songId) });
}
