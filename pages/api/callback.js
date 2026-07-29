import { parseCookies, buildAuthCookies, exchangeCodeForToken } from "../../lib/auth";

export default async function handler(req, res) {
  const { code, state, error } = req.query;

  if (error) {
    res.redirect(`/?error=${encodeURIComponent(error)}`);
    return;
  }

  const cookies = parseCookies(req);
  if (!state || state !== cookies.spotify_auth_state) {
    res.redirect("/?error=state_mismatch");
    return;
  }

  try {
    const data = await exchangeCodeForToken(req, code);
    const authCookies = buildAuthCookies(req, {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
    });
    res.setHeader("Set-Cookie", [
      ...authCookies,
      "spotify_auth_state=; Path=/; Max-Age=0",
    ]);
    res.redirect("/?connected=1");
  } catch (err) {
    res.redirect(`/?error=${encodeURIComponent(err.message)}`);
  }
}
