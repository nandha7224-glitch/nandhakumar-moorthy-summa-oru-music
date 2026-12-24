import "server-only";

import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { artists, songs } from "@/db/schema";
import { listSongs, searchSongs, getSimilarSongs, getSongById, getTrending } from "@/lib/queries";
import type { SongDTO } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Intent model                                                        */
/* ------------------------------------------------------------------ */

export type AiIntent = {
  mood?: string;
  era?: string;
  composer?: string;
  query?: string;
  similarTo?: string;
  activity?: string;
  limit: number;
};

export type AiResult = {
  reply: string;
  intent: AiIntent;
  songs: SongDTO[];
  playlistName: string;
  engine: "llm" | "rules";
  followUps: string[];
};

const MOOD_SYNONYMS: Array<{ mood: string; words: string[] }> = [
  { mood: "romantic", words: ["romantic", "romance", "love song", "love songs", "kadhal", "dating", "valentine"] },
  { mood: "melody", words: ["melody", "melodies", "melodic", "soft", "slow", "calm", "soothing", "gaana"] },
  { mood: "sad", words: ["sad", "depressed", "emotional", "gloomy", "melancholy", "cry"] },
  { mood: "love failure", words: ["love failure", "breakup", "break up", "heartbreak", "heart broken", "failed love", "miss her", "miss him"] },
  { mood: "mass", words: ["mass", "bgm", "hero entry", "intro", "theri", "swag", "mass beat", "kuthu mass"] },
  { mood: "motivation", words: ["motivation", "motivational", "inspire", "inspiration", "energy", "fight", "gym", "workout", "power"] },
  { mood: "friendship", words: ["friendship", "friend", "friends", "nanban", "buddy", "bro"] },
  { mood: "devotional", words: ["devotional", "bhakti", "temple", "god", "murugan", "shiva", "ayyappa", "vinayagar", "prayer", "kovil"] },
  { mood: "dance", words: ["dance", "kuthu", "party song", "club", "energetic", "fast", "beat", "danceable", "jig"] },
  { mood: "folk", words: ["folk", "naatu", "village", "gramathu", "countryside"] },
  { mood: "study", words: ["study", "studying", "focus", "concentrate", "concentration", "reading", "work", "coding", "instrumental", "flute", "violin"] },
  { mood: "party", words: ["party", "celebration", "festival", "wedding", "sangeet"] },
];

const ERA_SYNONYMS: Array<{ era: string; words: string[] }> = [
  { era: "90s", words: ["90s", "90's", "1990s", "nineties", "ninety", "1990", "1991", "1992", "1993", "1994", "1995", "1996", "1997", "1998", "1999", "old is gold", "classic", "old song", "old songs"] },
  { era: "2000s", words: ["2000s", "2000's", "2k", "two thousands", "2000", "2001", "2002", "2003", "2004", "2005", "2006", "2007", "2008", "2009"] },
  { era: "2010s", words: ["2010s", "2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2010-2020"] },
  { era: "latest", words: ["latest", "new", "recent", "fresh", "newest", "2020", "2021", "2022", "2023", "2024", "2025", "2026", "trending"] },
];

const STOP = new Set([
  "play", "find", "show", "give", "me", "some", "please", "the", "a", "an", "songs", "song", "music", "tamil",
  "track", "tracks", "of", "for", "by", "from", "with", "and", "i", "want", "to", "listen", "hear", "suggest",
  "suggestions", "recommend", "can", "you", "list", "all", "that", "what", "are", "is", "my", "in", "on", "about",
  "similar", "like", "reminds", "based", "feeling", "feel", "best", "top", "collection", "collections", "today",
]);

