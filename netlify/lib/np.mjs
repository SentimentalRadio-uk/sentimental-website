// Sentimental Radio – live now playing, read straight from the Revma stream (no AIIR).
import { getStore } from "@netlify/blobs";

export const STREAM = "https://stream.rcs.revma.com/7pm70tfq8vuvv";
const KEY = "nowplaying";
const KEEP = 3200; // about 7 days, for the playlist search

// Things the playout sends that are not songs (adverts, idents, voice links...)
const JA = /^(a:?d|ads?|advert|this is|you'?re listening|your listening|sentimental ?radio|sentimentalradio\.co\.uk|station id|ident|news|weather|travel)$/i;
// "The Cagney" comes through between songs – not a song (John, 4 Dec)
const JX = /^the cagney$/i;
const JT = /voice ?only|ad ?break|advert|^sweeper|^jingle|^promo$|^ident|^liner|^news$|sentimental ?radio|you'?re listening|^id$/i;
// John's list of production items (5 Dec, Sentimental_Links.pdf): voice links, birthday items, adverts, promos, station imaging
const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december";
const JP = new RegExp([
  "\\blinks?\\b",
  "^(" + MONTHS + ")\\s+\\d{1,2}(st|nd|rd|th)\\b",
  "^ads?\\b", "^(dhsc|fca|promo|sr|se)\\b", "healthy choices", "motor finance",
  "you'?re listening to", "this is sentimental", "sentimental radio", "voice only",
  "with strap", "no strap", "clean voice", "keith & lynn", "runs till", "\\bmix\\s*\\d*$",
  "on sentimental$", "radio lollipop", "voter registration"
].join("|"), "i");
export function isSong(artist, title) {
  if (!artist || !title) return false;
  if (JP.test(`${artist.trim()} - ${title.trim()}`) || JP.test(title.trim())) return false;
  if (JA.test(artist.trim()) || JT.test(title.trim()) || JT.test(artist.trim())) return false;
  if (JX.test(artist.trim()) || JX.test(title.trim())) return false;
  return true;
}

export function store() {
  return getStore({ name: "sentimental", consistency: "strong" });
}

// Read the ICY StreamTitle from the stream (only the first few KB are downloaded).
export async function readIcy() {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 9000);
  try {
    const res = await fetch(STREAM, { headers: { "Icy-MetaData": "1", "User-Agent": "SentimentalRadio-NowPlaying/1.0" }, signal: ctl.signal, redirect: "follow" });
    const metaint = parseInt(res.headers.get("icy-metaint") || "0", 10);
    if (!metaint || !res.body) { ctl.abort(); return { error: "no icy-metaint", status: res.status, ctype: res.headers.get("content-type") }; }
    const reader = res.body.getReader();
    let buf = new Uint8Array(0);
    const need = (n) => buf.length >= n;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const nb = new Uint8Array(buf.length + value.length); nb.set(buf); nb.set(value, buf.length); buf = nb;
      if (need(metaint + 1)) {
        const len = buf[metaint] * 16;
        if (len === 0) { ctl.abort(); return { title: "" }; }
        if (need(metaint + 1 + len)) {
          const meta = new TextDecoder("utf-8").decode(buf.slice(metaint + 1, metaint + 1 + len)).replace(/\0+$/, "");
          ctl.abort();
          const m = meta.match(/StreamTitle='(.*?)';/s);
          return { title: m ? m[1] : "", raw: meta };
        }
      }
      if (buf.length > metaint + 8000) break;
    }
    ctl.abort();
    return { error: "metadata not found" };
  } catch (e) {
    return { error: String(e && e.message || e) };
  } finally { clearTimeout(timer); }
}

export function split(streamTitle) {
  const s = (streamTitle || "").replace(/\s+/g, " ").trim();
  const i = s.indexOf(" - ");
  if (i < 0) return { artist: "", title: s };
  return { artist: s.slice(0, i).trim(), title: s.slice(i + 3).trim() };
}

