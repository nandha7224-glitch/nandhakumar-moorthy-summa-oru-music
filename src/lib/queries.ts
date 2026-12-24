import "server-only";

import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, ne, notInArray, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  albums,
  artists,
  favourites,
  playHistory,
  playlistSongs,
  playlists,
  songs,
  users,
} from "@/db/schema";
import type { AlbumDTO, ArtistDTO, PlaylistDTO, SongDTO } from "@/lib/types";

/* ------------------------------ selects ------------------------------ */

const songCols = {
  id: songs.id,
  title: songs.title,
  movieName: songs.movieName,
  albumTitle: songs.albumTitle,
  albumId: songs.albumId,
  singers: songs.singers,
  composer: songs.composer,
  musicDirectorId: songs.musicDirectorId,
  year: songs.year,
  era: songs.era,
  youtubeId: songs.youtubeId,
  durationSec: songs.durationSec,
  artworkUrl: songs.artworkUrl,
  licence: songs.licence,
  downloadAllowed: songs.downloadAllowed,
  audioUrl: songs.audioUrl,
  plays: songs.plays,
  isTrending: songs.isTrending,
  isLatest: songs.isLatest,
  isIndependent: songs.isIndependent,
  source: songs.source,
  previewUrl: songs.previewUrl,
  genre: songs.genre,
  language: songs.language,
  mood: songs.mood,
  hasLyrics: sql<boolean>`(${songs.lyrics} is not null)`.as("has_lyrics"),
};

const albumCols = {
  id: albums.id,
  slug: albums.slug,
  title: albums.title,
  year: albums.year,
  era: albums.era,
  artworkUrl: albums.artworkUrl,
  musicDirectorId: albums.musicDirectorId,
  description: albums.description,
  musicDirectorName: artists.name,
  musicDirectorSlug: artists.slug,
};

type SongRow = Record<string, unknown>;
const toSong = (row: SongRow) => row as unknown as SongDTO;

/* ------------------------------ songs -------------------------------- */

export async function listSongs(options: {
  where?: SQL | undefined;
  order?: SQL | SQL[];
  limit?: number;
  offset?: number;
}): Promise<SongDTO[]> {
  const rows = await db
    .select(songCols)
    .from(songs)
    .where(options.where)
    .orderBy(
      ...(Array.isArray(options.order) ? options.order : options.order ? [options.order] : [desc(songs.plays)]),
    )
    .limit(options.limit ?? 50)
    .offset(options.offset ?? 0);
  return rows.map((row) => toSong(row as SongRow));
}

export const getTrending = (limit = 12) =>
  listSongs({ where: eq(songs.isTrending, true), order: desc(songs.plays), limit });

export const getMostPlayed = (limit = 12) => listSongs({ order: desc(songs.plays), limit });

export const getRecentlyReleased = (limit = 12) =>
  listSongs({ order: [desc(songs.year), desc(songs.plays)], limit });

export const getLatest = (limit = 12) =>
  listSongs({
    where: eq(songs.era, "latest"),
    order: [desc(songs.isTrending), desc(songs.year), desc(songs.plays)],
    limit,
  });

export const getIndependent = (limit = 12) =>
  listSongs({ where: eq(songs.isIndependent, true), order: desc(songs.plays), limit });

export const getEraSongs = (era: string, limit = 40, composer?: string) => {
  const filters: SQL[] = [eq(songs.era, era)];
  if (composer) filters.push(eq(songs.composer, composer));
  return listSongs({ where: and(...filters), order: desc(songs.plays), limit });
};

export async function getSongById(id: number): Promise<SongDTO | null> {
  const rows = await listSongs({ where: eq(songs.id, id), limit: 1 });
  return rows[0] ?? null;
}

export async function getSongLyrics(id: number): Promise<{ title: string; lyrics: string | null } | null> {
  const rows = await db.select({ title: songs.title, lyrics: songs.lyrics }).from(songs).where(eq(songs.id, id)).limit(1);
  return rows[0] ?? null;
}

/* ------------------------------ search ------------------------------- */

const escapeLike = (value: string) => value.replace(/[%_\\]/g, (m) => `\\${m}`);

