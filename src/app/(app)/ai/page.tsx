import { Bot } from "lucide-react";

import { AiAssistant } from "@/components/AiAssistant";
import { getCurrentUser } from "@/lib/auth";
import { getRecommendedSongs, getTrending } from "@/lib/queries";

export const metadata = { title: "NANDHA AI" };

export default async function AiPage() {
  const user = await getCurrentUser();
  const forYou = user?.personalize
    ? await getRecommendedSongs(user.id, 10)
    : await getTrending(10);

  return (
    <div className="space-y-8">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-900/45 via-[#07070f] to-cyan-900/25 p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violet-600/35 blur-3xl" />
        <p className="relative inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-violet-100">
          <Bot className="h-3.5 w-3.5" /> AI music assistant
        </p>
        <h1 className="relative mt-4 text-3xl font-black tracking-tight sm:text-5xl">
          NANDHA <span className="text-gradient">AI</span>
        </h1>
        <p className="relative mt-3 max-w-2xl text-sm text-white/60 sm:text-base">
          Ask in plain language — NANDHA AI detects the mood, era, artist or seed song, searches the catalogue and hands
          you a playable queue or a saved playlist.
        </p>
      </header>

      <AiAssistant
        forYou={forYou}
        canSave={Boolean(user && user.emailVerified)}
        userName={user?.name ?? null}
      />
    </div>
  );
}