/** Deterministic natural-language parser — always available, no API key needed. */
export function parseIntent(message: string, artistNames: string[]): AiIntent {
  const text = message.toLowerCase().trim();
  const intent: AiIntent = { limit: 20 };

  // "songs similar to X" / "like X"
  const similarMatch = text.match(/(?:similar to|like|reminds? me of|same as)\s+(.+)$/);
  if (similarMatch && /(similar|like|reminds|same as)/.test(text)) {
    intent.similarTo = similarMatch[1].replace(/[?.!]/g, "").trim();
  }

  // artist / composer names (longest match first so "A.R. Rahman" beats "Rahman")
  const sorted = [...artistNames].sort((a, b) => b.length - a.length);
  for (const name of sorted) {
    const needle = name.toLowerCase();
    if (needle.length >= 4 && text.includes(needle)) {
      intent.composer = name;
      break;
    }
  }
  // common short forms
  if (!intent.composer) {
    const aliases: Array<[RegExp, string]> = [
      [/\bar\s*rahman\b|\bar rahman\b|\brahman\b/, "A.R. Rahman"],
      [/\bilaiyaraaja\b|\billayaraja\b|\biraya?ja\b|\bisaignani\b/, "Ilaiyaraaja"],
      [/\bharris\b/, "Harris Jayaraj"],
      [/\byuvan\b/, "Yuvan Shankar Raja"],
      [/\banirudh\b/, "Anirudh Ravichander"],
      [/\bg\.?\s?v\.?\s?prakash\b/, "G.V. Prakash Kumar"],
      [/\bimman\b/, "D. Imman"],
      [/\bvidyasagar\b/, "Vidyasagar"],
      [/\bsanthosh narayanan\b|\bsanthosh\b/, "Santhosh Narayanan"],
      [/\bsid sriram\b/, "Sid Sriram"],
      [/\bspb\b|\bbalasubrahmanyam\b/, "S.P. Balasubrahmanyam"],
      [/\bchithra\b/, "K.S. Chithra"],
    ];
    for (const [regex, name] of aliases) {
      if (regex.test(text)) {
        intent.composer = name;
        break;
      }
    }
  }

  for (const synonym of MOOD_SYNONYMS) {
    if (synonym.words.some((word) => text.includes(word))) {
      intent.mood = synonym.mood;
      if (["study", "party", "dance"].includes(synonym.mood)) intent.activity = synonym.mood;
      break;
    }
  }

  for (const synonym of ERA_SYNONYMS) {
    const hit = synonym.words.find((word) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text));
    if (hit) {
      intent.era = synonym.era;
      break;
    }
  }

  // leftover words become a free-text query (e.g. a movie or song name)
  const leftover = text
    .replace(/[?.!,]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP.has(word))
    .filter((word) => !intent.composer || !intent.composer.toLowerCase().includes(word.slice(0, 4)))
    .join(" ")
    .trim();
  if (leftover.length >= 3 && !intent.similarTo) {
    const looksLikeMoodWord = MOOD_SYNONYMS.some((m) => m.words.includes(leftover));
    const looksLikeEraWord = ERA_SYNONYMS.some((e) => e.words.includes(leftover));
    if (!looksLikeMoodWord && !looksLikeEraWord) intent.query = leftover;
  }

  return intent;
}

/* ------------------------------------------------------------------ */
/* Optional LLM interpretation                                         */
/* ------------------------------------------------------------------ */

type LlmConfig = { provider: string; key: string; url: string; model: string };

function llmConfig(): LlmConfig | null {
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      key: process.env.OPENAI_API_KEY,
      url: "https://api.openai.com/v1/chat/completions",
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    };
  }
  if (process.env.GROQ_API_KEY) {
    return {
      provider: "groq",
      key: process.env.GROQ_API_KEY,
      url: "https://api.groq.com/openai/v1/chat/completions",
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      provider: "openrouter",
      key: process.env.OPENROUTER_API_KEY,
      url: "https://openrouter.ai/api/v1/chat/completions",
      model: process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini",
    };
  }
  return null;
}

async function interpretWithLlm(
  message: string,
  artistNames: string[],
): Promise<{ intent: Partial<AiIntent>; reply?: string } | null> {
  const config = llmConfig();
  if (!config) return null;

  const schemaPrompt = `You convert Tamil music requests into JSON for a music catalogue.
Return ONLY JSON: {"mood": string|null, "era": "90s"|"2000s"|"2010s"|"latest"|null, "composer": string|null, "query": string|null, "similarTo": string|null, "reply": string|null, "playlistName": string|null}
Allowed moods: romantic, melody, sad, love failure, mass, motivation, friendship, devotional, dance, folk, study, party.
Known artists: ${artistNames.slice(0, 60).join(", ")}.
"reply" is one short friendly sentence (max 22 words) describing what you queued.`;
  const body = {
    model: config.model,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: schemaPrompt },
      { role: "user", content: message },
    ],
  };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(config.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.key}` },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = json.choices?.[0]?.message?.content;
    if (!content) return null;
    const parsed = JSON.parse(content) as Record<string, unknown>;
    const intent: Partial<AiIntent> = {};
    for (const key of ["mood", "era", "composer", "query", "similarTo"] as const) {
      const value = parsed[key];
      if (typeof value === "string" && value.trim() && value !== "null") {
        intent[key] = value.trim();
      }
    }
    const reply = typeof parsed.reply === "string" && parsed.reply.trim() ? parsed.reply.trim() : undefined;
    return { intent, reply };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Catalogue resolution                                                */
/* ------------------------------------------------------------------ */

async function resolveSongs(intent: AiIntent): Promise<SongDTO[]> {
  // "similar to <song>"
  if (intent.similarTo) {
    const found = await searchSongs(intent.similarTo, 5);
    const seedSong = found[0] ?? null;
    if (seedSong) return getSimilarSongs(seedSong, intent.limit);
  }

  if (intent.query) {
    const direct = await searchSongs(intent.query, intent.limit);
    if (direct.length >= 4) return direct;
  }

  const filters: SQL[] = [];
  if (intent.mood) filters.push(ilike(songs.mood, `%${intent.mood}%`));
  if (intent.era) filters.push(eq(songs.era, intent.era));
  if (intent.composer) {
    const pattern = `%${intent.composer}%`;
    filters.push(or(ilike(songs.composer, pattern), ilike(songs.singers, pattern)) as SQL);
  }
  if (intent.query) filters.push(ilike(songs.searchText, `%${intent.query.toLowerCase()}%`));

  if (!filters.length) return getTrending(intent.limit);

  return listSongs({
    where: filters.length === 1 ? filters[0] : and(...filters),
    order: desc(songs.plays),
    limit: intent.limit,
  });
}

function describeIntent(intent: AiIntent, count: number): string {
  const bits: string[] = [];
  if (intent.mood) bits.push(intent.mood === "love failure" ? "love-failure" : intent.mood);
  if (intent.era) bits.push(intent.era === "latest" ? "latest Tamil" : `${intent.era} Tamil`);
  if (intent.composer) bits.push(`${intent.composer} `);
  const flavour = bits.filter(Boolean).join(" ").trim();

  if (intent.similarTo) {
    return count
      ? `Found ${count} songs that sound like “${intent.similarTo}”. Tap play to start the queue.`
      : `I couldn't find a track called “${intent.similarTo}” in the catalogue yet.`;
  }
  if (!count) {
    return "I couldn't find matching songs for that yet. Try a mood (romantic, mass, sad), an era (90s, 2000s) or an artist name.";
  }
  if (!flavour) {
    return `Here are ${count} Tamil songs from the catalogue that match your request.`;
  }
  return `Queued ${count} ${flavour}${/[a-z]$/i.test(flavour) ? " " : ""}songs from the catalogue. Press play to start listening.`;
}

