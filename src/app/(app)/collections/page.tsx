import Link from "next/link";
import { Sparkles } from "lucide-react";

import { GlowCard, Waveform } from "@/components/Futuristic";
import { COLLECTION_GROUPS, COLLECTIONS } from "@/lib/collections";
import { getCatalogueStats, getEraCounts, getMoodCounts, getTopComposers } from "@/lib/queries";

export const metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const [stats, eraCounts, moodCounts, composerCounts] = await Promise.all([
    getCatalogueStats(),
    getEraCounts(),
    getMoodCounts(),
    getTopComposers(60),
  ]);

  const eraMap = new Map(eraCounts.map((row) => [row.era, row.count]));
  const composerMap = new Map(composerCounts.map((row) => [row.name.toLowerCase(), row.count]));

  const countFor = (slug: string): number => {
    const collection = COLLECTIONS.find((item) => item.slug === slug);
    if (!collection) return 0;
    const { query } = collection;
    switch (query.type) {
      case "era":
        return eraMap.get(query.value) ?? 0;
      case "mood":
        return moodCounts.get(query.value) ?? 0;
      case "composer":
        return composerMap.get(query.value.toLowerCase()) ?? 0;
      case "trending":
        return Math.min(stats.songCount, 80);
      case "most-played":
        return Math.min(stats.songCount, 120);
      case "recently-released":
        return Math.min(stats.songCount, 120);
      case "independent":
        return Math.min(stats.songCount, 80);
      default:
        return 0;
    }
  };

  return (
    <div className="space-y-12">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/45 via-[#07070f] to-cyan-900/25 p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />
        <p className="relative text-[11px] font-bold uppercase tracking-[0.3em] text-violet-200/80">Collections</p>
        <h1 className="relative mt-3 flex flex-wrap items-center gap-3 text-3xl font-black tracking-tight sm:text-5xl">
          Curated Tamil music, <span className="text-gradient">organised</span>
        </h1>
        <p className="relative mt-3 max-w-2xl text-sm text-white/60 sm:text-base">
          {COLLECTIONS.length} live collections built from {stats.songCount.toLocaleString("en-IN")} songs — by era, mood,
          composer and chart. Every collection is generated from the database, so the counts you see are the songs you get.
        </p>
        <div className="relative mt-6 flex items-center gap-3 text-xs text-white/45">
          <Waveform bars={18} className="h-5" /> {stats.playable.toLocaleString("en-IN")} tracks have an authorised playback source
        </div>
      </header>

      {COLLECTION_GROUPS.map((group) => {
        const list = COLLECTIONS.filter((collection) => collection.group === group.key);
        return (
          <section key={group.key} className="animate-fade-up">
            <div className="mb-5">
              <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
                <Sparkles className="h-5 w-5 text-violet-300" /> {group.label}
              </h2>
              <p className="mt-1 text-sm text-white/45">{group.blurb}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((collection) => (
                <Link key={collection.slug} href={`/collection/${collection.slug}`}>
                  <GlowCard className="h-full p-5">
                    <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${collection.gradient} opacity-70`} />
                    <div className="relative">
                      <span className="text-3xl">{collection.emoji}</span>
                      <h3 className="mt-3 text-lg font-black leading-tight">{collection.title}</h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-white/60">{collection.subtitle}</p>
                      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-white/50">
                        {countFor(collection.slug).toLocaleString("en-IN")} songs
                      </p>
                    </div>
                  </GlowCard>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <p className="text-xs text-white/30">
        Mood collections use transparent editorial tagging (title, film and composer keywords) rather than record-label
        genres. Composer collections include every credited track — composer and singer credits alike.
      </p>
    </div>
  );
}