/** Instant search: title prefix first, then trigram + full-text relevance, then popularity. */
export async function searchSongs(term: string, limit = 40, offset = 0): Promise<SongDTO[]> {
  const q = term.trim();
  if (!q) return [];
  const lower = q.toLowerCase();
  const pattern = `%${escapeLike(lower)}%`;
  const prefix = `${escapeLike(lower)}%`;

  const rows = await db
    .select(songCols)
    .from(songs)
    .where(
      or(
        ilike(songs.searchText, pattern),
        sql`to_tsvector('simple', ${songs.searchText}) @@ plainto_tsquery('simple', ${lower})`,
        sql`similarity(lower(${songs.title}), ${lower}) > 0.45`,
      ),
    )
    .orderBy(
      sql`case
            when lower(${songs.title}) like ${prefix} then 0
            when lower(${songs.title}) like ${pattern} then 1
            when lower(${songs.searchText}) like ${prefix} then 2
            else 3 end`,
      sql`greatest(similarity(lower(${songs.title}), ${lower}), similarity(lower(${songs.searchText}), ${lower}) * 0.6) desc`,
      desc(songs.plays),
    )
    .limit(limit)
    .offset(offset);
  return rows.map((row) => toSong(row as SongRow));
}

/** Lightweight autocomplete payload for the search bar. */
export async function autocomplete(term: string, limit = 8): Promise<SongDTO[]> {
  const q = term.trim();
  if (q.length < 2) return [];
  const lower = q.toLowerCase();
  const pattern = `%${escapeLike(lower)}%`;
  const rows = await db
    .select(songCols)
    .from(songs)
    .where(or(ilike(songs.searchText, pattern), sql`similarity(lower(${songs.searchText}), ${lower}) > 0.4`))
    .orderBy(
      sql`case when lower(${songs.title}) like ${`${escapeLike(lower)}%`} then 0
              when lower(${songs.title}) like ${pattern} then 1
              else 2 end`,
      desc(songs.plays),
    )
    .limit(limit);
  return rows.map((row) => toSong(row as SongRow));
}

/** "Did you mean" — closest titles by trigram similarity, only when search is thin. */
export async function spellingSuggestions(term: string, limit = 4): Promise<string[]> {
  const q = term.trim().toLowerCase();
  if (q.length < 3) return [];
  const rows = await db
    .select({ title: songs.title, score: sql<number>`similarity(lower(${songs.title}), ${q})` })
    .from(songs)
    .where(sql`similarity(lower(${songs.title}), ${q}) > 0.28 or word_similarity(${q}, lower(${songs.searchText})) > 0.6`)
    .orderBy(sql`similarity(lower(${songs.title}), ${q}) desc`, desc(songs.plays))
    .limit(limit * 3);

  const seen = new Set<string>();
  const out: string[] = [];
  for (const row of rows) {
    const key = row.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row.title);
    if (out.length >= limit) break;
  }
  return out;
}

export async function searchArtists(term: string, limit = 8) {
  const pattern = `%${escapeLike(term.trim())}%`;
  return db
    .select()
    .from(artists)
    .where(ilike(artists.name, pattern))
    .orderBy(desc(artists.isFeatured), asc(artists.name))
    .limit(limit);
}

export async function searchAlbums(term: string, limit = 8) {
  const pattern = `%${escapeLike(term.trim())}%`;
  const rows = await db
    .select(albumCols)
    .from(albums)
    .leftJoin(artists, eq(artists.id, albums.musicDirectorId))
    .where(ilike(albums.title, pattern))
    .orderBy(desc(albums.year))
    .limit(limit);
  return rows.map((row) => toAlbum(row as SongRow));
}

/* ----------------------------- artists ------------------------------- */

function toArtist(row: {
  id: number;
  slug: string;
  name: string;
  kind: string;
  bio: string;
  imageUrl: string | null;
  eras: string;
  isFeatured: boolean;
}): ArtistDTO {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    kind: row.kind,
    bio: row.bio,
    imageUrl: row.imageUrl,
    eras: row.eras ? row.eras.split(",").map((s) => s.trim()).filter(Boolean) : [],
    isFeatured: row.isFeatured,
  };
}

