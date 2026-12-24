import Link from "next/link";
import { Clock, Heart, ListMusic, Share2 } from "lucide-react";

import { PlayAllButton, SongList } from "@/components/music";
import { PlaylistCard, PlaylistCreator } from "@/components/PlaylistTools";
import { requireVerifiedUser } from "@/lib/auth";
import { getLikedSongs, getPlaylistsForUser, getRecentlyPlayed } from "@/lib/queries";

export const metadata = { title: "Your Library" };

export default async function LibraryPage() {
  const user = await requireVerifiedUser();

  const [playlists, liked, recent] = await Promise.all([
    getPlaylistsForUser(user.id),
    getLikedSongs(user.id),
    getRecentlyPlayed(user.id, 20),
  ]);

  return (
    <div className="space-y-11">
      <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-purple-900/40 via-[#0a0a14] to-blue-900/20 p-6 sm:p-9">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-purple-200/80">Your library</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Hello, {user.name.split(" ")[0]}</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/60 sm:text-base">
          {playlists.length} playlist{playlists.length === 1 ? "" : "s"} · {liked.length} liked song
          {liked.length === 1 ? "" : "s"} · {recent.length} recently played
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <PlayAllButton songs={liked} label="Play liked songs" />
          <Link
            href="/ai"
            className="inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-violet-500/10 px-5 py-2.5 text-sm font-bold text-violet-100 transition hover:bg-violet-500/20"
          >
            Ask NANDHA AI for a new mix
          </Link>
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 px-5 py-2.5 text-sm font-bold text-white/80 transition hover:border-violet-400/60 hover:text-white"
          >
            Account settings
          </Link>
        </div>
      </header>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <ListMusic className="h-5 w-5 text-purple-300" />
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Playlists</h2>
        </div>
        <PlaylistCreator />
        {playlists.length === 0 ? (
          <>
            <div className="mt-5 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/55">
              No playlists yet. Create one above, then use the “+” button on any song to add it.
            </div>
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-white/35">
              <Share2 className="h-3.5 w-3.5" /> Every playlist you create gets a shareable link on its page.
            </p>
          </>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {playlists.map((playlist) => (
              <PlaylistCard
                key={playlist.id}
                id={playlist.id}
                name={playlist.name}
                songCount={playlist.songCount}
                covers={playlist.covers}
              />
            ))}
          </div>
        )}
      </section>

      <section id="liked">
        <div className="mb-4 flex items-center gap-2">
          <Heart className="h-5 w-5 text-pink-300" />
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Liked songs</h2>
        </div>
        <SongList songs={liked} numbered emptyLabel="Tap the heart on any song to save it here." />
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5 text-cyan-300" />
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Recently played</h2>
        </div>
        <SongList songs={recent} emptyLabel="Start listening and your history will appear here." />
      </section>
    </div>
  );
}
