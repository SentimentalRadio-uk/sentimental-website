// Runs every minute: reads the song title from the Sentimental Radio stream and keeps the playlist.
import { poll } from "../lib/np.mjs";

export default async () => {
  const s = await poll();
  console.log("nowplaying", s.error || s.raw);
};

export const config = { schedule: "* * * * *" };
