// GET /api/nowplaying  ->  { onair, recent[24], checked }
// GET /api/nowplaying?from=ISO&to=ISO  ->  songs played in that window (playlist search, last 7 days)
import { read, poll, isSong } from "../lib/np.mjs";

export default async (req) => {
  const u = new URL(req.url);
  let s = await read();
  const age = s.checked ? Date.now() - Date.parse(s.checked) : Infinity;
  if (age > 150000 || u.searchParams.has("refresh")) s = await poll(); // safety net if the schedule is late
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
      "netlify-cdn-cache-control": "public, s-maxage=30, stale-while-revalidate=30",
      "access-control-allow-origin": "*",
    },
  });
};

export const config = { path: "/api/nowplaying" };
