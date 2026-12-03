// Keep test copies of the site out of Google.
// Only www.sentimentalradio.co.uk / sentimentalradio.co.uk may be indexed.
export default async (request, context) => {
  const res = await context.next();
  const host = new URL(request.url).hostname;
  if (host !== "www.sentimentalradio.co.uk" && host !== "sentimentalradio.co.uk") {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return res;
};
export const config = { path: "/*" };
