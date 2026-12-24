"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { albums, artists, songs, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";

export type ImportState = { ok?: boolean; inserted?: number; skipped?: number; errors?: string[]; message?: string } | null;

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const num = (fd: FormData, key: string) => {
  const raw = str(fd, key);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};
const bool = (fd: FormData, key: string) => {
  const raw = fd.get(key);
  return raw === "on" || raw === "true" || raw === "1";
};

const ERA_VALUES = new Set(["90s", "2000s", "2010s", "latest"]);
const LICENCE_VALUES = new Set(["youtube_standard", "cc0", "public_domain", "artist_permitted"]);

async function uniqueSlug(base: string, table: "albums" | "artists"): Promise<string> {
  const root = slugify(base) || `item-${Date.now().toString(36)}`;
  let candidate = root;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const exists =
      table === "albums"
        ? await db.select({ id: albums.id }).from(albums).where(eq(albums.slug, candidate)).limit(1)
        : await db.select({ id: artists.id }).from(artists).where(eq(artists.slug, candidate)).limit(1);
    if (!exists.length) return candidate;
    candidate = `${root}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

async function ensureAlbum(
  title: string,
  era: string,
  year: number | null,
  musicDirectorId: number | null,
  artworkUrl: string | null,
): Promise<number | null> {
  const clean = title.trim();
  if (!clean) return null;
  const existing = await db
    .select({ id: albums.id })
    .from(albums)
    .where(sql`lower(${albums.title}) = ${clean.toLowerCase()}`)
    .limit(1);
  if (existing.length) return existing[0].id;
  const slug = await uniqueSlug(clean, "albums");
  const inserted = await db
    .insert(albums)
    .values({
      slug,
      title: clean,
      era: ERA_VALUES.has(era) ? era : "2000s",
      year,
      musicDirectorId,
      artworkUrl,
      description: "",
    })
    .returning({ id: albums.id });
  return inserted[0].id;
}

/* ------------------------------ CSV import ---------------------------- */

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((cell) => cell.trim().length));
}

/**
 * Bulk import of song metadata from CSV. Validates every row, reuses existing
 * albums/artists (creating them when needed) and reports what was skipped.
 */
export async function importCsvAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await requireAdmin();
  const raw = String(formData.get("csv") ?? "").trim();
  if (!raw) return { ok: false, message: "Paste CSV rows or choose a .csv file first." };

  const table = parseCsv(raw);
  if (table.length < 2) return { ok: false, message: "The CSV needs a header row and at least one song." };

  const header = table[0].map((cell) => cell.trim().toLowerCase());
  const index = (...names: string[]) => names.reduce((found, name) => (found >= 0 ? found : header.indexOf(name)), -1);
  const col = {
    title: index("title", "song", "song name", "track"),
    movie: index("movie", "movie name", "film", "album"),
    year: index("year", "release year"),
    era: index("era", "category"),
    composer: index("composer", "music director", "music_director"),
    singers: index("singers", "singer", "artist"),
    youtubeId: index("youtubeid", "youtube_id", "youtube"),
    previewUrl: index("previewurl", "preview_url", "preview"),
    audioUrl: index("audiourl", "audio_url", "audio"),
    artworkUrl: index("artworkurl", "artwork_url", "artwork"),
    licence: index("licence", "license"),
    duration: index("durationsec", "duration", "duration_sec"),
    download: index("downloadallowed", "download_allowed", "download"),
    mood: index("mood", "moods"),
    genre: index("genre"),
  };
  if (col.title < 0) return { ok: false, message: "The CSV header must include a 'title' column." };

  const errors: string[] = [];
  const rows: Array<{
    title: string;
    movie: string | null;
    year: number | null;
    era: string;
    composer: string | null;
    singers: string | null;
    youtubeId: string | null;
    previewUrl: string | null;
    audioUrl: string | null;
    artworkUrl: string | null;
    licence: string;
    downloadAllowed: boolean;
    durationSec: number | null;
    mood: string;
    genre: string;
  }> = [];
  const albumsToCreate = new Map<string, { title: string; era: string; year: number | null; artwork: string | null }>();
  const composers = new Set<string>();

  table.slice(1).forEach((cells, rowIndex) => {
    const get = (position: number) => (position >= 0 ? (cells[position] ?? "").trim() : "");
    const title = get(col.title);
    if (!title) {
      errors.push(`Row ${rowIndex + 2}: missing title`);
      return;
    }
    const movie = get(col.movie) || null;
    const yearRaw = get(col.year);
    const year = yearRaw && Number.isFinite(Number(yearRaw)) ? Number(yearRaw) : null;
    const eraRaw = get(col.era).toLowerCase();
    const era = ERA_VALUES.has(eraRaw) ? eraRaw : year && year >= 2021 ? "latest" : year && year >= 2010 ? "2010s" : year && year >= 2000 ? "2000s" : "90s";
    const youtubeId = get(col.youtubeId);
    if (youtubeId && !/^[A-Za-z0-9_-]{11}$/.test(youtubeId)) {
      errors.push(`Row ${rowIndex + 2}: "${youtubeId}" is not a valid YouTube video id`);
      return;
    }
    const licenceRaw = get(col.licence);
    const licence = LICENCE_VALUES.has(licenceRaw) ? licenceRaw : "youtube_standard";
    const audioUrl = get(col.audioUrl) || null;
    const composer = get(col.composer) || null;
    if (composer && composer.length >= 3 && composer.length <= 48) composers.add(composer);
    if (movie) {
      const key = movie.toLowerCase();
      if (!albumsToCreate.has(key)) {
        albumsToCreate.set(key, { title: movie, era: ERA_VALUES.has(era) ? era : "2000s", year, artwork: get(col.artworkUrl) || null });
      }
    }
    const durationRaw = get(col.duration);
    rows.push({
      title,
      movie,
      year,
      era,
      composer,
      singers: get(col.singers) || null,
      youtubeId: youtubeId || null,
      previewUrl: get(col.previewUrl) || null,
      audioUrl,
      artworkUrl: get(col.artworkUrl) || (youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : null),
      licence,
      downloadAllowed: ["1", "true", "yes", "on"].includes(get(col.download).toLowerCase()) && Boolean(audioUrl),
      durationSec: durationRaw && Number.isFinite(Number(durationRaw)) ? Number(durationRaw) : null,
      mood: get(col.mood) || "",
      genre: get(col.genre) || "Tamil",
    });
  });

  if (!rows.length) return { ok: false, message: "No valid rows found.", errors };

  /* artists */
  const existingArtists = await db.select({ id: artists.id, name: artists.name }).from(artists);
  const artistIdByName = new Map(existingArtists.map((row) => [row.name.toLowerCase(), row.id]));
  for (const name of composers) {
    if (artistIdByName.has(name.toLowerCase())) continue;
    const slug = await uniqueSlug(name, "artists");
    const inserted = await db
      .insert(artists)
      .values({ slug, name, kind: "music_director", bio: "", eras: "" })
      .returning({ id: artists.id });
    artistIdByName.set(name.toLowerCase(), inserted[0].id);
  }

  /* albums */
  const existingAlbums = await db.select({ id: albums.id, title: albums.title }).from(albums);
  const albumIdByTitle = new Map(existingAlbums.map((row) => [row.title.toLowerCase(), row.id]));
  for (const album of albumsToCreate.values()) {
    if (albumIdByTitle.has(album.title.toLowerCase())) continue;
    const slug = await uniqueSlug(album.title, "albums");
    const inserted = await db
      .insert(albums)
      .values({
        slug,
        title: album.title,
        era: album.era,
        year: album.year,
        artworkUrl: album.artwork,
        description: `${album.title} — imported via CSV`,
      })
      .returning({ id: albums.id });
    albumIdByTitle.set(album.title.toLowerCase(), inserted[0].id);
  }

  /* songs */
  let inserted = 0;
  const BATCH = 100;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch: Array<typeof songs.$inferInsert> = rows.slice(i, i + BATCH).map((row) => ({
      title: row.title,
      albumId: row.movie ? (albumIdByTitle.get(row.movie.toLowerCase()) ?? null) : null,
      albumTitle: row.movie,
      movieName: row.movie,
      singers: row.singers,
      composer: row.composer,
      musicDirectorId: row.composer ? (artistIdByName.get(row.composer.toLowerCase()) ?? null) : null,
      year: row.year,
      era: row.era,
      youtubeId: row.youtubeId,
      previewUrl: row.previewUrl,
      audioUrl: row.audioUrl,
      artworkUrl: row.artworkUrl,
      licence: row.licence,
      downloadAllowed: row.downloadAllowed,
      durationSec: row.durationSec,
      mood: row.mood,
      genre: row.genre,
      isLatest: row.era === "latest",
      source: "csv",
      language: "Tamil",
      searchText: [row.title, row.movie, row.composer, row.singers, row.year, row.era, row.mood]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
    }));
    const result = await db
      .insert(songs)
      .values(batch)
      .returning({ id: songs.id });
    inserted += result.length;
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    inserted,
    skipped: errors.length,
    errors: errors.slice(0, 12),
    message: `Imported ${inserted} songs${errors.length ? `, skipped ${errors.length} invalid rows` : ""}.`,
  };
}

/* -------------------------------- songs ------------------------------- */

export async function saveSongAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = num(formData, "id");
  const title = str(formData, "title");
  if (!title) return;

  const era = ERA_VALUES.has(str(formData, "era")) ? str(formData, "era") : "2000s";
  const year = num(formData, "year");
  const youtubeId = str(formData, "youtubeId") || null;
  const audioUrl = str(formData, "audioUrl") || null;
  const licence = LICENCE_VALUES.has(str(formData, "licence")) ? str(formData, "licence") : "youtube_standard";
  const downloadAllowed = bool(formData, "downloadAllowed") && Boolean(audioUrl);
  const artworkUrl =
    str(formData, "artworkUrl") || (youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : null);

  const musicDirectorId = num(formData, "musicDirectorId");
  const composerName = str(formData, "composer") || null;
  const movieInput = str(formData, "movieName") || null;

  let albumId = num(formData, "albumId");
  if (!albumId && movieInput) {
    albumId = await ensureAlbum(movieInput, era, year, musicDirectorId, artworkUrl);
  }

  let albumTitle: string | null = null;
  if (albumId) {
    const albumRow = await db.select({ title: albums.title }).from(albums).where(eq(albums.id, albumId)).limit(1);
    albumTitle = albumRow[0]?.title ?? movieInput;
  }

  let resolvedComposer = composerName;
  if (!resolvedComposer && musicDirectorId) {
    const artistRow = await db.select({ name: artists.name }).from(artists).where(eq(artists.id, musicDirectorId)).limit(1);
    resolvedComposer = artistRow[0]?.name ?? null;
  }

  const singers = str(formData, "singers") || null;
  const movieName = movieInput ?? albumTitle;
  const payload = {
    title,
    albumId: albumId ?? null,
    albumTitle,
    movieName,
    singers,
    composer: resolvedComposer,
    musicDirectorId: musicDirectorId ?? null,
    year,
    era,
    youtubeId,
    durationSec: num(formData, "durationSec"),
    artworkUrl,
    licence,
    downloadAllowed,
    audioUrl,
    isTrending: bool(formData, "isTrending"),
    isLatest: bool(formData, "isLatest") || era === "latest",
    isIndependent: bool(formData, "isIndependent"),
    searchText: [title, movieName, albumTitle, resolvedComposer, singers, year, era]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  };

  if (id) {
    await db.update(songs).set(payload).where(eq(songs.id, id));
  } else {
    await db.insert(songs).values(payload);
  }

  revalidatePath("/", "layout");
}

export async function deleteSongAction(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(songs).where(eq(songs.id, id));
  revalidatePath("/", "layout");
}

/* -------------------------------- albums ------------------------------ */

export async function saveAlbumAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = num(formData, "id");
  const title = str(formData, "title");
  if (!title) return;

  const era = ERA_VALUES.has(str(formData, "era")) ? str(formData, "era") : "2000s";
  const payload = {
    title,
    year: num(formData, "year"),
    era,
    artworkUrl: str(formData, "artworkUrl") || null,
    musicDirectorId: num(formData, "musicDirectorId"),
    description: str(formData, "description"),
  };

  if (id) {
    await db.update(albums).set(payload).where(eq(albums.id, id));
    await db
      .update(songs)
      .set({ albumTitle: title, movieName: title })
      .where(eq(songs.albumId, id));
  } else {
    const slug = await uniqueSlug(title, "albums");
    await db.insert(albums).values({ ...payload, slug });
  }

  revalidatePath("/", "layout");
}

export async function deleteAlbumAction(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(albums).where(eq(albums.id, id));
  revalidatePath("/", "layout");
}

/* ------------------------------- artists ------------------------------ */

export async function saveArtistAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = num(formData, "id");
  const name = str(formData, "name");
  if (!name) return;

  const eras = str(formData, "eras")
    .split(",")
    .map((value) => value.trim())
    .filter((value) => ERA_VALUES.has(value))
    .join(",");

  const payload = {
    name,
    kind: str(formData, "kind") || "music_director",
    bio: str(formData, "bio"),
    imageUrl: str(formData, "imageUrl") || null,
    eras,
    isFeatured: bool(formData, "isFeatured"),
  };

  if (id) {
    await db.update(artists).set(payload).where(eq(artists.id, id));
    await db.update(songs).set({ composer: name }).where(eq(songs.musicDirectorId, id));
  } else {
    const slug = await uniqueSlug(name, "artists");
    await db.insert(artists).values({ ...payload, slug });
  }

  revalidatePath("/", "layout");
}

export async function deleteArtistAction(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(artists).where(eq(artists.id, id));
  revalidatePath("/", "layout");
}

/* -------------------------------- users ------------------------------- */

export async function updateUserRoleAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = num(formData, "id");
  const role = str(formData, "role") === "admin" ? "admin" : "user";
  if (!id) return;
  if (id === admin.id && role !== "admin") return;
  await db.update(users).set({ role }).where(eq(users.id, id));
  revalidatePath("/", "layout");
}

export async function deleteUserAction(id: number): Promise<void> {
  const admin = await requireAdmin();
  if (id === admin.id) return;
  await db.delete(users).where(eq(users.id, id));
  revalidatePath("/", "layout");
}
