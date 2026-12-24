import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Disc3, Music2, Sparkles, Users } from "lucide-react";

import { GlowCard, Waveform } from "@/components/Futuristic";
import { AlbumCard, PlayAllButton, ShuffleAllButton, SongList } from "@/components/music";
import { cn, formatPlays, gradientFor, initialsOf } from "@/lib/format";
import {
  getAlbums,
  getArtistBySlug,
  getArtistSongCount,
  getArtistSongs,
  getCollaborators,
  getSimilarArtists,
} from "@/lib/queries";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artist = await getArtistBySlug(slug);
  return { title: artist ? artist.name : "Artist" };
}

export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artist = await getArtistBySlug(slug);
  if (!artist) notFound();

  const [songs, albumList, totalCount, collaborators, similar] = await Promise.all([
    getArtistSongs(artist, 250),
    getAlbums({ artistId: artist.id, limit: 40 }),
    getArtistSongCount(artist),
    getCollaborators(artist, 8),
    getSimilarArtists(artist, 6),
  ]);

  const totalPlays = songs.reduce((sum, song) => sum + song.plays, 0);
  const popular = songs.slice(0, 10);
  const latest = [...songs].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)).slice(0, 10);

  /* movie-wise grouping (only films with more than one track shown as a group) */
  const byMovie = new Map<string, typeof songs>();
  for (const song of songs) {
    const key = song.movieName ?? "Other releases";
    byMovie.set(key, [...(byMovie.get(key) ?? []), song]);
  }
  const movieGroups = [...byMovie.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, 12);

  const years = songs.map((song) => song.year).filter((year): year is number => Boolean(year));
  const activeRange = years.length ? `${Math.min(...years)} – ${Math.max(...years)}` : null;

  return (
    <div className="space-y-11">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/45 via-[#07070f] to-cyan-900/25 p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative flex flex-col gap-7 sm:flex-row sm:items-end">
          <div className="relative shrink-0">
            <div className="absolute -inset-3 rounded-full ring-gradient opacity-70 blur-xl" />
            {artist.imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={artist.imageUrl}
                alt={artist.name}
                className="relative h-36 w-36 rounded-full object-cover ring-2 ring-white/15 sm:h-44 sm:w-44"
              />
            ) : (
              <div
                className={cn(
                  "relative grid h-36 w-36 place-items-center rounded-full bg-gradient-to-br text-4xl font-black ring-2 ring-white/15 sm:h-44 sm:w-44",
                  gradientFor(artist.slug),
                )}
              >
                {initialsOf(artist.name)}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">
              <BadgeCheck className="h-3.5 w-3.5 text-violet-300" /> {artist.kind.replace(/_/g, " ")}
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">{artist.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/60 sm:text-base">{artist.bio}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <PlayAllButton songs={songs} />
              <ShuffleAllButton songs={songs} />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/50">
              <span className="flex items-center gap-2">
                <Waveform bars={10} className="h-4" /> {totalCount.toLocaleString("en-IN")} credited songs in the catalogue
              </span>
              <span>{albumList.length} movie albums indexed</span>
              <span>{formatPlays(totalPlays)} plays</span>
              {activeRange && <span>active {activeRange}</span>}
            </div>
            {artist.eras.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {artist.eras.map((era) => (
                  <Link
                    key={era}
                    href={`/category/${era}`}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white/65 transition hover:border-violet-400/50 hover:text-white"
                  >
                    {era === "latest" ? "Latest" : era}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-white/45">
        Catalogue scope: NANDHA LISTERN currently indexes {totalCount.toLocaleString("en-IN")} songs credited to{" "}
        {artist.name} across the licensed sources in this database — this is what is available here today, not a claim of a
        complete discography. Metadata comes from the curated YouTube catalogue and the Apple iTunes catalogue.
      </p>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <Music2 className="h-5 w-5 text-violet-300" />
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Popular tracks</h2>
        </div>
        <SongList songs={popular} numbered emptyLabel="No songs linked to this artist yet." />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold tracking-tight sm:text-2xl">Latest releases</h2>
        <SongList songs={latest} emptyLabel="No releases indexed yet." />
      </section>

      {movieGroups.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold tracking-tight sm:text-2xl">Movie-wise songs</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {movieGroups.map(([movie, group]) => (
              <GlowCard key={movie} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{movie}</p>
                    <p className="text-xs text-white/45">
                      {group.length} songs{group[0].year ? ` · ${group[0].year}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <PlayAllButton songs={group} label="Play" className="px-4 py-2 text-xs" />
                    <ShuffleAllButton songs={group} label="" className="px-3 py-2 text-xs" />
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  {group.slice(0, 4).map((song) => (
                    <Link
                      key={song.id}
                      href={song.albumId ? `/album/${song.albumId}` : "/collections"}
                      className="block truncate text-xs text-white/55 transition hover:text-white"
                    >
                      • {song.title}
                    </Link>
                  ))}
                  {group.length > 4 && (
                    <p className="text-[11px] text-white/30">+{group.length - 4} more in this film</p>
                  )}
                </div>
              </GlowCard>
            ))}
          </div>
        </section>
      )}

      {albumList.length > 0 && (
        <section>
          <div className="mb-5 flex items-center gap-2">
            <Disc3 className="h-5 w-5 text-cyan-300" />
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Movie albums</h2>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-8">
            {albumList.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}

      {collaborators.length > 0 && (
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
            <Users className="h-5 w-5 text-violet-300" /> Collaborations
          </h2>
          <div className="flex flex-wrap gap-2">
            {collaborators.map((person) => (
              <span
                key={person.name}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white/70"
              >
                {person.name} <span className="text-white/35">· {person.songs}</span>
              </span>
            ))}
          </div>
        </section>
      )}

      {similar.length > 0 && (
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
            <Sparkles className="h-5 w-5 text-violet-300" /> Similar artists
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {similar.map((peer) => (
              <Link key={peer.id} href={`/artist/${peer.slug}`}>
                <GlowCard className="p-4 text-center">
                  <div
                    className={cn(
                      "mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br text-lg font-black",
                      gradientFor(peer.slug),
                    )}
                  >
                    {initialsOf(peer.name)}
                  </div>
                  <p className="mt-2 truncate text-sm font-semibold">{peer.name}</p>
                  <p className="text-[10px] uppercase tracking-wider text-white/35">
                    {peer.kind.replace(/_/g, " ")}
                  </p>
                </GlowCard>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-3 text-xs">
        <Link
          href="/artists"
          className="rounded-full border border-white/10 px-4 py-2 font-semibold text-white/70 transition hover:border-violet-400/50 hover:text-white"
        >
          All artists
        </Link>
        <Link
          href="/albums"
          className="rounded-full border border-white/10 px-4 py-2 font-semibold text-white/70 transition hover:border-cyan-400/50 hover:text-white"
        >
          All movie albums
        </Link>
      </div>
    </div>
  );
}
