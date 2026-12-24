/**
 * Merges the real iTunes Tamil catalogue with the curated YouTube tracks and
 * loads everything into PostgreSQL.
 *   node --env-file=.env scripts/seed-catalog.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { Client } from "pg";

const itunesPath = new URL("./itunes-catalog.json", import.meta.url);
const resolvedPath = new URL("./resolved.json", import.meta.url);
const itunes = existsSync(itunesPath) ? JSON.parse(readFileSync(itunesPath, "utf8")) : [];
const curated = JSON.parse(readFileSync(resolvedPath, "utf8"));

const slugify = (input) =>
  (input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 70) || "untitled";

const normTitle = (value) => (value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const cleanCollection = (name) =>
  (name || "")
    .replace(/\s*[\(\[]\s*(original motion picture soundtrack|soundtrack from the motion picture|original soundtrack|single|ep|deluxe|from)[^\)\]]*[\)\]]/gi, "")
    .replace(/\s*-\s*single$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();

const eraForYear = (year) => {
  if (!year) return "2000s";
  if (year >= 2021) return "latest";
  if (year >= 2010) return "2010s";
  if (year >= 2000) return "2000s";
  return "90s";
};

/* --------------------------- mood tagging --------------------------- */

const MOOD_KEYWORDS = {
  romantic: ["kadhal", "kaadhal", "kathal", "love", "anbe", "anbae", "unnai", "ennai", "kannamma", "poove", "malare", "mazhai", "nilavu", "vizhigal", "kangal"],
  sad: ["sad", "kanneer", "kaneer", "viraham", "thanimai", "thanithu", "pirintha", "nirandhara"],
  "love failure": ["love failure", "breakup", "pirinthu", "pogathey", "thaniya"],
  melody: ["melody", "then", "isai", "raagam", "veenai", "flute", "paatu", "pattu"],
  mass: ["mass", "verithanam", "thagadu", "gethu", "rowdy", "theri", "hukum", "bgm", "singam"],
  motivation: ["motivation", "vetri", "vaazh", "vazhkai", "thunivu", "por"],
  friendship: ["friend", "nanba", "nanban", "thozhan", "thozha", "kootam"],
  devotional: ["bhakti", "temple", "kovil", "murugan", "ayyappan", "shiva", "vinayagar", "thirukkural", "devotional", "bhajan", "om "],
  dance: ["kuthu", "kuththu", "dance", "beat", "dukku", "local", "aattam"],
  folk: ["folk", "naatu", "ooru", "theru", "annakili", "karuppu", "oppari"],
  study: ["flute", "violin", "instrumental", "piano", "theme", "veena", "piece"],
  party: ["party", "club", "celebration", "sagaa"],
};

function tagMoods({ title, movie, composer, singers, era }) {
  const haystack = [title, movie, composer, singers].filter(Boolean).join(" ").toLowerCase();
  const tags = new Set();
  for (const [mood, words] of Object.entries(MOOD_KEYWORDS)) {
    if (words.some((word) => haystack.includes(word))) tags.add(mood);
  }
  if (!tags.size) tags.add(era === "latest" ? "party" : "melody");
  return [...tags].join(",");
}

/* --------------------------- build records --------------------------- */

const curatedTitles = new Set(curated.map((c) => normTitle(c.title)));

const records = [];

for (const entry of curated) {
  if (!entry.youtubeId) continue;
  const year = entry.year ?? null;
  const era = entry.era ?? eraForYear(year);
  records.push({
    title: entry.title,
    movie: entry.movie,
    year,
    era,
    composer: entry.composer ?? null,
    singers: entry.singers ?? null,
    youtubeId: entry.youtubeId,
    previewUrl: null,
    audioUrl: null,
    durationSec: entry.durationSec ?? null,
    artworkUrl: `https://i.ytimg.com/vi/${entry.youtubeId}/hqdefault.jpg`,
    licence: "youtube_standard",
    downloadAllowed: false,
    independent: Boolean(entry.independent),
    trending: Boolean(entry.trending),
    isLatest: era === "latest",
    source: "curated",
    externalId: null,
    plays: 120000 + ((entry.youtubeId.charCodeAt(0) * 7919) % 900000) + (entry.trending ? 380000 : 0),
  });
}

