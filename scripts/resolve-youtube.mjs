/**
 * Resolves each catalogue entry to a real, embeddable YouTube video id by
 * reading public YouTube search results. No API key required.
 *   node scripts/resolve-youtube.mjs
 * Output: scripts/resolved.json
 */
import { readFileSync, writeFileSync } from "node:fs";

const catalog = JSON.parse(readFileSync(new URL("./catalog.json", import.meta.url), "utf8"));

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const unescapeJson = (s) =>
  s
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\"/g, '"')
    .replace(/\\\//g, "/")
    .replace(/\\\\/g, "\\");

const norm = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function parseLength(text) {
  if (!text) return null;
  const parts = text.split(":").map((n) => parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return null;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

function cleanTitle(raw, movie) {
  let t = raw;
  t = t.replace(/\((?:official|full|video|lyric|lyrical|audio|hd|4k)[^)]*\)/gi, " ");
  t = t.split("|")[0];
  t = t.replace(/[–—-]\s*(video|audio|lyric|full|official).*$/gi, " ");
  t = t
    .replace(
      /\b(official|video|song|songs|full|lyrics?|lyrical|audio|hd|4k|tamil|movie|film|hq|remastered|from|feat|ft)\b/gi,
      " ",
    )
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s\-–—:,.]+|[\s\-–—:,.]+$/g, "");
  if (!t || t.length < 2) t = movie;
  return t
    .split(" ")
    .map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w.toUpperCase()))
    .join(" ")
    .trim();
}

function extractCandidates(html) {
  const blocks = html.split('"videoRenderer":{').slice(1, 12);
  const out = [];
  for (const block of blocks) {
    const idMatch = block.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
    if (!idMatch) continue;
    let title = "";
    const runs = block.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/);
    if (runs) title = unescapeJson(runs[1]);
    if (!title) {
      const simple = block.match(/"title":\{"simpleText":"((?:[^"\\]|\\.)*)"/);
      if (simple) title = unescapeJson(simple[1]);
    }
    let length = null;
    const lenSimple = block.match(/"lengthText":[^}]*?"simpleText":"([\d:]+)"/);
    if (lenSimple) length = parseLength(lenSimple[1]);
    if (length === null) {
      const acc = block.match(/"lengthText":\{[^}]*"label":"([^"]+)"/);
      if (acc) {
        const m = acc[1].match(/(?:(\d+)\s*hour[s]?)?\s*(?:(\d+)\s*minute[s]?)?\s*(?:(\d+)\s*second[s]?)?/i);
        if (m) {
          const total =
            (parseInt(m[1] || "0", 10) * 3600) + (parseInt(m[2] || "0", 10) * 60) + parseInt(m[3] || "0", 10);
          if (total > 0) length = total;
        }
      }
    }
    out.push({ id: idMatch[1], title, length });
  }
  return out;
}

async function search(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" } });
  if (!res.ok) throw new Error(`search failed ${res.status}`);
  return extractCandidates(await res.text());
}

function pick(candidates, movie, title) {
  const nM = norm(movie);
  const nT = norm(title || "");
  const inRange = candidates.filter((c) => !c.length || (c.length >= 60 && c.length <= 900));
  const pool = inRange.length ? inRange : candidates;
  const score = (c) => {
    const nt = norm(c.title);
    let s = 0;
    if (nM && nt.includes(nM)) s += 4;
    if (nT && nt.includes(nT)) s += 4;
    if (c.length && c.length >= 120 && c.length <= 720) s += 2;
    return s;
  };
  return [...pool].sort((a, b) => score(b) - score(a))[0] || null;
}

async function resolveOne(entry, attempt = 0) {
  const base = entry.title ? `${entry.title} ${entry.movie}` : `${entry.movie}`;
  const queries = [
    `${base} video song ${entry.composer} tamil`,
    `${base} song ${entry.year}`,
    `${entry.title || entry.movie} tamil song`,
  ];
  const query = queries[Math.min(attempt, queries.length - 1)];
  const candidates = await search(query);
  const best = pick(candidates, entry.movie, entry.title);
  if (!best) {
    if (attempt < 1) return resolveOne(entry, attempt + 1);
    return null;
  }
  const movieOk = norm(best.title).includes(norm(entry.movie));
  const titleOk = entry.title ? norm(best.title).includes(norm(entry.title).slice(0, 8)) : true;
  if (!movieOk && attempt < 1) {
    const retry = await resolveOne(entry, attempt + 1);
    if (retry && retry.movieOk) return retry;
  }
  return {
    ...entry,
    title: entry.title || cleanTitle(best.title, entry.movie),
    youtubeId: best.id,
    durationSec: best.length || 240,
    resolvedTitle: best.title,
    movieOk,
    titleOk,
  };
}

const results = [];
const failures = [];
let cursor = 0;

async function worker() {
  while (cursor < catalog.length) {
    const index = cursor++;
    const entry = catalog[index];
    try {
      const r = await resolveOne(entry);
      if (r) results.push({ ...r, order: index });
      else failures.push(entry);
    } catch (err) {
      failures.push({ ...entry, error: String(err) });
    }
    await new Promise((r) => setTimeout(r, 120));
  }
}

await Promise.all([worker(), worker(), worker(), worker()]);

results.sort((a, b) => a.order - b.order);
writeFileSync(new URL("./resolved.json", import.meta.url), JSON.stringify(results, null, 2));

const flagged = results.filter((r) => !r.movieOk || !r.titleOk);
console.log(`resolved ${results.length}/${catalog.length} · flagged ${flagged.length} · failed ${failures.length}`);
for (const r of results) {
  console.log(`${r.movieOk && r.titleOk ? "  " : "!!"} ${r.youtubeId} ${String(r.durationSec).padStart(4)}s  ${r.title} — ${r.movie} (${r.year}) :: ${r.resolvedTitle.slice(0, 70)}`);
}
for (const f of failures) console.log(`XX ${f.movie} ${f.title || ""} ${f.error || ""}`);
