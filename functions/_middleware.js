// Keep test copies of the site out of Google. Only sentimentalradio.co.uk / www.sentimentalradio.co.uk may be indexed.
export async function onRequest(context) {
  const res = await context.next();
  const host = new URL(context.request.url).hostname;
  if (host !== "www.sentimentalradio.co.uk" && host !== "sentimentalradio.co.uk") {
    const r = new Response(res.body, res);
    r.headers.set("X-Robots-Tag", "noindex, nofollow");
    return r;
  }
  return res;
}
