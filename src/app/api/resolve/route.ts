import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { songs } from "@/db/schema";

export const dynamic = "force-dynamic";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const norm = (value: string) => (value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

type Candidate = { id: string; title: string; length: number | null };

function parseLength(text: string | undefined): number | null {
  if (!text) return null;
  const parts = text.split(":").map((part) => parseInt(part, 10));
  if (parts.some((part) => Number.isNaN(part))) return null;
  return parts.reduce((acc, part) => acc * 60 + part, 0);
}

function candidatesFromHtml(html: string): Candidate[] {
  const blocks = html.split('"videoRenderer":{').slice(1, 10);
  const out: Candidate[] = [];
  for (const block of blocks) {
    const idMatch = block.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
    if (!idMatch) continue;
    let title = "";
    const runs = block.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/);
    if (runs) title = runs[1].replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))).replace(/\\"/g, '"');
    const lengthMatch = block.match(/"lengthText":[^}]*?"simpleText":"([\d:]+)"/);
    out.push({ id: idMatch[1], title, length: lengthMatch ? parseLength(lengthMatch[1]) : null });
  }
  return out;
}

function pick(candidates: Candidate[], title: string, movie: string): Candidate | null {
  const nT = norm(title);
  const nM = norm(movie);
  const inRange = candidates.filter((c) => !c.length || (c.length >= 60 && c.length <= 900));
  const pool = inRange.length ? inRange : candidates;
  const score = (candidate: Candidate) => {
    const haystack = norm(candidate.title);
    let score = 0;
    if (nT && haystack.includes(nT.slice(0, Math.min(nT.length, 14)))) score += 5;
    if (nT && haystack.includes(nT)) score += 3;
    if (nM && haystack.includes(nM)) score += 3;
    if (candidate.length && candidate.length >= 120 && candidate.length <= 780) score += 2;
    if (/official|video song|full video|lyric/i.test(candidate.title)) score += 1;
    return score;
  };
  const best = [...pool].sort((a, b) => score(b) - score(a))[0];
  return best && score(best) >= 5 ? best : null;
}

async function searchYouTube(query: string): Promise<Candidate[]> {
  try {
    const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" },
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return [];
    return candidatesFromHtml(await res.text());
  } catch {
    return [];
  }
}

/**
 * Resolves the official full-length video for a preview-only catalogue entry and
 * caches it. Only the video id is stored — playback stays inside YouTube's
 * official IFrame player, nothing is downloaded or re-hosted.
 */
export async function POST(request: Request) {
  let songId = 0;
  try {
    const body = (await request.json()) as { id?: number };
    songId = Number(body.id);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!Number.isFinite(songId) || songId <= 0) {
    return NextResponse.json({ error: "Invalid song" }, { status: 400 });
  }

  const rows = await db.select().from(songs).where(eq(songs.id, songId)).limit(1);
  const song = rows[0];
  if (!song) return NextResponse.json({ error: "Song not found" }, { status: 404 });
  if (song.youtubeId) return NextResponse.json({ youtubeId: song.youtubeId, cached: true });

  const title = song.title;
  const movie = song.movieName ?? song.albumTitle ?? "";
  const queries = [
    `${title} ${movie} ${song.composer ?? ""} tamil video song`,
    `${title} ${movie} tamil song`,
    `${title} tamil song`,
  ];

  for (const query of queries) {
    const candidates = await searchYouTube(query);
    const best = pick(candidates, title, movie);
    if (best) {
      await db.update(songs).set({ youtubeId: best.id }).where(eq(songs.id, songId));
      return NextResponse.json({ youtubeId: best.id, cached: false });
    }
  }

  return NextResponse.json(
    { error: "No official full-length video was found. Playing the licensed preview instead." },
    { status: 404 },
  );
}
