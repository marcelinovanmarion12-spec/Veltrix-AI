"use client";
// Last-resort error screen (also catches errors thrown in layouts).
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#0b0717", color: "#ede9fe", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ maxWidth: 520, padding: 24 }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>Something went wrong</h1>
          <p style={{ color: "#fda4af", wordBreak: "break-word" }}>{error.message || "Unknown error"}</p>
          {error.digest && <p style={{ fontSize: 12, opacity: 0.6 }}>Error ID: {error.digest}</p>}
          <button onClick={() => reset()} style={{ marginTop: 12, padding: "8px 16px", borderRadius: 8, background: "#7c3aed", color: "white", border: 0, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
