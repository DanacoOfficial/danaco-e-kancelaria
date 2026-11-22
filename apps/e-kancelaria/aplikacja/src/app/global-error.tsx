// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

// Ostatnia siatka bezpieczeństwa: błąd w samym layoucie głównym. Zastępuje cały dokument, więc ma własne
// <html> i <body>, a style są inline — nic tu nie zależy od layoutu, fontów ani arkuszy witryny.
export default function BladGlobalny({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pl">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0C1F14",
          color: "#F4F1EA",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <main id="main-content" style={{ maxWidth: 520 }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Nie udało się wyświetlić strony</h1>
          <p style={{ lineHeight: 1.6, margin: "0 0 24px", opacity: 0.85 }}>
            Wystąpił chwilowy błąd. Spróbuj ponownie za chwilę. Jeśli błąd się powtarza, napisz na adres{" "}
            <a href="mailto:support@e-kancelaria.app" style={{ color: "#D4B060" }}>support@e-kancelaria.app</a>.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{ padding: "12px 20px", borderRadius: 8, border: 0, background: "#2D6B48", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
            >
              Spróbuj ponownie
            </button>
            {/* Zwykły odsyłacz: Link z next/link wymaga kontekstu routera, którego przy błędzie layoutu może nie być. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{ padding: "12px 20px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.35)", color: "#F4F1EA", fontWeight: 600, fontSize: 14, textDecoration: "none" }}
            >
              Wróć na stronę główną
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
