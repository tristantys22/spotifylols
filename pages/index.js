import { useState } from "react";

function buildOutput({ count, artist, date, tracks }) {
  const header = `CHOOSE ${count} SONGS BY ${artist.toUpperCase()}!! (${date})`;
  const lines = tracks.map((t) => `• ${t.title} - ${t.artist}`);
  return [header, ...lines].join("\n");
}

export default function Home() {
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [count, setCount] = useState("");
  const [artist, setArtist] = useState("");
  const [date, setDate] = useState("");
  const [tracks, setTracks] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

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
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      if (data.tracks.length === 0) throw new Error("No tracks found in that playlist");
      setTracks(data.tracks);
      if (!count) setCount(String(data.tracks.length));
      if (!artist) {
        const counts = {};
        for (const t of data.tracks) counts[t.artist] = (counts[t.artist] || 0) + 1;
        const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
        if (top) setArtist(top[0]);
      }
      if (!date) {
        setDate(
          new Date()
            .toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
            .toUpperCase()
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const output = tracks ? buildOutput({ count, artist, date, tracks }) : "";

  async function handleCopy() {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <main style={styles.main}>
      <h1 style={styles.h1}>Spotify Playlist → Song List</h1>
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
            Artist name
            <input
              style={styles.input}
              type="text"
              placeholder="e.g. AESPA"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
            />
          </label>
          <label style={styles.label}>
            Date
            <input
              style={styles.input}
              type="text"
              placeholder="e.g. 29 JUN"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>

        <button style={styles.button} type="submit" disabled={loading}>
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
  },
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