export async function getFeaturedArtists(limit = 10): Promise<ArtistDTO[]> {
  const rows = await db
    .select()
    .from(artists)
    .where(eq(artists.isFeatured, true))
    .orderBy(asc(artists.id))
    .limit(limit);
  return rows.map(toArtist);
}

export async function getAllArtists(): Promise<ArtistDTO[]> {
  const rows = await db.select().from(artists).orderBy(asc(artists.name));
  return rows.map(toArtist);
}

export async function getArtistBySlug(slug: string): Promise<ArtistDTO | null> {
  const rows = await db.select().from(artists).where(eq(artists.slug, slug)).limit(1);
  return rows[0] ? toArtist(rows[0]) : null;
}

const namePattern = (value: string) => `%${escapeLike(value)}%`;

/** Every song this artist is credited on — composer, music director or singer. */
export async function getArtistSongs(artist: ArtistDTO, limit = 200): Promise<SongDTO[]> {
  const pattern = namePattern(artist.name);
  const rows = await db
    .select(songCols)
    .from(songs)
    .where(
      or(
        eq(songs.musicDirectorId, artist.id),
        ilike(songs.composer, pattern),
        ilike(songs.singers, pattern),
      ),
    )
    .orderBy(desc(songs.plays))
    .limit(limit);
  return rows.map((row) => toSong(row as SongRow));
}

export async function getArtistSongCount(artist: ArtistDTO): Promise<number> {
  const pattern = namePattern(artist.name);
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(songs)
    .where(
      or(eq(songs.musicDirectorId, artist.id), ilike(songs.composer, pattern), ilike(songs.singers, pattern)),
    );
  return Number(row?.count ?? 0);
}

/** Similar artists: same role, overlapping eras, closest in the catalogue. */
export async function getSimilarArtists(artist: ArtistDTO, limit = 8): Promise<ArtistDTO[]> {
  const rows = await db
    .select({
      id: artists.id,
      slug: artists.slug,
      name: artists.name,
      kind: artists.kind,
      bio: artists.bio,
      imageUrl: artists.imageUrl,
      eras: artists.eras,
      isFeatured: artists.isFeatured,
    })
    .from(artists)
    .where(and(ne(artists.id, artist.id), eq(artists.kind, artist.kind)))
    .limit(40);
  const scored = rows
    .map((row) => {
      const eras = row.eras.split(",").map((s) => s.trim());
      const overlap = eras.filter((era) => artist.eras.includes(era)).length;
      return { row, score: overlap * 2 + (row.isFeatured ? 1 : 0) };
    })
    .sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name))
    .slice(0, limit);
  return scored.map((item) => toArtist(item.row));
}

/** Artists who share tracks with this artist (duet singers / co-credited names). */
export async function getCollaborators(artist: ArtistDTO, limit = 8): Promise<Array<{ name: string; songs: number }>> {
  const pattern = namePattern(artist.name);
  const rows = await db
    .select({ singers: songs.singers, composer: songs.composer })
    .from(songs)
    .where(or(eq(songs.musicDirectorId, artist.id), ilike(songs.composer, pattern), ilike(songs.singers, pattern)))
    .limit(400);

  const counts = new Map<string, number>();
  for (const row of rows) {
    const names = [row.singers, row.composer]
      .filter(Boolean)
      .flatMap((value) => (value as string).split(/[,&]| and /))
      .map((value) => value.trim())
      .filter((value) => value.length > 2 && value.toLowerCase() !== artist.name.toLowerCase());
    for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({ name, songs: count }));
}

/* ----------------------------- albums -------------------------------- */

function toAlbum(row: SongRow): AlbumDTO {
  return {
    id: row.id as number,
    slug: row.slug as string,
    title: row.title as string,
    year: (row.year as number | null) ?? null,
    era: row.era as string,
    artworkUrl: (row.artworkUrl as string | null) ?? null,
    musicDirectorId: (row.musicDirectorId as number | null) ?? null,
    description: (row.description as string) ?? "",
    musicDirectorName: (row.musicDirectorName as string | null) ?? null,
    musicDirectorSlug: (row.musicDirectorSlug as string | null) ?? null,
  };
}

