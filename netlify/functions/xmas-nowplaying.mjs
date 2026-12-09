// GET /api/xmas  ->  Sentimental Christmas { onair, last, recent[], checked }
import { readXmas, pollXmas, shape } from "../lib/xmas.mjs";

export default async () => {
  let s = await readXmas();
  const age = s.checked ? Date.now() - Date.parse(s.checked) : Infinity;
  if (age > 20000) s = await pollXmas();
  return new Response(JSON.stringify(shape(s)), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=10",
      "netlify-cdn-cache-control": "public, s-maxage=15, stale-while-revalidate=15",
      "access-control-allow-origin": "*",
    },
  });
};

export const config = { path: "/api/xmas" };
