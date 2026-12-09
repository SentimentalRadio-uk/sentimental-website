// Runs every minute while Sentimental Christmas is on: keeps its recently-played list and cover art up to date.
import { pollXmas } from "../lib/xmas.mjs";

export default async () => {
  const now = new Date();
  if (now > new Date("2026-12-26T01:00:00Z")) return; // season over
  const s = await pollXmas();
  console.log("xmas", s.error || s.raw);
};

export const config = { schedule: "* * * * *" };
