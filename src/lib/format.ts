export function formatTime(totalSeconds: number | null | undefined): string {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export function formatLongTime(totalSeconds: number | null | undefined): string {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} hr ${m} min`;
  return `${m} min ${s % 60} sec`;
}

export function formatPlays(n: number | null | undefined): string {
  const v = Number(n) || 0;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(v % 1_000 === 0 ? 0 : 1)}K`;
  return String(v);
}

export const ERA_META: Record<string, { label: string; short: string; years: string }> = {
  "90s": { label: "90s Golden Hits", short: "90s", years: "1990 - 1999" },
  "2000s": { label: "2000s Collections", short: "2000s", years: "2000 - 2009" },
  "2010s": { label: "2010-2020 Hits", short: "2010s", years: "2010 - 2020" },
  latest: { label: "Latest Tamil Music", short: "Latest", years: "2020 - Today" },
};

export function eraLabel(era: string | null | undefined): string {
  if (!era) return "Tamil";
  return ERA_META[era]?.label ?? era;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

/** Deterministic gradient for artists / playlists that have no artwork. */
export function gradientFor(seed: string | number): string {
  const palettes = [
    "from-fuchsia-500 via-purple-600 to-indigo-700",
    "from-cyan-400 via-blue-600 to-indigo-800",
    "from-pink-500 via-rose-600 to-purple-700",
    "from-amber-400 via-orange-600 to-rose-700",
    "from-emerald-400 via-teal-600 to-cyan-800",
    "from-violet-500 via-indigo-600 to-blue-800",
    "from-rose-400 via-fuchsia-600 to-violet-800",
    "from-sky-400 via-cyan-600 to-emerald-700",
  ];
  const key = String(seed);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 100000;
  return palettes[hash % palettes.length];
}

export function initialsOf(name: string): string {
  return name
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
