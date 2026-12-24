"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { usePlayer } from "@/components/player/PlayerProvider";
import { Artwork } from "@/components/music";
import { cn } from "@/lib/format";

/* --------------------------- particle field --------------------------- */

export function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const colors = ["168,85,247", "34,211,238", "99,102,241", "236,72,153"];

    const count = reduce ? 18 : Math.min(90, Math.round((width * height) / 26000));
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.9 + 0.5,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      alpha: Math.random() * 0.45 + 0.12,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let frame = 0;
    const render = () => {
      context.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;
        context.beginPath();
        context.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        context.fillStyle = `rgba(${p.color},${p.alpha})`;
        context.shadowBlur = 12;
        context.shadowColor = `rgba(${p.color},0.7)`;
        context.fill();
      }
      if (!reduce) frame = requestAnimationFrame(render);
    };
    render();

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-70"
    />
  );
}

/* ------------------------------ waveform ------------------------------ */

/** Decorative CSS waveform (used for cards and headers). */
export function Waveform({ bars = 28, className }: { bars?: number; className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-6 items-end gap-[3px]", className)}>
      {Array.from({ length: bars }).map((_, index) => (
        <span
          key={index}
          className="eq-bar w-[2px] rounded-full bg-gradient-to-t from-violet-500/70 to-cyan-300"
          style={{ height: `${35 + ((index * 37) % 60)}%`, animationDelay: `${(index % 9) * 0.09}s` }}
        />
      ))}
    </span>
  );
}

/**
 * Live spectrum visualiser. Uses real FFT data from the Web Audio analyser when
 * a hosted/preview file is playing. For YouTube streams the API does not expose
 * audio samples, so the bars fall back to a clearly decorative animation.
 */
export function Visualizer({ className, bars = 48 }: { className?: string; bars?: number }) {
  const { analyser, isPlaying, engine } = usePlayer();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dataRef = useRef<Uint8Array | null>(null);
  // real FFT data is only available for hosted / preview audio
  const live = Boolean(analyser) && engine === "audio";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let frame = 0;
    let phase = 0;

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const barWidth = width / bars;
      let levels: number[];

      if (analyser) {
        if (!dataRef.current || dataRef.current.length !== analyser.frequencyBinCount) {
          dataRef.current = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteFrequencyData(dataRef.current as Uint8Array<ArrayBuffer>);
        const data = dataRef.current;
        levels = Array.from({ length: bars }, (_, index) => {
          const source = Math.floor((index / bars) * (data.length * 0.7));
          return (data[source] ?? 0) / 255;
        });
      } else {
        phase += isPlaying ? 0.07 : 0.02;
        levels = Array.from({ length: bars }, (_, index) =>
          Math.abs(Math.sin(phase + index * 0.35)) * (isPlaying ? 0.75 : 0.25) + 0.08,
        );
      }

      levels.forEach((level, index) => {
        const barHeight = Math.max(2, level * height * 0.92);
        const x = index * barWidth;
        const gradient = context.createLinearGradient(0, height, 0, height - barHeight);
        gradient.addColorStop(0, "rgba(139,92,246,0.95)");
        gradient.addColorStop(0.55, "rgba(99,102,241,0.9)");
        gradient.addColorStop(1, "rgba(34,211,238,0.95)");
        context.fillStyle = gradient;
        context.shadowBlur = 14;
        context.shadowColor = "rgba(139,92,246,0.55)";
        const radius = Math.min(barWidth / 2.4, 3);
        context.beginPath();
        context.roundRect(x + barWidth * 0.2, height - barHeight, barWidth * 0.6, barHeight, radius);
        context.fill();
      });

      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [analyser, bars, isPlaying]);

  return (
    <div className={cn("relative", className)}>
      <canvas ref={canvasRef} aria-hidden className="h-full w-full" />
      {!live && (
        <span className="pointer-events-none absolute bottom-1 right-2 text-[9px] uppercase tracking-wider text-white/25">
          animated
        </span>
      )}
    </div>
  );
}

/* --------------------------- 3D rotating art -------------------------- */

export function RotatingArt({
  src,
  alt,
  seed,
  size = "h-56 w-56 sm:h-72 sm:w-72",
}: {
  src?: string | null;
  alt: string;
  seed: number | string;
  size?: string;
}) {
  const [tilted, setTilted] = useState(false);
  return (
    <div
      className="group relative [perspective:1200px]"
      onMouseEnter={() => setTilted(true)}
      onMouseLeave={() => setTilted(false)}
    >
      <div className="absolute -inset-8 rounded-full bg-gradient-to-br from-violet-600/40 via-fuchsia-500/25 to-cyan-400/30 blur-3xl" />
      <div
        className={cn(
          "relative transition-transform duration-700 ease-out [transform-style:preserve-3d]",
          tilted ? "[transform:rotateY(18deg)_rotateX(6deg)_scale(1.03)]" : "[transform:rotateY(-8deg)_rotateX(3deg)]",
        )}
      >
        <div className="absolute inset-0 animate-spin-slow rounded-[2rem] border border-white/10 bg-[conic-gradient(from_0deg,rgba(168,85,247,0.55),rgba(34,211,238,0.5),rgba(99,102,241,0.5),rgba(168,85,247,0.55))] blur-[1px]" />
        <div className="absolute inset-[3px] rounded-[2rem] bg-[#05050a]" />
        <Artwork
          src={src}
          alt={alt}
          seed={seed}
          rounded="rounded-[1.75rem]"
          className={cn("relative shadow-2xl shadow-black/70 ring-1 ring-white/10", size)}
        />
        {/* vinyl peeking out from behind the sleeve */}
        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 -z-10 h-[92%] w-[92%] -translate-y-1/2 translate-x-[18%] animate-spin-slow rounded-full bg-[radial-gradient(circle_at_center,#0b0b16_18%,#141426_19%,#0b0b16_20%,#101020_46%,#0b0b16_47%)] shadow-2xl shadow-black/80 ring-1 ring-white/10"
        >
          <span className="absolute left-1/2 top-1/2 h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-violet-500 to-cyan-400" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ glow card ----------------------------- */

export function GlowCard({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article" | "li";
}) {
  return (
    <Tag
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] backdrop-blur-xl transition duration-300",
        "hover:-translate-y-1 hover:border-violet-400/45 hover:shadow-[0_18px_60px_-18px_rgba(139,92,246,0.75)]",
        className,
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-violet-400/70 to-transparent opacity-0 transition group-hover:opacity-100"
      />
      {children}
    </Tag>
  );
}

/* ------------------------------ skeletons ----------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return <span className={cn("shimmer block rounded-lg", className)} />;
}

export function SkeletonSongRow() {
  return (
    <div className="flex items-center gap-4 rounded-xl px-3 py-2.5">
      <Skeleton className="h-12 w-12 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-3.5 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="hidden h-3 w-10 sm:block" />
      <Skeleton className="h-8 w-8 rounded-full" />
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="w-[168px] shrink-0 space-y-3 sm:w-[190px]">
      <Skeleton className="h-[168px] w-[168px] rounded-2xl sm:h-[190px] sm:w-[190px]" />
      <Skeleton className="h-3.5 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

export function SkeletonRail({ cards = 6 }: { cards?: number }) {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-56" />
      <div className="flex gap-5 overflow-hidden">
        {Array.from({ length: cards }).map((_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    </div>
  );
}

export function SkeletonList({ rows = 8 }: { rows?: number }) {
  return (
    <div className="space-y-1">
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonSongRow key={index} />
      ))}
    </div>
  );
}
