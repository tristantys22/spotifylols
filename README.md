# Spotify Playlist → Song List

Paste a Spotify playlist URL and get a formatted song list:

```
Choose 5 by 29/07/2026:
• Song A
• Song B
...
```

As of Spotify's February/March 2026 API changes, reading playlist tracks
requires the requesting user to be logged in (Client Credentials alone is
no longer enough) — so this app has you log in with your own Spotify
account before fetching a playlist.

## 1. Create a Spotify app (for API access)

1. Go to https://developer.spotify.com/dashboard and log in.
2. Click **Create app**. Fill in any name/description.
3. Under **Redirect URIs**, add:
   - `http://localhost:3000/api/callback` (for local dev)
   - `https://<your-vercel-domain>/api/callback` (for production, e.g.
     `https://spotifylols.vercel.app/api/callback`)
4. Once created, open **Settings** and copy the **Client ID** and **Client Secret**.

The app owner's Spotify account must have an active **Premium** subscription
— Spotify now requires this for apps in Development Mode.

## 2. Run locally

```bash
npm install
cp .env.local.example .env.local   # then fill in your Client ID/Secret
npm run dev
```

Visit http://localhost:3000, click **Connect to Spotify**, log in, then fetch a playlist.

## 3. Deploy to Vercel

1. Push this repo to GitHub.
2. Go to https://vercel.com/new and import the GitHub repo.
3. In the Vercel project's **Settings → Environment Variables**, add:
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
4. Deploy.
5. Make sure the Redirect URI in the Spotify app dashboard exactly matches
   your deployed domain, e.g. `https://spotifylols.vercel.app/api/callback`
   (see step 1.3 above) — otherwise login will fail with a redirect URI
   mismatch error.

The Spotify credentials only ever live server-side — they're never exposed
to the browser. The user's Spotify access/refresh tokens are stored in
HttpOnly cookies.

## Notes

- Works with your own playlists (including private/collaborative ones you
  can access) since you're logged in as yourself, not using app-only access.
- Number of songs and due date are auto-filled from the playlist (song
  count, today's date) but are editable before copying the output.
- If you ever see "Spotify session expired," just click **Connect to
  Spotify** again.
