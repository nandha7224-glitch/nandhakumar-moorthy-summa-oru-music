import Link from "next/link";

import { AlbumCard } from "@/components/music";
import { getAlbums } from "@/lib/queries";

export const metadata = { title: "Movie Albums" };

const ERA_ORDER = ["latest", "2010s", "2000s", "90s"];
const ERA_TITLES: Record<string, string> = {
  latest: "Latest releases",
  "2010s": "2010 – 2020",
  "2000s": "2000 – 2009",
  "90s": "1990 – 1999",
};

export default async function AlbumsPage() {
  const albums = await getAlbums({ limit: 500 });

  return (
    <div className="space-y-12">
      <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-blue-900/40 via-[#0a0a14] to-purple-900/20 p-6 sm:p-9">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-blue-200/80">Movie albums</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Tamil cinema, album by album</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/60 sm:text-base">
          {albums.length} film soundtracks organised by era. Open an album to play the complete track list, or jump
          straight to a decade.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {ERA_ORDER.map((era) => (
            <Link
              key={era}
              href={`/category/${era}`}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-white/70 transition hover:border-purple-400/50 hover:text-white"
            >
              {era === "latest" ? "Latest" : era}
            </Link>
          ))}
        </div>
      </header>

      {ERA_ORDER.map((era) => {
        const list = albums.filter((album) => album.era === era);
        if (!list.length) return null;
        return (
          <section key={era} className="animate-fade-up">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{ERA_TITLES[era]}</h2>
            <p className="mt-1 text-sm text-white/45">{list.length} albums</p>
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {list.map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
