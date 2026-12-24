import Link from "next/link";
import { notFound } from "next/navigation";

import { PlayAllButton, SongList } from "@/components/music";
import { formatPlays } from "@/lib/format";
import { getEraSongs, getIndependent, getMostPlayed, getRecentlyReleased, getTrending } from "@/lib/queries";

type CategoryConfig = {
  title: string;
  subtitle: string;
  composers?: string[];
  kind: "era" | "trending" | "most-played" | "recently-released" | "independent";
};

const CATEGORIES: Record<string, CategoryConfig> = {
  "90s": {
    title: "90s Golden Hits",
    subtitle: "1990 – 1999 · The golden decade of Tamil film music",
    composers: ["A.R. Rahman", "Ilaiyaraaja", "Deva", "S.A. Rajkumar", "Vidyasagar"],
    kind: "era",
  },
  "2000s": {
    title: "2000s Tamil Hits",
    subtitle: "2000 – 2009 · The sound of a new millennium",
    composers: [
      "A.R. Rahman",
      "Harris Jayaraj",
      "Yuvan Shankar Raja",
      "G.V. Prakash Kumar",
      "D. Imman",
      "Vidyasagar",
    ],
    kind: "era",
  },
  "2010s": {
    title: "2010–2020 Hits",
    subtitle: "2010 – 2020 · Modern Tamil music takes over",
    kind: "era",
  },
  latest: {
    title: "Latest Tamil Music",
    subtitle: "Latest movie songs, independent Tamil music and trending tracks",
    kind: "era",
  },
  trending: { title: "Trending Now", subtitle: "The fastest rising Tamil songs this week", kind: "trending" },
  "most-played": { title: "Most Played", subtitle: "The all-time NANDHA LISTERN charts", kind: "most-played" },
  "recently-released": {
    title: "Recently Released",
    subtitle: "Just added to the catalogue",
    kind: "recently-released",
  },
  independent: {
    title: "Independent Tamil Music",
    subtitle: "Releases from independent artists, including our own CC0 studio originals",
    kind: "independent",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const config = CATEGORIES[slug];
  return { title: config ? config.title : "Category" };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ composer?: string }>;
}) {
  const { slug } = await params;
  const { composer } = await searchParams;
  const config = CATEGORIES[slug];
  if (!config) notFound();

  let songs;
  if (config.kind === "era") {
    songs = await getEraSongs(slug, 200, composer);
  } else if (config.kind === "trending") {
    songs = await getTrending(60);
  } else if (config.kind === "most-played") {
    songs = await getMostPlayed(60);
  } else if (config.kind === "recently-released") {
    songs = await getRecentlyReleased(60);
  } else {
    songs = await getIndependent(60);
  }

  if (composer && config.kind !== "era") {
    songs = songs.filter((song) => song.composer === composer);
  }

  const totalPlays = songs.reduce((sum, song) => sum + song.plays, 0);
  const decades = Array.from(new Set(songs.map((song) => song.year).filter(Boolean))).sort(
    (a, b) => (b as number) - (a as number),
  );

  return (
    <div className="space-y-8">
      <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-purple-900/40 via-[#0a0a14] to-cyan-900/20 p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-purple-600/25 blur-3xl" />
        <p className="relative text-[11px] font-bold uppercase tracking-[0.3em] text-purple-200/80">Collection</p>
        <h1 className="relative mt-3 text-3xl font-black tracking-tight sm:text-5xl">{config.title}</h1>
        <p className="relative mt-3 max-w-2xl text-sm text-white/60 sm:text-base">{config.subtitle}</p>
        <div className="relative mt-6 flex flex-wrap items-center gap-4">
          <PlayAllButton songs={songs} />
          <span className="text-xs text-white/50">
            {songs.length} songs · {formatPlays(totalPlays)} plays
            {decades.length > 0 ? ` · ${decades[decades.length - 1]}–${decades[0]}` : ""}
          </span>
        </div>
      </header>

      {config.composers && (
        <section className="flex flex-wrap gap-2">
          <Link
            href={`/category/${slug}`}
            className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
              !composer
                ? "border-purple-400/60 bg-purple-500/20 text-white"
                : "border-white/10 bg-white/[0.04] text-white/60 hover:text-white"
            }`}
          >
            All composers
          </Link>
          {config.composers.map((name) => (
            <Link
              key={name}
              href={`/category/${slug}?composer=${encodeURIComponent(name)}`}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                composer === name
                  ? "border-purple-400/60 bg-purple-500/20 text-white"
                  : "border-white/10 bg-white/[0.04] text-white/60 hover:text-white"
              }`}
            >
              {name}
            </Link>
          ))}
        </section>
      )}

      <SongList songs={songs} numbered emptyLabel="No songs in this collection yet." />
    </div>
  );
}
