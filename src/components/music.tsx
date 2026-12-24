"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  ListPlus,
  Music2,
  Pause,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";

import { useLibrary } from "@/components/LibraryProvider";
import { usePlayer } from "@/components/player/PlayerProvider";
import { cn, formatPlays, formatTime, gradientFor, initialsOf } from "@/lib/format";
import { canDownload, qualityInfo } from "@/lib/licence";
import type { AlbumDTO, ArtistDTO, SongDTO } from "@/lib/types";

/* ------------------------------ artwork ------------------------------ */

export function Artwork({
  src,
  alt,
  className,
  rounded = "rounded-xl",
  seed,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  rounded?: string;
  seed?: string | number;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br text-white/70",
          gradientFor(seed ?? alt),
          rounded,
          className,
        )}
      >
        <Music2 className="h-1/3 w-1/3" strokeWidth={1.5} />
      </div>
    );
  }
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("object-cover", rounded, className)}
    />
  );
}

/* --------------------------- small controls -------------------------- */

export function LikeButton({ songId, className }: { songId: number; className?: string }) {
  const { isLiked, toggleLike } = useLibrary();
  const liked = isLiked(songId);
  return (
    <button
      type="button"
      aria-label={liked ? "Remove from favourites" : "Add to favourites"}
      title={liked ? "Remove from favourites" : "Add to favourites"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void toggleLike(songId);
      }}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:scale-105 hover:border-pink-400/40 hover:text-pink-300",
        liked && "border-pink-400/50 bg-pink-500/15 text-pink-400",
        className,
      )}
    >
      <Heart className={cn("h-4 w-4", liked && "fill-current")} />
    </button>
  );
}

export function DownloadButton({ song, className }: { song: SongDTO; className?: string }) {
  if (!canDownload(song)) return null;
  return (
    <a
      href={`/api/download/${song.id}`}
      download
      title="Licence allows download"
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-300 transition hover:scale-105 hover:border-emerald-300/60",
        className,
      )}
    >
      <Download className="h-4 w-4" />
    </a>
  );
}

