import Link from "next/link";
import { notFound } from "next/navigation";

import { Artwork, PlayAllButton, ShuffleAllButton, SongList } from "@/components/music";
import { PlaylistDeleteButton, SharePlaylistButton } from "@/components/PlaylistTools";
import { getCurrentUser } from "@/lib/auth";
import { cn, formatTime, gradientFor } from "@/lib/format";
import { getPlaylistDetail } from "@/lib/queries";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getPlaylistDetail(Number(id));
  return { title: detail ? detail.playlist.name : "Playlist" };
}

export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const playlistId = Number(id);
  if (!Number.isFinite(playlistId)) notFound();

  const detail = await getPlaylistDetail(playlistId);
  if (!detail) notFound();

  const user = await getCurrentUser();
  const isOwner = detail.ownerId === (user?.id ?? -1);
  if (!detail.playlist.isPublic && !isOwner) notFound();

  const totalSeconds = detail.songs.reduce((sum, song) => sum + (song.durationSec ?? 0), 0);
  const covers = detail.playlist.covers;

  return (
    <div className="space-y-9">
      <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-purple-900/40 via-[#0a0a14] to-blue-900/20 p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-purple-600/25 blur-3xl" />
        <div className="relative flex flex-col gap-7 sm:flex-row sm:items-end">
          {covers.length > 0 ? (
            <div className="grid h-40 w-40 shrink-0 grid-cols-2 gap-0.5 overflow-hidden rounded-2xl sm:h-48 sm:w-48">
              {[0, 1, 2, 3].map((index) => (
                <Artwork
                  key={index}
                  src={covers[index]}
                  alt={detail.playlist.name}
                  seed={`${playlistId}-${index}`}
                  rounded="rounded-none"
                  className={cn("h-full w-full", covers[index] ? "" : "opacity-40")}
                />
              ))}
            </div>
          ) : (
            <div
              className={cn(
                "grid h-40 w-40 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white/70 sm:h-48 sm:w-48",
                gradientFor(playlistId),
              )}
            >
              <span className="text-4xl font-black">{detail.playlist.name.slice(0, 1).toUpperCase()}</span>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-purple-200/80">
              {detail.playlist.isPublic ? "Public playlist" : "Private playlist"}
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">{detail.playlist.name}</h1>
            {detail.playlist.description && (
              <p className="mt-2 max-w-2xl text-sm text-white/55">{detail.playlist.description}</p>
            )}
            <p className="mt-3 text-sm text-white/50">
              Curated by {detail.playlist.ownerName} · {detail.songs.length} songs · {formatTime(totalSeconds)}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <PlayAllButton songs={detail.songs} />
              <ShuffleAllButton songs={detail.songs} />
              <SharePlaylistButton playlistId={detail.playlist.id} isPublic={detail.playlist.isPublic} />
              {isOwner && <PlaylistDeleteButton playlistId={detail.playlist.id} />}
              <Link
                href="/library"
                className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-white/70 transition hover:border-purple-400/50 hover:text-white"
              >
                Back to library
              </Link>
            </div>
          </div>
        </div>
      </header>

      <SongList
        songs={detail.songs}
        numbered
        playlistId={isOwner ? detail.playlist.id : undefined}
        emptyLabel="This playlist is empty. Add songs with the “+” button on any track."
      />
    </div>
  );
}
