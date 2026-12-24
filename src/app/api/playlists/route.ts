import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { playlistSongs, playlists, songs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  if (!user.emailVerified) {
    return NextResponse.json({ error: "verify_email", message: "Verify your email address to create playlists." }, { status: 403 });
  }

  let name = "";
  let description = "";
  try {
    const body = (await request.json()) as { name?: string; description?: string };
    name = String(body.name ?? "").trim().slice(0, 80);
    description = String(body.description ?? "").trim().slice(0, 240);
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (name.length < 1) return NextResponse.json({ error: "A playlist needs a name" }, { status: 400 });

  const existing = await db
    .select({ id: playlists.id })
    .from(playlists)
    .where(and(eq(playlists.userId, user.id), eq(playlists.name, name)))
    .limit(1);
  if (existing.length) {
    return NextResponse.json({ error: "You already have a playlist with that name" }, { status: 409 });
  }

  const inserted = await db
    .insert(playlists)
    .values({ userId: user.id, name, description })
    .returning({ id: playlists.id, name: playlists.name, description: playlists.description, isPublic: playlists.isPublic });

  const created = inserted[0];
  return NextResponse.json({
    playlist: {
      id: created.id,
      name: created.name,
      description: created.description,
      isPublic: created.isPublic,
      songCount: 0,
      covers: [],
    },
  });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const rows = await db
    .select({
      id: playlists.id,
      name: playlists.name,
      description: playlists.description,
      isPublic: playlists.isPublic,
      songCount: sql<number>`count(${playlistSongs.id})::int`,
    })
    .from(playlists)
    .leftJoin(playlistSongs, eq(playlistSongs.playlistId, playlists.id))
    .leftJoin(songs, eq(songs.id, playlistSongs.songId))
    .where(eq(playlists.userId, user.id))
    .groupBy(playlists.id);
  return NextResponse.json({ playlists: rows });
}
