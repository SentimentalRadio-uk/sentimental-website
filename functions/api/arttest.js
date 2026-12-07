// Temporary test: can Cloudflare reach the album-art services? (remove after 7 Dec 2026)
export async function onRequestGet() {
  const out = {};
  const t = async (name, url) => { try { const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; SentimentalRadio/1.0)" } }); const txt = await r.text(); out[name] = r.status + " " + txt.slice(0, 160); } catch (e) { out[name] = "ERR " + e.message; } };
  await t("itunes", "https://itunes.apple.com/search?term=frank%20sinatra%20my%20way&media=music&entity=song&limit=1&country=GB");
  await t("deezer", "https://api.deezer.com/search?q=frank%20sinatra%20my%20way&limit=1");
  await t("musicbrainz", "https://musicbrainz.org/ws/2/recording?query=my%20way%20AND%20artist:sinatra&limit=1&fmt=json");
  return new Response(JSON.stringify(out, null, 1), { headers: { "content-type": "application/json" } });
}
