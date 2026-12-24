import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  role: text("role").notNull().default("user"),
  provider: text("provider").notNull().default("credentials"),
  avatarUrl: text("avatar_url"),
  emailVerified: boolean("email_verified").notNull().default(false),
  verifyToken: text("verify_token"),
  /** privacy control: opt out of personalised recommendations */
  personalize: boolean("personalize").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    token: text("token").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const passwordResets = pgTable(
  "password_resets",
  {
    token: text("token").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("password_resets_user_idx").on(t.userId)],
);

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

export const artists = pgTable("artists", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  /** music_director | singer | independent */
  kind: text("kind").notNull().default("music_director"),
  bio: text("bio").notNull().default(""),
  imageUrl: text("image_url"),
  /** comma separated era keys: 90s,2000s,2010s,latest */
  eras: text("eras").notNull().default(""),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const albums = pgTable("albums", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  year: integer("year"),
  era: text("era").notNull().default("2000s"),
  language: text("language").notNull().default("Tamil"),
  artworkUrl: text("artwork_url"),
  musicDirectorId: integer("music_director_id").references(() => artists.id, {
    onDelete: "set null",
  }),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const songs = pgTable(
  "songs",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    albumId: integer("album_id").references(() => albums.id, { onDelete: "set null" }),
    albumTitle: text("album_title"),
    movieName: text("movie_name"),
    singers: text("singers"),
    composer: text("composer"),
    musicDirectorId: integer("music_director_id").references(() => artists.id, {
      onDelete: "set null",
    }),
    year: integer("year"),
    /** 90s | 2000s | 2010s | latest */
    era: text("era").notNull().default("2000s"),
    youtubeId: text("youtube_id"),
    durationSec: integer("duration_sec"),
    artworkUrl: text("artwork_url"),
    /**
     * youtube_standard  -> official embed only, no download
     * cc0               -> own / CC0 release, download allowed
     * public_domain     -> public domain recording, download allowed
     * artist_permitted  -> uploaded by the artist with download permission
     */
    licence: text("licence").notNull().default("youtube_standard"),
    downloadAllowed: boolean("download_allowed").notNull().default(false),
    audioUrl: text("audio_url"),
    plays: integer("plays").notNull().default(0),
    isTrending: boolean("is_trending").notNull().default(false),
    isLatest: boolean("is_latest").notNull().default(false),
    isIndependent: boolean("is_independent").notNull().default(false),
    /** curated | itunes | csv | studio */
    source: text("source").notNull().default("curated"),
    /** external catalogue id (e.g. iTunes trackId) for de-duplicated imports */
    externalId: text("external_id"),
    /** licensed 30 second preview (Apple catalogue) when no full stream exists */
    previewUrl: text("preview_url"),
    genre: text("genre").notNull().default("Tamil"),
    language: text("language").notNull().default("Tamil"),
    /** comma separated mood tags: romantic,sad,motivation,... */
    mood: text("mood").notNull().default(""),
    /** lower-cased haystack used by trigram autocomplete + full-text search */
    searchText: text("search_text").notNull().default(""),
    lyrics: text("lyrics"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("songs_era_idx").on(t.era),
    index("songs_album_idx").on(t.albumId),
    index("songs_artist_idx").on(t.musicDirectorId),
    index("songs_year_idx").on(t.year),
    index("songs_source_idx").on(t.source),
    index("songs_external_idx").on(t.externalId),
  ],
);

/* ------------------------------------------------------------------ */
/* Library                                                             */
/* ------------------------------------------------------------------ */

export const playlists = pgTable(
  "playlists",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("playlists_user_idx").on(t.userId)],
);

export const playlistSongs = pgTable(
  "playlist_songs",
  {
    id: serial("id").primaryKey(),
    playlistId: integer("playlist_id")
      .notNull()
      .references(() => playlists.id, { onDelete: "cascade" }),
    songId: integer("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("playlist_songs_unique").on(t.playlistId, t.songId)],
);

export const favourites = pgTable(
  "favourites",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    songId: integer("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.songId] })],
);

export const playHistory = pgTable(
  "play_history",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    songId: integer("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    playedAt: timestamp("played_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("play_history_user_idx").on(t.userId, t.playedAt)],
);

export type User = typeof users.$inferSelect;
export type Artist = typeof artists.$inferSelect;
export type Album = typeof albums.$inferSelect;
export type Song = typeof songs.$inferSelect;
export type Playlist = typeof playlists.$inferSelect;
