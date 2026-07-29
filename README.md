# Spotify Playlist → Song List

Paste a public Spotify playlist URL and get a formatted song list:

```
CHOOSE 5 SONGS BY AESPA!! (29 JUN)
• Spicy - AESPA
• Supernova - AESPA
...
```

## 1. Create a Spotify app (for API access)

1. Go to https://developer.spotify.com/dashboard and log in.
2. Click **Create app**. Fill in any name/description. Redirect URI isn't
   used by this app, so anything valid (e.g. `http://localhost:3000`) works.
3. Once created, open **Settings** and copy the **Client ID** and **Client Secret**.

## 2. Run locally

```bash
npm install
cp .env.local.example .env.local   # then fill in your Client ID/Secret
npm run dev
```

Visit http://localhost:3000.

## 3. Deploy to Vercel

1. Push this repo to GitHub.
2. Go to https://vercel.com/new and import the GitHub repo.
3. In the Vercel project's **Settings → Environment Variables**, add:
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
4. Deploy. Vercel auto-redeploys on every push to the connected branch.

The Spotify credentials only ever live server-side (in the `/api/tracks`
serverless function) — they're never exposed to the browser.

## Notes

- Only **public** playlists work (the app uses the Client Credentials flow,
  which has no access to private/collaborative playlists).
- Number of songs, artist name, and date are auto-filled from the playlist
  (song count, most frequent artist, today's date) but are editable before
  copying the output.
