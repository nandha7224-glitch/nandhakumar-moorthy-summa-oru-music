import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Clock3,
  Disc3,
  Download,
  Heart,
  ListMusic,
  Play,
  Radio,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Welcome" };

const FEATURES = [
  {
    icon: Clock3,
    title: "90s golden hits",
    body: "A.R. Rahman, Ilaiyaraaja, Deva, S.A. Rajkumar and Vidyasagar — the melodies that built Tamil cinema.",
  },
  {
    icon: Radio,
    title: "2000s collections",
    body: "Harris Jayaraj, Yuvan Shankar Raja, G.V. Prakash Kumar, D. Imman and Vidyasagar in one place.",
  },
  {
    icon: Sparkles,
    title: "Latest Tamil music",
    body: "New movie songs, independent releases and trending tracks, refreshed continuously.",
  },
  {
    icon: Radio,
    title: "NANDHA AI assistant",
    body: "Mood, era, artist or a seed song — NANDHA AI builds a playable queue and can save it as your playlist.",
  },
  {
    icon: Users,
    title: "Artist profiles",
    body: "Photos, biographies, popular songs and movie albums with a single Play all button.",
  },
  {
    icon: ListMusic,
    title: "Playlists & favourites",
    body: "Build playlists, like songs, and pick up your recently played history on any device.",
  },
  {
    icon: ShieldCheck,
    title: "Authorised streaming",
    body: "Playback runs through the official YouTube IFrame player. Downloads appear only for CC0, public domain and artist-permitted tracks.",
  },
];

export default async function WelcomePage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <div className="mx-auto w-full max-w-5xl">
      <section className="animate-fade-up text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-white/70">
          <Sparkles className="h-3.5 w-3.5 text-purple-300" /> Free forever · No subscription
        </span>
        <h1 className="mt-6 text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
          Feel Every Beat.
          <span className="text-gradient block">Relive Every Era.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-white/60 sm:text-lg">
          7,500+ real Tamil songs, artist discographies, movie albums and 28 curated collections — plus NANDHA AI, which
          turns a sentence like “play 90s Ilaiyaraaja melodies” into a playable queue. Explore without signing in; create
          a free verified account when you want playlists, favourites and personalised recommendations.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/signup"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-7 py-3 text-sm font-bold text-white shadow-xl shadow-purple-900/40 transition hover:brightness-110 sm:w-auto"
          >
            Create free account <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/12 px-7 py-3 text-sm font-bold text-white/85 transition hover:border-purple-400/60 hover:text-white sm:w-auto"
          >
            <Play className="h-4 w-4 fill-current" /> Explore music first
          </Link>
        </div>
        <p className="mt-4 text-xs text-white/35">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-purple-300 hover:underline">
            Sign in
          </Link>
        </p>
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature, index) => (
          <div
            key={feature.title}
            className="glass animate-fade-up rounded-2xl p-5 transition hover:border-purple-400/40"
            style={{ animationDelay: `${index * 70}ms` }}
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-purple-500/30 to-blue-500/20 text-purple-200">
              <feature.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold">{feature.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-white/55">{feature.body}</p>
          </div>
        ))}
      </section>

      <section className="glass mt-14 rounded-3xl p-6 sm:p-9">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Disc3 className="h-6 w-6 text-purple-300" />
            <h3 className="mt-3 text-lg font-bold">Movie-wise albums</h3>
            <p className="mt-1.5 text-sm text-white/55">
              Every film is an album — browse Roja, Baasha, Minnale, Ghilli, Vaaranam Aayiram, Jailer and dozens more.
            </p>
          </div>
          <div>
            <Heart className="h-6 w-6 text-pink-300" />
            <h3 className="mt-3 text-lg font-bold">Favourites that follow you</h3>
            <p className="mt-1.5 text-sm text-white/55">
              Sign in with email and password or Google, and your likes, playlists and history stay on your account.
            </p>
          </div>
          <div>
            <Download className="h-6 w-6 text-emerald-300" />
            <h3 className="mt-3 text-lg font-bold">Honest downloads</h3>
            <p className="mt-1.5 text-sm text-white/55">
              A download button appears only on tracks whose licence permits it — our own CC0 releases and
              artist-approved uploads. Nothing is ripped from YouTube.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
