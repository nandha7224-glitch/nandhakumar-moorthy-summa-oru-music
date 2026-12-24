"use client";

import { useActionState, useMemo, useState } from "react";
import {
  BarChart3,
  Disc3,
  Music2,
  Pencil,
  Play,
  Plus,
  Save,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

import { importCsvAction, type ImportState } from "@/app/(app)/admin/actions";
import {
  deleteAlbumAction,
  deleteArtistAction,
  deleteSongAction,
  deleteUserAction,
  saveAlbumAction,
  saveArtistAction,
  saveSongAction,
  updateUserRoleAction,
} from "@/app/(app)/admin/actions";
import { ConfirmDeleteButton } from "@/components/music";
import { usePlayer } from "@/components/player/PlayerProvider";
import { ERA_META, formatPlays, formatTime } from "@/lib/format";
import { LICENCES } from "@/lib/licence";
import type { AlbumDTO, ArtistDTO, SongDTO } from "@/lib/types";

const CSV_SAMPLE = `title,movie,year,era,composer,singers,youtubeId,previewUrl,audioUrl,artworkUrl,licence,durationSec,downloadAllowed,mood
Munbe Vaa,Sillunu Oru Kaadhal,2006,2000s,A.R. Rahman,Shreya Ghoshal,NELYtiF5lVY,,,https://i.ytimg.com/vi/NELYtiF5lVY/hqdefault.jpg,youtube_standard,312,false,romantic
Kurinji Kaatru (Live),Nandha Listern Originals,2026,latest,Nandha Listern Studio,Nandha Listern Studio,,,/audio/kurinji-kaatru.wav,,cc0,18,true,melody`;

function CsvImportPanel() {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(importCsvAction, null);
  const [csv, setCsv] = useState(CSV_SAMPLE);

  return (
    <form action={formAction} className="glass mb-6 rounded-3xl p-5 sm:p-6">
      <h3 className="text-lg font-bold">Bulk CSV import</h3>
      <p className="mt-1.5 max-w-3xl text-sm text-white/55">
        Paste song metadata as CSV (or choose a .csv file). Required column: <code>title</code>. Optional: movie, year,
        era, composer, singers, youtubeId, previewUrl, audioUrl, artworkUrl, licence, durationSec, downloadAllowed, mood,
        genre. Albums and artists are created automatically, invalid rows are reported and skipped.
      </p>
      <label className="mt-4 block">
        <span className={labelClass}>CSV file (optional)</span>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (file) setCsv(await file.text());
          }}
          className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-violet-500/30 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
        />
      </label>
      <label className="mt-3 block">
        <span className={labelClass}>CSV rows</span>
        <textarea
          name="csv"
          value={csv}
          onChange={(event) => setCsv(event.target.value)}
          rows={6}
          spellCheck={false}
          className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 font-mono text-xs text-white/85 outline-none focus:border-violet-400/60"
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
        >
          <Save className="h-4 w-4" /> {pending ? "Importing…" : "Import songs"}
        </button>
        <button
          type="button"
          onClick={() => setCsv(CSV_SAMPLE)}
          className="rounded-xl border border-white/12 px-4 py-2 text-xs font-bold text-white/70 transition hover:text-white"
        >
          Load sample CSV
        </button>
      </div>
      {state?.message && (
        <p className={`mt-3 text-sm ${state.ok ? "text-emerald-300" : "text-red-300"}`}>{state.message}</p>
      )}
      {state?.errors && state.errors.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs text-amber-200">
          {state.errors.map((error) => (
            <li key={error}>• {error}</li>
          ))}
        </ul>
      )}
    </form>
  );
}

type AdminUser = {
  id: number;
  email: string;
  name: string;
  role: string;
  provider: string;
  emailVerified: boolean;
  createdAt: string;
};

type Stats = {
  songCount: number;
  artistCount: number;
  albumCount: number;
  userCount: number;
  playlistCount: number;
  totalPlays: number;
  playable: number;
};

type Props = {
  stats: Stats;
  songs: SongDTO[];
  albums: AlbumDTO[];
  artists: ArtistDTO[];
  users: AdminUser[];
  topSongs: SongDTO[];
  currentUserId: number;
};

const ERA_OPTIONS = [
  { value: "90s", label: "90s (1990–1999)" },
  { value: "2000s", label: "2000s (2000–2009)" },
  { value: "2010s", label: "2010s (2010–2020)" },
  { value: "latest", label: "Latest Tamil Music" },
];

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm outline-none transition placeholder:text-white/25 focus:border-purple-400/60";
const labelClass = "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-white/45";

