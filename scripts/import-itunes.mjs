/**
 * Imports real Tamil music metadata from the public iTunes Search API.
 * Every record comes straight from Apple's catalogue (licensed previews,
 * real artwork, real release years). Filtered to primaryGenreName === "Tamil".
 *
 *   node scripts/import-itunes.mjs            → writes scripts/itunes-catalog.json
 */
import { writeFileSync, existsSync, readFileSync } from "node:fs";

const OUT = new URL("./itunes-catalog.json", import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const COMPOSERS = [
  "ilaiyaraaja", "a.r. rahman", "harris jayaraj", "yuvan shankar raja", "anirudh ravichander",
  "g.v. prakash kumar", "d. imman", "vidyasagar", "deva", "s.a. rajkumar", "santhosh narayanan",
  "govind vasantha", "s. thaman", "vijay antony", "karthik raja", "bharathwaj", "sirpy",
  "hiphop tamizha", "sean roldan", "nivas k prasanna", "ghibran", "darbuka siva", "justin prabhakaran",
  "ashwath", "vishal chandrasekhar", "arunraja kamaraj", "sam c.s.", "raghu dixith", "rajesh murugesan",
  "vivek-mervin", "leon james", "brindha", "n.r. raghunanthan", "ron ethan", "amrit", "d. krishna kumar",
];

const SINGERS = [
  "s.p. balasubrahmanyam", "k.s. chithra", "hariharan", "sid sriram", "chinmayi", "karthik",
  "shreya ghoshal", "unnikrishnan", "sujatha", "sadhana sargam", "swarnalatha", "bombay jayashri",
  "sakthisree gopalan", "shweta mohan", "jonita gandhi", "naresh iyer", "anuradha sriram",
  "malaysia vasudevan", "mano", "minmini", "saindhavi", "shakthisree", "srinivas", "mahathi",
];

const THEMES = [
  "tamil melodie", "tamil melody hits", "tamil 90s hits", "tamil 2000s hits", "tamil hits 2010",
  "tamil hits 2020", "tamil evergreen songs", "tamil golden hits", "tamil old songs", "tamil new songs",
  "tamil romantic songs", "tamil love songs", "tamil sad songs", "tamil kuthu", "tamil dance songs",
  "tamil mass", "tamil devotional", "tamil bhakti", "tamil folk", "tamil folk song", "tamil rap",
  "tamil indie", "tamil independent music", "tamil bgm", "tamil motivational", "tamil friendship",
  "tamil village songs", "tamil beat", "tamil pop", "tamil classical", "tamil carnatic", "tamil movie songs",
  "tamil latest songs", "tamil super hits", "tamil blockbuster", "tamil album", "tamil single",
  "tamil cover song", "tamil gaana", "tamil oppari", "tamil temple songs", "tamil thirukkural",
  "tamil arivu", "tamil rap song", "tamil edm", "tamil lofi", "tamil flute", "tamil violin",
];

const FILMS = [
  "roja", "bombay", "thalapathi", "baasha", "annamalai", "minsara kanavu", "jeans", "kadhalan",
  "gentleman", "alaipayuthey", "boys", "sivaji", "ghajini", "anniyan", "minnale", "kaakha kaakha",
  "vaaranam aayiram", "ayan", "7g rainbow colony", "paiyaa", "mankatha", "thuppakki", "kaththi",
  "master", "jailer", "leo", "beast", "vikram", "96", "pariyerum perumal", "kabali", "asuran", "kaithi",
  "vada chennai", "soorarai pottru", "jai bhim", "ponniyin selvan", "vikram vedha", "kaala", "petta",
  "darbar", "bigil", "viswasam", "singam", "thalaivaa", "enthiran", "dasavatharam", "ghilli", "pokkiri",
  "maari", "kanguva", "amaran", "maharaja", "raayan", "indian 2", "kalki", "salaar", "vettaiyan",
  "devara", "coolie", "retro", "good bad ugly", "tourist family", "dragon", "kudumbasthan",
  "viduthalai", "vaazhai", "thangalaan", "garudan", "meiyazhagan", "lubber pandhu", "kishkindha kaandam",
];

const TERMS = [...COMPOSERS, ...SINGERS, ...THEMES, ...FILMS];

const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];
const byTrack = new Map(existing.map((r) => [r.trackId, r]));
const doneTerms = new Set(existing.map((r) => r.__term).filter(Boolean));
const startedWith = existing.length;

const started = Date.now();
for (const term of TERMS) {
  if (doneTerms.has(term)) continue;
  let results = [];
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=200&country=IN`;
      const res = await fetch(url, { headers: { "User-Agent": "NANDHA-LISTERN/1.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      results = Array.isArray(json.results) ? json.results : [];
      break;
    } catch (err) {
      await sleep(1500 * (attempt + 1));
    }
  }

  let added = 0;
  for (const r of results) {
    if (!r || r.wrapperType !== "track" || r.kind !== "song") continue;
    if (r.primaryGenreName !== "Tamil") continue;
    if (!r.trackName || !r.trackId) continue;
    if (byTrack.has(r.trackId)) continue;
    byTrack.set(r.trackId, {
      trackId: r.trackId,
      trackName: r.trackName,
      artistName: r.artistName ?? "",
      collectionName: r.collectionName ?? "",
      collectionArtistName: r.collectionArtistName ?? "",
      releaseDate: r.releaseDate ?? null,
      trackTimeMillis: r.trackTimeMillis ?? null,
      previewUrl: r.previewUrl ?? null,
      artworkUrl100: r.artworkUrl100 ?? null,
      primaryGenreName: r.primaryGenreName,
      trackNumber: r.trackNumber ?? null,
      discNumber: r.discNumber ?? null,
      __term: term,
    });
    added += 1;
  }
  console.log(`${String(byTrack.size).padStart(6)}  +${String(added).padStart(3)}  ${term}`);
  await sleep(700);
}

const records = [...byTrack.values()].map(({ __term, ...rest }) => ({ ...rest, __term }));
writeFileSync(OUT, JSON.stringify(records, null, 1));
console.log(
  `\nimported ${records.length - startedWith} new records → total ${records.length} Tamil tracks in ${(
    (Date.now() - started) / 1000
  ).toFixed(0)}s`,
);
