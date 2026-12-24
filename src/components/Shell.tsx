"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bot,
  Clock3,
  Disc3,
  Heart,
  Home,
  LibraryBig,
  ListMusic,
  LogIn,
  LogOut,
  Search,
  Shield,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
  X,
} from "lucide-react";

import { ParticleField } from "@/components/Futuristic";
import { Artwork } from "@/components/music";
import { FullPlayer, MiniPlayer } from "@/components/player/PlayerUI";
import { usePlayer } from "@/components/player/PlayerProvider";
import { cn, initialsOf } from "@/lib/format";
import type { SessionUser, SongDTO } from "@/lib/types";

const PRIMARY_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/collections", label: "Collections", icon: Sparkles },
  { href: "/ai", label: "NANDHA AI", icon: Bot },
];

const DISCOVER_NAV = [
  { href: "/artists", label: "Artists", icon: Users },
  { href: "/albums", label: "Movie Albums", icon: Disc3 },
  { href: "/category/trending", label: "Trending Now", icon: TrendingUp },
  { href: "/category/most-played", label: "Most Played", icon: Clock3 },
];

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/ai", label: "AI", icon: Bot },
  { href: "/library", label: "Library", icon: LibraryBig },
];

const HISTORY_KEY = "nl_search_history";

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-sm font-black shadow-[0_0_25px_-4px_rgba(139,92,246,0.9)]">
        <Sparkles className="h-4 w-4" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-sm font-black tracking-[0.18em] text-white">NANDHA</span>
          <span className="text-gradient block text-[11px] font-bold tracking-[0.32em]">LISTERN</span>
        </span>
      )}
    </Link>
  );
}

