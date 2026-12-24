import Link from "next/link";
import { Bot, Clock3, Disc3, Download, Flame, Sparkles, TrendingUp } from "lucide-react";

import { GlowCard, Visualizer, Waveform } from "@/components/Futuristic";
import {
  AlbumCard,
  ArtistCard,
  Artwork,
  PlayAllButton,
  ScrollRow,
  SongCard,
  SongCardRow,
  SongList,
  SongRow,
} from "@/components/music";
import { getCurrentUser } from "@/lib/auth";
import { formatPlays } from "@/lib/format";
import {
  getAlbums,
  getAllArtists,
  getCatalogueStats,
  getFavouriteArtists,
  getHomeData,
  getListeningProfile,
  getNewAlbumReleases,
  getRecentlyPlayed,
  getRecommendedSongs,
} from "@/lib/queries";

export const metadata = { title: "Home" };

const QUICK_LINKS = [
  { href: "/collection/90s-tamil-golden-hits", label: "90s Golden Hits", icon: Clock3 },
  { href: "/collection/2000s-tamil-super-hits", label: "2000s Super Hits", icon: Disc3 },
  { href: "/collection/2010-2020-tamil-hits", label: "2010–2020 Hits", icon: TrendingUp },
  { href: "/collection/latest-tamil-hits", label: "Latest Tamil Hits", icon: Flame },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  const [data, stats, artistList, newAlbums, recommended, recent, favouriteArtists, profile] = await Promise.all([
    getHomeData(),
    getCatalogueStats(),
    getAllArtists(),
    getNewAlbumReleases(12),
    getRecommendedSongs(user?.personalize ? (user?.id ?? null) : null, 12),
    user ? getRecentlyPlayed(user.id, 10) : Promise.resolve([]),
    user ? getFavouriteArtists(user.id, 6) : Promise.resolve([]),
    user ? getListeningProfile(user.id) : Promise.resolve(null),
  ]);

  const heroArt = data.trending.slice(0, 3).map((song) => song.artworkUrl).filter(Boolean) as string[];
  const downloadables = [...data.independent, ...data.recent].filter((song) => song.downloadAllowed).slice(0, 5);
  const becauseComposer = profile?.topComposers[0]?.name ?? null;
  const dailyMix = [...recommended, ...data.trending].slice(0, 12);
  const hasHistory = Boolean(profile && profile.totalPlays > 0) && Boolean(user?.personalize);

  return (
    <div className="space-y-14">
      {/* ------------------------------- hero ------------------------------ */}
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/45 via-[#07070f] to-cyan-900/25 p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-600/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-cyan-500/25 blur-3xl" />
        <div className="relative grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">
              <Sparkles className="h-3.5 w-3.5 text-violet-300" /> {user ? `Welcome back, ${user.name.split(" ")[0]}` : "Free forever"}
            </span>
            <h1 className="mt-5 text-3xl font-black leading-[1.06] tracking-tight sm:text-5xl">
              Feel Every Beat.
              <span className="text-gradient block">Relive Every Era.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
              {stats.songCount.toLocaleString("en-IN")} real Tamil songs across {stats.albumCount.toLocaleString("en-IN")} movie
              albums and {stats.artistCount} artists — streamed through authorised sources, with NANDHA AI ready to build
              your next queue from a single sentence.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <PlayAllButton songs={data.trending} label="Play trending now" />
              <Link
                href="/ai"
                className="inline-flex items-center gap-2 rounded-full border border-violet-400/50 bg-violet-500/15 px-5 py-2.5 text-sm font-bold text-violet-100 transition hover:bg-violet-500/25"
              >
                <Bot className="h-4 w-4" /> Ask NANDHA AI
              </Link>
              <Link
                href="/collections"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-bold text-white/85 transition hover:border-cyan-400/60 hover:text-white"
              >
                <Sparkles className="h-4 w-4" /> All collections
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm">
              {[
                { label: "Songs", value: stats.songCount.toLocaleString("en-IN") },
                { label: "Movie albums", value: stats.albumCount.toLocaleString("en-IN") },
                { label: "Artists", value: stats.artistCount },
                { label: "Plays logged", value: formatPlays(stats.totalPlays) },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-2xl font-black text-white">{item.value}</p>
                  <p className="text-xs uppercase tracking-wider text-white/40">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative hidden h-[300px] lg:block">
            {heroArt.map((art, index) => (
              <div
                key={art}
                className="animate-float absolute overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-black/60 transition duration-500 hover:scale-105 hover:border-violet-400/60"
                style={{
                  width: index === 0 ? 210 : 160,
                  height: index === 0 ? 210 : 160,
                  top: index === 0 ? 10 : index === 1 ? 150 : 40,
                  left: index === 0 ? 20 : index === 1 ? 210 : 190,
                  animationDelay: `${index * 1.2}s`,
                }}
              >
                <Artwork src={art} alt="Trending Tamil song artwork" rounded="rounded-3xl" className="h-full w-full" />
              </div>
            ))}
            <div className="absolute bottom-2 right-4 flex items-center gap-3 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[11px] font-semibold text-white/70 backdrop-blur">
              <Waveform bars={8} className="h-4" /> Streaming now
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------- quick links --------------------------- */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {QUICK_LINKS.map((chip) => (
          <Link key={chip.href} href={chip.href}>
            <GlowCard className="flex items-center gap-3 px-4 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500/30 to-cyan-400/20 text-violet-200">
                <chip.icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold">{chip.label}</span>
            </GlowCard>
          </Link>
        ))}
      </section>

      {/* ------------------------ personalised rails ----------------------- */}
      {hasHistory && recent.length > 0 && (
        <ScrollRow title="Jump back in" subtitle="Recently played on your account" moreHref="/library">
          <SongCardRow songs={recent} />
        </ScrollRow>
      )}

      {hasHistory && (
        <ScrollRow
          title="Recommended for you"
          subtitle={
            profile?.topMoods[0]
              ? `Built from your listening — mostly ${profile.topMoods[0].mood} and ${profile.topComposers[0]?.name ?? "your favourites"}`
              : "Built from your listening history"
          }
        >
          <SongCardRow songs={recommended} />
        </ScrollRow>
      )}

      {user && !user.personalize && (
        <section className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm text-amber-100">
          Personalisation is switched off in your{" "}
          <Link href="/profile" className="font-bold underline">
            profile privacy settings
          </Link>
          , so recommendations are based on trending songs instead of your history.
        </section>
      )}

      {favouriteArtists.length > 0 && (
        <ScrollRow title="Your favourite artists" subtitle="From the songs you have been playing" moreHref="/artists">
          {favouriteArtists.map((artist) => (
            <ArtistCard key={artist.id} artist={artist} />
          ))}
        </ScrollRow>
      )}

      <section className="animate-fade-up">
        <GlowCard className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-violet-100">
              <Bot className="h-3.5 w-3.5" /> NANDHA AI
            </p>
            <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Describe a mood. Get a queue.</h2>
            <p className="mt-2 max-w-xl text-sm text-white/55">
              “Play romantic Tamil songs”, “Find 90s Ilaiyaraaja melodies”, “songs for studying”, “similar to Munbe Vaa” —
              NANDHA AI understands it and builds a playable queue or playlist in seconds.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-white/45">
              {["Play energetic Tamil songs", "Find 90s Ilaiyaraaja melodies", "Suggest songs for studying"].map((sample) => (
                <span key={sample} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
                  {sample}
                </span>
              ))}
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-3">
            <Visualizer className="h-16 w-full min-w-[200px]" bars={32} />
            <Link
              href="/ai"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-6 py-3 text-sm font-bold text-white shadow-[0_0_35px_-8px_rgba(139,92,246,0.95)] transition hover:brightness-110"
            >
              <Bot className="h-4 w-4" /> Open NANDHA AI
            </Link>
          </div>
        </GlowCard>
      </section>

      {/* ------------------------------ trending --------------------------- */}
      <ScrollRow title="Trending Tamil Songs" subtitle="What Tamil Nadu is playing right now" moreHref="/category/trending">
        <SongCardRow songs={data.trending} />
      </ScrollRow>

      {/* --------------------------- recently released --------------------- */}
      <ScrollRow title="Recently Released" subtitle="Fresh additions to the catalogue" moreHref="/category/recently-released">
        <SongCardRow songs={data.recent} />
      </ScrollRow>

      {/* ----------------------------- most played ------------------------- */}
      <section className="animate-fade-up">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Most Played Songs</h2>
            <p className="mt-1 text-sm text-white/45">All-time favourites on NANDHA LISTERN</p>
          </div>
          <Link
            href="/category/most-played"
            className="hidden rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:border-violet-400/50 hover:text-white sm:block"
          >
            Show all
          </Link>
        </div>
        <div className="grid gap-x-6 gap-y-1 lg:grid-cols-2">
          {data.mostPlayed.map((song, index) => (
            <SongRow key={song.id} song={song} list={data.mostPlayed} position={index} />
          ))}
        </div>
      </section>

      {/* ------------------------------ your daily mix --------------------- */}
      <ScrollRow title="Your daily mix" subtitle="A rotating blend of your taste and today's charts">
        <SongCardRow songs={dailyMix} />
      </ScrollRow>

      {/* ------------------------------ artists ---------------------------- */}
      <ScrollRow title="Popular Tamil Artists" subtitle="Music directors, singers and independent voices" moreHref="/artists">
        {data.artists.map((artist) => (
          <ArtistCard key={artist.id} artist={artist} />
        ))}
      </ScrollRow>

      {/* ---------------------------- new albums --------------------------- */}
      <ScrollRow title="New album releases" subtitle="The newest movie soundtracks in the catalogue" moreHref="/albums">
        {newAlbums.map((album) => (
          <AlbumCard key={album.id} album={album} />
        ))}
      </ScrollRow>

      {/* -------------------------- because you listened ------------------- */}
      {hasHistory && becauseComposer && (
        <ScrollRow
          title={`Because you listened to ${becauseComposer}`}
          subtitle="More from the composers in your history"
          moreHref="/artists"
        >
          {data.trending
            .filter((song) => song.composer && song.composer !== becauseComposer)
            .slice(0, 8)
            .map((song) => (
              <SongCard key={song.id} song={song} list={data.trending} />
            ))}
        </ScrollRow>
      )}

      {/* ------------------------------ 90s / 2K --------------------------- */}
      <ScrollRow title="90s & classic golden hits" subtitle="Ilaiyaraaja, A.R. Rahman, Deva, S.A. Rajkumar, Vidyasagar" moreHref="/collection/90s-tamil-golden-hits">
        <SongCardRow songs={data.nineties} />
      </ScrollRow>
      <ScrollRow title="2000s super hits" subtitle="Harris Jayaraj, Yuvan Shankar Raja, G.V. Prakash, D. Imman, Vidyasagar" moreHref="/collection/2000s-tamil-super-hits">
        <SongCardRow songs={data.twoThousands} />
      </ScrollRow>
      <ScrollRow title="2010–2020 hits" subtitle="The decade of Anirudh, Santhosh Narayanan and modern Tamil pop" moreHref="/collection/2010-2020-tamil-hits">
        <SongCardRow songs={data.twentyTens} />
      </ScrollRow>
      <ScrollRow title="Latest Tamil music" subtitle="New movie songs, independent releases and trending tracks" moreHref="/collection/latest-tamil-hits">
        <SongCardRow songs={data.latest} />
      </ScrollRow>

      {/* --------------------- independent + downloads --------------------- */}
      <section className="glass animate-fade-up rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
              <Download className="h-5 w-5 text-emerald-300" /> Independent Tamil & free downloads
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-white/50">
              Released by NANDHA LISTERN Studio under CC0 or uploaded with explicit download permission. Everything else
              streams through authorised sources and cannot be downloaded.
            </p>
          </div>
          <Link
            href="/collection/independent-tamil"
            className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:border-emerald-400/50 hover:text-white"
          >
            Show all
          </Link>
        </div>
        <div className="mt-4">
          <SongList songs={downloadables} emptyLabel="Independent releases are on their way." />
        </div>
      </section>

      <footer className="border-t border-white/5 pt-6 text-xs leading-relaxed text-white/30">
        <p>
          NANDHA LISTERN plays film songs through the official YouTube IFrame Player API and licensed previews from the
          Apple iTunes catalogue. Nothing is extracted, downloaded or re-hosted — the download button appears only on
          tracks whose licence explicitly allows it.
        </p>
        <p className="mt-2">
          Built with Next.js, React, TypeScript, Tailwind CSS, Framer Motion, PostgreSQL and Drizzle ORM ·{" "}
          <Link href="/welcome" className="text-white/50 hover:text-white">
            About NANDHA LISTERN
          </Link>
        </p>
      </footer>
    </div>
  );
}
