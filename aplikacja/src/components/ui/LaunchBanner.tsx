"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

const STORAGE_KEY = "welcome_banner_dismissed_v2";

export default function LaunchBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY)) return;
    // Pełnoekranowe okno zasłaniało treść każdej podstrony zaraz po wejściu z wyszukiwarki
    // (Google obniża takie strony; było też elementem LCP). Tylko strona główna, bez wejść z zewnątrz.
    if (window.location.pathname !== "/") return;
    if (document.referrer && !document.referrer.startsWith(window.location.origin)) return;
    const timer = setTimeout(() => setVisible(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  function dismiss() {
    setVisible(false);
    sessionStorage.setItem(STORAGE_KEY, "1");
  }

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ zIndex: "var(--z-modal)", background: "rgba(12, 31, 20, 0.5)" }}
      onClick={dismiss}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-[var(--radius-modal)] shadow-xl animate-scale-in text-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gold top accent line */}
        <div className="h-1 w-full bg-gradient-to-r from-[var(--color-brand-400)] via-[var(--color-brand-gold)] to-[var(--color-brand-400)]" />

        <div className="px-8 pt-8 pb-8">
          {/* Logo */}
          <div className="mb-5">
            <span className="text-2xl font-bold text-[var(--color-brand-primary)]">
              e-kancelaria
            </span>
            <span className="text-2xl font-bold text-[var(--color-brand-gold-ink)]">
              .app
            </span>
          </div>

          {/* Sparkles icon */}
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-brand-50)]">
            <Sparkles size={28} className="text-[var(--color-brand-600)]" />
          </div>

          {/* Heading */}
          <h2
            className="text-2xl font-bold text-[var(--color-brand-700)] mb-3 font-display"
          >
            Witaj w e-kancelaria.app
          </h2>

          {/* Body */}
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-2">
            Otrzymaj profesjonalną analizę swojej sprawy prawnej — opartą
            o{"\u00A0"}aktualne ustawy i{"\u00A0"}orzecznictwo Sądu Najwyższego.
            Wynik w kilka minut.
          </p>
          <p className="text-[var(--color-brand-gold-ink)] font-semibold mb-6">
            Sprawdź, jak możemy Ci pomóc.
          </p>

          {/* CTA */}
          <Link
            href="/zgloszenie"
            onClick={dismiss}
            className="inline-flex items-center justify-center px-8 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-base hover:bg-[var(--color-brand-primary-hover)] transition-colors cursor-pointer"
          >
            Rozpocznij analizę
          </Link>

          {/* Secondary dismiss — gold outline button */}
          <button
            onClick={dismiss}
            className="mt-3 inline-flex items-center justify-center px-8 py-3 rounded-[var(--radius-button)] border-2 border-[var(--color-brand-gold)] text-[var(--color-brand-gold)] font-semibold text-base bg-transparent hover:bg-[var(--color-brand-gold)] hover:text-white transition-colors cursor-pointer"
          >
            Rozejrzyj się najpierw
          </button>
        </div>
      </div>
    </div>
  );
}