const WORDS = { "2": "to", "4": "for", "u": "you", "n": "and", "&": "and", "r": "are" };
const norm0 = (x) => (x || "").toLowerCase().normalize("NFKD").replace(/[.'’]/g, "").replace(/[̀-ͯ]/g, "").replace(/\(.*?\)|\[.*?\]/g, "").replace(/\b(feat|ft)\b\.?.*$/, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
// "Hot 2 Go" = "HOT TO GO!", "Nothing Compares 2 U" = "Nothing Compares To You"
const norm = (x) => norm0(String(x || "").replace(/&/g, " and ")).split(" ").map((w) => WORDS[w] || w).join(" ");
const overlap = (a, b) => { const A = new Set(a.split(" ")), B = new Set(b.split(" ")); let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); return n / Math.max(A.size, B.size, 1); };

// Album art + Apple Music link from Apple's public search.
// Tries the full name first, then simpler searches: "A and B" or "A & B" duets, then the first artist only.
export async function lookup(artist, title) {
  const t = title.replace(/\(.*?\)/g, "").trim();
  const firstArtist = artist.split(/\s+(?:and|&|with|feat\.?|ft\.?|duet with)\s+|,\s*/i)[0].trim();
  const terms = [`${artist} ${t}`, `${artist.replace(/\s+(and|&)\s+/gi, " ")} ${t}`, `${firstArtist} ${t}`];
  for (const term of [...new Set(terms)]) {
    const r = await lookupOnce(artist, title, term, firstArtist);
    if (r.art) return r;
  }
  return artistOnly(firstArtist || artist);
}

// No match for the song: use a cover from an album by the same artist, so the song is never shown with a stranger's face.
async function artistOnly(artist) {
  try {
    const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&media=music&entity=album&limit=15&country=GB`);
    if (!r.ok) return { lv: 2 };
    const d = await r.json(); const na = norm(artist);
    const x = (d.results || []).find(a => norm(a.artistName) === na && !/karaoke|tribute|various/i.test(a.collectionName + " " + a.artistName));
    if (!x) return { lv: 2 };
    return { art: (x.artworkUrl100 || "").replace(/\/\d+x\d+bb\./, "/600x600bb."), album: x.collectionName || "", lv: 2, approx: true };
  } catch (e) { return { lv: 2 }; }
}

async function lookupOnce(artist, title, term, firstArtist) {
  try {
    const q = encodeURIComponent(term);
    const r = await fetch(`https://itunes.apple.com/search?term=${q}&media=music&entity=song&limit=10&country=GB`);
    if (!r.ok) return {};
    const d = await r.json();
    const na = norm(artist), nt = norm(title);
    let best = null, bestScore = -1;
    for (const x of d.results || []) {
      const xa = norm(x.artistName), xt = norm(x.trackName);
      let sc = 0, as = 0;
      const nf = norm(firstArtist);
      if (xa === na) as = 4; else if (xa.includes(na) || na.includes(xa)) as = 3; else if (nf && xa.includes(nf)) as = 3;
      if (as < 3) continue; // a different singer's version is the wrong picture
      sc += as;
      if (xt === nt) sc += 4; else if (xt.includes(nt) || nt.includes(xt)) sc += 2; else if (overlap(xt, nt) >= 0.6) sc += 2;
      if (/karaoke|tribute|made famous|in the style/i.test(x.artistName + " " + x.collectionName)) sc -= 5;
      if (sc > bestScore) { bestScore = sc; best = x; }
    }
    if (!best || bestScore < 5) return {};
    return {
      art: (best.artworkUrl100 || "").replace(/\/\d+x\d+bb\./, "/600x600bb."),
      apple: best.trackViewUrl || "",
      album: best.collectionName || "",
      year: (best.releaseDate || "").slice(0, 4),
      lv: 2,
    };
  } catch (e) { return {}; }
}

// Check the stream and record a new song if it changed.
export async function poll() {
  const st = store();
  const state = (await st.get(KEY, { type: "json" })) || { recent: [] };
  const icy = await readIcy();
  state.checked = new Date().toISOString();
  if (icy.error) { state.error = icy.error; await st.setJSON(KEY, state); return state; }
  state.error = null;
  state.raw = icy.title;
  const { artist, title } = split(icy.title);
  state.onair = { artist, title, song: isSong(artist, title) };
  if (isSong(artist, title)) {
    const last = state.recent[0];
    if (!last || norm(last.artist) !== norm(artist) || norm(last.title) !== norm(title)) {
      const info = await lookup(artist, title);
      state.recent.unshift({ at: state.checked, artist, title, ...info });
      state.recent = state.recent.slice(0, KEEP);
    }
  }
  // try again for earlier songs that came through without a cover (at most 2 per check)
  let tries = 0;
  for (const s of state.recent) {
    if (tries >= 2) break;
    const old = s.art && s.lv !== 2; // found with the old, looser matching: check it once more
    if ((s.art && !old) || (!old && (s.tries || 0) >= 3)) continue;
    tries++;
    const info = await lookup(s.artist, s.title);
    s.tries = (s.tries || 0) + 1;
    if (old) { delete s.art; delete s.apple; delete s.album; delete s.year; s.lv = 2; }
    if (info.art) Object.assign(s, info);
  }
  await st.setJSON(KEY, state);
  return state;
}

export async function read() {
  return (await store().get(KEY, { type: "json" })) || { recent: [] };
}
