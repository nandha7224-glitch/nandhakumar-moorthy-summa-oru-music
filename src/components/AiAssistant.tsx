"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, ListPlus, Loader2, Play, Send, Shuffle, Sparkles, User } from "lucide-react";

import { GlowCard } from "@/components/Futuristic";
import { SongRow } from "@/components/music";
import { usePlayer } from "@/components/player/PlayerProvider";
import { cn } from "@/lib/format";
import type { SongDTO } from "@/lib/types";

type Turn = {
  id: string;
  role: "user" | "ai";
  text: string;
  songs?: SongDTO[];
  playlistName?: string;
  followUps?: string[];
  engine?: string;
  personalised?: boolean;
  error?: boolean;
};

type AiResponse = {
  reply: string;
  songs: SongDTO[];
  playlistName: string;
  followUps: string[];
  engine: string;
  personalised?: boolean;
  error?: string;
};

const PROMPT_SAMPLES = [
  "Play romantic Tamil songs",
  "Find 90s Ilaiyaraaja melodies",
  "Suggest songs for studying",
  "Play energetic Tamil songs",
  "Show Harris Jayaraj songs",
  "Find songs similar to Munbe Vaa",
  "Mass BGM for the gym",
  "Devotional Tamil songs for the morning",
];

export function AiAssistant({
  forYou,
  canSave,
  userName,
}: {
  forYou: SongDTO[];
  canSave: boolean;
  userName: string | null;
}) {
  const router = useRouter();
  const { playQueue } = usePlayer();
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([
    {
      id: "welcome",
      role: "ai",
      text: userName
        ? `Vanakkam ${userName.split(" ")[0]}! Tell me a mood, an era, an artist or a song you love and I'll build a queue from the catalogue.`
        : "Vanakkam! Tell me a mood, an era, an artist or a song you love and I'll build a queue from the Tamil catalogue. Sign in to save any result as your own playlist.",
    },
  ]);
  const [busy, setBusy] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  const ask = async (message: string) => {
    const text = message.trim();
    if (text.length < 2 || busy) return;
    setBusy(true);
    setInput("");
    setTurns((list) => [...list, { id: `u-${Date.now()}`, role: "user", text }]);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = (await res.json()) as AiResponse;
      if (!res.ok) throw new Error(data.error || "NANDHA AI is unavailable right now");
      setTurns((list) => [
        ...list,
        {
          id: `a-${Date.now()}`,
          role: "ai",
          text: data.reply,
          songs: data.songs,
          playlistName: data.playlistName,
          followUps: data.followUps,
          engine: data.engine,
          personalised: data.personalised,
        },
      ]);
    } catch (error) {
      setTurns((list) => [
        ...list,
        {
          id: `e-${Date.now()}`,
          role: "ai",
          text: error instanceof Error ? error.message : "Something went wrong. Please try again.",
          error: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const savePlaylist = async (turn: Turn) => {
    if (!turn.songs?.length || !turn.playlistName) return;
    if (!canSave) {
      router.push("/verify-email");
      return;
    }
    setSavingId(turn.id);
    try {
      const create = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: turn.playlistName.slice(0, 70),
          description: "Built by NANDHA AI",
        }),
      });
      const created = (await create.json()) as { playlist?: { id: number } };
      if (!create.ok || !created.playlist) {
        throw new Error("Could not create the playlist — you may already have one with that name.");
      }
      const playlistId = created.playlist.id;
      let added = 0;
      for (const song of turn.songs.slice(0, 60)) {
        const res = await fetch(`/api/playlists/${playlistId}/songs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ songId: song.id }),
        });
        if (res.ok) added += 1;
      }
      setTurns((list) => [
        ...list,
        {
          id: `s-${Date.now()}`,
          role: "ai",
          text: `Saved “${turn.playlistName}” with ${added} songs. You will find it in your library.`,
        },
      ]);
      router.refresh();
    } catch (error) {
      setTurns((list) => [
        ...list,
        {
          id: `se-${Date.now()}`,
          role: "ai",
          text: error instanceof Error ? error.message : "Could not save that playlist.",
          error: true,
        },
      ]);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-4">
        <GlowCard className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400 text-white">
              <Bot className="h-4 w-4" />
            </span>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void ask(input);
              }}
              className="flex-1"
            >
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void ask(input);
                  }
                }}
                rows={2}
                maxLength={400}
                placeholder="e.g. Play romantic Tamil songs · 90s Ilaiyaraaja melodies · songs for studying"
                aria-label="Ask NANDHA AI"
                className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-violet-400/70 focus:bg-white/[0.08]"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-[11px] text-white/35">Enter to send · Shift + Enter for a new line</p>
                <button
                  type="submit"
                  disabled={busy || input.trim().length < 2}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-5 py-2 text-sm font-bold text-white shadow-[0_0_30px_-8px_rgba(139,92,246,0.95)] transition hover:brightness-110 disabled:opacity-40"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {busy ? "Thinking…" : "Ask"}
                </button>
              </div>
            </form>
          </div>
        </GlowCard>

        <div className="flex flex-wrap gap-2">
          {PROMPT_SAMPLES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => void ask(sample)}
              disabled={busy}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white/70 transition hover:border-violet-400/60 hover:text-white disabled:opacity-40"
            >
              {sample}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {turns.map((turn) => (
            <div key={turn.id} className="animate-fade-up">
              {turn.role === "user" ? (
                <div className="flex justify-end">
                  <div className="flex max-w-[85%] items-start gap-2 rounded-2xl rounded-br-sm border border-violet-400/30 bg-violet-500/15 px-4 py-2.5 text-sm text-violet-50">
                    <User className="mt-0.5 h-4 w-4 shrink-0 opacity-70" />
                    <span>{turn.text}</span>
                  </div>
                </div>
              ) : (
                <GlowCard className="p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-cyan-400 text-white">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-sm leading-relaxed", turn.error ? "text-red-200" : "text-white/85")}>
                        {turn.text}
                      </p>

                      {turn.engine && (
                        <p className="mt-1.5 text-[10px] uppercase tracking-[0.18em] text-white/30">
                          {turn.engine === "llm" ? "LLM interpretation" : "on-device rules engine"}
                          {turn.personalised ? " · shaped by your listening history" : ""}
                        </p>
                      )}

                      {turn.songs && turn.songs.length > 0 && (
                        <>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => playQueue(turn.songs!, 0)}
                              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" /> Play all
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const pool = [...turn.songs!];
                                for (let i = pool.length - 1; i > 0; i -= 1) {
                                  const j = Math.floor(Math.random() * (i + 1));
                                  [pool[i], pool[j]] = [pool[j], pool[i]];
                                }
                                playQueue(pool, 0);
                              }}
                              className="inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-xs font-bold text-white/80 transition hover:border-cyan-400/60 hover:text-white"
                            >
                              <Shuffle className="h-3.5 w-3.5" /> Shuffle
                            </button>
                            <button
                              type="button"
                              onClick={() => void savePlaylist(turn)}
                              disabled={savingId === turn.id || !canSave}
                              title={canSave ? "Save these songs as a playlist" : "Verify your email to save playlists"}
                              className="inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-xs font-bold text-white/80 transition hover:border-violet-400/60 hover:text-white disabled:opacity-40"
                            >
                              {savingId === turn.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ListPlus className="h-3.5 w-3.5" />
                              )}
                              {savingId === turn.id ? "Saving…" : "Save as playlist"}
                            </button>
                          </div>

                          <div className="mt-3 max-h-[420px] space-y-1 overflow-y-auto pr-1">
                            {turn.songs.map((song, index) => (
                              <SongRow key={`${turn.id}-${song.id}`} song={song} list={turn.songs} position={index} compact />
                            ))}
                          </div>
                        </>
                      )}

                      {turn.followUps && turn.followUps.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {turn.followUps.map((followUp) => (
                            <button
                              key={followUp}
                              type="button"
                              onClick={() => void ask(followUp)}
                              disabled={busy}
                              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/65 transition hover:border-violet-400/60 hover:text-white disabled:opacity-40"
                            >
                              {followUp}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </GlowCard>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>
      </div>

      <aside className="space-y-4">
        <GlowCard className="p-5">
          <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-white/50">How NANDHA AI works</h3>
          <ol className="mt-3 space-y-2 text-sm text-white/60">
            <li>1. Reads your sentence and detects mood, era, artist or a seed song.</li>
            <li>2. Searches the PostgreSQL catalogue — songs, film albums and credits.</li>
            <li>3. Returns a playable queue with honest source labels.</li>
            <li>4. Offers to save the result as a playlist on your account.</li>
          </ol>
          <p className="mt-3 text-[11px] leading-relaxed text-white/35">
            When an LLM key (OpenAI, Groq or OpenRouter) is present in the environment, the sentence is interpreted by that
            model; otherwise the built-in rules engine handles it. Recommendations only use your listening history when
            personalisation is enabled in your profile.
          </p>
        </GlowCard>

        {forYou.length > 0 && (
          <GlowCard className="p-5">
            <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-white/50">
              AI recommended for you
            </h3>
            {canSaveNote(canSave)}
            <div className="mt-3 space-y-1">
              {forYou.slice(0, 6).map((song, index) => (
                <SongRow key={song.id} song={song} list={forYou} position={index} compact />
              ))}
            </div>
            <button
              type="button"
              onClick={() => playQueue(forYou, 0)}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Play my AI picks
            </button>
          </GlowCard>
        )}
      </aside>
    </div>
  );
}

function canSaveNote(canSave: boolean) {
  if (canSave) return null;
  return (
    <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
      Verify your email address to save AI results as playlists.
    </p>
  );
}
