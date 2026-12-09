// GET /api/xmas  ->  Sentimental Christmas { onair, last, recent[], checked }
// Cloudflare Pages version of netlify/functions/xmas-nowplaying.mjs.
// Kept fresh every minute by the tick Worker (via /api/nowplaying?refresh=1, see nowplaying.js), and here if older than 20 s.
import { readXmas, pollXmas, shape } from "../_lib/xmas.js";

export async function onRequestGet({ request, env }) {
  if (!env.DB && !env.NP) return new Response(JSON.stringify({ live: false, recent: [], error: "DB not bound" }), { status: 500, headers: { "content-type": "application/json" } });
  const u = new URL(request.url);
  let s = await readXmas(env);
  const age = s.checked ? Date.now() - Date.parse(s.checked) : Infinity;
  if (age > 20000 || u.searchParams.has("refresh")) s = await pollXmas(env);
  return new Response(JSON.stringify(shape(s)), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=10",
      "access-control-allow-origin": "*",
    },
  });
}
