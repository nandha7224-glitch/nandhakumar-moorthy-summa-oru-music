import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { playlistSongs, playlists, songs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function readablePlaylist(id: number) {
  const rows = await db.select().from(playlists).where(eq(playlists.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  if (!user.emailVerified) return NextResponse.json({ error: "verify_email" }, { status: 403 });
  const { id } = await params;
  const playlistId = Number(id);
  if (!Number.isFinite(playlistId)) return NextResponse.json({ error: "invalid playlist" }, { status: 400 });

  const playlist = await readablePlaylist(playlistId);
  if (!playlist) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (playlist.userId !== user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => ({}))) as { songId?: number };
  const songId = Number(body.songId);
  if (!Number.isFinite(songId) || songId <= 0) {
    return NextResponse.json({ error: "invalid song" }, { status: 400 });
  }

  const song = await db.select({ id: songs.id }).from(songs).where(eq(songs.id, songId)).limit(1);
  if (!song.length) return NextResponse.json({ error: "song not found" }, { status: 404 });

  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${playlistSongs.position}), 0)::int` })
    .from(playlistSongs)
    .where(eq(playlistSongs.playlistId, playlistId));

  await db
    .insert(playlistSongs)
    .values({ playlistId, songId, position: (row?.max ?? 0) + 1 })
    .onConflictDoNothing();

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const { id } = await params;
  const playlistId = Number(id);
  if (!Number.isFinite(playlistId)) return NextResponse.json({ error: "invalid playlist" }, { status: 400 });

  const playlist = await readablePlaylist(playlistId);
  if (!playlist) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (playlist.userId !== user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => ({}))) as { songId?: number };
  const songId = Number(body.songId);
  if (!Number.isFinite(songId)) return NextResponse.json({ error: "invalid song" }, { status: 400 });

  await db
    .delete(playlistSongs)
    .where(and(eq(playlistSongs.playlistId, playlistId), eq(playlistSongs.songId, songId)));

  return NextResponse.json({ ok: true });
}
