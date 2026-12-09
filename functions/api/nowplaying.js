// GET /api/nowplaying  ->  { onair, recent[24], checked }
// GET /api/nowplaying?from=ISO&to=ISO  ->  songs played in that window (playlist search, last 7 days)
import { read, poll, isSong } from "../_lib/np.js";
import { pollXmas, SEASON_END } from "../_lib/xmas.js";

export async function onRequestGet({ request, env, waitUntil }) {
  const req = request;
  if (!env.NP && !env.DB) return new Response(JSON.stringify({ live: false, recent: [], error: "KV namespace NP not bound" }), { status: 500, headers: { "content-type": "application/json" } });
  const u = new URL(req.url);
  let s = await read(env);
  const age = s.checked ? Date.now() - Date.parse(s.checked) : Infinity;
  if (age > 150000 || u.searchParams.has("refresh")) s = await poll(env); // safety net if the schedule is late
  // The tick Worker calls ?refresh=1 every minute: also keep Sentimental Christmas up to date while it is on (replaces Netlify's xmas-poll).
  if (u.searchParams.has("refresh") && new Date() < SEASON_END) waitUntil(pollXmas(env).catch(() => {}));
  let recent = (s.recent || []).filter((x) => isSong(x.artist, x.title));
  const from = u.searchParams.get("from"), to = u.searchParams.get("to");
  if (from || to) {
    const a = from ? Date.parse(from) : 0, b = to ? Date.parse(to) : Infinity;
    recent = recent.filter((x) => { const t = Date.parse(x.at); return t >= a && t < b; });
  } else recent = recent.slice(0, 24);
  const body = JSON.stringify({ live: !s.error, checked: s.checked, onair: s.onair || null, recent, error: s.error || null });
  return new Response(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=20",
      "access-control-allow-origin": "*",
    },
  });
}
