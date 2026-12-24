import { NextResponse } from "next/server";

import { autocomplete, searchAlbums, searchArtists, searchSongs, spellingSuggestions } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 30), 1), 60);
  const suggest = url.searchParams.get("suggest") === "1";

  if (suggest) {
    const songs = await autocomplete(q, limit);
    const didYouMean = songs.length < 3 && q.length >= 3 ? await spellingSuggestions(q, 4) : [];
    return NextResponse.json({ query: q, count: songs.length, songs, didYouMean });
  }

  const [songs, artists, albums] = await Promise.all([
    searchSongs(q, limit),
    searchArtists(q, 4),
    searchAlbums(q, 4),
  ]);
  const didYouMean = songs.length < 3 && q.length >= 3 ? await spellingSuggestions(q, 4) : [];

  return NextResponse.json({
    query: q,
    count: songs.length,
    songs,
    didYouMean,
    artists: artists.map((artist) => ({ name: artist.name, slug: artist.slug, kind: artist.kind })),
    albums: albums.map((album) => ({ id: album.id, title: album.title, year: album.year })),
  });
}
