export function parseCookies(req) {
  const header = req.headers.cookie;
  const cookies = {};
  if (!header) return cookies;
  for (const pair of header.split(";")) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    cookies[key] = decodeURIComponent(value);
  }
  return cookies;
}

export function getRedirectUri(req) {
  const host = req.headers.host;
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const protocol = isLocal ? "http" : "https";
  return `${protocol}://${host}/api/callback`;
}

function cookieFlags(req, maxAge) {
  const host = req.headers.host;
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const secure = isLocal ? "" : " Secure;";
  return `Path=/; Max-Age=${maxAge}; HttpOnly;${secure} SameSite=Lax`;
}

export function buildAuthCookies(req, { accessToken, refreshToken, expiresIn }) {
  const cookies = [
    `spotify_access_token=${encodeURIComponent(accessToken)}; ${cookieFlags(req, expiresIn)}`,
  ];
  if (refreshToken) {
    cookies.push(
      `spotify_refresh_token=${encodeURIComponent(refreshToken)}; ${cookieFlags(req, 60 * 60 * 24 * 30)}`
    );
  }
  return cookies;
}

export async function exchangeCodeForToken(req, code) {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: getRedirectUri(req),
    }),
  });

  if (!res.ok) {
    throw new Error(`Token exchange failed: ${res.status}`);
  }

  return res.json();
}

export async function refreshAccessToken(refreshToken) {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    throw new Error(`Token refresh failed: ${res.status}`);
  }

  return res.json();
}

export async function withSpotifyToken(req, res, fn) {
  const cookies = parseCookies(req);
  let accessToken = cookies.spotify_access_token;
  const refreshToken = cookies.spotify_refresh_token;

  if (!accessToken && !refreshToken) {
    const err = new Error("Not connected to Spotify");
    err.code = "NOT_CONNECTED";
    throw err;
  }

  async function refresh() {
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

  if (!accessToken && refreshToken) {
    await refresh();
  }

  try {
    return await fn(accessToken);
  } catch (err) {
    if (err.code === "UNAUTHORIZED" && refreshToken) {
      await refresh();
      return await fn(accessToken);
    }
    throw err;
  }
}
