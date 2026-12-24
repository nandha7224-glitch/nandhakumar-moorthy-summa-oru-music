# NANDHA LISTERN

**Feel Every Beat. Relive Every Era.**

An AI-powered Tamil music streaming platform: **7,574 real Tamil songs**, 3,018 movie albums, 232 artists,
28 live collections, instant search, NANDHA AI recommendations, artist discographies, playlists and a
high-quality player with honest source labels.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![React](https://img.shields.io/badge/React-19-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6) ![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-green) ![Framer Motion](https://img.shields.io/badge/Framer%20Motion-12-e91e8c)

---

## 1. What is inside

| Area | Details |
| --- | --- |
| **Futuristic UI** | Premium black + dark violet theme, neon blue/violet/cyan gradients, animated canvas particle field, glassmorphism panels, glowing music cards, 3D rotating album artwork with a vinyl disc, animated waveforms + live spectrum visualiser, Framer Motion page transitions, skeleton loading screens, mobile-first responsive layout |
| **Catalogue** | 7,574 songs · 3,018 movie albums · 232 artists · 4 eras (`90s`, `2000s`, `2010s`, `latest`) · every row carries song, movie, album, singers, composer, year, era, genre, language, mood tags and a playback source |
| **Real metadata** | Imported from the Apple iTunes Search API (`primaryGenreName = "Tamil"`) — real track names, films, release years, artwork and licensed 30-second previews. No invented rows. |
| **Search engine** | PostgreSQL `pg_trgm` + full-text search with indexed autocomplete: prefix matches first, then trigram/full-text relevance, then popularity. "Munbe" → Munbe Vaa, "Vaseegara" → Vaseegara, "Anbil Avan" → Anbil Avan. Handles partial/full song names, movies, singers, composers, albums; includes "did you mean" suggestions and browser-local search history |
| **Artist pages** | Photo/monogram, biography, catalogue-scope disclosure, popular tracks, latest releases, movie-wise song groups, complete available albums, collaborations, similar artists, **Play all** + **Shuffle all** |
| **Collections** | 28 collections across eras, moods (romantic, melody, sad, love failure, mass BGM, motivation, friendship, devotional, dance/kuthu, folk, focus/study), composers (Ilaiyaraaja, A.R. Rahman, Harris Jayaraj, Yuvan Shankar Raja, Anirudh, G.V. Prakash, Deva, Vidyasagar, Santhosh Narayanan) and charts |
| **NANDHA AI** | Natural-language music assistant: mood / era / artist / seed-song detection, DB search, playable queue, "save as playlist", follow-up prompts, privacy-aware personalisation. Uses an LLM when a key exists, otherwise a deterministic rules engine |
| **Player** | Fixed mini player + full-screen player, play/pause, next/prev, seek, elapsed/duration, volume, shuffle, repeat (off/all/one), queue management, playback speed (0.5×–2×), equaliser presets (Web Audio, hosted/preview audio), live spectrum visualiser, lyric panel, honest quality labels, "play the full song" upgrade for preview-only tracks |
| **Auth** | Welcome, sign-up, sign-in, email verification, forgot password, single-use reset link, secure httpOnly sessions (30 days), profile page, logout, optional Google OAuth |
| **Library** | Unlimited playlists, likes, recently played, shareable playlist links, CSV-friendly admin |
| **Downloads** | Only for CC0 / public-domain / artist-permitted tracks — enforced server-side in `/api/download/[id]` |
| **Admin Studio** | Songs, movie albums, artists, users (with verify state), popular-song chart, catalogue stats, bulk CSV import with validation, source documentation |
| **Scale** | Indexed Postgres schema (era, year, album, artist, source, external id + trigram/tsvector GIN indexes), paginated queries, designed to grow to 50,000+ rows |
| **Performance** | Lazy-loaded artwork, per-route Suspense skeletons, pooled DB connection, triggered play-count updates, keyboard shortcuts |

### Playback sources (honest labels)

| Source | Full / preview | Download | Label in UI |
| --- | --- | --- | --- |
| Official YouTube IFrame Player | full song | ✗ | "Full song · YouTube" |
| Hosted licensed/CC0 file | full song | only when licence allows | "Lossless file" / "Licensed file" |
| Apple iTunes catalogue preview | 30 s | ✗ | "30s preview" |

Nothing is ripped, extracted or re-hosted. Low-quality or 30-second audio is never labelled HD or lossless.

---

## 2. Tech stack

- **Frontend:** React 19 + TypeScript + Tailwind CSS v4 + Framer Motion (Next.js App Router)
- **Backend:** Next.js Route Handlers + Server Actions running on Node.js (the Express responsibilities — auth,
  catalogue API, search, AI, playlists, plays, downloads, CSV import — live in `src/app/api` and the server actions,
  so the whole app deploys as one process)
- **Database:** PostgreSQL + Drizzle ORM (Supabase, Neon, Railway or local Postgres)
- **Auth:** first-party email + password (salted `scrypt`, httpOnly sessions), email verification tokens, optional
  Google OAuth. Runs on the same Postgres instance — no extra vendor needed on Supabase's free tier
- **AI:** OpenAI / Groq / OpenRouter compatible Chat Completions when a key is present; deterministic rules engine
  fallback so the assistant always works
- **Music:** YouTube IFrame Player API, Apple iTunes catalogue previews, hosted CC0 files

---

## 3. Quick start

```bash
npm install

cp .env.example .env
#  → set DATABASE_URL

npx drizzle-kit push --config=drizzle.config.json

# load the real Tamil catalogue (7,574 songs, 3,018 albums, demo users + demo library)
node --env-file=.env scripts/seed-catalog.mjs

npm run dev      # http://localhost:3000
```

The seeder rebuilds the song catalogue from `scripts/itunes-catalog.json` + `scripts/resolved.json`, keeps user
accounts, and recreates the demo playlists/favourites/history for the listener account.

Production:

```bash
npm run build && npm run start
```

### Demo accounts

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| Admin | `admin@nandhalistern.com` | `admin123` | Admin Studio access |
| Listener | `listener@nandhalistern.com` | `listener123` | Verified, with 3 demo playlists, likes and history |
| Listener | `anitha@example.com` | `anitha123` | Verified |
| Listener | `karthik@example.com` | `karthik123` | Verified |

New sign-ups start **unverified**: browsing, search and playback work immediately, while playlists, likes and
saving AI results unlock after verification (the verify page shows the link because no SMTP provider is configured;
add one to email it).

---

## 4. Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no | Enables "Continue with Google" |
| `NEXT_PUBLIC_APP_URL` | no | Public base URL for the OAuth redirect URI |
| `OPENAI_API_KEY` (or `GROQ_API_KEY`, `OPENROUTER_API_KEY`) | no | Lets NANDHA AI interpret requests with an LLM instead of the built-in rules engine |
| `OPENAI_MODEL`, `GROQ_MODEL`, `OPENROUTER_MODEL` | no | Override the model name |

Google OAuth redirect URI: `{NEXT_PUBLIC_APP_URL}/api/auth/google/callback`

---

## 5. Testing instructions

Manual checklist (everything below was verified on this build):

1. **Instant search** — type `Munbe`, `Vaseegara`, `Anbil Avan` in the header search: matching songs appear from the
   first 2–3 characters; press Enter for the full results page. Type `munbee vaa` to see the "Did you mean" chips.
2. **AI assistant** — open `/ai` and send "Play romantic Tamil songs", "Find 90s Ilaiyaraaja melodies",
   "Suggest songs for studying", "Find songs similar to Munbe Vaa", "Show Harris Jayaraj songs". Each returns a
   playable queue; "Save as playlist" works for verified accounts.
3. **Playback** — play a curated song (full song via the YouTube player), a catalogue song (licensed 30s preview)
   and a studio original ("Kurinji Kaatru" — hosted lossless file). Check volume, seek, next/prev, shuffle, repeat,
   speed, equaliser presets (audio sources), the visualiser and the queue panel.
4. **Collections** — `/collections` shows live song counts; open any collection for playable lists.
5. **Artist page** — `/artist/a-r-rahman` (or any artist) shows discography scope, popular, latest, movie-wise,
   albums, collaborations, similar artists, Play all and Shuffle all.
6. **Auth** — sign up (lands on `/verify-email`), verify with the on-screen link, sign in, reset password, log out.
7. **Library** — create a playlist, add songs with the “+” button, like songs, open `/library`, share the playlist
   link, delete the playlist.
8. **Downloads** — the download button appears only on licensed-downloadable tracks (studio originals); hitting
   `/api/download/<id>` for any other track returns HTTP 403 with the licence reason.
9. **Admin** — sign in as the admin, edit a song/album/artist, import the sample CSV from the *CSV import* tab,
   promote a user, delete a test row, review the popular-song chart.
10. **API health** — `GET /api/health` returns `{"ok":true}`.

Useful API probes:

```bash
curl "http://localhost:3000/api/search?q=munbe&limit=5&suggest=1"
curl -X POST http://localhost:3000/api/ai -H 'Content-Type: application/json' \
     -d '{"message":"play 90s ilaiyaraaja melodies"}'
curl "http://localhost:3000/api/health"
```

---

## 6. Data pipeline

| Script | Purpose |
| --- | --- |
| `scripts/import-itunes.mjs` | Imports real Tamil metadata from the iTunes Search API (141 queries → 7,524 tracks with previews) |
| `scripts/itunes-catalog.json` | Cached import result (track, artist, film/album, year, duration, artwork, preview URL) |
| `scripts/catalog.json` + `scripts/resolve-youtube.mjs` | Curated editorial list resolved to official YouTube video ids |
| `scripts/resolved.json` | Curated songs used for full-length playback |
| `scripts/make-audio.mjs` | Synthesises the two CC0 studio originals in `public/audio` |
| `scripts/seed-catalog.mjs` | Rebuilds songs/albums/artists from the files above, tags moods, indexes search text, recreates demo library |
| `scripts/fetch-durations.mjs` | Optional: refresh exact YouTube durations |

Mood tagging is a transparent editorial rule set over title/movie/composer keywords (`src/lib/mood.ts`, mirrored in the
seeder) — it powers mood collections and is not presented as a record-label genre.

---

## 7. Deployment (free tiers)

**Database — Supabase (or Neon/Railway)**

1. Create a project → *Project settings → Database* → copy the connection string.
2. Locally: `DATABASE_URL=<supabase url> npx drizzle-kit push --config=drizzle.config.json`
3. `DATABASE_URL=<supabase url> node --env-file=.env scripts/seed-catalog.mjs`

**App — Vercel**

1. Import the repository, add `DATABASE_URL` (plus optional AI / Google / `NEXT_PUBLIC_APP_URL` variables).
2. Framework preset: Next.js. Build command `npm run build`.
3. Deploy — the app is live with health check at `/api/health`.

---

## 8. Project structure

```
src/
├─ app/
│  ├─ (auth)/            welcome, login, signup, verify-email, forgot-password, reset-password
│  ├─ (app)/             layout (providers + shell), template (page transitions), loading (skeletons)
│  │                     home, search, collections, collection/[slug], ai, artists, artist/[slug],
│  │                     albums, album/[id], category/[slug], library, playlist/[id], profile, admin
│  ├─ api/               health, search, ai, resolve, lyrics/[id], likes, plays, playlists,
│  │                     playlists/[id], playlists/[id]/songs, download/[id], auth/google(+callback), auth/signout
│  ├─ actions.ts         sign up / sign in / sign out / verify email / reset password / privacy preference
│  ├─ layout.tsx, globals.css, not-found.tsx
├─ components/
│  ├─ Futuristic.tsx     particle field, waveform, live visualiser, rotating art, glow cards, skeletons
│  ├─ player/            PlayerProvider (queue, YouTube + HTML audio engines, speed, EQ, analyser, resolver)
│  │                     PlayerUI (mini player, full-screen player, lyrics, quality labels)
│  ├─ Shell.tsx          sidebar, mobile nav, instant search with history + did-you-mean, user menu
│  ├─ music.tsx          artwork, song cards/rows, album & artist cards, play all / shuffle all, download gating
│  ├─ AiAssistant.tsx    NANDHA AI chat UI
│  ├─ AdminDashboard.tsx admin CRUD, CSV import, charts
│  ├─ LibraryProvider.tsx likes + playlists shared state
│  ├─ AuthForms.tsx, PlaylistTools.tsx, VerifyEmailForm.tsx
├─ db/                   Drizzle schema + pooled client
└─ lib/                  ai.ts, collections.ts, mood.ts, queries.ts, licence.ts, auth.ts, format.ts, types.ts
```

---

## 9. Database schema (Drizzle, `src/db/schema.ts`)

- `users` — email, name, scrypt password hash, role, provider, avatar, `email_verified`, `verify_token`,
  `personalize` (privacy control)
- `sessions`, `password_resets`
- `artists` — slug, name, kind (`music_director` / `singer` / `independent`), bio, image, eras, featured
- `albums` — slug, title (film), year, era, artwork, music director, description
- `songs` — title, album/movie, singers, composer, music director, year, era, youtube id, duration, artwork,
  licence, download allowed, audio url, plays, trending/latest/independent flags, `source`, `external_id`,
  `preview_url`, genre, language, `mood`, `search_text`, `lyrics`
- `playlists`, `playlist_songs`, `favourites`, `play_history`

Search indexes (created with the schema):

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX songs_search_trgm ON songs USING gin (search_text gin_trgm_ops);
CREATE INDEX songs_title_trgm  ON songs USING gin (lower(title) gin_trgm_ops);
CREATE INDEX songs_fts_idx     ON songs USING gin (to_tsvector('simple', coalesce(search_text,'')));
```

---

## 10. Keyboard shortcuts & accessibility

- `Space` play/pause · `Shift + →` next · `Shift + ←` previous
- All icon buttons carry `aria-label`s, range inputs are real `<input type="range">` controls, and focus styles stay
  visible on dialogs and menus
- Particle animation respects `prefers-reduced-motion`

---

## 11. Known limits (stated honestly)

- **Full-song coverage** — 186 tracks have a full-length authorised source today (curated YouTube catalogue + studio
  originals). The remaining ~7,400 catalogue entries play their licensed 30-second preview; the full-screen player
  offers a "Play the full song" button that asks the server to find and cache the official YouTube video on demand
  (it fails gracefully back to the preview when YouTube cannot be reached).
- **Durations** for YouTube tracks are estimates, corrected live by the player from YouTube metadata.
- **Artist scope** — artist pages state the number of songs indexed in this catalogue rather than claiming a complete
  discography.
- **Email delivery** — verification and reset links are shown in the UI (no SMTP provider configured). Add an email
  provider to deliver them to inboxes.
- **Equaliser + live spectrum** apply to hosted/preview files; the YouTube IFrame player does not expose an audio
  graph to the page, and the UI says so.