export async function getAlbums(
  options: { limit?: number; offset?: number; era?: string; artistId?: number; order?: "new" | "az" } = {},
): Promise<AlbumDTO[]> {
  const filters: SQL[] = [];
  if (options.era) filters.push(eq(albums.era, options.era));
  if (options.artistId) filters.push(eq(albums.musicDirectorId, options.artistId));
  const rows = await db
    .select(albumCols)
    .from(albums)
    .leftJoin(artists, eq(artists.id, albums.musicDirectorId))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(...(options.order === "az" ? [asc(albums.title)] : [desc(albums.year), desc(albums.id)]))
    .limit(options.limit ?? 60)
    .offset(options.offset ?? 0);
  return rows.map((row) => toAlbum(row as SongRow));
}

export async function getAlbumById(id: number): Promise<AlbumDTO | null> {
  const rows = await db
    .select(albumCols)
    .from(albums)
    .leftJoin(artists, eq(artists.id, albums.musicDirectorId))
    .where(eq(albums.id, id))
    .limit(1);
  return rows[0] ? toAlbum(rows[0] as SongRow) : null;
}

export async function getAlbumSongs(albumId: number): Promise<SongDTO[]> {
  return listSongs({ where: eq(songs.albumId, albumId), order: [asc(songs.year), desc(songs.plays)], limit: 100 });
}

export async function getAlbumSongCount(albumId: number): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(songs)
    .where(eq(songs.albumId, albumId));
  return Number(row?.count ?? 0);
}

/* ---------------------------- collections ---------------------------- */

export type CollectionQuery =
  | { type: "era"; value: string; composer?: string }
  | { type: "mood"; value: string }
  | { type: "composer"; value: string }
  | { type: "trending" }
  | { type: "most-played" }
  | { type: "recently-released" }
  | { type: "independent" }
  | { type: "genre"; value: string };

export async function runCollectionQuery(query: CollectionQuery, limit = 300): Promise<SongDTO[]> {
  switch (query.type) {
    case "era":
      return getEraSongs(query.value, limit, query.composer);
    case "mood":
      return listSongs({
        where: ilike(songs.mood, `%${escapeLike(query.value)}%`),
        order: desc(songs.plays),
        limit,
      });
    case "composer": {
      const pattern = `%${escapeLike(query.value)}%`;
      return listSongs({
        where: or(ilike(songs.composer, pattern), ilike(songs.singers, pattern)),
        order: desc(songs.plays),
        limit,
      });
    }
    case "genre":
      return listSongs({ where: ilike(songs.genre, `%${escapeLike(query.value)}%`), order: desc(songs.plays), limit });
    case "trending":
      return getTrending(Math.min(limit, 80));
    case "most-played":
      return getMostPlayed(Math.min(limit, 120));
    case "recently-released":
      return getRecentlyReleased(Math.min(limit, 120));
    case "independent":
      return getIndependent(Math.min(limit, 80));
    default:
      return [];
  }
}

/* ---------------------------- home data ------------------------------ */

export type HomeData = {
  trending: SongDTO[];
  recent: SongDTO[];
  mostPlayed: SongDTO[];
  latest: SongDTO[];
  nineties: SongDTO[];
  twoThousands: SongDTO[];
  twentyTens: SongDTO[];
  artists: ArtistDTO[];
  albums: AlbumDTO[];
  independent: SongDTO[];
};

export async function getHomeData(): Promise<HomeData> {
  const [trending, recent, mostPlayed, latest, nineties, twoThousands, twentyTens, featured, albumList, independent] =
    await Promise.all([
      getTrending(12),
      getRecentlyReleased(12),
      getMostPlayed(12),
      getLatest(12),
      getEraSongs("90s", 12),
      getEraSongs("2000s", 12),
      getEraSongs("2010s", 12),
      getFeaturedArtists(10),
      getAlbums({ limit: 12 }),
      getIndependent(8),
    ]);
  return {
    trending,
    recent,
    mostPlayed,
    latest,
    nineties,
    twoThousands,
    twentyTens,
    artists: featured,
    albums: albumList,
    independent,
  };
}

