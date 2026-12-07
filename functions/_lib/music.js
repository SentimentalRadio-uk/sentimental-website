// Music search for album art: Apple first, then Deezer.
// Apple's search refuses most requests from Cloudflare's shared servers (429 "rate limit"), Deezer doesn't (tested 7 Dec 2026).
// Always returns Apple-style results: { results: [{ artistName, trackName, collectionName, artworkUrl100, trackViewUrl, releaseDate }] }
export async function searchMusic(term, entity) {
  try {
    const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=${entity}&limit=15&country=GB`);
    if (r.ok) { const d = await r.json(); if ((d.results || []).length) return d; }
  } catch (e) { /* fall through to Deezer */ }
  try {
    const kind = entity === "album" ? "album" : "track";
    const r = await fetch(`https://api.deezer.com/search/${kind}?q=${encodeURIComponent(term)}&limit=15`);
    if (!r.ok) return { results: [] };
    const d = await r.json();
    return {
      results: (d.data || []).map((x) => kind === "album"
        ? { artistName: (x.artist && x.artist.name) || "", collectionName: x.title || "", artworkUrl100: x.cover_big || x.cover_xl || "" }
        : { artistName: (x.artist && x.artist.name) || "", trackName: x.title || "", collectionName: (x.album && x.album.title) || "", artworkUrl100: (x.album && (x.album.cover_big || x.album.cover_xl)) || "", trackViewUrl: "", releaseDate: "" }),
    };
  } catch (e) { return { results: [] }; }
}
