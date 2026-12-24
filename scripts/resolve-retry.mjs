/**
 * Sequentially resolves the catalogue entries that are still missing,
 * throttling requests and falling back to an alternative search source.
 *   node scripts/resolve-retry.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const catalogPath = new URL("./catalog.json", import.meta.url);
const resolvedPath = new URL("./resolved.json", import.meta.url);
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const resolved = existsSync(resolvedPath) ? JSON.parse(readFileSync(resolvedPath, "utf8")) : [];

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const unescapeJson = (s) =>
  s
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\"/g, '"')
    .replace(/\\\//g, "/");

const norm = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const doneOrders = new Set(resolved.map((r) => r.order));
const pending = catalog
  .map((entry, order) => ({ entry, order }))
  .filter(({ order }) => !doneOrders.has(order));

function parseLength(text) {
  if (!text) return null;
  const parts = text.split(":").map((n) => parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return null;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

function cleanTitle(raw, movie) {
  let t = raw.replace(/\((?:official|full|video|lyric|lyrical|audio|hd|4k)[^)]*\)/gi, " ");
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

function candidatesFromYouTube(html) {
  const blocks = html.split('"videoRenderer":{').slice(1, 12);
  const out = [];
  for (const block of blocks) {
    const id = block.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
    if (!id) continue;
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
    out.push({ id: id[1], title, length });
  }
  return out;
}

function candidatesFromDuckDuckGo(html) {
  const out = [];
  const re = /youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})/g;
  const seen = new Set();
  let m;
  while ((m = re.exec(html))) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    out.push({ id: m[1], title: "", length: null });
  }
  return out;
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      "Accept-Language": "en-US,en;q=0.9",
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function searchWithRetry(query) {
  const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const html = await fetchText(ytUrl);
      const list = candidatesFromYouTube(html);
      if (list.length) return list;
    } catch (err) {
      await sleep(2500 * (attempt + 1));
    }
  }
  // fallback: duckduckgo html search restricted to youtube watch pages
  try {
    const html = await fetchText(
      `https://html.duckduckgo.com/html/?q=${encodeURIComponent(`site:youtube.com/watch ${query}`)}`,
    );
    return candidatesFromDuckDuckGo(html);
  } catch {
    return [];
  }
}

function pick(list, movie, title) {
  const nM = norm(movie);
  const nT = norm(title || "");
  const inRange = list.filter((c) => !c.length || (c.length >= 60 && c.length <= 900));
  const pool = inRange.length ? inRange : list;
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

async function resolveOne(entry) {
  const title = entry.title ?? "";
  const queries = [
    `${title || entry.movie} ${entry.movie} video song ${entry.composer} tamil`,
    `${title || entry.movie} ${entry.movie} ${entry.year} song`,
    `${title || entry.movie} tamil song ${entry.composer}`,
  ];
  let best = null;
  for (const query of queries) {
    const list = await searchWithRetry(query);
    const candidate = pick(list, entry.movie, title);
    if (!candidate) continue;
    const movieOk = norm(candidate.title).includes(norm(entry.movie));
    const titleOk = title ? norm(candidate.title).includes(norm(title).slice(0, 8)) : true;
    if (!best) best = { ...candidate, movieOk, titleOk };
    if ((movieOk && titleOk) || movieOk) {
      best = { ...candidate, movieOk, titleOk };
      if (movieOk && titleOk) break;
    }
    await sleep(900);
  }
  if (!best) return null;
  return {
    ...entry,
    title: entry.title || cleanTitle(best.title || entry.movie, entry.movie),
    youtubeId: best.id,
    durationSec: best.length || 240,
    resolvedTitle: best.title || entry.movie,
    movieOk: best.movieOk,
    titleOk: best.titleOk,
  };
}

const added = [];
let cursor = 0;
console.log(`pending: ${pending.length}`);

while (cursor < pending.length) {
  const { entry, order } = pending[cursor++];
  try {
    const result = await resolveOne(entry);
    if (result) {
      added.push({ ...result, order });
      console.log(`ok   ${result.youtubeId}  ${result.title} — ${result.movie} [${result.movieOk ? "m" : "-"}${result.titleOk ? "t" : "-"}]`);
    } else {
      console.log(`MISS ${entry.movie} ${entry.title ?? ""}`);
    }
  } catch (err) {
    console.log(`ERR  ${entry.movie} ${entry.title ?? ""} ${String(err)}`);
  }
  await sleep(1300);
}

const merged = [...resolved, ...added].sort((a, b) => a.order - b.order);
writeFileSync(resolvedPath, JSON.stringify(merged, null, 2));
console.log(`total resolved: ${merged.length}/${catalog.length}`);
