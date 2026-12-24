/**
 * Mood / theme tagging.
 *
 * Curated songs carry hand-checked tags; the bulk catalogue imported from the
 * iTunes catalogue is tagged with transparent keyword rules on the song title,
 * movie name and composer. Nothing here is presented as a record-label genre —
 * it powers editorial collections only.
 */

export const MOODS = [
  { key: "romantic", label: "Romantic", emoji: "💜" },
  { key: "melody", label: "Melody", emoji: "🎧" },
  { key: "sad", label: "Sad", emoji: "🌧️" },
  { key: "love failure", label: "Love Failure", emoji: "💔" },
  { key: "mass", label: "Mass / BGM", emoji: "🔥" },
  { key: "motivation", label: "Motivation", emoji: "⚡" },
  { key: "friendship", label: "Friendship", emoji: "🤝" },
  { key: "devotional", label: "Devotional", emoji: "🪔" },
  { key: "dance", label: "Dance / Kuthu", emoji: "🕺" },
  { key: "folk", label: "Folk", emoji: "🌾" },
  { key: "study", label: "Focus / Study", emoji: "📚" },
  { key: "party", label: "Party", emoji: "🎉" },
] as const;

const KEYWORDS: Record<string, string[]> = {
  romantic: [
    "kadhal", "kaadhal", "kathal", "love", "anbe", "anbae", "unnai", "ennai", "kannamma", "ponnu",
    "santhosham", "vizhigal", "kangal", "kann", "poo", "poove", "malare", "malai", "mazhai", "nilavu",
  ],
  sad: ["sad", "kanneer", "kaneer", "viraham", "thanimai", "thanithu", "oru naal", "pirintha", "nirandhara"],
  "love failure": ["love failure", "breakup", "pirinthu", "vittu", "pogathey", "poga", "unnoda", "thaniya", "kaneer"],
  melody: ["melody", "then", "isai", "raagam", "kural", "paatu", "pattu", "sangeeth", "veenai", "flute"],
  mass: ["mass", "verithanam", "thagadu", "gethu", "singam", "puli", "sooriyan", "rowdy", "theri", "hukum", "bgm"],
  motivation: ["motivation", "vetri", "vaazh", "vazhkai", "sirandha", "thunivu", "anbu", "por", "ezhu"],
  friendship: ["friend", "friendship", "nanba", "nanban", "thozhan", "thozha", "kootam", "pulla"],
  devotional: ["bhakti", "temple", "kovil", "murugan", "ayyappan", "shiva", "vinayagar", "thirukkural", "om", "aum", "devotional", "bhajan"],
  dance: ["kuthu", "kuththu", "dance", "beat", "adi", "dukku", "thara", "local", "aattam"],
  folk: ["folk", "naatu", "ooru", "theru", "konda", "annakili", "karuppu", "oppari"],
  study: ["flute", "violin", "instrumental", "piano", "theme", "piece", "veena"],
  party: ["party", "club", "celebration", "welcome", "sagaa"],
};

export function tagMoods(input: {
  title: string;
  movie?: string | null;
  composer?: string | null;
  singers?: string | null;
  genre?: string | null;
  era?: string | null;
}): string {
  const haystack = [input.title, input.movie, input.composer, input.singers]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const tags = new Set<string>();

  for (const [mood, words] of Object.entries(KEYWORDS)) {
    if (words.some((word) => haystack.includes(word))) tags.add(mood);
  }
  if (input.genre && input.genre.toLowerCase() === "devotional") tags.add("devotional");
  if (!tags.size) tags.add(input.era === "latest" ? "party" : "melody");

  // "romantic" is the broadest bucket — keep it lean so collections stay useful
  if (tags.has("romantic") && tags.size > 3) tags.delete("melody");
  return [...tags].join(",");
}

export function moodLabels(moods: string | null | undefined): string[] {
  if (!moods) return [];
  return moods
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
}
