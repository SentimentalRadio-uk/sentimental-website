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
    // cover art: current song first, then up to 3 others per check
    const want = [cur, ...s.recent].filter(Boolean);
    let n = 0;
    for (const x of want) {
      const k = key(x.artist, x.title);
      if (k in s.art) continue;
      if (n++ >= 4) break;
      const info = await lookup(x.artist, x.title);
      s.art[k] = { art: info.art || "", apple: info.apple || "" };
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
