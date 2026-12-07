// Send www.sentimentalradio.co.uk to sentimentalradio.co.uk (the main address), and keep test copies of the site out of Google.
const MAIN = "sentimentalradio.co.uk";
const OTHER = "www.sentimentalradio.co.uk";
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === OTHER) {
    url.hostname = MAIN;
    return Response.redirect(url.toString(), 301);
  }
  const res = await context.next();
  // Old AIIR /artist/... addresses with no page of their own go to "What was that song?"
  if (res.status === 404 && url.pathname.startsWith("/artist/")) {
    return Response.redirect(url.origin + "/played/", 302);
  }
  if (url.hostname !== MAIN) {
    const r = new Response(res.body, res);
    r.headers.set("X-Robots-Tag", "noindex, nofollow");
    return r;
  }
  return res;
}
