import Link from "next/link";
import { History, Search as SearchIcon, Sparkles } from "lucide-react";

import { GlowCard } from "@/components/Futuristic";
import { AlbumCard, ArtistCard, PlayAllButton, ShuffleAllButton, SongList } from "@/components/music";
import { getAllArtists, getTrending, searchAlbums, searchArtists, searchSongs, spellingSuggestions } from "@/lib/queries";

export const metadata = { title: "Search" };

const SUGGESTIONS = [
  "Munbe Vaa",
  "Vaseegara",
  "Anbil Avan",
  "A.R. Rahman",
  "Ilaiyaraaja",
  "Harris Jayaraj",
  "Yuvan Shankar Raja",
  "Anirudh Ravichander",
  "Sid Sriram",
  "Baasha",
  "Minnale",
  "Ghilli",
  "Jailer",
  "96",
  "Paiyaa",
];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";

  if (!query) {
    const [trending, artists] = await Promise.all([getTrending(10), getAllArtists()]);
    return (
      <div className="space-y-10">
        <header className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/45 via-[#07070f] to-cyan-900/25 p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/25 blur-3xl" />
          <span className="relative grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-violet-500/30 to-cyan-400/20 text-violet-200">
            <SearchIcon className="h-5 w-5" />
          </span>
          <h1 className="relative mt-4 text-3xl font-black tracking-tight sm:text-5xl">Search Tamil music</h1>
          <p className="relative mt-3 max-w-2xl text-sm text-white/60 sm:text-base">
            Start typing in the bar above — results appear instantly. Search by song, movie, singer, music director or
            album, with spelling suggestions and your recent searches.
          </p>
          <div className="relative mt-6 flex flex-wrap gap-2">
            {SUGGESTIONS.map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white/70 transition hover:border-violet-400/60 hover:text-white"
              >
                {term}
              </Link>
            ))}
          </div>
        </header>

        <GlowCard className="p-5">
          <p className="flex items-center gap-2 text-sm font-bold">
            <History className="h-4 w-4 text-violet-300" /> Your recent searches
          </p>
          <p className="mt-1.5 text-xs text-white/45">
            Recent searches are stored only in this browser (localStorage) — they are never sent to the server unless you
            press Enter.
          </p>
        </GlowCard>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Trending right now</h2>
            <div className="flex gap-2">
              <PlayAllButton songs={trending} />
              <ShuffleAllButton songs={trending} />
            </div>
          </div>
          <SongList songs={trending} numbered />
        </section>

        <section>
          <h2 className="mb-6 text-xl font-bold tracking-tight sm:text-2xl">Browse artists</h2>
          <div className="flex flex-wrap gap-x-6 gap-y-8">
            {artists.slice(0, 12).map((artist) => (
              <ArtistCard key={artist.id} artist={artist} />
            ))}
          </div>
        </section>
      </div>
    );
  }

  const [songs, artists, albums] = await Promise.all([
    searchSongs(query, 60),
    searchArtists(query, 6),
    searchAlbums(query, 4),
  ]);
  const suggestions = songs.length < 4 ? await spellingSuggestions(query, 4) : [];
  const totalPlays = songs.reduce((sum, song) => sum + song.plays, 0);

  return (
    <div className="space-y-9">
      <header className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/45 via-[#07070f] to-cyan-900/25 p-6 sm:p-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-violet-200/80">Search results</p>
        <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl">“{query}”</h1>
        <p className="mt-2 text-sm text-white/55">
          {songs.length} matching songs
          {artists.length ? ` · ${artists.length} artists` : ""}
          {albums.length ? ` · ${albums.length} albums` : ""}
          {songs.length ? ` · ${totalPlays.toLocaleString("en-IN")} plays` : ""}
        </p>
        {songs.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-3">
            <PlayAllButton songs={songs} label="Play results" />
            <ShuffleAllButton songs={songs} label="Shuffle results" />
          </div>
        )}
      </header>

      {songs.length === 0 && suggestions.length > 0 && (
        <GlowCard className="p-5">
          <p className="flex items-center gap-2 text-sm font-bold">
            <Sparkles className="h-4 w-4 text-violet-300" /> Did you mean…
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <Link
                key={suggestion}
                href={`/search?q=${encodeURIComponent(suggestion)}`}
                className="rounded-full border border-violet-400/40 bg-violet-500/15 px-4 py-2 text-sm font-semibold text-violet-100 transition hover:bg-violet-500/25"
              >
                {suggestion}
              </Link>
            ))}
          </div>
        </GlowCard>
      )}

      {artists.length > 0 && (
        <section>
          <h2 className="mb-6 text-xl font-bold tracking-tight sm:text-2xl">Artists</h2>
          <div className="flex flex-wrap gap-x-6 gap-y-8">
            {artists.map((artist) => (
              <ArtistCard
                key={artist.id}
                artist={{
                  id: artist.id,
                  slug: artist.slug,
                  name: artist.name,
                  kind: artist.kind,
                  bio: artist.bio,
                  imageUrl: artist.imageUrl,
                  eras: artist.eras ? artist.eras.split(",").map((value) => value.trim()) : [],
                  isFeatured: artist.isFeatured,
                }}
              />
            ))}
          </div>
        </section>
      )}

      {albums.length > 0 && (
        <section>
          <h2 className="mb-6 text-xl font-bold tracking-tight sm:text-2xl">Movie albums</h2>
          <div className="flex flex-wrap gap-x-5 gap-y-8">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-xl font-bold tracking-tight sm:text-2xl">Songs</h2>
        {songs.length ? (
          <SongList songs={songs} numbered />
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/55">
            No songs matched “{query}”. Try a movie name, a singer or a music director — for example{" "}
            <Link href="/search?q=A.R.%20Rahman" className="font-semibold text-violet-300 hover:underline">
              A.R. Rahman
            </Link>
            .
          </div>
        )}
      </section>
    </div>
  );
}