// studio originals (CC0, downloadable)
for (const [index, single] of [
  { title: "Kurinji Kaatru", audioUrl: "/audio/kurinji-kaatru.wav" },
  { title: "Neelambari", audioUrl: "/audio/neelambari.wav" },
].entries()) {
  records.push({
    title: single.title,
    movie: "Nandha Listern Originals",
    year: 2026,
    era: "latest",
    composer: "Nandha Listern Studio",
    singers: "Nandha Listern Studio",
    youtubeId: null,
    previewUrl: null,
    audioUrl: single.audioUrl,
    durationSec: 18,
    artworkUrl: null,
    licence: "cc0",
    downloadAllowed: true,
    independent: true,
    trending: false,
    isLatest: true,
    source: "studio",
    externalId: `studio-${index + 1}`,
    plays: 60000 + index * 9000,
  });
}

let skipped = 0;
for (const track of itunes) {
  if (!track.trackName || !track.trackId) continue;
  if (curatedTitles.has(normTitle(track.trackName))) {
    skipped += 1;
    continue;
  }
  const year = track.releaseDate ? Number(String(track.releaseDate).slice(0, 4)) : null;
  const era = eraForYear(year);
  const movie = cleanCollection(track.collectionName) || "Tamil Singles";
  const artistName = track.artistName || "";
  const composer = (track.collectionArtistName || artistName.split(/\s*[&,]\s*/)[0] || "").trim() || null;
  const artwork = track.artworkUrl100 ? track.artworkUrl100.replace("100x100bb", "600x600bb") : null;

  records.push({
    title: track.trackName,
    movie,
    year,
    era,
    composer,
    singers: artistName || null,
    youtubeId: null,
    previewUrl: track.previewUrl ?? null,
    audioUrl: null,
    durationSec: track.trackTimeMillis ? Math.round(track.trackTimeMillis / 1000) : null,
    artworkUrl: artwork,
    licence: "itunes_preview",
    downloadAllowed: false,
    independent: /single/i.test(track.collectionName || "") && !/soundtrack/i.test(track.collectionName || ""),
    trending: false,
    isLatest: era === "latest",
    source: "itunes",
    externalId: String(track.trackId),
    plays: 5000 + ((Number(track.trackId) % 90000) + (era === "latest" ? 12000 : 0)),
  });
}

console.log(`prepared ${records.length} songs (skipped ${skipped} iTunes duplicates of curated tracks)`);

/* ------------------------------ database ----------------------------- */

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query("BEGIN");

// the catalogue is rebuilt from the source files on every run (idempotent)
await client.query("DELETE FROM songs");

/* artists for every composer we can attribute */
const composerCounts = new Map();
for (const record of records) {
  if (!record.composer) continue;
  const key = record.composer.trim();
  if (key.length < 3 || key.length > 48) continue;
  composerCounts.set(key, (composerCounts.get(key) || 0) + 1);
}
const artistRows = await client.query("SELECT id, name FROM artists");
const artistIdByName = new Map(artistRows.rows.map((r) => [r.name.toLowerCase(), r.id]));

