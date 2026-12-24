/**
 * Fetches the real duration of every resolved YouTube video so the UI shows
 * accurate track lengths. Uses a ranged request to keep bandwidth low.
 *   node scripts/fetch-durations.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const resolvedPath = new URL("./resolved.json", import.meta.url);
const resolved = JSON.parse(readFileSync(resolvedPath, "utf8"));

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function durationFor(videoId) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
        headers: {
          "User-Agent": UA,
          "Accept-Language": "en-US,en;q=0.9",
          Range: "bytes=0-400000",
        },
      });
      const text = await res.text();
      const match = text.match(/"lengthSeconds":"(\d+)"/) || text.match(/"approxDurationMs":"(\d+)"/);
      if (match) {
        const value = Number(match[1]);
        if (match[0].includes("lengthSeconds")) return value;
        return Math.round(value / 1000);
      }
    } catch {
      /* retry */
    }
    await sleep(1800 * (attempt + 1));
  }
  return null;
}

let updated = 0;
let failed = 0;
for (const entry of resolved) {
  if (!entry.youtubeId) continue;
  const seconds = await durationFor(entry.youtubeId);
  if (seconds && seconds > 20 && seconds < 3600) {
    entry.durationSec = seconds;
    updated += 1;
    process.stdout.write(`\r${updated + failed}/${resolved.length} ${entry.title.slice(0, 32)} → ${seconds}s   `);
  } else {
    failed += 1;
    process.stdout.write(`\r${updated + failed}/${resolved.length} ${entry.title.slice(0, 32)} → keep ${entry.durationSec}s   `);
  }
  await sleep(550);
}

writeFileSync(resolvedPath, JSON.stringify(resolved, null, 2));
console.log(`\nupdated ${updated}, kept ${failed} of ${resolved.length}`);
