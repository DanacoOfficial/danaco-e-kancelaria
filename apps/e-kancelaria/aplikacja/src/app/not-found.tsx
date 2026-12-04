// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

// Bez własnego tytułu strona błędu przedstawiała się w karcie przeglądarki
// i w historii jako strona główna — mylące przy powrocie do zakładki.
export const metadata: Metadata = {
  title: "Nie znaleziono strony",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 flex items-center justify-center bg-[var(--color-bg-hero)] min-h-screen">
        <div className="text-center px-6 py-24">
          {/* Number */}
          <div
            aria-hidden="true"
            data-numer="404"
            className="numer-tla text-[10rem] md:text-[14rem] font-bold leading-none mb-6 select-none"
            style={{
              fontFamily: "var(--font-display)",
              color: "var(--color-brand-primary)",
              opacity: 0.12,
            }}
          />

          {/* Content — overlapping */}
          <div className="-mt-20 md:-mt-28 relative z-10">
            <div className="flex items-center justify-center gap-3 mb-6">
              <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-gold)]">
                Strona nie istnieje
              </span>
              <div className="w-8 h-px bg-[var(--color-brand-gold)]" />
            </div>

            <h1
              className="text-4xl md:text-5xl font-bold font-display mb-5"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--color-text-light)",
              }}
            >
              Nie znaleziono strony
            </h1>

            <p
              className="text-lg mb-10 max-w-md mx-auto leading-relaxed"
              style={{ color: "var(--color-text-light-secondary)" }}
            >
              Wpisany adres nie istnieje lub strona została przeniesiona.
            </p>

            <div className="flex flex-wrap gap-4 justify-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-white transition-colors"
                style={{ background: "var(--color-brand-primary)" }}
              >
                Strona główna
              </Link>
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] font-semibold border transition-colors"
                style={{
                  borderColor: "rgba(174,138,56,0.4)",
                  color: "var(--color-brand-gold)",
                }}
              >
                Złóż sprawę →
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
