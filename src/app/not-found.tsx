import Link from "next/link";
import { Music2, Search } from "lucide-react";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-purple-500/30 to-blue-500/20 text-purple-200">
        <Music2 className="h-7 w-7" />
      </span>
      <h1 className="mt-6 text-4xl font-black tracking-tight sm:text-5xl">
        This track <span className="text-gradient">isn&apos;t on the album</span>
      </h1>
      <p className="mt-4 max-w-md text-sm text-white/55 sm:text-base">
        The song, album, artist or playlist you were looking for does not exist any more. Try the search bar or head
        back to the home page.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-6 py-3 text-sm font-bold text-white"
        >
          Back to home
        </Link>
        <Link
          href="/search"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 px-6 py-3 text-sm font-bold text-white/80 transition hover:border-purple-400/60 hover:text-white"
        >
          <Search className="h-4 w-4" /> Search Tamil music
        </Link>
      </div>
    </div>
  );
}
