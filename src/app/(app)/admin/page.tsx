import { AdminDashboard } from "@/components/AdminDashboard";
import { requireAdmin } from "@/lib/auth";
import { getAdminSongs, getAdminStats, getAdminUsers, getAllArtists, getAlbums, getMostPlayed } from "@/lib/queries";

export const metadata = { title: "Admin Studio" };

export default async function AdminPage() {
  const user = await requireAdmin();

  const [stats, songs, albums, artists, users, topSongs] = await Promise.all([
    getAdminStats(),
    getAdminSongs(400),
    getAlbums({ limit: 500 }),
    getAllArtists(),
    getAdminUsers(),
    getMostPlayed(12),
  ]);

  return (
    <AdminDashboard
      stats={stats}
      songs={songs}
      albums={albums}
      artists={artists}
      users={users.map((account) => ({
        id: account.id,
        email: account.email,
        name: account.name,
        role: account.role,
        provider: account.provider,
        emailVerified: account.emailVerified,
        createdAt: account.createdAt.toISOString(),
      }))}
      topSongs={topSongs}
      currentUserId={user.id}
    />
  );
}