function nameForPlaylist(intent: AiIntent): string {
  if (intent.composer && intent.era) return `${intent.composer} · ${intent.era === "latest" ? "Latest" : intent.era}`;
  if (intent.composer) return `${intent.composer} Mix`;
  if (intent.mood && intent.era) return `${intent.era === "latest" ? "Latest" : intent.era} ${intent.mood} mix`;
  if (intent.mood) return `NANDHA AI · ${intent.mood.charAt(0).toUpperCase()}${intent.mood.slice(1)} Mix`;
  if (intent.era) return `NANDHA AI · ${intent.era === "latest" ? "Latest" : intent.era} Tamil Mix`;
  if (intent.similarTo) return `Like ${intent.similarTo}`;
  return "NANDHA AI Mix";
}

/* ------------------------------------------------------------------ */
/* Entry point                                                         */
/* ------------------------------------------------------------------ */

export async function askNandhaAi(message: string): Promise<AiResult> {
  const artistRows = await db.select({ name: artists.name }).from(artists).limit(200);
  const artistNames = artistRows.map((row) => row.name);

  const rulesIntent = parseIntent(message, artistNames);
  const llm = await interpretWithLlm(message, artistNames);

  const intent: AiIntent = {
    ...rulesIntent,
    ...(llm?.intent ?? {}),
    limit: 20,
  };

  // if the LLM returned a composer name that is not in the catalogue, keep the rule match
  if (llm?.intent.composer && !artistNames.some((n) => n.toLowerCase() === llm.intent.composer?.toLowerCase())) {
    intent.composer = rulesIntent.composer;
  }

  const found = await resolveSongs(intent);
  let songs = found;
  if (songs.length < 6) {
    // widen: drop the free-text filter, keep mood/era/composer
    const widened = await resolveSongs({ ...intent, query: undefined });
    const seen = new Set(songs.map((s) => s.id));
    songs = [...songs, ...widened.filter((s) => !seen.has(s.id))].slice(0, intent.limit);
  }
  if (songs.length < 6) {
    const trending = await getTrending(intent.limit);
    const seen = new Set(songs.map((s) => s.id));
    songs = [...songs, ...trending.filter((s) => !seen.has(s.id))].slice(0, intent.limit);
  }

  const followUps: string[] = [];
  if (intent.mood) followUps.push(`More ${intent.mood} Tamil songs`);
  if (intent.era) followUps.push(`Top ${intent.era} hits`);
  if (!intent.composer) followUps.push("Show Harris Jayaraj songs");
  followUps.push("Suggest songs for studying");

  return {
    reply: llm?.reply ?? describeIntent(intent, songs.length),
    intent,
    songs,
    playlistName: nameForPlaylist(intent),
    engine: llm ? "llm" : "rules",
    followUps: [...new Set(followUps)].slice(0, 4),
  };
}

/** Songs recommended from listening history for the AI page's "for you" strip. */
export async function aiForYou(userId: number | null): Promise<SongDTO[]> {
  if (!userId) return getTrending(10);
  const { getRecommendedSongs } = await import("@/lib/queries");
  return getRecommendedSongs(userId, 10);
}

export async function getSongSeed(id: number) {
  return getSongById(id);
}
