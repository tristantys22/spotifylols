import { getUserPlaylists } from "../../lib/spotify";
import { withSpotifyToken } from "../../lib/auth";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const playlists = await withSpotifyToken(req, res, (token) => getUserPlaylists(token));
    res.status(200).json({ playlists });
  } catch (err) {
    if (err.code === "UNAUTHORIZED" || err.code === "NOT_CONNECTED") {
      res.status(401).json({ error: "Not connected to Spotify", code: "NOT_CONNECTED" });
      return;
    }
    res.status(400).json({ error: err.message });
  }
}
