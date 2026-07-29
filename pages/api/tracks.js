import { getPlaylistTracks } from "../../lib/spotify";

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
    const tracks = await getPlaylistTracks(playlistUrl);
    res.status(200).json({ tracks });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}
