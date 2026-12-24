import Link from "next/link";
import { BadgeCheck, LogOut, Shield, Sparkles } from "lucide-react";

import { updatePersonalizeAction } from "@/app/actions";

import { requireUser } from "@/lib/auth";
import { cn, gradientFor, initialsOf } from "@/lib/format";
import { getLikedIds, getPlaylistsForUser, getRecentlyPlayed } from "@/lib/queries";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const [likedIds, playlists, recent] = await Promise.all([
    getLikedIds(user.id),
    getPlaylistsForUser(user.id),
    getRecentlyPlayed(user.id, 50),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="glass rounded-3xl p-6 sm:p-9">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          {user.avatarUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="h-24 w-24 rounded-full object-cover ring-2 ring-white/15"
            />
          ) : (
            <div
              className={cn(
                "grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br text-3xl font-black ring-2 ring-white/15",
                gradientFor(user.email),
              )}
            >
              {initialsOf(user.name)}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-purple-200/80">Your profile</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">{user.name}</h1>
            <p className="mt-1 text-sm text-white/55">{user.email}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-wider">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-white/70">
                {user.provider === "google" ? "Google account" : "Email & password"}
              </span>
              {user.role === "admin" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/40 bg-purple-500/15 px-3 py-1 text-purple-200">
                  <Shield className="h-3 w-3" /> Admin
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-2xl font-black">{likedIds.length}</p>
            <p className="mt-1 text-[11px] uppercase tracking-wider text-white/40">Liked songs</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-2xl font-black">{playlists.length}</p>
            <p className="mt-1 text-[11px] uppercase tracking-wider text-white/40">Playlists</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-2xl font-black">{recent.length}</p>
            <p className="mt-1 text-[11px] uppercase tracking-wider text-white/40">Recently played</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/library"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" /> Open your library
          </Link>
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-full border border-purple-400/40 bg-purple-500/10 px-5 py-2.5 text-sm font-bold text-purple-100 transition hover:bg-purple-500/20"
            >
              <Shield className="h-4 w-4" /> Admin Studio
            </Link>
          )}
          <form action="/api/auth/signout" method="post">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full border border-white/12 px-5 py-2.5 text-sm font-bold text-white/80 transition hover:border-red-400/50 hover:text-red-200"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </form>
        </div>
      </header>

      <section className="glass rounded-3xl p-6">
        <h2 className="text-lg font-bold">Email verification</h2>
        {user.emailVerified ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-emerald-200">
            <BadgeCheck className="h-4 w-4" /> Your email address is verified — playlists, favourites and AI playlist
            saving are unlocked.
          </p>
        ) : (
          <div className="mt-2 space-y-3">
            <p className="text-sm text-amber-200">
              Your email address is not verified yet. Browsing and playback work, but playlists, likes and saving AI
              results stay locked until you verify.
            </p>
            <Link
              href="/verify-email"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-white"
            >
              Verify my email
            </Link>
          </div>
        )}
      </section>

      <section className="glass rounded-3xl p-6">
        <h2 className="text-lg font-bold">Privacy & personalisation</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/55">
          NANDHA AI and the home page can shape recommendations from your play history. Turn this off and we only use
          trending songs — your history stays private and is never used for suggestions.
        </p>
        <form action={updatePersonalizeAction} className="mt-4 flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-3 text-sm text-white/80">
            <input
              type="checkbox"
              name="personalize"
              defaultChecked={user.personalize}
              className="h-4 w-4 accent-violet-500"
            />
            Use my listening history for recommendations
          </label>
          <button
            type="submit"
            className="rounded-full border border-white/12 bg-white/[0.04] px-5 py-2 text-xs font-bold text-white/80 transition hover:border-violet-400/60 hover:text-white"
          >
            Save preference
          </button>
        </form>
        <p className="mt-3 text-[11px] text-white/35">
          Currently: {user.personalize ? "personalisation ON" : "personalisation OFF"} · your search history never leaves
          your browser.
        </p>
      </section>

      <section className="glass rounded-3xl p-6">
        <h2 className="text-lg font-bold">About your account</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/55">
          NANDHA LISTERN is free and has no premium tier. Your likes, playlists and listening history are stored on
          your account so they are waiting for you on any device you sign in from.
        </p>
        <ul className="mt-4 space-y-2 text-sm text-white/55">
          <li>• Passwords are stored as salted scrypt hashes — never in plain text.</li>
          <li>• Sessions use an httpOnly cookie and expire after 30 days.</li>
          <li>• Playback history only counts the songs you actually start playing.</li>
          <li>• Streaming uses authorised sources only — the YouTube IFrame player and licensed previews.</li>
        </ul>
      </section>
    </div>
  );
}
