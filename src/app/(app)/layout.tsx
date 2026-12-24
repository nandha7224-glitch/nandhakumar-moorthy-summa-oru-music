import type { ReactNode } from "react";

import { LibraryProvider } from "@/components/LibraryProvider";
import { Shell } from "@/components/Shell";
import { PlayerProvider } from "@/components/player/PlayerProvider";
import { getCurrentUser } from "@/lib/auth";
import { getLikedIds, getPlaylistsForUser } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const [liked, playlists] = user
    ? await Promise.all([getLikedIds(user.id), getPlaylistsForUser(user.id)])
    : [[], []];

  return (
    <PlayerProvider userId={user?.id ?? null}>
      <LibraryProvider userId={user?.id ?? null} initialLiked={liked} initialPlaylists={playlists}>
        <Shell user={user}>{children}</Shell>
      </LibraryProvider>
    </PlayerProvider>
  );
}
