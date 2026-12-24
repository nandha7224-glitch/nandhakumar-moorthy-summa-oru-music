"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  Gauge,
  Mic2,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import { RotatingArt, Visualizer, Waveform } from "@/components/Futuristic";
import { AddToPlaylistButton, Artwork, DownloadButton, LikeButton } from "@/components/music";
import { usePlayer } from "@/components/player/PlayerProvider";
import { cn, formatTime } from "@/lib/format";
import { qualityInfo } from "@/lib/licence";

/* ----------------------------- progress ------------------------------ */

function SeekBar({ compact = false }: { compact?: boolean }) {
  const { currentTime, duration, seek } = usePlayer();
  const [dragValue, setDragValue] = useState<number | null>(null);
  const max = Math.max(duration || 0, 1);
  const value = Math.min(dragValue ?? currentTime, max);
  const pct = (value / max) * 100;

  const commit = () => {
    if (dragValue !== null) {
      seek(dragValue);
      setDragValue(null);
    }
  };

  return (
    <div className="flex w-full items-center gap-3">
      {!compact && (
        <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-white/45">
          {formatTime(dragValue ?? currentTime)}
        </span>
      )}
      <input
        type="range"
        min={0}
        max={max}
        step={1}
        value={value}
        aria-label="Seek"
        onChange={(event) => setDragValue(Number(event.target.value))}
        onPointerUp={commit}
        onTouchEnd={commit}
        onKeyUp={commit}
        className="nl-range w-full"
        style={{
          background: `linear-gradient(to right, #a855f7 0%, #22d3ee ${pct}%, rgba(255,255,255,0.14) ${pct}%, rgba(255,255,255,0.14) 100%)`,
        }}
      />
      {!compact && (
        <span className="w-10 shrink-0 text-[11px] tabular-nums text-white/45">{formatTime(duration)}</span>
      )}
    </div>
  );
}

/* ------------------------------ controls ----------------------------- */

function Controls({ size = "md" }: { size?: "md" | "lg" }) {
  const { isPlaying, toggle, next, prev, shuffle, toggleShuffle, repeat, cycleRepeat, isLoading } =
    usePlayer();
  const icon = size === "lg" ? "h-6 w-6" : "h-[18px] w-[18px]";
  const main = size === "lg" ? "h-16 w-16" : "h-11 w-11";
  const side = size === "lg" ? "h-11 w-11" : "h-9 w-9";

  return (
    <div className={cn("flex items-center", size === "lg" ? "gap-4 sm:gap-6" : "gap-1.5 sm:gap-3")}>
      <button
        type="button"
        onClick={toggleShuffle}
        aria-label="Shuffle"
        title={shuffle ? "Shuffle on" : "Shuffle off"}
        className={cn(
          "grid place-items-center rounded-full transition hover:scale-110",
          side,
          shuffle ? "text-purple-300" : "text-white/45 hover:text-white",
        )}
      >
        <Shuffle className={icon} />
      </button>
      <button
        type="button"
        onClick={prev}
        aria-label="Previous song"
        className={cn("grid place-items-center rounded-full text-white/80 transition hover:scale-110 hover:text-white", side)}
      >
        <SkipBack className={cn(icon, "fill-current")} />
      </button>
      <button
        type="button"
        onClick={toggle}
        aria-label={isPlaying ? "Pause" : "Play"}
        className={cn(
          "grid place-items-center rounded-full bg-gradient-to-br from-purple-500 via-fuchsia-500 to-blue-500 text-white shadow-xl shadow-purple-900/50 transition hover:brightness-110 active:scale-95",
          main,
        )}
      >
        {isLoading && !isPlaying ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
        ) : isPlaying ? (
          <Pause className={cn(size === "lg" ? "h-7 w-7" : "h-5 w-5", "fill-current")} />
        ) : (
          <Play className={cn(size === "lg" ? "h-7 w-7" : "h-5 w-5", "fill-current")} />
        )}
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Next song"
        className={cn("grid place-items-center rounded-full text-white/80 transition hover:scale-110 hover:text-white", side)}
      >
        <SkipForward className={cn(icon, "fill-current")} />
      </button>
      <button
        type="button"
        onClick={cycleRepeat}
        aria-label="Repeat mode"
        title={repeat === "off" ? "Repeat off" : repeat === "all" ? "Repeat queue" : "Repeat this song"}
        className={cn(
          "grid place-items-center rounded-full transition hover:scale-110",
          side,
          repeat === "off" ? "text-white/45 hover:text-white" : "text-purple-300",
        )}
      >
        {repeat === "one" ? <Repeat1 className={icon} /> : <Repeat className={icon} />}
      </button>
    </div>
  );
}

