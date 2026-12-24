import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { playHistory, songs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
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

  const updated = await db
    .update(songs)
    .set({ plays: sql`${songs.plays} + 1` })
    .where(eq(songs.id, songId))
    .returning({ plays: songs.plays });

  if (!updated.length) return NextResponse.json({ error: "not found" }, { status: 404 });

  const user = await getCurrentUser();
  if (user) {
    await db.insert(playHistory).values({ userId: user.id, songId }).catch(() => undefined);
  }

  return NextResponse.json({ ok: true, plays: updated[0].plays });
}
