"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { SongDTO } from "@/lib/types";

type RepeatMode = "off" | "all" | "one";

type YTPlayerLike = {
  loadVideoById: (arg: string | { videoId: string }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setVolume: (value: number) => void;
  mute: () => void;
  unMute: () => void;
  setPlaybackRate?: (rate: number) => void;
  getPlaybackRate?: () => number;
};

declare global {
  interface Window {
    YT?: {
      Player: new (element: HTMLElement | string, options: Record<string, unknown>) => YTPlayerLike;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

type PlayerContextValue = {
  queue: SongDTO[];
  index: number;
  current: SongDTO | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  expanded: boolean;
  queueOpen: boolean;
  error: string | null;
  rate: number;
  setRate: (value: number) => void;
  engine: "youtube" | "audio" | null;
  resolving: boolean;
  playFullSong: (song: SongDTO) => Promise<void>;
  analyser: AnalyserNode | null;
  eqPreset: string;
  setEqPreset: (preset: string) => void;
  playQueue: (list: SongDTO[], startIndex?: number) => void;
  playSong: (song: SongDTO, list?: SongDTO[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setExpanded: (value: boolean) => void;
  setQueueOpen: (value: boolean) => void;
  addToQueue: (song: SongDTO, playNext?: boolean) => void;
  removeFromQueue: (songId: number) => void;
  clearQueue: () => void;
  dismissError: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}

export function PlayerProvider({ children, userId }: { children: ReactNode; userId: number | null }) {
  const [queue, setQueue] = useState<SongDTO[]>([]);
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(80);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [expanded, setExpanded] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rate, setRateState] = useState(1);
  const [resolving, setResolving] = useState(false);
  const [engine, setEngine] = useState<"youtube" | "audio" | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [eqPreset, setEqPresetState] = useState("flat");
  const [apiReady, setApiReady] = useState(
    () => typeof window !== "undefined" && Boolean(window.YT?.Player),
  );

  const current = queue[index] ?? null;

  const ytPlayerRef = useRef<YTPlayerLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const engineRef = useRef<"youtube" | "audio" | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const eqRef = useRef<{ bass: BiquadFilterNode; mid: BiquadFilterNode; treble: BiquadFilterNode } | null>(null);
  const rateRef = useRef(1);
  const apiReadyRef = useRef(false);
  const pendingRef = useRef<SongDTO | null>(null);
  const errorCountRef = useRef(0);
  const endedRef = useRef<() => void>(() => undefined);
  const advanceRef = useRef<(direction: 1 | -1, auto?: boolean) => void>(() => undefined);
  const stateRef = useRef({ queue, index, shuffle, repeat, volume, muted, isPlaying, expanded, rate, eqPreset });

  useEffect(() => {
    stateRef.current = { queue, index, shuffle, repeat, volume, muted, isPlaying, expanded, rate, eqPreset };
    rateRef.current = rate;
  }, [queue, index, shuffle, repeat, volume, muted, isPlaying, expanded, rate, eqPreset]);

  /* Equaliser presets — only possible for hosted / preview files (Web Audio).
     The YouTube IFrame player does not expose an audio graph to the page. */
  const applyEq = useCallback((preset: string) => {
    const nodes = eqRef.current;
    if (!nodes) return;
    const presets: Record<string, [number, number, number]> = {
      flat: [0, 0, 0],
      bass: [7, -1, 1],
      vocal: [-2, 5, 2],
      treble: [0, 1, 6],
      night: [4, 3, -4],
    };
    const [bass, mid, treble] = presets[preset] ?? presets.flat;
    nodes.bass.gain.value = bass;
    nodes.mid.gain.value = mid;
    nodes.treble.gain.value = treble;
  }, []);

  const setEqPreset = useCallback(
    (preset: string) => {
      setEqPresetState(preset);
      applyEq(preset);
    },
    [applyEq],
  );

  useEffect(() => {
    apiReadyRef.current = apiReady;
  }, [apiReady]);

  /* ------------------------- YouTube IFrame API ------------------------ */

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.YT?.Player) return; // already loaded, state was initialised lazily
    const tagId = "nl-youtube-iframe-api";
    if (!document.getElementById(tagId)) {
      const script = document.createElement("script");
      script.id = tagId;
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      setApiReady(true);
    };
    return () => {
      window.onYouTubeIframeAPIReady = previous;
    };
  }, []);

  const createYouTubePlayer = useCallback((videoId: string) => {
    const host = document.getElementById("nl-yt-player");
    if (!host || !window.YT?.Player) {
      setError("The YouTube player could not start. Please refresh the page.");
      setIsLoading(false);
      setIsPlaying(false);
      return;
    }
    host.innerHTML = "";
    const mount = document.createElement("div");
    host.appendChild(mount);
    ytPlayerRef.current = new window.YT.Player(mount, {
      videoId,
      host: "https://www.youtube.com",
      playerVars: {
        autoplay: 1,
        controls: 0,
        modestbranding: 1,
        rel: 0,
        fs: 0,
        playsinline: 1,
        iv_load_policy: 3,
        disablekb: 1,
      },
      events: {
        onReady: (event: { target: YTPlayerLike }) => {
          const player = event.target;
          player.setVolume(stateRef.current.muted ? 0 : stateRef.current.volume);
          if (stateRef.current.muted) player.mute();
          player.playVideo();
          setIsPlaying(true);
          setIsLoading(false);
        },
        onStateChange: (event: { data: number }) => {
          const state = event.data;
          if (state === 1) {
            setIsPlaying(true);
            setIsLoading(false);
          } else if (state === 2) {
            setIsPlaying(false);
            setIsLoading(false);
          } else if (state === 3) {
            setIsLoading(true);
          } else if (state === 0) {
            endedRef.current();
          }
        },
        onError: () => {
          errorCountRef.current += 1;
          setError("This video cannot be embedded right now — moving to the next track.");
          setIsLoading(false);
          if (errorCountRef.current <= 3 && stateRef.current.queue.length > 1) {
            window.setTimeout(() => endedRef.current(), 500);
          } else {
            setIsPlaying(false);
          }
        },
      },
    });
  }, []);

  /** Web Audio analyser for hosted / preview files (real spectrum data). */
  const ensureAnalyser = useCallback((element: HTMLAudioElement) => {
    try {
      if (!audioContextRef.current) {
        const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        audioContextRef.current = new AudioCtor();
      }
      const context = audioContextRef.current;
      if (!sourceNodeRef.current) {
        sourceNodeRef.current = context.createMediaElementSource(element);
        const bass = context.createBiquadFilter();
        bass.type = "lowshelf";
        bass.frequency.value = 200;
        const mid = context.createBiquadFilter();
        mid.type = "peaking";
        mid.frequency.value = 1200;
        mid.Q.value = 0.8;
        const treble = context.createBiquadFilter();
        treble.type = "highshelf";
        treble.frequency.value = 3500;
        const node = context.createAnalyser();
        node.fftSize = 128;
        node.smoothingTimeConstant = 0.75;
        sourceNodeRef.current.connect(bass);
        bass.connect(mid);
        mid.connect(treble);
        treble.connect(node);
        node.connect(context.destination);
        eqRef.current = { bass, mid, treble };
        analyserRef.current = node;
        setAnalyser(node);
        applyEq(stateRef.current.eqPreset);
      }
      if (context.state === "suspended") void context.resume();
    } catch {
      /* analyser + EQ are enhancements — playback still works without them */
    }
  }, [applyEq]);

  const startAudio = useCallback(
    (song: SongDTO, url: string, isPreview: boolean) => {
      engineRef.current = "audio";
      setEngine("audio");
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          /* ignore */
        }
      }
      let element = audioRef.current;
      if (!element) {
        element = new Audio();
        element.preload = "auto";
        audioRef.current = element;
      }
      element.onended = () => endedRef.current();
      element.onerror = () => {
        setError(isPreview ? "The licensed preview could not be loaded." : "The audio file could not be loaded.");
        setIsLoading(false);
        setIsPlaying(false);
      };
      element.src = url;
      element.volume = stateRef.current.muted ? 0 : stateRef.current.volume / 100;
      element.playbackRate = stateRef.current.rate;
      ensureAnalyser(element);
      setIsLoading(true);
      setDuration(isPreview ? 30 : (song.durationSec ?? 0));
      element
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsLoading(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setIsLoading(false);
          setError("Tap play again to start this track.");
        });
    },
    [ensureAnalyser],
  );

  const startPlayback = useCallback(
    (song: SongDTO) => {
      setError(null);
      setCurrentTime(0);

      // 1. hosted / licensed audio file (lossless studio release)
      if (song.audioUrl) {
        startAudio(song, song.audioUrl, false);
        return;
      }
      // 2. full song through the official YouTube player
      if (song.youtubeId) {
        setDuration(song.durationSec ?? 0);
        if (audioRef.current) audioRef.current.pause();
        engineRef.current = "youtube";
        setEngine("youtube");
        if (!apiReadyRef.current) {
          pendingRef.current = song;
          setIsLoading(true);
          return;
        }
        if (ytPlayerRef.current) {
          try {
            ytPlayerRef.current.loadVideoById(song.youtubeId);
            if (rateRef.current !== 1) ytPlayerRef.current.setPlaybackRate?.(rateRef.current);
            setIsPlaying(true);
            setIsLoading(true);
          } catch {
            createYouTubePlayer(song.youtubeId);
          }
        } else {
          setIsLoading(true);
          createYouTubePlayer(song.youtubeId);
        }
        return;
      }
      // 3. licensed 30 second preview clip
      if (song.previewUrl) {
        setError(null);
        startAudio(song, song.previewUrl, true);
        return;
      }
      setIsLoading(false);
      setIsPlaying(false);
      setError("This track has no authorised playback source yet.");
    },
    [createYouTubePlayer, startAudio],
  );

  /** Ask the server to resolve the official full video for a preview-only track. */
  const playFullSong = useCallback(
    async (song: SongDTO) => {
      if (song.youtubeId || song.audioUrl) {
        startPlayback(song);
        return;
      }
      setResolving(true);
      setError(null);
      try {
        const res = await fetch("/api/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: song.id, title: song.title, movie: song.movieName, composer: song.composer }),
        });
        const data = (await res.json()) as { youtubeId?: string; error?: string };
        if (!res.ok || !data.youtubeId) {
          setError(data.error || "No official full-length video was found, so you are hearing the licensed preview.");
        } else {
          const updated: SongDTO = { ...song, youtubeId: data.youtubeId };
          setQueue((list) => list.map((item) => (item.id === song.id ? updated : item)));
          startPlayback(updated);
        }
      } catch {
        setError("Could not reach the resolver. Playing the licensed preview instead.");
      } finally {
        setResolving(false);
      }
    },
    [startPlayback],
  );

  const setRate = useCallback((value: number) => {
    const next = Math.min(2, Math.max(0.5, value));
    setRateState(next);
    rateRef.current = next;
    if (audioRef.current) audioRef.current.playbackRate = next;
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setPlaybackRate?.(next);
      } catch {
        /* not supported for this video */
      }
    }
  }, []);

  /* when the IFrame API finishes loading, play whatever was requested */
  useEffect(() => {
    if (!apiReady || !pendingRef.current) return;
    const song = pendingRef.current;
    pendingRef.current = null;
    startPlayback(song);
  }, [apiReady, startPlayback]);

  const advance = useCallback(
    (direction: 1 | -1, auto = false) => {
      const { queue: list, index: at, shuffle: isShuffle, repeat: repeatMode } = stateRef.current;
      if (!list.length) return;

      if (auto && repeatMode === "one") {
        if (engineRef.current === "audio" && audioRef.current) {
          audioRef.current.currentTime = 0;
          void audioRef.current.play();
        } else if (ytPlayerRef.current) {
          ytPlayerRef.current.seekTo(0, true);
          ytPlayerRef.current.playVideo();
        }
        return;
      }

      let nextIndex: number;
      if (isShuffle && list.length > 2) {
        do {
          nextIndex = Math.floor(Math.random() * list.length);
        } while (nextIndex === at);
      } else {
        nextIndex = at + direction;
      }
      if (nextIndex >= list.length) {
        if (auto && repeatMode === "off") {
          setIsPlaying(false);
          return;
        }
        nextIndex = 0;
      }
      if (nextIndex < 0) nextIndex = list.length - 1;
      setIndex(nextIndex);
      startPlayback(list[nextIndex]);
    },
    [startPlayback],
  );

  useEffect(() => {
    advanceRef.current = advance;
    endedRef.current = () => advanceRef.current(1, true);
  }, [advance]);

  /* ------------------------------ controls ---------------------------- */

  const playQueue = useCallback(
    (list: SongDTO[], startIndex = 0) => {
      const clean = list.filter((s) => Boolean(s.youtubeId || s.audioUrl || s.previewUrl));
      if (!clean.length) {
        setError("Nothing playable in this selection yet.");
        return;
      }
      const safeIndex = Math.min(Math.max(0, startIndex), clean.length - 1);
      errorCountRef.current = 0;
      setQueue(clean);
      setIndex(safeIndex);
      startPlayback(clean[safeIndex]);
    },
    [startPlayback],
  );

  const playSong = useCallback(
    (song: SongDTO, list?: SongDTO[]) => {
      if (list && list.length) {
        const position = list.findIndex((s) => s.id === song.id);
        playQueue(list, position >= 0 ? position : 0);
      } else {
        playQueue([song], 0);
      }
    },
    [playQueue],
  );

  const toggle = useCallback(() => {
    const song = stateRef.current.queue[stateRef.current.index];
    if (!song) return;
    if (engineRef.current === "audio" && audioRef.current) {
      if (audioRef.current.paused) {
        void audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setError("Playback was blocked by the browser."));
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    if (ytPlayerRef.current) {
      if (stateRef.current.isPlaying) {
        ytPlayerRef.current.pauseVideo();
        setIsPlaying(false);
      } else {
        ytPlayerRef.current.playVideo();
        setIsPlaying(true);
      }
      return;
    }
    startPlayback(song);
  }, [startPlayback]);

  const seekTo = useCallback((seconds: number) => {
    const target = Math.max(0, seconds);
    if (engineRef.current === "audio" && audioRef.current) {
      audioRef.current.currentTime = target;
    } else if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.seekTo(target, true);
      } catch {
        /* ignore */
      }
    }
    setCurrentTime(target);
  }, []);

  const next = useCallback(() => {
    errorCountRef.current = 0;
    advance(1, false);
  }, [advance]);

  const prev = useCallback(() => {
    errorCountRef.current = 0;
    const { queue: list, index: at } = stateRef.current;
    if (list.length <= 1 || at === 0) {
      seekTo(0);
      return;
    }
    advance(-1, false);
  }, [advance, seekTo]);

  const setVolume = useCallback((value: number) => {
    const v = Math.min(100, Math.max(0, Math.round(value)));
    setVolumeState(v);
    if (v > 0) setMuted(false);
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume(v);
        if (v > 0) ytPlayerRef.current.unMute();
      } catch {
        /* ignore */
      }
    }
    if (audioRef.current) {
      audioRef.current.volume = v / 100;
      audioRef.current.muted = v === 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((wasMuted) => {
      const nextMuted = !wasMuted;
      if (ytPlayerRef.current) {
        try {
          if (nextMuted) ytPlayerRef.current.mute();
          else ytPlayerRef.current.unMute();
        } catch {
          /* ignore */
        }
      }
      if (audioRef.current) audioRef.current.muted = nextMuted;
      return nextMuted;
    });
  }, []);

  const toggleShuffle = useCallback(() => setShuffle((v) => !v), []);
  const cycleRepeat = useCallback(
    () => setRepeat((mode) => (mode === "off" ? "all" : mode === "all" ? "one" : "off")),
    [],
  );

  const addToQueue = useCallback(
    (song: SongDTO, playNext = false) => {
      const list = stateRef.current.queue;
      if (!list.length) {
        setQueue([song]);
        setIndex(0);
        startPlayback(song);
        return;
      }
      if (list.some((s) => s.id === song.id)) return;
      const copy = [...list];
      if (playNext) copy.splice(stateRef.current.index + 1, 0, song);
      else copy.push(song);
      setQueue(copy);
    },
    [startPlayback],
  );

  const removeFromQueue = useCallback(
    (songId: number) => {
      const list = stateRef.current.queue;
      const at = list.findIndex((s) => s.id === songId);
      if (at < 0) return;
      const withoutSong = list.filter((s) => s.id !== songId);
      const playingAt = stateRef.current.index;

      if (at === playingAt) {
        if (!withoutSong.length) {
          setQueue([]);
          setIndex(0);
          setIsPlaying(false);
          if (audioRef.current) audioRef.current.pause();
          try {
            ytPlayerRef.current?.pauseVideo();
          } catch {
            /* ignore */
          }
          return;
        }
        const target = Math.min(at, withoutSong.length - 1);
        setQueue(withoutSong);
        setIndex(target);
        startPlayback(withoutSong[target]);
        return;
      }

      setQueue(withoutSong);
      if (at < playingAt) setIndex(playingAt - 1);
    },
    [startPlayback],
  );

  const clearQueue = useCallback(() => {
    setQueue([]);
    setIndex(0);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    if (audioRef.current) audioRef.current.pause();
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        /* ignore */
      }
    }
  }, []);

  /* --------------------------- progress poll -------------------------- */

  useEffect(() => {
    if (!current) return;
    const tick = () => {
      if (engineRef.current === "audio" && audioRef.current) {
        const el = audioRef.current;
        setCurrentTime(el.currentTime || 0);
        if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
      } else if (ytPlayerRef.current) {
        try {
          const t = ytPlayerRef.current.getCurrentTime();
          if (Number.isFinite(t)) setCurrentTime(t);
          const d = ytPlayerRef.current.getDuration();
          if (Number.isFinite(d) && d > 0) setDuration(d);
        } catch {
          /* player not ready yet */
        }
      }
    };
    const timer = window.setInterval(tick, 400);
    return () => window.clearInterval(timer);
  }, [current]);

  /* ------------------------- play count tracking ---------------------- */

  useEffect(() => {
    if (!current) return;
    const songId = current.id;
    const timer = window.setTimeout(() => {
      void fetch("/api/plays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ songId }),
      }).catch(() => undefined);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [current]);

  /* ------------------------- keyboard shortcuts ----------------------- */

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.code === "Space") {
        event.preventDefault();
        toggle();
      } else if (event.code === "ArrowRight" && event.shiftKey) {
        next();
      } else if (event.code === "ArrowLeft" && event.shiftKey) {
        prev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, next, prev]);

  const showVideoHost = Boolean(expanded && current && !current.audioUrl && current.youtubeId);

  const value = useMemo<PlayerContextValue>(
    () => ({
      queue,
      index,
      current,
      isPlaying,
      isLoading,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      expanded,
      queueOpen,
      error,
      rate,
      setRate,
      engine,
      resolving,
      playFullSong,
      analyser,
      eqPreset,
      setEqPreset,
      playQueue,
      playSong,
      toggle,
      next,
      prev,
      seek: seekTo,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      setExpanded,
      setQueueOpen,
      addToQueue,
      removeFromQueue,
      clearQueue,
      dismissError: () => setError(null),
    }),
    [
      queue,
      index,
      current,
      isPlaying,
      isLoading,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      expanded,
      queueOpen,
      error,
      rate,
      setRate,
      engine,
      resolving,
      playFullSong,
      analyser,
      eqPreset,
      setEqPreset,
      playQueue,
      playSong,
      toggle,
      next,
      prev,
      seekTo,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      addToQueue,
      removeFromQueue,
      clearQueue,
    ],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <div
        aria-hidden
        className={
          showVideoHost
            ? "fixed inset-x-0 top-0 z-[80] mx-auto h-[34vh] w-full max-w-3xl overflow-hidden bg-black sm:h-[40vh] md:h-[46vh]"
            : "pointer-events-none fixed -left-[9999px] top-0 h-[180px] w-[320px] opacity-0"
        }
      >
        <div id="nl-yt-player" className="h-full w-full" />
      </div>
      <span className="hidden" data-user={userId ?? ""} />
    </PlayerContext.Provider>
  );
}