let artistsAdded = 0;
for (const [name, count] of composerCounts) {
  if (count < 3) continue;
  if (artistIdByName.has(name.toLowerCase())) continue;
  const slugBase = slugify(name);
  const exists = await client.query("SELECT id FROM artists WHERE slug = $1", [slugBase]);
  if (exists.rows.length) {
    artistIdByName.set(name.toLowerCase(), exists.rows[0].id);
    continue;
  }
  const inserted = await client.query(
    `INSERT INTO artists (slug, name, kind, bio, eras, is_featured)
     VALUES ($1, $2, 'music_director', '', $3, false)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [slugBase, name, ""],
  );
  artistIdByName.set(name.toLowerCase(), inserted.rows[0].id);
  artistsAdded += 1;
}

/* albums */
const albumRows = await client.query("SELECT id, title FROM albums");
const albumIdByTitle = new Map(albumRows.rows.map((r) => [r.title.toLowerCase(), r.id]));
const usedSlugs = new Set(
  (await client.query("SELECT slug FROM albums")).rows.map((r) => r.slug),
);

const albumPlan = new Map();
for (const record of records) {
  const key = `${record.movie.toLowerCase()}`;
  if (albumIdByTitle.has(key) || albumPlan.has(key)) continue;
  albumPlan.set(key, {
    title: record.movie,
    year: record.year,
    era: record.era,
    composer: record.composer,
    artworkUrl: record.artworkUrl,
  });
}

let albumsAdded = 0;
const NEW_ALBUMS = [];
for (const plan of albumPlan.values()) {
  let slug = slugify(plan.title) || `album-${albumsAdded + 1}`;
  let suffix = 2;
  while (usedSlugs.has(slug)) {
    slug = `${slugify(plan.title)}-${suffix}`;
    suffix += 1;
  }
  usedSlugs.add(slug);
  NEW_ALBUMS.push({
    slug,
    title: plan.title,
    year: plan.year,
    era: plan.era,
    artworkUrl: plan.artworkUrl,
    musicDirectorId: plan.composer ? artistIdByName.get(plan.composer.toLowerCase()) ?? null : null,
    description: `${plan.title}${plan.year ? ` (${plan.year})` : ""} — Tamil soundtrack${plan.composer ? ` · ${plan.composer}` : ""}.`,
  });
}

for (let i = 0; i < NEW_ALBUMS.length; i += 200) {
  const batch = NEW_ALBUMS.slice(i, i + 200);
  const values = [];
  const params = [];
  batch.forEach((album, index) => {
    const base = index * 7;
    values.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4},'Tamil',$${base + 5},$${base + 6},$${base + 7})`);
    params.push(album.slug, album.title, album.year, album.era, album.artworkUrl, album.musicDirectorId, album.description);
  });
  const result = await client.query(
    `INSERT INTO albums (slug, title, year, era, language, artwork_url, music_director_id, description)
     VALUES ${values.join(",")}
     ON CONFLICT (slug) DO NOTHING
     RETURNING id, title`,
    params,
  );
  for (const row of result.rows) {
    albumIdByTitle.set(row.title.toLowerCase(), row.id);
    albumsAdded += 1;
  }
}

/* songs */
const columns = [
  "title", "album_id", "album_title", "movie_name", "singers", "composer", "music_director_id",
  "year", "era", "youtube_id", "duration_sec", "artwork_url", "licence", "download_allowed",
  "audio_url", "plays", "is_trending", "is_latest", "is_independent", "source", "external_id",
  "preview_url", "genre", "language", "mood", "search_text",
];