function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="glass animate-fade-up mb-6 rounded-3xl p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-lg font-bold">{title}</h3>
        <button type="button" onClick={onClose} aria-label="Close editor" className="text-white/50 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </div>
  );
}

/* ------------------------------ song form ----------------------------- */

function SongForm({
  song,
  albums,
  artists,
  onDone,
}: {
  song: SongDTO | null;
  albums: AlbumDTO[];
  artists: ArtistDTO[];
  onDone: () => void;
}) {
  return (
    <form
      action={saveSongAction}
      onSubmit={() => window.setTimeout(onDone, 400)}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {song && <input type="hidden" name="id" value={song.id} />}
      <label className="sm:col-span-2">
        <span className={labelClass}>Song title *</span>
        <input name="title" required defaultValue={song?.title ?? ""} className={inputClass} placeholder="Kaathalae Kaathalae" />
      </label>
      <label>
        <span className={labelClass}>Movie name</span>
        <input name="movieName" defaultValue={song?.movieName ?? ""} className={inputClass} placeholder="96" />
      </label>
      <label>
        <span className={labelClass}>Album (movie album)</span>
        <select name="albumId" defaultValue={song?.albumId ?? ""} className={inputClass}>
          <option value="">— create/find from movie name —</option>
          {albums.map((album) => (
            <option key={album.id} value={album.id}>
              {album.title} {album.year ? `(${album.year})` : ""}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={labelClass}>Music director (profile)</span>
        <select name="musicDirectorId" defaultValue={song?.musicDirectorId ?? ""} className={inputClass}>
          <option value="">— none —</option>
          {artists.map((artist) => (
            <option key={artist.id} value={artist.id}>
              {artist.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={labelClass}>Composer name (display)</span>
        <input name="composer" defaultValue={song?.composer ?? ""} className={inputClass} placeholder="A.R. Rahman" />
      </label>
      <label>
        <span className={labelClass}>Singer(s)</span>
        <input name="singers" defaultValue={song?.singers ?? ""} className={inputClass} placeholder="Sid Sriram, Chinmayi" />
      </label>
      <label>
        <span className={labelClass}>Year</span>
        <input name="year" type="number" defaultValue={song?.year ?? ""} className={inputClass} placeholder="2024" />
      </label>
      <label>
        <span className={labelClass}>Category / era</span>
        <select name="era" defaultValue={song?.era ?? "latest"} className={inputClass}>
          {ERA_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={labelClass}>YouTube video id</span>
        <input name="youtubeId" defaultValue={song?.youtubeId ?? ""} className={inputClass} placeholder="dQw4w9WgXcQ" />
      </label>
      <label>
        <span className={labelClass}>Duration (seconds)</span>
        <input name="durationSec" type="number" defaultValue={song?.durationSec ?? ""} className={inputClass} placeholder="245" />
      </label>
      <label className="sm:col-span-2">
        <span className={labelClass}>Album artwork URL</span>
        <input name="artworkUrl" defaultValue={song?.artworkUrl ?? ""} className={inputClass} placeholder="https://… (auto-filled from YouTube thumbnail)" />
      </label>
      <label>
        <span className={labelClass}>Licence</span>
        <select name="licence" defaultValue={song?.licence ?? "youtube_standard"} className={inputClass}>
          {Object.entries(LICENCES).map(([value, info]) => (
            <option key={value} value={value}>
              {info.label}
            </option>
          ))}
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className={labelClass}>Licensed audio file / URL (only for permitted downloads)</span>
        <input name="audioUrl" defaultValue={song?.audioUrl ?? ""} className={inputClass} placeholder="/audio/kurinji-kaatru.wav or https://…" />
      </label>
      <div className="flex flex-wrap items-center gap-5 sm:col-span-2 lg:col-span-3">
        <label className="inline-flex items-center gap-2 text-sm text-white/70">
          <input type="checkbox" name="downloadAllowed" defaultChecked={song?.downloadAllowed ?? false} className="h-4 w-4 accent-purple-500" />
          Download allowed by licence
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-white/70">
          <input type="checkbox" name="isTrending" defaultChecked={song?.isTrending ?? false} className="h-4 w-4 accent-purple-500" />
          Trending
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-white/70">
          <input type="checkbox" name="isLatest" defaultChecked={song?.isLatest ?? false} className="h-4 w-4 accent-purple-500" />
          Latest
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-white/70">
          <input type="checkbox" name="isIndependent" defaultChecked={song?.isIndependent ?? false} className="h-4 w-4 accent-purple-500" />
          Independent release
        </label>
      </div>
      <div className="sm:col-span-2 lg:col-span-3">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
        >
          <Save className="h-4 w-4" /> {song ? "Save changes" : "Add song"}
        </button>
      </div>
    </form>
  );
}

/* ----------------------------- album form ----------------------------- */

function AlbumForm({
  album,
  artists,
  onDone,
}: {
  album: AlbumDTO | null;
  artists: ArtistDTO[];
  onDone: () => void;
}) {
  return (
    <form
      action={saveAlbumAction}
      onSubmit={() => window.setTimeout(onDone, 400)}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {album && <input type="hidden" name="id" value={album.id} />}
      <label>
        <span className={labelClass}>Album / movie title *</span>
        <input name="title" required defaultValue={album?.title ?? ""} className={inputClass} />
      </label>
      <label>
        <span className={labelClass}>Year</span>
        <input name="year" type="number" defaultValue={album?.year ?? ""} className={inputClass} />
      </label>
      <label>
        <span className={labelClass}>Category / era</span>
        <select name="era" defaultValue={album?.era ?? "latest"} className={inputClass}>
          {ERA_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={labelClass}>Music director</span>
        <select name="musicDirectorId" defaultValue={album?.musicDirectorId ?? ""} className={inputClass}>
          <option value="">— none —</option>
          {artists.map((artist) => (
            <option key={artist.id} value={artist.id}>
              {artist.name}
            </option>
          ))}
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className={labelClass}>Artwork URL</span>
        <input name="artworkUrl" defaultValue={album?.artworkUrl ?? ""} className={inputClass} />
      </label>
      <label className="sm:col-span-2 lg:col-span-3">
        <span className={labelClass}>Description</span>
        <textarea name="description" defaultValue={album?.description ?? ""} rows={2} className={inputClass} />
      </label>
      <div className="sm:col-span-2 lg:col-span-3">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
        >
          <Save className="h-4 w-4" /> {album ? "Save album" : "Add album"}
        </button>
      </div>
    </form>
  );
}

/* ---------------------------- artist form ----------------------------- */

function ArtistForm({ artist, onDone }: { artist: ArtistDTO | null; onDone: () => void }) {
  return (
    <form
      action={saveArtistAction}
      onSubmit={() => window.setTimeout(onDone, 400)}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {artist && <input type="hidden" name="id" value={artist.id} />}
      <label>
        <span className={labelClass}>Artist name *</span>
        <input name="name" required defaultValue={artist?.name ?? ""} className={inputClass} />
      </label>
      <label>
        <span className={labelClass}>Type</span>
        <select name="kind" defaultValue={artist?.kind ?? "music_director"} className={inputClass}>
          <option value="music_director">Music director</option>
          <option value="singer">Playback singer</option>
          <option value="independent">Independent artist</option>
        </select>
      </label>
      <label>
        <span className={labelClass}>Eras (comma separated: 90s, 2000s, 2010s, latest)</span>
        <input name="eras" defaultValue={artist?.eras.join(", ") ?? ""} className={inputClass} placeholder="90s, 2000s" />
      </label>
      <label className="sm:col-span-2">
        <span className={labelClass}>Artist photo URL</span>
        <input name="imageUrl" defaultValue={artist?.imageUrl ?? ""} className={inputClass} placeholder="https://…" />
      </label>
      <label className="sm:col-span-2 lg:col-span-3">
        <span className={labelClass}>Biography</span>
        <textarea name="bio" defaultValue={artist?.bio ?? ""} rows={3} className={inputClass} />
      </label>
      <label className="inline-flex items-center gap-2 text-sm text-white/70 sm:col-span-2 lg:col-span-3">
        <input type="checkbox" name="isFeatured" defaultChecked={artist?.isFeatured ?? false} className="h-4 w-4 accent-purple-500" />
        Show on the home page
      </label>
      <div className="sm:col-span-2 lg:col-span-3">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
        >
          <Save className="h-4 w-4" /> {artist ? "Save artist" : "Add artist"}
        </button>
      </div>
    </form>
  );
}

/* ----------------------------- dashboard ------------------------------ */

export function AdminDashboard({ stats, songs, albums, artists, users, topSongs, currentUserId }: Props) {
  const [tab, setTab] = useState<"songs" | "albums" | "artists" | "users" | "charts" | "import">("songs");
  const [songEditor, setSongEditor] = useState<SongDTO | "new" | null>(null);
  const [albumEditor, setAlbumEditor] = useState<AlbumDTO | "new" | null>(null);
  const [artistEditor, setArtistEditor] = useState<ArtistDTO | "new" | null>(null);
  const [filter, setFilter] = useState("");
  const { playSong } = usePlayer();

  const filteredSongs = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return songs;
    return songs.filter((song) =>
      [song.title, song.movieName, song.composer, song.singers ?? "", String(song.year ?? "")]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [filter, songs]);

  const tabs = [
    { key: "songs" as const, label: "Songs", icon: Music2 },
    { key: "albums" as const, label: "Movie albums", icon: Disc3 },
    { key: "artists" as const, label: "Artists", icon: Users },
    { key: "users" as const, label: "Users", icon: Users },
    { key: "charts" as const, label: "Popular songs", icon: BarChart3 },
    { key: "import" as const, label: "CSV import", icon: Plus },
  ];

  const statCards = [
    { label: "Songs", value: stats.songCount.toLocaleString("en-IN") },
    { label: "Playable now", value: stats.playable.toLocaleString("en-IN") },
    { label: "Movie albums", value: stats.albumCount.toLocaleString("en-IN") },
    { label: "Artists", value: stats.artistCount.toLocaleString("en-IN") },
    { label: "Listeners", value: stats.userCount.toLocaleString("en-IN") },
    { label: "Total plays", value: formatPlays(stats.totalPlays) },
  ];

  return (
    <div className="space-y-8">
      <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-purple-900/40 via-[#0a0a14] to-blue-900/20 p-6 sm:p-9">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-purple-200/80">Admin Studio</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Catalogue control room</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/60 sm:text-base">
          Add songs, movie names, artist profiles, album artwork and authorised audio files. Organise the 90s and 2K
          categories, edit or delete any entry, manage listeners and watch what is popular.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {statCards.map((card) => (
            <div key={card.label} className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <p className="text-xl font-black sm:text-2xl">{card.value}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/40">{card.label}</p>
            </div>
          ))}
        </div>
      </header>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition ${
              tab === item.key
                ? "border-purple-400/60 bg-purple-500/20 text-white"
                : "border-white/10 bg-white/[0.04] text-white/60 hover:text-white"
            }`}
          >
            <item.icon className="h-4 w-4" /> {item.label}
          </button>
        ))}
      </div>

      {/* ------------------------------- songs --------------------------- */}
      {tab === "songs" && (
        <section>
          {songEditor && (
            <Panel title={songEditor === "new" ? "Add a new song" : `Edit “${songEditor.title}”`} onClose={() => setSongEditor(null)}>
              <SongForm
                key={songEditor === "new" ? "new" : songEditor.id}
                song={songEditor === "new" ? null : songEditor}
                albums={albums}
                artists={artists}
                onDone={() => setSongEditor(null)}
              />
            </Panel>
          )}
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setSongEditor("new")}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" /> Add song
            </button>
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filter by song, movie, composer…"
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm outline-none placeholder:text-white/30 focus:border-purple-400/60"
            />
            <span className="text-xs text-white/40">{filteredSongs.length} songs</span>
          </div>

          <div className="space-y-2">
            {filteredSongs.map((song) => (
              <div
                key={song.id}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3"
              >
                {song.artworkUrl ? (
                  <img src={song.artworkUrl} alt="" className="h-12 w-12 rounded-lg object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="grid h-12 w-12 place-items-center rounded-lg bg-white/5">
                    <Music2 className="h-5 w-5 text-white/40" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{song.title}</p>
                  <p className="truncate text-xs text-white/45">
                    {[song.movieName, song.composer, song.year, ERA_META[song.era]?.short ?? song.era]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="truncate text-[11px] text-white/30">
                    {song.youtubeId ? `YT ${song.youtubeId}` : song.audioUrl ? `File ${song.audioUrl}` : "No source"} ·{" "}
                    {formatTime(song.durationSec)} · {formatPlays(song.plays)} plays · {LICENCES[song.licence]?.label ?? song.licence}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playSong(song, songs)}
                    aria-label={`Play ${song.title}`}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:text-white"
                  >
                    <Play className="h-4 w-4 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSongEditor(song)}
                    aria-label={`Edit ${song.title}`}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <ConfirmDeleteButton onConfirm={() => deleteSongAction(song.id)} className="h-9" />
                </div>
              </div>
            ))}
            {filteredSongs.length === 0 && (
              <p className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-white/45">
                No songs match that filter.
              </p>
            )}
          </div>
        </section>
      )}

      {/* ------------------------------ albums --------------------------- */}
      {tab === "albums" && (
        <section>
          {albumEditor && (
            <Panel title={albumEditor === "new" ? "Add a movie album" : `Edit “${albumEditor.title}”`} onClose={() => setAlbumEditor(null)}>
              <AlbumForm
                key={albumEditor === "new" ? "new" : albumEditor.id}
                album={albumEditor === "new" ? null : albumEditor}
                artists={artists}
                onDone={() => setAlbumEditor(null)}
              />
            </Panel>
          )}
          <div className="mb-4">
            <button
              type="button"
              onClick={() => setAlbumEditor("new")}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" /> Add movie album
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((album) => (
              <div key={album.id} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                {album.artworkUrl ? (
                  <img src={album.artworkUrl} alt="" className="h-14 w-14 rounded-lg object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="grid h-14 w-14 place-items-center rounded-lg bg-white/5">
                    <Disc3 className="h-5 w-5 text-white/40" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{album.title}</p>
                  <p className="truncate text-xs text-white/45">
                    {[album.musicDirectorName, album.year, ERA_META[album.era]?.short ?? album.era].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAlbumEditor(album)}
                  aria-label={`Edit ${album.title}`}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <ConfirmDeleteButton onConfirm={() => deleteAlbumAction(album.id)} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------ artists -------------------------- */}
      {tab === "artists" && (
        <section>
          {artistEditor && (
            <Panel title={artistEditor === "new" ? "Add an artist profile" : `Edit “${artistEditor.name}”`} onClose={() => setArtistEditor(null)}>
              <ArtistForm
                key={artistEditor === "new" ? "new" : artistEditor.id}
                artist={artistEditor === "new" ? null : artistEditor}
                onDone={() => setArtistEditor(null)}
              />
            </Panel>
          )}
          <div className="mb-4">
            <button
              type="button"
              onClick={() => setArtistEditor("new")}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" /> Add artist profile
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {artists.map((artist) => (
              <div key={artist.id} className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{artist.name}</p>
                  <p className="text-xs text-white/45">
                    {artist.kind.replace(/_/g, " ")}
                    {artist.eras.length ? ` · ${artist.eras.join(", ")}` : ""}
                    {artist.isFeatured ? " · featured" : ""}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-white/35">{artist.bio}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setArtistEditor(artist)}
                  aria-label={`Edit ${artist.name}`}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <ConfirmDeleteButton onConfirm={() => deleteArtistAction(artist.id)} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------- users --------------------------- */}
      {tab === "users" && (
        <section className="space-y-2">
          {users.map((account) => (
            <div
              key={account.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">
                  {account.name}
                  {account.id === currentUserId ? " (you)" : ""}
                </p>
                <p className="truncate text-xs text-white/45">
                  {account.email} · {account.provider === "google" ? "Google" : "Email"} ·{" "}
                  {account.emailVerified ? "verified" : "unverified"} · joined{" "}
                  {new Date(account.createdAt).toLocaleDateString("en-IN")}
                </p>
              </div>
              <form action={updateUserRoleAction} className="flex shrink-0 items-center gap-2">
                <input type="hidden" name="id" value={account.id} />
                <select
                  name="role"
                  defaultValue={account.role}
                  className="rounded-lg border border-white/10 bg-white/[0.06] px-2 py-1.5 text-xs"
                >
                  <option value="user">Listener</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  type="submit"
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-white/75 transition hover:border-purple-400/50 hover:text-white"
                >
                  Save
                </button>
              </form>
              {account.id !== currentUserId && (
                <ConfirmDeleteButton onConfirm={() => deleteUserAction(account.id)} />
              )}
            </div>
          ))}
        </section>
      )}

      {tab === "import" && (
        <section>
          <CsvImportPanel />
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-white/55">
            <p className="font-bold text-white/75">How the catalogue is sourced</p>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed">
              <li>• <strong className="text-white/75">iTunes catalogue import</strong> — 7,479 real Tamil tracks with licensed 30-second previews and artwork (<code>scripts/import-itunes.mjs</code>).</li>
              <li>• <strong className="text-white/75">Curated YouTube catalogue</strong> — full songs played through the official YouTube IFrame player.</li>
              <li>• <strong className="text-white/75">Studio originals</strong> — CC0 WAV releases that can be downloaded.</li>
              <li>• <strong className="text-white/75">CSV import</strong> — bulk metadata rows, validated before insert.</li>
            </ul>
          </div>
        </section>
      )}

      {/* ------------------------------- charts -------------------------- */}
      {tab === "charts" && (
        <section className="space-y-2">
          {topSongs.map((song, index) => {
            const max = topSongs[0]?.plays || 1;
            return (
              <div key={song.id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center text-sm font-black text-white/40">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{song.title}</p>
                    <p className="truncate text-xs text-white/45">
                      {[song.movieName, song.composer, song.year].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-200">
                    <TrendingUp className="h-3.5 w-3.5" /> {formatPlays(song.plays)}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400"
                    style={{ width: `${Math.max(4, (song.plays / max) * 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
