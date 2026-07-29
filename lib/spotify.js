function extractPlaylistId(url) {
  const match = url.match(/playlist\/([a-zA-Z0-9]+)/);
  if (!match) {
    throw new Error("Could not find a playlist ID in that URL");
  }
  return match[1];
}

export async function getUserPlaylists(accessToken) {
  const playlists = [];
  let url = "https://api.spotify.com/v1/me/playlists?limit=50";

  while (url) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      if (res.status === 401) {
        const err = new Error("Spotify session expired");
        err.code = "UNAUTHORIZED";
        throw err;
      }
      throw new Error(`Spotify API error: ${res.status}`);
    }

    const data = await res.json();

    for (const p of data.items) {
      if (!p) continue;
      playlists.push({
        id: p.id,
        name: p.name,
        trackCount: p.items?.total ?? p.tracks?.total ?? 0,
        image: p.images?.[0]?.url || null,
        url: p.external_urls?.spotify || `https://open.spotify.com/playlist/${p.id}`,
      });
    }

    url = data.next;
  }

  return playlists;
}

export async function getPlaylistTracks(playlistUrl, accessToken) {
  const playlistId = extractPlaylistId(playlistUrl);

  const tracks = [];
  let url = `https://api.spotify.com/v1/playlists/${playlistId}/items?limit=100&fields=next,items(item(name,artists(name)))`;

  while (url) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      if (res.status === 401) {
        const err = new Error("Spotify session expired");
        err.code = "UNAUTHORIZED";
        throw err;
      }
      if (res.status === 404) {
        throw new Error("Playlist not found. Make sure it's public, or that you're logged in as its owner/collaborator.");
      }
      throw new Error(`Spotify API error: ${res.status}`);
    }

    const data = await res.json();

    for (const entry of data.items) {
      if (!entry.item) continue;
      tracks.push({
        title: entry.item.name,
        artist: entry.item.artists.map((a) => a.name).join(", "),
      });
    }

    url = data.next;
  }

  return tracks;
}