/* -------------------------- personalisation -------------------------- */

export async function getLikedIds(userId: number): Promise<number[]> {
  const rows = await db.select({ songId: favourites.songId }).from(favourites).where(eq(favourites.userId, userId));
  return rows.map((r) => r.songId);
}

export async function getLikedSongs(userId: number): Promise<SongDTO[]> {
  const rows = await db
    .select(songCols)
    .from(favourites)
    .innerJoin(songs, eq(songs.id, favourites.songId))
    .where(eq(favourites.userId, userId))
    .orderBy(desc(favourites.createdAt))
    .limit(200);
  return rows.map((row) => toSong(row as SongRow));
}

export async function getRecentlyPlayed(userId: number, limit = 24): Promise<SongDTO[]> {
  const lastPlayed = sql<Date>`max(${playHistory.playedAt})`;
  const rows = await db
    .select(songCols)
    .from(playHistory)
    .innerJoin(songs, eq(songs.id, playHistory.songId))
    .where(eq(playHistory.userId, userId))
    .groupBy(songs.id)
    .orderBy(desc(lastPlayed))
    .limit(limit);
  return rows.map((row) => toSong(row as SongRow));
}

export type ListeningProfile = {
  topComposers: Array<{ name: string; plays: number }>;
  topMoods: Array<{ mood: string; plays: number }>;
  topEras: Array<{ era: string; plays: number }>;
  totalPlays: number;
};

/** Aggregated listening history used by "Because you listened to…" and NANDHA AI. */
export async function getListeningProfile(userId: number): Promise<ListeningProfile> {
  const rows = await db
    .select({ composer: songs.composer, mood: songs.mood, era: songs.era })
    .from(playHistory)
    .innerJoin(songs, eq(songs.id, playHistory.songId))
    .where(eq(playHistory.userId, userId))
    .orderBy(desc(playHistory.playedAt))
    .limit(400);

  const composers = new Map<string, number>();
  const moods = new Map<string, number>();
  const eras = new Map<string, number>();
  for (const row of rows) {
    if (row.composer) composers.set(row.composer, (composers.get(row.composer) ?? 0) + 1);
    for (const mood of (row.mood ?? "").split(",").filter(Boolean)) {
      moods.set(mood.trim(), (moods.get(mood.trim()) ?? 0) + 1);
    }
    if (row.era) eras.set(row.era, (eras.get(row.era) ?? 0) + 1);
  }
  return {
    topComposers: [...composers.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, plays]) => ({ name, plays })),
    topMoods: [...moods.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([mood, plays]) => ({ mood, plays })),
    topEras: [...eras.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([era, plays]) => ({ era, plays })),
    totalPlays: rows.length,
  };
}

/** Recommendations built from the listener's history (or trending when there is none). */
export async function getRecommendedSongs(userId: number | null, limit = 20): Promise<SongDTO[]> {
  if (!userId) return getTrending(limit);
  const profile = await getListeningProfile(userId);
  const liked = await getLikedIds(userId);
  const exclude = [...liked];

  const composer = profile.topComposers[0]?.name;
  const mood = profile.topMoods[0]?.mood;
  const era = profile.topEras[0]?.era;

  const filters: SQL[] = [];
  if (composer) filters.push(ilike(songs.composer, namePattern(composer)));
  if (mood) filters.push(ilike(songs.mood, `%${escapeLike(mood)}%`));
  if (era) filters.push(eq(songs.era, era));

  if (!filters.length) return getTrending(limit);

  const where = exclude.length
    ? and(or(...filters), notInArray(songs.id, exclude))
    : or(...filters);

  const rows = await db
    .select(songCols)
    .from(songs)
    .where(where)
    .orderBy(desc(songs.plays))
    .limit(limit);
  return rows.map((row) => toSong(row as SongRow));
}

