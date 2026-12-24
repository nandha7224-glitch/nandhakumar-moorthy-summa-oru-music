import { NextResponse } from "next/server";

import { getSongLyrics } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const songId = Number(id);
  if (!Number.isFinite(songId)) return NextResponse.json({ error: "Invalid song" }, { status: 400 });
  const row = await getSongLyrics(songId);
  if (!row) return NextResponse.json({ error: "Song not found" }, { status: 404 });
  return NextResponse.json({
    songId,
    title: row.title,
    lyrics: row.lyrics,
    licensed: Boolean(row.lyrics),
    note: row.lyrics ? null : "Lyrics for this track are not licensed for display.",
  });
}
