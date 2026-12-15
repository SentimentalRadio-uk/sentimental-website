// Cloudflare Pages version of netlify/lib/xmas.mjs
// Sentimental Christmas – live now playing and recently played, read from Revma (server side, so no browser CORS limits).
// The playout engine on John's iMac sends every item's title to Revma; production items (IDs, ad breaks…) are filtered out here.
// State lives in the shared D1 database (bound as DB), key "sentimental:xmas", via the same store as /api/nowplaying.
import { store, lookup, norm } from "./np.js";
import { searchMusic } from "./music.js";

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
const ARTV = 3; // bump to clear stored covers (3 = 12 Dec: playout sends "Title - Artist", earlier searches failed or found wrong pictures)

// Since the DASHPLAYER cloud took over Sentimental Christmas (11 Dec 23:01) Revma gets the song name in the artist
// field and the singer in the title field. Work out which way round each song is, so covers are found and the
// player shows the song and singer the right way round, whichever way the playout sends them. (12 Dec 2026)
const near = (x, y) => !!x && !!y && (x === y || x.includes(y) || y.includes(x));
async function orient(a, b) {
  const d = await searchMusic(`${a} ${b}`.replace(/\(.*?\)/g, ""), "song");
  const na = norm(a), nb = norm(b);
  let ab = 0, ba = 0;
  for (const x of d.results || []) {
    const xa = norm(x.artistName), xt = norm(x.trackName);
    if (near(xa, na) && (near(xt, nb) || !near(xa, nb))) ab++;
    if (near(xa, nb) && (near(xt, na) || !near(xa, na))) ba++;
  }
  return ab === ba ? null : ba > ab; // true = swapped (a is the song, b is the singer); null = can't tell
}
const fix = (x, swap) => (x && swap ? { ...x, artist: x.title, title: x.artist } : x);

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
    if (s.artv !== ARTV) { s.art = {}; s.artv = ARTV; }
    const want = [cur, ...s.recent].filter(Boolean);
    const nowMs = Date.now();
    // 15 Dec 2026 (John): pictures now come first from the DASHBOARD's own song-picture store – found ahead of time for
    // every library song and kept on our server – so a song's picture shows the moment it starts. One quick request each.
    let d = 0;
    for (const x of want) {
      if (d >= 8) break;
      const k = key(x.artist, x.title);
      if (s.art[k] && s.art[k].art) continue;
      d++;
      try {
        const r = await fetch("https://dashboard.johndash.media/api/cover?a=" + encodeURIComponent(x.artist) + "&t=" + encodeURIComponent(x.title));
        const j = r.ok ? await r.json() : {};
        if (j.art) s.art[k] = { art: j.art, apple: "", swap: !!j.swap };
      } catch (e) {}
    }
    let n = 0;
    for (const x of want) {
      if (n >= 2) break;
      const k = key(x.artist, x.title);
      const a = s.art[k];
      if (a && a.art) continue;
      const tries = a ? (a.tries || 1) : 0;
      if (a && (tries >= 6 || nowMs < (a.next || 0))) continue;
      n++;
      let swap = null, info = {};
      try { swap = await orient(x.artist, x.title); } catch (e) { swap = null; }
      if (swap !== null) s.swap = swap; // remember the playout's current habit for songs we can't tell
      const sw = swap === null ? (typeof s.swap === "boolean" ? s.swap : true) : swap; // can't tell: assume the playout's current habit ("Title - Artist")
      const y = fix(x, sw);
      try { info = await lookup(y.artist, y.title); } catch (e) { info = {}; }
      s.art[k] = info.art ? { art: info.art, apple: info.apple || "", swap: sw } : { art: "", apple: "", swap: sw, tries: tries + 1, next: nowMs + 5 * 60000 * Math.pow(3, tries) };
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
  const withArt = (x) => {
    if (!x) return x;
    const a = (s.art && s.art[key(x.artist, x.title)]) || {};
    const sw = typeof a.swap === "boolean" ? a.swap : (typeof s.swap === "boolean" ? s.swap : true);
    const { swap, tries, next, ...rest } = a;
    return { ...fix(x, sw), ...rest };
  };
  const cur = s.onair;
  let recent = s.recent || [];
  if (cur && recent[0] && key(recent[0].artist, recent[0].title) === key(cur.artist, cur.title)) recent = recent.slice(1);
  return { live: !s.error, checked: s.checked, raw: s.raw || "", onair: withArt(cur), last: withArt((s.recent || [])[0]), recent: recent.slice(0, 20).map(withArt) };
}