/** Similar songs for "Find songs similar to this song". */
export async function getSimilarSongs(song: SongDTO, limit = 20): Promise<SongDTO[]> {
  const moods = (song.mood ?? "").split(",").filter(Boolean);
  const filters: SQL[] = [];
  if (song.composer) filters.push(ilike(songs.composer, `%${escapeLike(song.composer)}%`));
  if (moods.length) filters.push(or(...moods.map((mood) => ilike(songs.mood, `%${escapeLike(mood)}%`))) as SQL);
  if (song.era) filters.push(eq(songs.era, song.era));

  const rows = await db
    .select(songCols)
    .from(songs)
    .where(and(ne(songs.id, song.id), filters.length ? or(...filters) : undefined))
    .orderBy(desc(songs.plays))
    .limit(limit);
  return rows.map((row) => toSong(row as SongRow));
}

export async function getFavouriteArtists(userId: number, limit = 6): Promise<ArtistDTO[]> {
  const rows = await db
    .select({ composer: songs.composer })
    .from(playHistory)
    .innerJoin(songs, eq(songs.id, playHistory.songId))
    .where(and(eq(playHistory.userId, userId), isNotNull(songs.composer)))
    .limit(300);

  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.composer) counts.set(row.composer, (counts.get(row.composer) ?? 0) + 1);
  }
  const names = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name]) => name);
  if (!names.length) return getFeaturedArtists(limit);

  const artistRows = await db
    .select()
    .from(artists)
    .where(or(...names.map((name) => ilike(artists.name, namePattern(name)))))
    .limit(limit);
  return artistRows.map(toArtist);
}

/* ---------------------------- user library --------------------------- */

export async function getPlaylistsForUser(userId: number): Promise<PlaylistDTO[]> {
  const rows = await db
    .select({
      id: playlists.id,
      name: playlists.name,
      description: playlists.description,
      isPublic: playlists.isPublic,
      songCount: sql<number>`count(${playlistSongs.id})::int`,
      covers: sql<string[]>`coalesce(array_remove(array_agg(${songs.artworkUrl} order by ${playlistSongs.position}), null), '{}')`,
    })
    .from(playlists)
    .leftJoin(playlistSongs, eq(playlistSongs.playlistId, playlists.id))
    .leftJoin(songs, eq(songs.id, playlistSongs.songId))
    .where(eq(playlists.userId, userId))
    .groupBy(playlists.id)
    .orderBy(desc(playlists.createdAt));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isPublic: r.isPublic,
    songCount: Number(r.songCount) || 0,
    covers: (r.covers ?? []).filter(Boolean).slice(0, 4),
  }));
}

export async function getPlaylistDetail(id: number): Promise<{
  playlist: PlaylistDTO;
  ownerId: number;
  songs: SongDTO[];
} | null> {
  const rows = await db
    .select({
      id: playlists.id,
      name: playlists.name,
      description: playlists.description,
      isPublic: playlists.isPublic,
      userId: playlists.userId,
      ownerName: users.name,
    })
    .from(playlists)
    .innerJoin(users, eq(users.id, playlists.userId))
    .where(eq(playlists.id, id))
    .limit(1);
  const playlistRow = rows[0];
  if (!playlistRow) return null;

  const songRows = await db
    .select(songCols)
    .from(playlistSongs)
    .innerJoin(songs, eq(songs.id, playlistSongs.songId))
    .where(eq(playlistSongs.playlistId, id))
    .orderBy(asc(playlistSongs.position), asc(playlistSongs.id));

  const list = songRows.map((row) => toSong(row as SongRow));
  return {
    playlist: {
      id: playlistRow.id,
      name: playlistRow.name,
      description: playlistRow.description,
      isPublic: playlistRow.isPublic,
      songCount: list.length,
      covers: list.map((s) => s.artworkUrl ?? "").filter(Boolean).slice(0, 4),
      ownerName: playlistRow.ownerName,
    },
    ownerId: playlistRow.userId,
    songs: list,
  };
}

/* ------------------------------ catalogue ---------------------------- */

export async function getCatalogueStats() {
  const [row] = await db
    .select({
      songCount: sql<number>`count(*)::int`,
      artistCount: sql<number>`(select count(*)::int from ${artists})`,
      albumCount: sql<number>`(select count(*)::int from ${albums})`,
      userCount: sql<number>`(select count(*)::int from ${users})`,
      playlistCount: sql<number>`(select count(*)::int from ${playlists})`,
      totalPlays: sql<number>`coalesce(sum(${songs.plays}), 0)::int`,
      playable: sql<number>`count(*) filter (where ${songs.youtubeId} is not null or ${songs.previewUrl} is not null or ${songs.audioUrl} is not null)::int`,
    })
    .from(songs);
  return row;
}

