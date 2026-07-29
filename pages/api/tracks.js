import { getPlaylistTracks } from "../../lib/spotify";
import { parseCookies, buildAuthCookies, refreshAccessToken } from "../../lib/auth";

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

  const cookies = parseCookies(req);
  let accessToken = cookies.spotify_access_token;
  const refreshToken = cookies.spotify_refresh_token;

  if (!accessToken && !refreshToken) {
    res.status(401).json({ error: "Not connected to Spotify", code: "NOT_CONNECTED" });
    return;
  }

  try {
    if (!accessToken && refreshToken) {
      const data = await refreshAccessToken(refreshToken);
      accessToken = data.access_token;
      res.setHeader(
        "Set-Cookie",
        buildAuthCookies(req, {
          accessToken: data.access_token,
          refreshToken: data.refresh_token || refreshToken,
          expiresIn: data.expires_in,
        })
      );
    }

    let tracks;
    try {
      tracks = await getPlaylistTracks(playlistUrl, accessToken);
    } catch (err) {
      if (err.code === "UNAUTHORIZED" && refreshToken) {
        const data = await refreshAccessToken(refreshToken);
        accessToken = data.access_token;
        res.setHeader(
          "Set-Cookie",
          buildAuthCookies(req, {
            accessToken: data.access_token,
            refreshToken: data.refresh_token || refreshToken,
            expiresIn: data.expires_in,
          })
        );
        tracks = await getPlaylistTracks(playlistUrl, accessToken);
      } else {
        throw err;
      }
    }

    res.status(200).json({ tracks });
  } catch (err) {
    if (err.code === "UNAUTHORIZED") {
      res.status(401).json({ error: "Spotify session expired, please reconnect", code: "NOT_CONNECTED" });
      return;
    }
    res.status(400).json({ error: err.message });
  }
}