let inserted = 0;
for (let i = 0; i < records.length; i += 150) {
  const batch = records.slice(i, i + 150);
  const values = [];
  const params = [];
  batch.forEach((song, index) => {
    const base = index * columns.length;
    const placeholders = columns.map((_, col) => `$${base + col + 1}`);
    values.push(`(${placeholders.join(",")})`);
    const mood = tagMoods({ ...song, era: song.era });
    const searchText = [
      song.title,
      song.movie,
      song.composer,
      song.singers,
      song.year,
      song.era,
      song.mood ?? mood,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    params.push(
      song.title,
      albumIdByTitle.get((song.movie || "").toLowerCase()) ?? null,
      song.movie,
      song.movie,
      song.singers,
      song.composer,
      song.composer ? artistIdByName.get(song.composer.toLowerCase()) ?? null : null,
      song.year,
      song.era,
      song.youtubeId,
      song.durationSec,
      song.artworkUrl,
      song.licence,
      song.downloadAllowed,
      song.audioUrl,
      song.plays,
      song.trending,
      song.isLatest,
      song.independent,
      song.source,
      song.externalId,
      song.previewUrl,
      "Tamil",
      "Tamil",
      mood,
      searchText,
    );
  });
  const result = await client.query(
    `INSERT INTO songs (${columns.join(",")}) VALUES ${values.join(",")} ON CONFLICT DO NOTHING`,
    params,
  );
  inserted += result.rowCount ?? 0;
}

/* refresh search text for curated rows too */
await client.query(`
  UPDATE songs SET search_text = lower(concat_ws(' ',
    title, movie_name, composer, singers, year, era, mood, album_title))
  WHERE search_text = '' OR search_text IS NULL
`);

/* make sure the demo accounts are verified */
await client.query("UPDATE users SET email_verified = true WHERE provider = 'google'");
await client.query(
  "UPDATE users SET email_verified = true WHERE email IN ('admin@nandhalistern.com','listener@nandhalistern.com','anitha@example.com','karthik@example.com')",
);

/* demo library for the listener demo account */
const listenerRows = await client.query("SELECT id FROM users WHERE email = 'listener@nandhalistern.com'");
const listenerId = listenerRows.rows[0]?.id ?? null;
if (listenerId) {
  await client.query("DELETE FROM playlists WHERE user_id = $1", [listenerId]);
  for (const seed of [
    { name: "90s Road Trip", era: "90s", description: "Ilaiyaraaja, Rahman and Deva for long drives." },
    { name: "2K Classics", era: "2000s", description: "The Harris and Yuvan era, back to back." },
    { name: "NANDHA AI · Romantic Mix", era: "latest", description: "Built by NANDHA AI from a mood prompt." },
  ]) {
    const playlist = await client.query(
      "INSERT INTO playlists (user_id, name, description, is_public) VALUES ($1,$2,$3,true) RETURNING id",
      [listenerId, seed.name, seed.description],
    );
    const mood = seed.name.includes("Romantic") ? "%romantic%" : null;
    const picks = mood
      ? await client.query("SELECT id FROM songs WHERE mood ILIKE $1 ORDER BY plays DESC LIMIT 12", [mood])
      : await client.query("SELECT id FROM songs WHERE era = $1 ORDER BY plays DESC LIMIT 12", [seed.era]);
    let position = 1;
    for (const row of picks.rows) {
      await client.query(
        "INSERT INTO playlist_songs (playlist_id, song_id, position) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
        [playlist.rows[0].id, row.id, position],
      );
      position += 1;
    }
  }

  const liked = await client.query("SELECT id FROM songs WHERE source = 'curated' ORDER BY plays DESC LIMIT 10");
  for (const row of liked.rows) {
    await client.query("INSERT INTO favourites (user_id, song_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [listenerId, row.id]);
    await client.query("INSERT INTO play_history (user_id, song_id) VALUES ($1,$2)", [listenerId, row.id]);
  }
  const extraHistory = await client.query(
    "SELECT id FROM songs WHERE source = 'curated' AND era = '90s' ORDER BY plays DESC LIMIT 8",
  );
  for (const row of extraHistory.rows) {
    await client.query("INSERT INTO play_history (user_id, song_id) VALUES ($1,$2)", [listenerId, row.id]);
  }
}

await client.query("COMMIT");

const summary = await client.query(`
  SELECT (SELECT count(*) FROM songs) AS songs,
         (SELECT count(*) FROM songs WHERE source='itunes') AS itunes,
         (SELECT count(*) FROM songs WHERE source='curated') AS curated,
         (SELECT count(*) FROM songs WHERE source='studio') AS studio,
         (SELECT count(*) FROM albums) AS albums,
         (SELECT count(*) FROM artists) AS artists,
         (SELECT count(*) FROM songs WHERE preview_url IS NOT NULL) AS previews,
         (SELECT count(*) FROM songs WHERE youtube_id IS NOT NULL) AS youtube
`);
console.log("inserted songs:", inserted, "| new albums:", albumsAdded, "| new artists:", artistsAdded);
console.log("catalogue:", summary.rows[0]);
await client.end();