export async function getEraCounts() {
  const rows = await db
    .select({ era: songs.era, count: sql<number>`count(*)::int` })
    .from(songs)
    .groupBy(songs.era);
  return rows.map((r) => ({ era: r.era, count: Number(r.count) }));
}

export async function getMoodCounts() {
  const rows = await db
    .select({ mood: sql<string>`trim(m.mood)`, count: sql<number>`count(*)::int` })
    .from(sql`${songs}, unnest(string_to_array(${songs.mood}, ',')) as m(mood)`)
    .groupBy(sql`trim(m.mood)`);
  const map = new Map<string, number>();
  for (const row of rows) map.set(row.mood, Number(row.count));
  return map;
}

export async function getTopComposers(limit = 12) {
  const rows = await db
    .select({ name: songs.composer, count: sql<number>`count(*)::int`, plays: sql<number>`sum(${songs.plays})::int` })
    .from(songs)
    .where(isNotNull(songs.composer))
    .groupBy(songs.composer)
    .orderBy(sql`count(*) desc`)
    .limit(limit);
  return rows.filter((row) => row.name).map((row) => ({ name: row.name as string, count: Number(row.count), plays: Number(row.plays) }));
}

export async function getSongsByComposer(composer: string, limit = 200): Promise<SongDTO[]> {
  return listSongs({
    where: or(ilike(songs.composer, namePattern(composer)), ilike(songs.singers, namePattern(composer))),
    order: desc(songs.plays),
    limit,
  });
}

export async function getPlayableSongBatch(limit = 5000, offset = 0): Promise<SongDTO[]> {
  return listSongs({ order: desc(songs.plays), limit, offset });
}

export async function getSongsByIds(ids: number[]): Promise<SongDTO[]> {
  if (!ids.length) return [];
  const rows = await db.select(songCols).from(songs).where(inArray(songs.id, ids)).limit(ids.length);
  const map = new Map(rows.map((row) => [row.id as number, toSong(row as SongRow)]));
  return ids.map((id) => map.get(id)).filter(Boolean) as SongDTO[];
}

export async function getNewAlbumReleases(limit = 12): Promise<AlbumDTO[]> {
  const rows = await db
    .select(albumCols)
    .from(albums)
    .leftJoin(artists, eq(artists.id, albums.musicDirectorId))
    .where(gte(albums.year, new Date().getFullYear() - 2))
    .orderBy(desc(albums.year), desc(albums.id))
    .limit(limit);
  return rows.map((row) => toAlbum(row as SongRow));
}

/* ------------------------------ admin -------------------------------- */

export async function getAdminStats() {
  return getCatalogueStats();
}

export async function getAdminUsers() {
  return db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      provider: users.provider,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.id));
}

export async function getAdminSongs(limit = 300, offset = 0): Promise<SongDTO[]> {
  return listSongs({ order: [desc(songs.plays)], limit, offset });
}

export async function getListeningAnalytics() {
  const [topSongs, byEra, byMood, recentPlays] = await Promise.all([
    db
      .select({ title: songs.title, composer: songs.composer, plays: songs.plays, id: songs.id })
      .from(songs)
      .orderBy(desc(songs.plays))
      .limit(12),
    db
      .select({ era: songs.era, plays: sql<number>`coalesce(sum(${songs.plays}),0)::int` })
      .from(songs)
      .groupBy(songs.era),
    getMoodCounts(),
    db.select({ count: sql<number>`count(*)::int` }).from(playHistory),
  ]);
  return {
    topSongs,
    byEra: byEra.map((r) => ({ era: r.era, plays: Number(r.plays) })),
    byMood: [...byMood.entries()].map(([mood, count]) => ({ mood, count })).sort((a, b) => b.count - a.count),
    historyEvents: Number(recentPlays[0]?.count ?? 0),
  };
}
