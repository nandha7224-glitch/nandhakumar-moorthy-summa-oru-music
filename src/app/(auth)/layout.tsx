import Link from "next/link";
import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 via-fuchsia-500 to-blue-500 shadow-lg shadow-purple-900/50">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-black tracking-[0.2em]">NANDHA</span>
            <span className="text-gradient block text-[11px] font-bold tracking-[0.34em]">LISTERN</span>
          </span>
        </Link>
        <Link
          href="/"
          className="rounded-full border border-white/12 px-4 py-2 text-sm font-semibold text-white/70 transition hover:border-purple-400/60 hover:text-white"
        >
          Explore music
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 pb-14">{children}</main>
      <footer className="px-5 pb-6 text-center text-[11px] text-white/30">
        Every Era. Every Emotion. Every Tamil Song. · Streaming through authorised embeds, free forever.
      </footer>
    </div>
  );
}
