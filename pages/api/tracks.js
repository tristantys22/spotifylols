import { getPlaylistTracks } from "../../lib/spotify";
import { withSpotifyToken } from "../../lib/auth";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { playlistUrl } = req.body || {};

  if (!playlistUrl || typeof playlistUrl !== "string") {
    res.status(400).json({ error: "playlistUrl is required" });
    return;
  }

  try {
    const tracks = await withSpotifyToken(req, res, (token) => getPlaylistTracks(playlistUrl, token));
    res.status(200).json({ tracks });
  } catch (err) {
    if (err.code === "UNAUTHORIZED" || err.code === "NOT_CONNECTED") {
      res.status(401).json({ error: "Not connected to Spotify", code: "NOT_CONNECTED" });
      return;
    }
    res.status(400).json({ error: err.message });
  }
}
