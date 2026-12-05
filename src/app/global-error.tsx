"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Georgia, serif", background: "#f4f0e7", color: "#1c1915" }}>
        <main style={{ maxWidth: 640, margin: "0 auto", padding: "4rem 1rem" }}>
          <p style={{ letterSpacing: "0.14em", textTransform: "uppercase", fontSize: 12 }}>500</p>
          <h1 style={{ fontSize: 40, marginTop: 8 }}>The desk hit an error.</h1>
          <p>The root layout did not render. Retry, or go back to the home page.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: "0.5rem 1rem" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
