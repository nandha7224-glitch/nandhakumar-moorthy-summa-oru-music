import Link from "next/link";

import { ArtistCard } from "@/components/music";
import { getAllArtists } from "@/lib/queries";

export const metadata = { title: "Artists" };

const GROUPS: Array<{ kind: string; title: string; blurb: string }> = [
  {
    kind: "music_director",
    title: "Music Directors",
    blurb: "The composers behind the sound of Tamil cinema, from the 90s to today.",
  },
  {
    kind: "singer",
    title: "Playback Singers",
    blurb: "The voices you recognise across generations of Tamil film music.",
  },
  {
    kind: "independent",
    title: "Independent Artists",
    blurb: "Artists releasing Tamil music outside the studio system.",
  },
];

export default async function ArtistsPage() {
  const artists = await getAllArtists();
  const known = new Set(GROUPS.map((group) => group.kind));
  const groups = [
    ...GROUPS,
    { kind: "other", title: "More Artists", blurb: "Additional contributors in the catalogue." },
  ];

  return (
    <div className="space-y-12">
      <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-purple-900/40 via-[#0a0a14] to-blue-900/20 p-6 sm:p-9">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-purple-200/80">Artists</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">The people behind the music</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/60 sm:text-base">
          Music directors, playback singers and independent Tamil artists — open a profile for the biography, popular
          songs, movie albums and a single Play all button.
        </p>
      </header>

      {groups.map((group) => {
        const list = artists.filter((artist) =>
          group.kind === "other" ? !known.has(artist.kind) : artist.kind === group.kind,
        );
        if (!list.length) return null;
        return (
          <section key={group.kind} className="animate-fade-up">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{group.title}</h2>
            <p className="mt-1 text-sm text-white/45">{group.blurb}</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-8">
              {list.map((artist) => (
                <ArtistCard key={artist.id} artist={artist} />
              ))}
            </div>
          </section>
        );
      })}

      <p className="text-xs text-white/30">
        Missing someone? Admins can add artist profiles from the{" "}
        <Link href="/admin" className="text-purple-300 hover:underline">
          Admin Studio
        </Link>
        .
      </p>
    </div>
  );
}
