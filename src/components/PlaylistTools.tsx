"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Link2, ListMusic, Plus } from "lucide-react";

import { useLibrary } from "@/components/LibraryProvider";
import { Artwork } from "@/components/music";
import { cn, gradientFor } from "@/lib/format";

export function PlaylistCreator() {
  const { createPlaylist } = useLibrary();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    setBusy(true);
    setError(null);
    const created = await createPlaylist(clean);
    setBusy(false);
    if (created) setName("");
    else setError("Could not create that playlist. Try a different name.");
  };

  return (
    <form onSubmit={submit} className="glass flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
      <div className="flex flex-1 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-500/30 to-blue-500/20 text-purple-200">
          <ListMusic className="h-5 w-5" />
        </span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Name your new playlist — e.g. 90s Road Trip"
          maxLength={80}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm outline-none placeholder:text-white/30 focus:border-purple-400/60"
        />
      </div>
      <button
        type="submit"
        disabled={busy || !name.trim()}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-40"
      >
        <Plus className="h-4 w-4" /> {busy ? "Creating…" : "Create playlist"}
      </button>
      {error && <p className="text-xs text-red-300 sm:basis-full">{error}</p>}
    </form>
  );
}

export function PlaylistCard({ id, name, songCount, covers }: { id: number; name: string; songCount: number; covers: string[] }) {
  return (
    <Link href={`/playlist/${id}`} className="group block w-full">
      <div className="relative overflow-hidden rounded-2xl">
        {covers.length > 0 ? (
          <div className="grid grid-cols-2 gap-0.5">
            {[0, 1, 2, 3].map((index) => (
              <Artwork
                key={index}
                src={covers[index]}
                alt={name}
                seed={`${id}-${index}`}
                rounded="rounded-none"
                className={cn("h-[74px] w-full", covers[index] ? "" : "opacity-40")}
              />
            ))}
          </div>
        ) : (
          <div
            className={cn(
              "grid h-[150px] w-full place-items-center rounded-2xl bg-gradient-to-br text-white/70",
              gradientFor(id),
            )}
          >
            <ListMusic className="h-10 w-10" />
          </div>
        )}
      </div>
      <p className="mt-3 truncate text-sm font-bold">{name}</p>
      <p className="text-xs text-white/45">{songCount} songs</p>
    </Link>
  );
}

export function PlaylistDeleteButton({ playlistId }: { playlistId: number }) {
  const { deletePlaylist } = useLibrary();
  const router = useRouter();
  const [armed, setArmed] = useState(false);

  const handle = async () => {
    if (!armed) {
      setArmed(true);
      window.setTimeout(() => setArmed(false), 3000);
      return;
    }
    const error = await deletePlaylist(playlistId);
    if (!error) router.push("/library");
  };

  return (
    <button
      type="button"
      onClick={handle}
      className={cn(
        "rounded-full border px-4 py-2 text-xs font-bold transition",
        armed
          ? "border-red-400/70 bg-red-500/20 text-red-200"
          : "border-white/10 bg-white/5 text-white/60 hover:border-red-400/50 hover:text-red-200",
      )}
    >
      {armed ? "Tap again to delete" : "Delete playlist"}
    </button>
  );
}

export function SharePlaylistButton({ playlistId, isPublic }: { playlistId: number; isPublic: boolean }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const share = async () => {
    const url = `${window.location.origin}/playlist/${playlistId}`;
    const shareData = { title: "NANDHA LISTERN playlist", text: "Listen to this Tamil playlist", url };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopyError(true);
      window.setTimeout(() => setCopyError(false), 3000);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void share()}
      title={isPublic ? "Share this playlist link" : "This playlist is private — change it to public to share"}
      className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-bold text-white/75 transition hover:border-cyan-400/60 hover:text-white"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Link2 className="h-3.5 w-3.5" />}
      {copied ? "Link copied" : copyError ? "Copy failed" : "Share playlist"}
    </button>
  );
}