function VolumeControl() {
  const { volume, muted, setVolume, toggleMute } = usePlayer();
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted || volume === 0 ? "Unmute" : "Mute"}
        className="grid h-9 w-9 place-items-center rounded-full text-white/60 transition hover:text-white"
      >
        {muted || volume === 0 ? (
          <VolumeX className="h-[18px] w-[18px]" />
        ) : volume < 55 ? (
          <Volume1 className="h-[18px] w-[18px]" />
        ) : (
          <Volume2 className="h-[18px] w-[18px]" />
        )}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={muted ? 0 : volume}
        aria-label="Volume"
        onChange={(event) => setVolume(Number(event.target.value))}
        className="nl-range w-20 sm:w-24"
        style={{
          background: `linear-gradient(to right, #a855f7 0%, #22d3ee ${muted ? 0 : volume}%, rgba(255,255,255,0.14) ${muted ? 0 : volume}%, rgba(255,255,255,0.14) 100%)`,
        }}
      />
    </div>
  );
}

/* ---------------------------- mini player ---------------------------- */

export function MiniPlayer() {
  const { current, isPlaying, setExpanded, expanded, error, dismissError, setQueueOpen, currentTime, duration } =
    usePlayer();
  const progress = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div className="fixed inset-x-0 bottom-[56px] z-50 border-t border-white/10 bg-[#08080f]/95 backdrop-blur-xl md:bottom-0">
      {current && (
        <div className="h-[3px] w-full bg-white/5">
          <div
            className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      <div className="mx-auto flex max-w-[1600px] items-center gap-2 px-3 py-2 sm:gap-4 sm:px-5 sm:py-3">
        {/* left */}
        <div className="flex min-w-0 flex-1 items-center gap-3 md:w-1/3">
          {current ? (
            <>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="relative shrink-0"
                aria-label="Open full screen player"
              >
                <Artwork
                  src={current.artworkUrl}
                  alt={current.title}
                  seed={current.id}
                  rounded="rounded-lg"
                  className="h-11 w-11 sm:h-12 sm:w-12"
                />
                {isPlaying && (
                  <span className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-violet-400/70" />
                )}
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{current.title}</p>
                <p className="truncate text-[11px] text-white/45 sm:text-xs">
                  {[current.movieName, current.composer].filter(Boolean).join(" · ") || "NANDHA LISTERN"}
                  {qualityInfo(current).tier === "preview" ? " · 30s preview" : ""}
                </p>
              </div>
              {isPlaying && <Waveform bars={10} className="hidden h-5 lg:flex" />}
              <div className="hidden md:block">
                <LikeButton songId={current.id} className="h-8 w-8" />
              </div>
            </>
          ) : (
            <div className="flex min-w-0 items-center gap-3 text-white/40">
              <span className="grid h-11 w-11 place-items-center rounded-lg border border-white/10 bg-white/5">
                <ListMusic className="h-5 w-5" />
              </span>
              <p className="truncate text-sm">Pick any Tamil track to start listening</p>
            </div>
          )}
        </div>

        {/* centre */}
        <div className="flex shrink-0 flex-col items-center gap-1 md:w-1/3 md:flex-1">
          <Controls />
          <div className="hidden w-full max-w-md md:block">
            <SeekBar />
          </div>
        </div>

        {/* right */}
        <div className="hidden items-center justify-end gap-1 md:flex md:w-1/3">
          {current && <AddToPlaylistButton songId={current.id} className="h-9 w-9" />}
          {current && <DownloadButton song={current} />}
          <VolumeControl />
          <button
            type="button"
            onClick={() => setQueueOpen(true)}
            aria-label="Open queue"
            className="grid h-9 w-9 place-items-center rounded-full text-white/60 transition hover:text-white"
          >
            <ListMusic className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            aria-label="Full screen player"
            className="grid h-9 w-9 place-items-center rounded-full text-white/60 transition hover:text-white"
          >
            <Maximize2 className="h-[18px] w-[18px]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label="Open full screen player"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 md:hidden"
        >
          <Maximize2 className="h-[18px] w-[18px]" />
        </button>
      </div>

      {error && (
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 pb-2 text-xs text-amber-300">
          <span className="truncate">{error}</span>
          <button type="button" onClick={dismissError} aria-label="Dismiss message">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------- full player ---------------------------- */

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const EQ_PRESETS = ["flat", "bass", "vocal", "treble", "night"];

export function FullPlayer() {
  const {
    current,
    expanded,
    setExpanded,
    queue,
    index,
    queueOpen,
    setQueueOpen,
    removeFromQueue,
    clearQueue,
    playQueue,
    rate,
    setRate,
    resolving,
    playFullSong,
    engine,
    eqPreset,
    setEqPreset,
  } = usePlayer();
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [lyricsState, setLyricsState] = useState<{ loading: boolean; text: string | null; note?: string | null }>({
    loading: false,
    text: null,
  });

  useEffect(() => {
    if (!lyricsOpen || !current) return;
    let cancelled = false;
    fetch(`/api/lyrics/${current.id}`)
      .then((res) => res.json())
      .then((data: { lyrics?: string | null; note?: string | null }) => {
        if (cancelled) return;
        setLyricsState({ loading: false, text: data.lyrics ?? null, note: data.note ?? null });
      })
      .catch(() => {
        if (!cancelled) setLyricsState({ loading: false, text: null, note: "Could not load lyrics." });
      });
    return () => {
      cancelled = true;
    };
  }, [lyricsOpen, current]);

  if (!expanded) return null;

  const hasVideo = Boolean(current && !current.audioUrl && current.youtubeId);
  const upNext = queue.slice(index + 1);
  const quality = current ? qualityInfo(current) : null;
  const canResolveFull = Boolean(current && !current.youtubeId && !current.audioUrl);

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#05050a]/97 backdrop-blur-2xl">
      <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-5 pb-10 pt-4 sm:px-8">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Minimise player"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:text-white"
          >
            <ChevronDown className="h-4 w-4" /> Minimise
          </button>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/40">Now playing</p>
          <button
            type="button"
            onClick={() => setQueueOpen(!queueOpen)}
            aria-label="Toggle queue"
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              queueOpen
                ? "border-purple-400/60 bg-purple-500/20 text-purple-200"
                : "border-white/10 bg-white/5 text-white/70 hover:text-white",
            )}
          >
            <ListMusic className="h-4 w-4" /> Queue
          </button>
        </div>

        {!current ? (
          <div className="flex flex-1 items-center justify-center py-24 text-center text-white/50">
            Nothing is playing yet. Choose a song from the home page.
          </div>
        ) : (
          <div className="mt-4 flex flex-1 flex-col gap-6">
            {hasVideo ? (
              <div className="h-[34vh] w-full sm:h-[40vh] md:h-[46vh]" aria-hidden />
            ) : (
              <div className="flex flex-col items-center gap-4">
                <RotatingArt src={current.artworkUrl} alt={current.title} seed={current.id} />
                <Visualizer className="h-16 w-full max-w-xl" bars={56} />
              </div>
            )}

            <div className="text-center">
              <h2 className="text-2xl font-black tracking-tight sm:text-4xl">{current.title}</h2>
              <p className="mt-2 text-sm text-white/60 sm:text-base">
                {[current.movieName, current.singers, current.composer, current.year]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            <div className="mx-auto w-full max-w-2xl">
              <SeekBar />
              <div className="mt-5 flex justify-center">
                <Controls size="lg" />
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <LikeButton songId={current.id} />
                <AddToPlaylistButton songId={current.id} />
                <DownloadButton song={current} />
                <VolumeControl />
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-bold text-white/70">
                  <Gauge className="h-3.5 w-3.5 text-cyan-300" />
                  {quality?.label}
                  {engine === "audio" ? " · HTML audio" : engine === "youtube" ? " · YouTube player" : ""}
                </span>
                <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
                  {SPEEDS.map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      onClick={() => setRate(speed)}
                      aria-label={`Playback speed ${speed}x`}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-bold transition",
                        Math.abs(rate - speed) < 0.01 ? "bg-gradient-to-r from-violet-500 to-cyan-400 text-white" : "text-white/55 hover:text-white",
                      )}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
                {canResolveFull && (
                  <button
                    type="button"
                    onClick={() => void playFullSong(current)}
                    disabled={resolving}
                    className="inline-flex items-center gap-2 rounded-full border border-violet-400/50 bg-violet-500/15 px-4 py-2 text-[11px] font-bold text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-50"
                  >
                    {resolving ? "Looking for the full song…" : "Play the full song"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setLyricsOpen((value) => {
                      const next = !value;
                      if (next) setLyricsState({ loading: true, text: null });
                      return next;
                    });
                  }}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-bold transition",
                    lyricsOpen
                      ? "border-violet-400/60 bg-violet-500/20 text-violet-100"
                      : "border-white/10 bg-white/[0.04] text-white/70 hover:text-white",
                  )}
                >
                  <Mic2 className="h-3.5 w-3.5" /> Lyrics
                </button>
              </div>

              {engine === "audio" && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-white/40">Equaliser</span>
                  <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
                    {EQ_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setEqPreset(preset)}
                        aria-label={`Equaliser preset ${preset}`}
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-bold capitalize transition",
                          eqPreset === preset
                            ? "bg-gradient-to-r from-violet-500 to-cyan-400 text-white"
                            : "text-white/55 hover:text-white",
                        )}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-3 text-center text-[11px] text-white/35">
                {quality?.detail}
                {engine === "youtube" ? " Equaliser presets apply to hosted and preview files only." : ""}
                {quality?.tier === "preview" ? " — the licensed preview is 30 seconds long." : "."}
              </p>

              {lyricsOpen && (
                <div className="glass mt-4 rounded-2xl p-4 text-center">
                  {lyricsState.loading ? (
                    <p className="text-sm text-white/50">Loading lyrics…</p>
                  ) : lyricsState.text ? (
                    <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-white/80">
                      {lyricsState.text}
                    </pre>
                  ) : (
                    <p className="text-sm text-white/50">
                      {lyricsState.note ?? "Lyrics for this track are not licensed for display."}
                    </p>
                  )}
                </div>
              )}
            </div>

            {queueOpen && (
              <div className="glass mt-2 rounded-3xl p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-bold">Up next · {upNext.length} songs</p>
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="text-xs font-semibold text-white/50 transition hover:text-red-300"
                  >
                    Clear queue
                  </button>
                </div>
                <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
                  {upNext.length === 0 && (
                    <p className="py-4 text-center text-sm text-white/45">
                      The queue is empty. Add songs with the “+” menu.
                    </p>
                  )}
                  {upNext.map((song, i) => (
                    <div
                      key={`${song.id}-${i}`}
                      className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/5"
                    >
                      <button
                        type="button"
                        onClick={() => playQueue(queue, index + 1 + i)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <Artwork
                          src={song.artworkUrl}
                          alt={song.title}
                          seed={song.id}
                          rounded="rounded-lg"
                          className="h-10 w-10 shrink-0"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{song.title}</span>
                          <span className="block truncate text-xs text-white/45">
                            {[song.movieName, song.composer].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromQueue(song.id)}
                        aria-label={`Remove ${song.title} from queue`}
                        className="grid h-8 w-8 place-items-center rounded-full text-white/40 transition hover:text-red-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
