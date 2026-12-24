import Link from "next/link";
import { notFound } from "next/navigation";
import { Bot, Sparkles } from "lucide-react";

import { GlowCard, Waveform } from "@/components/Futuristic";
import { PlayAllButton, ShuffleAllButton, SongList } from "@/components/music";
import { COLLECTIONS, findCollection } from "@/lib/collections";
import { formatPlays } from "@/lib/format";
import { runCollectionQuery } from "@/lib/queries";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = findCollection(slug);
  return { title: collection ? collection.title : "Collection" };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = findCollection(slug);
  if (!collection) notFound();

  const songs = await runCollectionQuery(collection.query, 300);
  const totalPlays = songs.reduce((sum, song) => sum + song.plays, 0);
  const years = songs.map((song) => song.year).filter((year): year is number => Boolean(year));
  const range = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : null;

  const related = COLLECTIONS.filter((item) => item.group === collection.group && item.slug !== collection.slug).slice(0, 4);

  return (
    <div className="space-y-9">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/45 via-[#07070f] to-cyan-900/25 p-6 sm:p-9">
        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${collection.gradient} opacity-60`} />
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-violet-200/80">
            {collection.group === "era"
              ? "Era collection"
              : collection.group === "mood"
                ? "Mood collection"
                : collection.group === "composer"
                  ? "Composer collection"
                  : "Chart collection"}
          </p>
          <h1 className="mt-3 flex flex-wrap items-center gap-3 text-3xl font-black tracking-tight sm:text-5xl">
            <span>{collection.emoji}</span> {collection.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-white/65 sm:text-base">{collection.subtitle}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <PlayAllButton songs={songs} />
            <ShuffleAllButton songs={songs} />
            <span className="flex items-center gap-2 text-xs text-white/50">
              <Waveform bars={12} className="h-4" /> {songs.length.toLocaleString("en-IN")} songs ·{" "}
              {formatPlays(totalPlays)} plays{range ? ` · ${range}` : ""}
            </span>
          </div>
        </div>
      </header>

      <SongList songs={songs} numbered emptyLabel="This collection has no songs yet." />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((item) => (
          <Link key={item.slug} href={`/collection/${item.slug}`}>
            <GlowCard className="h-full p-4">
              <span className="text-2xl">{item.emoji}</span>
              <p className="mt-2 text-sm font-bold">{item.title}</p>
              <p className="mt-1 line-clamp-2 text-[11px] text-white/50">{item.subtitle}</p>
            </GlowCard>
          </Link>
        ))}
      </section>

      <div className="flex flex-wrap gap-3 text-xs">
        <Link
          href="/collections"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 font-semibold text-white/70 transition hover:border-violet-400/50 hover:text-white"
        >
          <Sparkles className="h-3.5 w-3.5" /> All collections
        </Link>
        <Link
          href="/ai"
          className="inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-violet-500/10 px-4 py-2 font-semibold text-violet-100 transition hover:bg-violet-500/20"
        >
          <Bot className="h-3.5 w-3.5" /> Ask NANDHA AI for something similar
        </Link>
      </div>
    </div>
  );
}
