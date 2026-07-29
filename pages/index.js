import { useState, useEffect, useCallback } from "react";

function formatDate(isoDate) {
  if (!isoDate) return "";
  const [, month, day] = isoDate.split("-");
  return `${day}/${month}`;
}

function buildOutput({ count, date, tracks }) {
  const header = `Choose ${count} songs from the list and put an emoji beside it (e.g. Shut Up and Dance - WALK THE MOON 🔥) by ${formatDate(date)}`;
  const lines = tracks.map((t) => `• ${t.title} - ${t.artist}`);
  return [header, ...lines].join("\n");
}

export default function Home() {
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [count, setCount] = useState("");
  const [date, setDate] = useState("");
  const [tracks, setTracks] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [connected, setConnected] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [playlists, setPlaylists] = useState(null);
  const [loadingPlaylists, setLoadingPlaylists] = useState(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);

  const loadPlaylists = useCallback(() => {
    setLoadingPlaylists(true);
    fetch("/api/playlists")
      .then((res) => res.json())
      .then((data) => {
        if (data.playlists) setPlaylists(data.playlists);
      })
      .finally(() => setLoadingPlaylists(false));
  }, []);

  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data) => {
        setConnected(data.connected);
        if (data.connected) loadPlaylists();
      })
      .finally(() => setCheckingStatus(false));

    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
      setError(`Spotify connection failed: ${params.get("error")}`);
    }
    if (params.get("connected") || params.get("error")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [loadPlaylists]);

  const fetchTracksFor = useCallback(async (url) => {
    setError("");
    setCopied(false);
    setLoading(true);
    setTracks(null);
    try {
      const res = await fetch("/api/tracks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playlistUrl: url }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "NOT_CONNECTED") setConnected(false);
        throw new Error(data.error || "Something went wrong");
      }
      if (data.tracks.length === 0) throw new Error("No tracks found in that playlist");
      setTracks(data.tracks);
      setCount((prev) => prev || String(data.tracks.length));
      setDate((prev) => prev || new Date().toISOString().slice(0, 10));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  function handleFetch(e) {
    e.preventDefault();
    fetchTracksFor(playlistUrl);
  }

  function handleSelectPlaylist(p) {
    setSelectedPlaylistId(p.id);
    setPlaylistUrl(p.url);
    fetchTracksFor(p.url);
  }

  const output = tracks ? buildOutput({ count, date, tracks }) : "";

  async function handleCopy() {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <main style={styles.main}>
      <h1 style={styles.h1}>Spotify Playlist → Song List</h1>

      {!checkingStatus && !connected && (
        <div style={styles.connectBox}>
          <p>Spotify now requires you to log in to read playlist tracks.</p>
          <a href="/api/login" style={styles.button}>
            Connect to Spotify
          </a>
        </div>
      )}

      {connected && <p style={styles.connectedNote}>✓ Connected to Spotify</p>}

      {connected && (
        <div style={styles.playlistSection}>
          <div style={styles.playlistHeader}>
            <span>Your playlists</span>
            <button
              type="button"
              style={styles.copyButton}
              onClick={loadPlaylists}
              disabled={loadingPlaylists}
            >
              {loadingPlaylists ? "Loading..." : "Refresh"}
            </button>
          </div>

          {playlists && playlists.length === 0 && !loadingPlaylists && (
            <p style={styles.mutedText}>No playlists found on your account.</p>
          )}

          {playlists && playlists.length > 0 && (
            <div style={styles.playlistGrid}>
              {playlists.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPlaylist(p)}
                  style={{
                    ...styles.playlistCard,
                    ...(selectedPlaylistId === p.id ? styles.playlistCardSelected : {}),
                  }}
                >
                  {p.image ? (
                    <img src={p.image} alt="" style={styles.playlistImage} />
                  ) : (
                    <div style={styles.playlistImagePlaceholder} />
                  )}
                  <span style={styles.playlistName}>{p.name}</span>
                  <span style={styles.mutedText}>{p.trackCount} tracks</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleFetch} style={styles.form}>
        <label style={styles.label}>
          ...or paste a playlist URL directly
          <input
            style={styles.input}
            type="text"
            required
            placeholder="https://open.spotify.com/playlist/..."
            value={playlistUrl}
            onChange={(e) => {
              setPlaylistUrl(e.target.value);
              setSelectedPlaylistId(null);
            }}
          />
        </label>

        <div style={styles.row}>
          <label style={styles.label}>
            Number of songs (X)
            <input
              style={styles.input}
              type="text"
              placeholder="e.g. 5"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </label>
          <label style={styles.label}>
            Due date
            <input
              style={styles.input}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>

        <button style={styles.button} type="submit" disabled={loading || !connected}>
          {loading ? "Fetching..." : "Fetch tracks"}
        </button>
      </form>

      {error && <p style={styles.error}>{error}</p>}

      {tracks && (
        <div style={styles.outputBlock}>
          <div style={styles.outputHeader}>
            <span>{tracks.length} tracks loaded</span>
            <button style={styles.copyButton} onClick={handleCopy}>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
          <pre style={styles.pre}>{output}</pre>
        </div>
      )}
    </main>
  );
}

const styles = {
  main: {
    maxWidth: 720,
    margin: "0 auto",
    padding: "2rem 1rem",
    fontFamily: "system-ui, sans-serif",
  },
  h1: { fontSize: "1.5rem", marginBottom: "1.5rem" },
  form: { display: "flex", flexDirection: "column", gap: "1rem" },
  row: { display: "flex", gap: "1rem", flexWrap: "wrap" },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
    fontSize: "0.9rem",
    flex: 1,
    minWidth: 150,
  },
  input: {
    padding: "0.5rem",
    fontSize: "1rem",
    border: "1px solid #ccc",
    borderRadius: 6,
  },
  button: {
    padding: "0.6rem 1rem",
    fontSize: "1rem",
    background: "#1DB954",
    color: "white",
    border: "none",
    borderRadius: 6,
    cursor: "pointer",
    width: "fit-content",
    textDecoration: "none",
    display: "inline-block",
  },
  connectBox: {
    background: "#fff3cd",
    border: "1px solid #ffe69c",
    borderRadius: 8,
    padding: "1rem",
    marginBottom: "1.5rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    alignItems: "flex-start",
  },
  connectedNote: {
    color: "#1DB954",
    fontSize: "0.9rem",
    marginBottom: "1rem",
  },
  playlistSection: { marginBottom: "1.5rem" },
  playlistHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "0.75rem",
    fontSize: "0.9rem",
  },
  playlistGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
    gap: "0.75rem",
    maxHeight: 360,
    overflowY: "auto",
    padding: "0.25rem",
  },
  playlistCard: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "0.35rem",
    padding: "0.6rem",
    border: "1px solid #ddd",
    borderRadius: 8,
    background: "white",
    cursor: "pointer",
    textAlign: "left",
    fontFamily: "inherit",
  },
  playlistCardSelected: {
    border: "2px solid #1DB954",
  },
  playlistImage: {
    width: "100%",
    aspectRatio: "1 / 1",
    objectFit: "cover",
    borderRadius: 4,
  },
  playlistImagePlaceholder: {
    width: "100%",
    aspectRatio: "1 / 1",
    borderRadius: 4,
    background: "#eee",
  },
  playlistName: {
    fontSize: "0.85rem",
    fontWeight: 600,
    lineHeight: 1.2,
  },
  mutedText: { fontSize: "0.75rem", color: "#777" },
  error: { color: "#c0392b", marginTop: "1rem" },
  outputBlock: { marginTop: "2rem" },
  outputHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "0.5rem",
  },
  copyButton: {
    padding: "0.3rem 0.8rem",
    fontSize: "0.85rem",
    cursor: "pointer",
    border: "1px solid #ccc",
    borderRadius: 6,
    background: "white",
  },
  pre: {
    background: "#f5f5f5",
    padding: "1rem",
    borderRadius: 8,
    whiteSpace: "pre-wrap",
    fontFamily: "monospace",
    fontSize: "0.95rem",
  },
};
