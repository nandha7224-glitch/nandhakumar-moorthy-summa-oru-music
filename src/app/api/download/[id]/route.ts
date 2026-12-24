import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { songs } from "@/db/schema";
import { canDownload, licenceInfo } from "@/lib/licence";

export const dynamic = "force-dynamic";

/**
 * Downloads are only served for tracks whose licence explicitly allows it
 * (CC0 / original releases, public domain recordings, artist-permitted uploads).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const songId = Number(id);
  if (!Number.isFinite(songId)) {
    return NextResponse.json({ error: "Invalid song" }, { status: 400 });
  }

  const rows = await db.select().from(songs).where(eq(songs.id, songId)).limit(1);
  const song = rows[0];
  if (!song) return NextResponse.json({ error: "Song not found" }, { status: 404 });

  if (!canDownload(song)) {
    return NextResponse.json(
      {
        error: "This track is not downloadable.",
        licence: licenceInfo(song.licence).label,
        reason: licenceInfo(song.licence).blurb,
      },
      { status: 403 },
    );
  }

  const audioUrl = song.audioUrl as string;

  if (/^https?:\/\//i.test(audioUrl)) {
    return NextResponse.redirect(audioUrl, 302);
  }

  if (!/^\/audio\/[A-Za-z0-9._-]+$/.test(audioUrl)) {
    return NextResponse.json({ error: "Unsupported source" }, { status: 400 });
  }

  try {
    const filePath = path.join(process.cwd(), "public", audioUrl.replace(/^\//, ""));
    const buffer = await readFile(filePath);
    const filename = `${song.title.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase()}.wav`;
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "The audio file is missing on the server." }, { status: 404 });
  }
}
