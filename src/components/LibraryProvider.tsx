"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { PlaylistDTO } from "@/lib/types";

type LibraryContextValue = {
  userId: number | null;
  likedIds: number[];
  isLiked: (songId: number) => boolean;
  toggleLike: (songId: number) => Promise<void>;
  playlists: PlaylistDTO[];
  createPlaylist: (name: string) => Promise<PlaylistDTO | null>;
  addToPlaylist: (playlistId: number, songId: number) => Promise<string | null>;
  removeFromPlaylist: (playlistId: number, songId: number) => Promise<string | null>;
  deletePlaylist: (playlistId: number) => Promise<string | null>;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside LibraryProvider");
  return ctx;
}

export function LibraryProvider({
  children,
  userId,
  initialLiked,
  initialPlaylists,
}: {
  children: ReactNode;
  userId: number | null;
  initialLiked: number[];
  initialPlaylists: PlaylistDTO[];
}) {
  const router = useRouter();
  const [likedIds, setLikedIds] = useState<number[]>(initialLiked);
  const [playlists, setPlaylists] = useState<PlaylistDTO[]>(initialPlaylists);

  // Keep the client copy in sync after a router.refresh() delivers new server data.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setLikedIds(initialLiked), [initialLiked]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPlaylists(initialPlaylists), [initialPlaylists]);

  const isLiked = useCallback((songId: number) => likedIds.includes(songId), [likedIds]);

  const toggleLike = useCallback(
    async (songId: number) => {
      if (!userId) {
        router.push("/login?next=/library");
        return;
      }
      const wasLiked = likedIds.includes(songId);
      setLikedIds((list) => (wasLiked ? list.filter((id) => id !== songId) : [...list, songId]));
      try {
        const res = await fetch("/api/likes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ songId }),
        });
        if (res.status === 403) {
          setLikedIds((list) => (wasLiked ? [...list, songId] : list.filter((id) => id !== songId)));
          router.push("/verify-email");
          return;
        }
        if (!res.ok) throw new Error("failed");
        const data = (await res.json()) as { liked?: boolean };
        setLikedIds((list) =>
          data.liked ? Array.from(new Set([...list, songId])) : list.filter((id) => id !== songId),
        );
        router.refresh();
      } catch {
        setLikedIds((list) => (wasLiked ? [...list, songId] : list.filter((id) => id !== songId)));
      }
    },
    [likedIds, router, userId],
  );

  const createPlaylist = useCallback(
    async (name: string) => {
      if (!userId) {
        router.push("/login?next=/library");
        return null;
      }
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { playlist: PlaylistDTO };
      setPlaylists((list) => [data.playlist, ...list]);
      router.refresh();
      return data.playlist;
    },
    [router, userId],
  );

  const addToPlaylist = useCallback(
    async (playlistId: number, songId: number) => {
      const res = await fetch(`/api/playlists/${playlistId}/songs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ songId }),
      });
      if (res.status === 401) {
        router.push("/login?next=/library");
        return "Please sign in first";
      }
      if (res.status === 403) {
        router.push("/verify-email");
        return "Verify your email address to save songs";
      }
      if (!res.ok) return "Could not add this song";
      setPlaylists((list) =>
        list.map((p) => (p.id === playlistId ? { ...p, songCount: p.songCount + 1 } : p)),
      );
      router.refresh();
      return null;
    },
    [router],
  );

  const removeFromPlaylist = useCallback(
    async (playlistId: number, songId: number) => {
      const res = await fetch(`/api/playlists/${playlistId}/songs`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ songId }),
      });
      if (!res.ok) return "Could not remove this song";
      setPlaylists((list) =>
        list.map((p) => (p.id === playlistId ? { ...p, songCount: Math.max(0, p.songCount - 1) } : p)),
      );
      router.refresh();
      return null;
    },
    [router],
  );

  const deletePlaylist = useCallback(
    async (playlistId: number) => {
      const res = await fetch(`/api/playlists/${playlistId}`, { method: "DELETE" });
      if (!res.ok) return "Could not delete this playlist";
      setPlaylists((list) => list.filter((p) => p.id !== playlistId));
      router.refresh();
      return null;
    },
    [router],
  );

  const value = useMemo<LibraryContextValue>(
    () => ({
      userId,
      likedIds,
      isLiked,
      toggleLike,
      playlists,
      createPlaylist,
      addToPlaylist,
      removeFromPlaylist,
      deletePlaylist,
    }),
    [
      userId,
      likedIds,
      isLiked,
      toggleLike,
      playlists,
      createPlaylist,
      addToPlaylist,
      removeFromPlaylist,
      deletePlaylist,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}
