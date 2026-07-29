import crypto from "crypto";
import { getRedirectUri } from "../../lib/auth";

export default function handler(req, res) {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  if (!clientId) {
    res.status(500).send("Missing SPOTIFY_CLIENT_ID environment variable");
    return;
  }

  const state = crypto.randomBytes(16).toString("hex");
  const host = req.headers.host;
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const secure = isLocal ? "" : " Secure;";

  res.setHeader(
    "Set-Cookie",
    `spotify_auth_state=${state}; Path=/; Max-Age=600; HttpOnly;${secure} SameSite=Lax`
  );

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: "playlist-read-private playlist-read-collaborative",
    redirect_uri: getRedirectUri(req),
    state,
  });

  res.redirect(`https://accounts.spotify.com/authorize?${params.toString()}`);
}
