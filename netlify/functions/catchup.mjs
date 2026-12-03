// GET /api/catchup -> the latest editions of the three catch-up programmes, read from their sharp-stream RSS feeds
const FEEDS = {
  stardust: "https://feeds.sharp-stream.com/content/care_radio/feed-files/stardust.xml",
  journey: "https://feeds.sharp-stream.com/content/care_radio/feed-files/sentimental_journey.xml",
  gary: "https://feeds.sharp-stream.com/content/care_radio/feed-files/gary_robinsons_al_time_number_ones.rss",
};
const pick = (s, tag) => { const m = s.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i")); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim() : ""; };
const unent = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");

async function one(url) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "SentimentalRadio-Website/1.0" } });
    if (!r.ok) return [];
    const x = await r.text();
    return (x.match(/<item[\s\S]*?<\/item>/gi) || []).slice(0, 10).map((it) => {
      const enc = it.match(/<enclosure[^>]*url="([^"]+)"/i);
      return { title: unent(pick(it, "title")), date: pick(it, "pubDate"), audio: enc ? unent(enc[1]) : "", link: unent(pick(it, "link")) };
    }).filter((i) => i.audio || i.link);
  } catch (e) { return []; }
}

export default async () => {
  const keys = Object.keys(FEEDS);
  const lists = await Promise.all(keys.map((k) => one(FEEDS[k])));
  const out = {}; keys.forEach((k, i) => (out[k] = lists[i]));
  return new Response(JSON.stringify(out), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300", "netlify-cdn-cache-control": "public, s-maxage=900, stale-while-revalidate=3600" },
  });
};
export const config = { path: "/api/catchup" };
