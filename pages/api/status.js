import { parseCookies } from "../../lib/auth";

export default function handler(req, res) {
  const cookies = parseCookies(req);
  const connected = Boolean(cookies.spotify_access_token || cookies.spotify_refresh_token);
  res.status(200).json({ connected });
}