export function AddToPlaylistButton({ songId, className }: { songId: number; className?: string }) {
  const { playlists, addToPlaylist, createPlaylist, userId } = useLibrary();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAdd = async (playlistId: number) => {
    setBusy(true);
    const error = await addToPlaylist(playlistId, songId);
    setBusy(false);
    setStatus(error ?? "Added to playlist");
    if (!error) window.setTimeout(() => setOpen(false), 700);
  };

  const handleCreate = async () => {
    const clean = name.trim();
    if (!clean) return;
    setBusy(true);
    const created = await createPlaylist(clean);
    if (created) {
      setName("");
      const error = await addToPlaylist(created.id, songId);
      setStatus(error ?? `Added to ${created.name}`);
    } else {
      setStatus("Could not create playlist");
    }
    setBusy(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Add to playlist"
        title="Add to playlist"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!userId) {
            router.push("/login?next=/library");
            return;
          }
          setStatus(null);
          setOpen((v) => !v);
        }}
        className={cn(
          "grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:scale-105 hover:border-purple-400/50 hover:text-purple-300",
          className,
        )}
      >
        <ListPlus className="h-4 w-4" />
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close playlist menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-11 z-50 w-64 rounded-2xl border border-white/10 bg-[#0b0b16] p-3 shadow-2xl shadow-black/60">
            <p className="px-1 pb-2 text-xs font-semibold uppercase tracking-wider text-white/50">
              Add to playlist
            </p>
            <div className="max-h-44 space-y-1 overflow-y-auto">
              {playlists.length === 0 && (
                <p className="px-1 py-2 text-sm text-white/50">No playlists yet. Create one below.</p>
              )}
              {playlists.map((playlist) => (
                <button
                  key={playlist.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAdd(playlist.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2 text-left text-sm text-white/80 transition hover:bg-white/10 disabled:opacity-50"
                >
                  <span className="truncate">{playlist.name}</span>
                  <span className="text-xs text-white/40">{playlist.songCount}</span>
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="New playlist name"
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-sm outline-none placeholder:text-white/30 focus:border-purple-400/60"
              />
              <button
                type="button"
                disabled={busy || !name.trim()}
                onClick={() => void handleCreate()}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 text-white disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {status && <p className="mt-2 px-1 text-xs text-emerald-300">{status}</p>}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------ song card ---------------------------- */

function PlayOverlay({ active, playing, onClick }: { active: boolean; playing: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playing ? "Pause" : "Play"}
      className={cn(
        "absolute bottom-3 right-3 grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-purple-500 via-fuchsia-500 to-blue-500 text-white shadow-xl transition-all duration-300",
        active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100",
      )}
    >
      {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
    </button>
  );
}

export function Equalizer() {
  return (
    <span className="flex h-4 items-end gap-[3px]">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="eq-bar w-[3px] rounded-full bg-gradient-to-t from-purple-400 to-cyan-300"
          style={{ height: "100%", animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </span>
  );
}

export function SongCard({ song, list }: { song: SongDTO; list?: SongDTO[] }) {
  const { playSong, current, isPlaying } = usePlayer();
  const active = current?.id === song.id;
  return (
    <div className="group relative w-[168px] shrink-0 sm:w-[190px]">
      <div className="relative overflow-hidden rounded-2xl">
        <Artwork
          src={song.artworkUrl}
          alt={song.title}
          seed={song.id}
          rounded="rounded-2xl"
          className="h-[168px] w-[168px] transition duration-500 group-hover:scale-[1.06] sm:h-[190px] sm:w-[190px]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/0 transition duration-500 group-hover:ring-violet-400/50 group-hover:shadow-[0_0_40px_-6px_rgba(139,92,246,0.85)]" />
        <PlayOverlay
          active={active}
          playing={active && isPlaying}
          onClick={() => playSong(song, list)}
        />
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={cn("truncate text-sm font-semibold", active ? "text-purple-300" : "text-white")}>
            {song.title}
          </p>
          <p className="mt-0.5 truncate text-xs text-white/45">
            {song.movieName ?? song.albumTitle ?? "Tamil"}
            {song.year ? ` · ${song.year}` : ""}
            {qualityInfo(song).tier === "preview" ? " · 30s" : ""}
          </p>
        </div>
        <LikeButton songId={song.id} className="h-8 w-8 shrink-0" />
      </div>
    </div>
  );
}

/* ------------------------------ song row ----------------------------- */

export function SongRow({
  song,
  list,
  position,
  showArtwork = true,
  playlistId,
  compact = false,
}: {
  song: SongDTO;
  list?: SongDTO[];
  position?: number;
  showArtwork?: boolean;
  playlistId?: number;
  compact?: boolean;
}) {
  const { playSong, current, isPlaying } = usePlayer();
  const { removeFromPlaylist } = useLibrary();
  const router = useRouter();
  const active = current?.id === song.id;
  const downloadable = canDownload(song);

  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-xl px-2 py-2 transition sm:gap-4 sm:px-3",
        active ? "bg-white/[0.07]" : "hover:bg-white/[0.05]",
      )}
    >
      {typeof position === "number" && (
        <span className="hidden w-5 shrink-0 text-center text-sm text-white/35 sm:block">
          {active && isPlaying ? <Equalizer /> : position + 1}
        </span>
      )}
      <button
        type="button"
        onClick={() => playSong(song, list)}
        aria-label={active && isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
        className="relative shrink-0"
      >
        <Artwork
          src={song.artworkUrl}
          alt={song.title}
          seed={song.id}
          rounded="rounded-lg"
          className={cn(showArtwork ? "h-12 w-12 sm:h-14 sm:w-14" : "h-10 w-10")}
        />
        <span className="absolute inset-0 grid place-items-center rounded-lg bg-black/55 opacity-0 transition group-hover:opacity-100">
          {active && isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current" />
          )}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-semibold", active ? "text-purple-300" : "text-white")}>
          {song.title}
        </p>
        <p className="truncate text-xs text-white/45">
          {[song.movieName, song.singers, song.composer].filter(Boolean).join(" · ")}
        </p>
        {!compact && (
          <p className="mt-0.5 hidden truncate text-[11px] text-white/30 sm:block">
            {[
              song.year,
              song.era === "latest" ? "Latest" : song.era,
              `${formatPlays(song.plays)} plays`,
              qualityInfo(song).tier === "preview" ? "30s preview" : "full song",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
      </div>

      <span className="hidden w-12 shrink-0 text-right text-xs text-white/40 sm:block">
        {formatTime(song.durationSec)}
      </span>

      <div className="flex shrink-0 items-center gap-1.5">
        {downloadable && <DownloadButton song={song} className="h-8 w-8" />}
        <LikeButton songId={song.id} className="h-8 w-8" />
        <AddToPlaylistButton songId={song.id} className="h-8 w-8" />
        {typeof playlistId === "number" && (
          <button
            type="button"
            aria-label="Remove from playlist"
            title="Remove from playlist"
            onClick={async () => {
              await removeFromPlaylist(playlistId, song.id);
              router.refresh();
            }}
            className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-white/60 transition hover:border-red-400/50 hover:text-red-300"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------- lists ------------------------------- */

export function SongList({
  songs,
  numbered = false,
  playlistId,
  emptyLabel = "No songs here yet.",
}: {
  songs: SongDTO[];
  numbered?: boolean;
  playlistId?: number;
  emptyLabel?: string;
}) {
  if (!songs.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/50">
        {emptyLabel}
      </div>
    );
  }
  return (
    <div className="space-y-1">
      {songs.map((song, i) => (
        <SongRow
          key={song.id}
          song={song}
          list={songs}
          position={numbered ? i : undefined}
          playlistId={playlistId}
        />
      ))}
    </div>
  );
}

export function ScrollRow({
  title,
  subtitle,
  moreHref,
  children,
}: {
  title: string;
  subtitle?: string;
  moreHref?: string;
  children: ReactNode;
}) {
  const scroller = useState<HTMLDivElement | null>(null);
  const [ref, setRef] = scroller;
  const scrollBy = (direction: 1 | -1) => {
    ref?.scrollBy({ left: direction * 520, behavior: "smooth" });
  };
  return (
    <section className="animate-fade-up">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-white/45">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {moreHref && (
            <Link
              href={moreHref}
              className="hidden rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:border-purple-400/50 hover:text-white sm:block"
            >
              Show all
            </Link>
          )}
          <button
            type="button"
            aria-label="Scroll left"
            onClick={() => scrollBy(-1)}
            className="hidden h-8 w-8 place-items-center rounded-full border border-white/10 text-white/60 transition hover:border-purple-400/50 hover:text-white sm:grid"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll right"
            onClick={() => scrollBy(1)}
            className="hidden h-8 w-8 place-items-center rounded-full border border-white/10 text-white/60 transition hover:border-purple-400/50 hover:text-white sm:grid"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div ref={setRef} className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-2 sm:gap-5">
        {children}
      </div>
    </section>
  );
}

export function SongCardRow({ songs }: { songs: SongDTO[] }) {
  return (
    <>
      {songs.map((song) => (
        <SongCard key={song.id} song={song} list={songs} />
      ))}
    </>
  );
}

/* --------------------------- albums & artists ------------------------ */

export function AlbumCard({ album }: { album: AlbumDTO }) {
  return (
    <Link
      href={`/album/${album.id}`}
      className="group relative w-[152px] shrink-0 sm:w-[176px]"
    >
      <div className="relative overflow-hidden rounded-2xl">
        <Artwork
          src={album.artworkUrl}
          alt={album.title}
          seed={album.slug}
          rounded="rounded-2xl"
          className="h-[152px] w-[152px] transition duration-500 group-hover:scale-[1.06] sm:h-[176px] sm:w-[176px]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-0 transition group-hover:opacity-100" />
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white/80 opacity-0 transition group-hover:opacity-100">
          {album.era === "latest" ? "Latest" : album.era}
        </span>
      </div>
      <p className="mt-3 truncate text-sm font-semibold">{album.title}</p>
      <p className="truncate text-xs text-white/45">
        {[album.musicDirectorName, album.year].filter(Boolean).join(" · ")}
      </p>
    </Link>
  );
}

export function ArtistCard({ artist }: { artist: ArtistDTO }) {
  return (
    <Link href={`/artist/${artist.slug}`} className="group w-[132px] shrink-0 text-center sm:w-[150px]">
      <div className="relative mx-auto h-[132px] w-[132px] sm:h-[150px] sm:w-[150px]">
        <div className="absolute inset-0 rounded-full ring-gradient opacity-60 blur-md transition duration-500 group-hover:opacity-100" />
        {artist.imageUrl ? (
          <Artwork
            src={artist.imageUrl}
            alt={artist.name}
            seed={artist.slug}
            rounded="rounded-full"
            className="relative h-full w-full ring-2 ring-white/10"
          />
        ) : (
          <div
            className={cn(
              "relative grid h-full w-full place-items-center rounded-full bg-gradient-to-br text-2xl font-black tracking-tight text-white ring-2 ring-white/10",
              gradientFor(artist.slug),
            )}
          >
            {initialsOf(artist.name)}
          </div>
        )}
      </div>
      <p className="mt-3 truncate text-sm font-semibold">{artist.name}</p>
      <p className="truncate text-[11px] uppercase tracking-wider text-white/40">
        {artist.kind.replace(/_/g, " ")}
      </p>
    </Link>
  );
}

/* ------------------------------ play all ----------------------------- */

export function PlayAllButton({
  songs,
  label = "Play all",
  className,
}: {
  songs: SongDTO[];
  label?: string;
  className?: string;
}) {
  const { playQueue, current, isPlaying, toggle, queue } = usePlayer();
  const alreadyQueued =
    songs.length > 0 && queue.length === songs.length && songs.every((s, i) => s.id === queue[i]?.id);

  return (
    <button
      type="button"
      onClick={() => {
        if (alreadyQueued && current) toggle();
        else playQueue(songs, 0);
      }}
      disabled={!songs.length}
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-purple-900/40 transition hover:brightness-110 active:scale-95 disabled:opacity-40",
        className,
      )}
    >
      {alreadyQueued && isPlaying ? (
        <Pause className="h-4 w-4 fill-current" />
      ) : (
        <Play className="h-4 w-4 fill-current" />
      )}
      {alreadyQueued && isPlaying ? "Pause" : label}
    </button>
  );
}

export function ShuffleAllButton({
  songs,
  label = "Shuffle all",
  className,
}: {
  songs: SongDTO[];
  label?: string;
  className?: string;
}) {
  const { playQueue } = usePlayer();
  return (
    <button
      type="button"
      onClick={() => {
        const pool = [...songs];
        for (let i = pool.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        playQueue(pool, 0);
      }}
      disabled={!songs.length}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-bold text-white/85 transition hover:border-cyan-400/60 hover:text-white active:scale-95 disabled:opacity-40",
        className,
      )}
    >
      <Shuffle className="h-4 w-4" /> {label}
    </button>
  );
}

export function StatusChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/70">
      {children}
    </span>
  );
}

export function ConfirmDeleteButton({
  onConfirm,
  label = "Delete",
  className,
}: {
  onConfirm: () => Promise<unknown> | unknown;
  label?: string;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (!armed) {
          setArmed(true);
          window.setTimeout(() => setArmed(false), 3000);
          return;
        }
        await onConfirm();
        setDone(true);
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition",
        armed
          ? "border-red-400/70 bg-red-500/20 text-red-200"
          : "border-white/10 bg-white/5 text-white/60 hover:border-red-400/50 hover:text-red-200",
        className,
      )}
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
      {done ? "Done" : armed ? "Confirm?" : label}
    </button>
  );
}
