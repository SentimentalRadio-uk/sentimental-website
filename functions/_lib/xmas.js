// Cloudflare Pages version of netlify/lib/xmas.mjs
// Sentimental Christmas – live now playing and recently played, read from Revma (server side, so no browser CORS limits).
// The playout engine on John's iMac sends every item's title to Revma; production items (IDs, ad breaks…) are filtered out here.
// State lives in the shared D1 database (bound as DB), key "sentimental:xmas", via the same store as /api/nowplaying.
import { store, lookup } from "./np.js";

export const XSTREAM = "https://stream.rcs.revma.com/9ag0rm8ngwpwv";
const API = "https://www.revma.com/api/stations/9ag0rm8ngwpwv";
const KEY = "xmas";
const KEEP = 60;
export const SEASON_END = new Date("2026-12-26T01:00:00Z");

// Production items arrive as "ID - …", "INTO - …", "OUT - …", "AD - …", "TOH - …", "CLOSE - …", or the break codes.
const PROD = /^(id|into|out|ad|ads|toh|close|pips|special)$/i;
export function isXmasSong(artist, title) {
  if (!artist || !title) return false;
  if (PROD.test(artist.trim())) return false;
  if (/^adbreak/i.test(title) || /^adbreak/i.test(artist)) return false;
  if (/sentimental christmas|king'?s christmas message/i.test(artist + " " + title)) return false;
  return true;
}

const key = (a, t) => (a + "|" + t).toLowerCase();

async function getJSON(url) {
  const r = await fetch(url, { headers: { "User-Agent": "SentimentalRadio-Xmas/1.0" } });
  if (!r.ok) throw new Error("revma " + r.status);
  return r.json();
}

export async function pollXmas(env) {
  const st = store(env);
  const s = (await st.get(KEY)) || { recent: [], art: {} };
  s.recent = s.recent || [];
  s.art = s.art || {};
  s.checked = new Date().toISOString();
  try {
    const [now, tracks] = await Promise.all([getJSON(API + "/now_playing/"), getJSON(API + "/tracks/")]);
    s.error = null;
    // tracks: oldest first, minute timestamps (UK time)
    const songs = (tracks || []).filter((x) => isXmasSong(x.artist, x.track)).map((x) => ({ artist: x.artist.trim(), title: x.track.trim(), at: x.tm }));
    for (const x of songs) {
      const k = key(x.artist, x.title);
      const dup = s.recent.find((r) => key(r.artist, r.title) === k && Math.abs(Date.parse(r.at) - Date.parse(x.at)) < 20 * 60000);
      if (!dup) s.recent.push(x);
    }
    s.recent.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    s.recent = s.recent.slice(0, KEEP);
    const cur = isXmasSong(now.artist, now.title) ? { artist: now.artist.trim(), title: now.title.trim() } : null;
    s.onair = cur;
    s.raw = [now.artist, now.title].filter(Boolean).join(" - ");
    // Cover art: current song first, then the others. At most 2 searches per check, because Cloudflare's free plan
    // allows only 50 web requests per run and each search can use 10 or more. A search that finds nothing (or fails
    // because the allowance ran out) is tried again later: after 5, 15, 45 minutes…, up to 6 times. (9 Dec 2026)
    const want = [cur, ...s.recent].filter(Boolean);
    const nowMs = Date.now();
    let n = 0;
    for (const x of want) {
      if (n >= 2) break;
      const k = key(x.artist, x.title);
      const a = s.art[k];
      if (a && a.art) continue;
      const tries = a ? (a.tries || 1) : 0;
      if (a && (tries >= 6 || nowMs < (a.next || 0))) continue;
      n++;
      let info = {};
      try { info = await lookup(x.artist, x.title); } catch (e) { info = {}; }
      s.art[k] = info.art ? { art: info.art, apple: info.apple || "" } : { art: "", apple: "", tries: tries + 1, next: nowMs + 5 * 60000 * Math.pow(3, tries) };
    }
  } catch (e) {
    s.error = String((e && e.message) || e);
  }
  await st.setJSON(KEY, s);
  return s;
}

export async function readXmas(env) {
  return (await store(env).get(KEY)) || { recent: [], art: {} };
}

export function shape(s) {
  const withArt = (x) => x && { ...x, ...(s.art && s.art[key(x.artist, x.title)]) };
  const cur = s.onair;
  let recent = s.recent || [];
  if (cur && recent[0] && key(recent[0].artist, recent[0].title) === key(cur.artist, cur.title)) recent = recent.slice(1);
  return { live: !s.error, checked: s.checked, raw: s.raw || "", onair: withArt(cur), last: withArt((s.recent || [])[0]), recent: recent.slice(0, 20).map(withArt) };
}
