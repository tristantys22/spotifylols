import { useState, useEffect } from "react";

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

  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data) => setConnected(data.connected))
      .finally(() => setCheckingStatus(false));

    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
      setError(`Spotify connection failed: ${params.get("error")}`);
    }
    if (params.get("connected") || params.get("error")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  async function handleFetch(e) {
    e.preventDefault();
    setError("");
    setCopied(false);
    setLoading(true);
    setTracks(null);
    try {
      const res = await fetch("/api/tracks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playlistUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "NOT_CONNECTED") setConnected(false);
        throw new Error(data.error || "Something went wrong");
      }
      if (data.tracks.length === 0) throw new Error("No tracks found in that playlist");
      setTracks(data.tracks);
      if (!count) setCount(String(data.tracks.length));
      if (!date) setDate(new Date().toISOString().slice(0, 10));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
      <p style={styles.subtitle}>paste a playlist, get a share-ready list</p>

      {!checkingStatus && !connected && (
        <div style={styles.connectBox}>
          <p>Spotify now requires you to log in to read playlist tracks.</p>
          <a href="/api/login" style={styles.button}>
            Connect to Spotify
          </a>
        </div>
      )}

      {connected && <p style={styles.connectedNote}>✓ Connected to Spotify</p>}

      <form onSubmit={handleFetch} style={styles.form}>
        <label style={styles.label}>
          Spotify playlist URL
          <input
            style={styles.input}
            type="text"
            required
            placeholder="https://open.spotify.com/playlist/..."
            value={playlistUrl}
            onChange={(e) => setPlaylistUrl(e.target.value)}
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
    padding: "2.5rem 1rem",
    fontFamily: "'Playfair Display', Georgia, serif",
  },
  h1: {
    fontSize: "2.1rem",
    fontWeight: 700,
    marginBottom: "0.4rem",
    letterSpacing: "0.01em",
  },
  subtitle: {
    fontStyle: "italic",
    fontWeight: 500,
    color: "#555",
    marginTop: 0,
    marginBottom: "2rem",
    borderBottom: "2px solid #1a1a1a",
    paddingBottom: "1rem",
    display: "inline-block",
  },
  form: { display: "flex", flexDirection: "column", gap: "1rem" },
  row: { display: "flex", gap: "1rem", flexWrap: "wrap" },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "0.3rem",
    fontSize: "0.9rem",
    fontWeight: 600,
    flex: 1,
    minWidth: 150,
  },
  input: {
    padding: "0.5rem",
    fontSize: "1rem",
    fontFamily: "'Playfair Display', Georgia, serif",
    border: "1px solid #ccc",
    borderRadius: 6,
  },
  button: {
    padding: "0.65rem 1.3rem",
    fontSize: "0.95rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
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
    fontWeight: 700,
    fontSize: "0.9rem",
    marginBottom: "1rem",
  },
  error: { color: "#c0392b", fontWeight: 600, marginTop: "1rem" },
  outputBlock: { marginTop: "2.5rem" },
  outputHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "0.5rem",
    fontWeight: 700,
  },
  copyButton: {
    padding: "0.3rem 0.8rem",
    fontSize: "0.85rem",
    fontFamily: "'Playfair Display', Georgia, serif",
    fontWeight: 700,
    cursor: "pointer",
    border: "1px solid #1a1a1a",
    borderRadius: 6,
    background: "white",
  },
  pre: {
    background: "#fff",
    padding: "1.25rem",
    borderRadius: 8,
    border: "1px solid #ddd",
    borderLeft: "4px solid #1DB954",
    whiteSpace: "pre-wrap",
    fontFamily: "'Playfair Display', Georgia, serif",
    fontSize: "1.05rem",
    lineHeight: 1.7,
  },
};
