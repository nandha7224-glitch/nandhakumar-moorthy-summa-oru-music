import Link from "next/link";
import { notFound } from "next/navigation";
import { Mic2 } from "lucide-react";

import { GlowCard, RotatingArt, Waveform } from "@/components/Futuristic";
import { PlayAllButton, ShuffleAllButton, SongList } from "@/components/music";
import { eraLabel, formatPlays, formatTime } from "@/lib/format";
import { getAlbumById, getAlbumSongs } from "@/lib/queries";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const album = await getAlbumById(Number(id));
  return { title: album ? album.title : "Album" };
}

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const albumId = Number(id);
  if (!Number.isFinite(albumId)) notFound();

  const album = await getAlbumById(albumId);
  if (!album) notFound();
  const songs = await getAlbumSongs(album.id);
  const totalSeconds = songs.reduce((sum, song) => sum + (song.durationSec ?? 0), 0);
  const totalPlays = songs.reduce((sum, song) => sum + song.plays, 0);

  const singers = Array.from(
    new Set(
      songs
        .flatMap((song) => (song.singers ?? "").split(/[,&]/))
        .map((name) => name.trim())
        .filter((name) => name.length > 2),
    ),
  ).slice(0, 12);

  return (
    <div className="space-y-10">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/45 via-[#07070f] to-cyan-900/25 p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative flex flex-col gap-8 sm:flex-row sm:items-end">
          <RotatingArt
            src={album.artworkUrl}
            alt={album.title}
            seed={album.slug}
            size="h-36 w-36 sm:h-44 sm:w-44"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-violet-200/80">
              {eraLabel(album.era)} · Movie album
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">{album.title}</h1>
            <p className="mt-3 text-sm text-white/60">
              {album.musicDirectorName ? (
                <>
                  Music by{" "}
                  <Link
                    href={`/artist/${album.musicDirectorSlug}`}
                    className="font-semibold text-violet-300 hover:underline"
                  >
                    {album.musicDirectorName}
                  </Link>
                </>
              ) : (
                "Music director not listed"
              )}
              {album.year ? ` · ${album.year}` : ""}
            </p>
            {album.description && <p className="mt-2 max-w-2xl text-sm text-white/50">{album.description}</p>}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PlayAllButton songs={songs} label="Play album" />
              <ShuffleAllButton songs={songs} label="Shuffle album" />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/50">
              <span className="flex items-center gap-2">
                <Waveform bars={10} className="h-4" /> {songs.length} songs · {formatTime(totalSeconds)}
              </span>
              <span>{formatPlays(totalPlays)} plays</span>
            </div>
          </div>
        </div>
      </header>

      {singers.length > 0 && (
        <GlowCard className="p-4">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/45">
            <Mic2 className="h-3.5 w-3.5 text-violet-300" /> Singers on this album
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {singers.map((name) => (
              <Link
                key={name}
                href={`/search?q=${encodeURIComponent(name)}`}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:border-violet-400/50 hover:text-white"
              >
                {name}
              </Link>
            ))}
          </div>
        </GlowCard>
      )}

      <SongList songs={songs} numbered emptyLabel="No playable songs in this album yet." />

      <div className="flex flex-wrap gap-3 text-xs">
        <Link
          href="/albums"
          className="rounded-full border border-white/10 px-4 py-2 font-semibold text-white/70 transition hover:border-violet-400/50 hover:text-white"
        >
          All movie albums
        </Link>
        <Link
          href={`/category/${album.era}`}
          className="rounded-full border border-white/10 px-4 py-2 font-semibold text-white/70 transition hover:border-cyan-400/50 hover:text-white"
        >
          More from {eraLabel(album.era)}
        </Link>
      </div>
    </div>
  );
}