function readHistory(): string[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { playSong } = usePlayer();
  const [draft, setDraft] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<SongDTO[]>([]);
  const [didYouMean, setDidYouMean] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const urlQuery = pathname === "/search" ? (searchParams.get("q") ?? "") : "";
  const value = draft ?? urlQuery;
  const term = value.trim();
  const showPanel = open && (term.length >= 2 || history.length > 0);

  // Search history lives only in this browser (localStorage), so it has to be read after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHistory(readHistory()), []);

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}&limit=6&suggest=1`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { songs?: SongDTO[]; didYouMean?: string[] };
        setSuggestions(data.songs ?? []);
        setDidYouMean(data.didYouMean ?? []);
        setOpen(true);
      } catch {
        /* aborted or offline */
      }
    }, 220);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [term]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const remember = (value2: string) => {
    const clean = value2.trim();
    if (clean.length < 2) return;
    const next = [clean, ...readHistory().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      /* storage disabled */
    }
    setHistory(next);
  };

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault();
    setOpen(false);
    if (term) remember(term);
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-xl">
      <form onSubmit={submit} className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/70" />
        <input
          value={value}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={() => setOpen(true)}
          placeholder="Try “Munbe”, “Vaseegara”, “Anbil Avan”…"
          aria-label="Search Tamil music"
          className="w-full rounded-full border border-white/10 bg-white/[0.05] py-2.5 pl-10 pr-10 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] outline-none transition placeholder:text-white/30 focus:border-violet-400/70 focus:bg-white/[0.08] focus:shadow-[0_0_25px_-6px_rgba(139,92,246,0.8)]"
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setDraft("");
              setSuggestions([]);
              setOpen(false);
            }}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      {showPanel && (
        <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a14]/98 shadow-2xl shadow-black/80 backdrop-blur-xl">
          {term.length < 2 && history.length > 0 && (
            <div className="p-2">
              <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
                Recent searches
              </p>
              {history.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setDraft(item);
                    remember(item);
                    router.push(`/search?q=${encodeURIComponent(item)}`);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm text-white/75 transition hover:bg-white/[0.07]"
                >
                  <Clock3 className="h-3.5 w-3.5 text-white/35" /> {item}
                </button>
              ))}
            </div>
          )}

          {term.length >= 2 && suggestions.length > 0 && (
            <>
              {suggestions.map((song) => (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => {
                    remember(term);
                    playSong(song, suggestions);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-white/[0.07]"
                >
                  <Artwork
                    src={song.artworkUrl}
                    alt={song.title}
                    seed={song.id}
                    rounded="rounded-md"
                    className="h-10 w-10 shrink-0"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{song.title}</span>
                    <span className="block truncate text-xs text-white/45">
                      {[song.movieName, song.composer].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => submit()}
                className="w-full border-t border-white/10 px-3 py-2 text-left text-xs font-semibold text-violet-300 transition hover:bg-white/5"
              >
                See all results for “{term}”
              </button>
            </>
          )}

          {term.length >= 2 && suggestions.length === 0 && didYouMean.length > 0 && (
            <div className="p-3">
              <p className="text-xs text-white/50">No exact match. Did you mean:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {didYouMean.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setDraft(item);
                      remember(item);
                      router.push(`/search?q=${encodeURIComponent(item)}`);
                      setOpen(false);
                    }}
                    className="rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-100"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {term.length >= 2 && suggestions.length === 0 && didYouMean.length === 0 && (
            <div className="p-3 text-xs text-white/45">
              Searching the catalogue for “{term}”… press Enter for full results.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function UserMenu({ user }: { user: SessionUser | null }) {
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="rounded-full border border-white/12 px-4 py-2 text-sm font-semibold text-white/80 transition hover:border-violet-400/60 hover:text-white"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-4 py-2 text-sm font-bold text-white shadow-[0_0_25px_-6px_rgba(139,92,246,0.9)] transition hover:brightness-110"
        >
          Sign up free
        </Link>
      </div>
    );
  }
  return (
    <Link
      href="/profile"
      className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1 pr-3 transition hover:border-violet-400/60"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-xs font-bold">
        {initialsOf(user.name)}
      </span>
      <span className="hidden max-w-[120px] truncate text-sm font-semibold sm:block">{user.name}</span>
    </Link>
  );
}

function Sidebar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const linkClass = (href: string) =>
    cn(
      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
      pathname === href
        ? "bg-gradient-to-r from-violet-500/25 to-cyan-400/10 text-white ring-1 ring-violet-400/40 shadow-[0_0_25px_-10px_rgba(139,92,246,0.9)]"
        : "text-white/60 hover:bg-white/[0.06] hover:text-white",
    );

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/5 bg-[#06060d]/85 px-4 py-5 backdrop-blur-2xl md:flex">
      <div className="px-2">
        <Brand />
        <p className="mt-4 px-1 text-[11px] leading-relaxed text-white/35">
          Feel Every Beat. Relive Every Era.
        </p>
      </div>

      <nav className="no-scrollbar mt-6 flex-1 space-y-6 overflow-y-auto pb-4">
        <div className="space-y-1">
          {PRIMARY_NAV.map((item) => (
            <Link key={item.href} href={item.href} className={linkClass(item.href)}>
              <item.icon className="h-[18px] w-[18px]" />
              {item.label}
              {item.href === "/ai" && (
                <span className="ml-auto rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-1.5 py-0.5 text-[9px] font-black text-white">
                  AI
                </span>
              )}
            </Link>
          ))}
        </div>

        <div>
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-white/30">Discover</p>
          <div className="space-y-1">
            {DISCOVER_NAV.map((item) => (
              <Link key={item.href} href={item.href} className={linkClass(item.href)}>
                <item.icon className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-white/30">Eras</p>
          <div className="space-y-1">
            {[
              { href: "/collection/90s-tamil-golden-hits", label: "90s Golden Hits" },
              { href: "/collection/2000s-tamil-super-hits", label: "2000s Super Hits" },
              { href: "/collection/2010-2020-tamil-hits", label: "2010–2020 Hits" },
              { href: "/collection/latest-tamil-hits", label: "Latest Tamil Hits" },
            ].map((item) => (
              <Link key={item.href} href={item.href} className={linkClass(item.href)}>
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <Link href="/library" className={linkClass("/library")}>
            <ListMusic className="h-[18px] w-[18px]" /> Your Library
          </Link>
          <Link href="/library#liked" className={linkClass("/library#liked")}>
            <Heart className="h-[18px] w-[18px]" /> Liked Songs
          </Link>
          {user && (
            <Link href="/profile" className={linkClass("/profile")}>
              <UserRound className="h-[18px] w-[18px]" /> Profile
            </Link>
          )}
          {user?.role === "admin" && (
            <Link href="/admin" className={linkClass("/admin")}>
              <Shield className="h-[18px] w-[18px]" /> Admin Studio
            </Link>
          )}
        </div>
      </nav>

      <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-violet-500/15 via-fuchsia-500/10 to-cyan-400/10 p-4">
        {user ? (
          <>
            <p className="text-sm font-semibold">Signed in as</p>
            <p className="truncate text-xs text-white/50">{user.email}</p>
            {!user.emailVerified && (
              <Link
                href="/verify-email"
                className="mt-2 block rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-center text-[11px] font-bold text-amber-200"
              >
                Verify your email
              </Link>
            )}
            <form action="/api/auth/signout" method="post" className="mt-3">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-white/12 px-3 py-2 text-xs font-bold text-white/80 transition hover:border-red-400/50 hover:text-red-200"
              >
                <LogOut className="h-3.5 w-3.5" /> Log out
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold">100% free</p>
            <p className="mt-1 text-xs text-white/50">
              Sign in for playlists, favourites and AI recommendations built from your listening.
            </p>
            <Link
              href="/login"
              className="mt-3 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-3 py-2 text-xs font-bold text-white"
            >
              <LogIn className="h-3.5 w-3.5" /> Sign in
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}

export function Shell({ user, children }: { user: SessionUser | null; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen">
      <ParticleField />
      <Sidebar user={user} />

      <div className="flex min-h-screen flex-col md:pl-64">
        <header className="sticky top-0 z-30 border-b border-white/5 bg-[#05050a]/75 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-3 sm:px-6">
            <div className="md:hidden">
              <Brand compact />
            </div>
            <div className="flex flex-1 justify-center md:justify-start">
              <SearchBox />
            </div>
            <div className="hidden sm:block">
              <UserMenu user={user} />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-[200px] pt-5 sm:px-6 sm:pt-7 md:pb-[160px]">
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-50 flex h-[56px] items-stretch border-t border-white/10 bg-[#08080f]/95 backdrop-blur-xl md:hidden">
        {MOBILE_NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-semibold transition",
                active ? "text-violet-300" : "text-white/45",
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <MiniPlayer />
      <FullPlayer />
    </div>
  );
}
