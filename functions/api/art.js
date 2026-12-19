// GET /api/art?u=<https://...dzcdn.net/...jpg>  ->  the song picture, served from our own address
// (some browsers / blockers refuse the Deezer address directly, which left the "playing now" picture blank)
export async function onRequestGet({ request }) {
  const u = new URL(request.url).searchParams.get("u") || "";
  let t;
  try { t = new URL(u); } catch (e) { return new Response("bad address", { status: 400 }); }
  if (t.protocol !== "https:" || !/(^|\.)dzcdn\.net$/.test(t.hostname)) return new Response("not allowed", { status: 400 });
  const r = await fetch(t.toString(), { cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) return new Response("not found", { status: 404 });
  const ct = r.headers.get("content-type") || "";
  if (!ct.startsWith("image/")) return new Response("not an image", { status: 415 });
  return new Response(r.body, { headers: { "content-type": ct, "cache-control": "public, max-age=86400" } });
}
