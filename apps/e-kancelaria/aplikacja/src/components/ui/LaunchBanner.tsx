// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Sparkles, X } from "lucide-react";
import { ZDARZENIE_ZGODY, czyJestZgoda } from "@/lib/zgoda-cookies";
import { HASLO_CZASU_ANALIZY } from "@/data/czas-realizacji";

const STORAGE_KEY = "welcome_banner_dismissed_v2";

// Natywne <dialog> z showModal(): Escape, zamknięcie tła dla czytników i zwrot fokusu
// zapewnia przeglądarka (UX-WYDAJNOSC-4). Powitanie wchodzi dopiero po decyzji o cookies.
export default function LaunchBanner() {
  const [visible, setVisible] = useState(false);
  const okno = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY)) return;
    } catch { return; }
    // Pełnoekranowe okno zasłaniało treść każdej podstrony zaraz po wejściu z wyszukiwarki
    // (Google obniża takie strony; było też elementem LCP). Tylko strona główna, bez wejść z zewnątrz.
    if (window.location.pathname !== "/") return;
    if (document.referrer && !document.referrer.startsWith(window.location.origin)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const pokaz = () => { timer = setTimeout(() => setVisible(true), 1000); };
    if (czyJestZgoda()) pokaz();
    else window.addEventListener(ZDARZENIE_ZGODY, pokaz, { once: true });
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(ZDARZENIE_ZGODY, pokaz);
    };
  }, []);

  useEffect(() => {
    const d = okno.current;
    if (visible && d && !d.open) d.showModal();
  }, [visible]);

  function dismiss() {
    okno.current?.close();
    setVisible(false);
    try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch { /* tryb prywatny */ }
  }

  if (!visible) return null;

  return (
    <dialog
      ref={okno}
      aria-labelledby="powitanie-tytul"
      aria-describedby="powitanie-opis"
      onCancel={(e) => { e.preventDefault(); dismiss(); }}
      onClick={(e) => { if (e.target === e.currentTarget) dismiss(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md p-0 bg-white rounded-[var(--radius-modal)] shadow-xl animate-scale-in text-center overflow-hidden backdrop:bg-[var(--color-overlay-soft)]"
    >
      {/* Gold top accent line */}
      <div className="h-1 w-full bg-gradient-to-r from-[var(--color-brand-400)] via-[var(--color-brand-gold)] to-[var(--color-brand-400)]" />

      <button
        type="button"
        onClick={dismiss}
        aria-label="Zamknij powitanie"
        className="absolute top-3 right-3 p-2.5 rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-bg-surface-2)] transition-colors"
      >
        <X size={18} />
      </button>

      <div className="px-8 pt-8 pb-8">
        {/* Logo */}
        <div className="mb-5" aria-hidden="true">
          <span className="text-2xl font-bold text-[var(--color-brand-primary)]">
            e-kancelaria
          </span>
          <span className="text-2xl font-bold text-[var(--color-brand-gold-ink)]">
            .app
          </span>
        </div>

        {/* Sparkles icon */}
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-brand-50)]" aria-hidden="true">
          <Sparkles size={28} className="text-[var(--color-brand-600)]" />
        </div>

        <h2
          id="powitanie-tytul"
          className="text-2xl font-bold text-[var(--color-brand-700)] mb-3 font-display"
        >
          Witaj w e-kancelaria.app
        </h2>

        <div id="powitanie-opis">
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-2">
            Otrzymaj profesjonalną analizę swojej sprawy prawnej — opartą
            o{"\u00A0"}aktualne ustawy i{"\u00A0"}orzecznictwo Sądu Najwyższego.
            {" "}{HASLO_CZASU_ANALIZY}.
          </p>
          <p className="text-[var(--color-brand-gold-ink)] font-semibold mb-6">
            Sprawdź, jak możemy Ci pomóc.
          </p>
        </div>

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
          type="button"
          onClick={dismiss}
          className="mt-3 inline-flex items-center justify-center px-8 py-3 rounded-[var(--radius-button)] border-2 border-[var(--color-brand-gold-ink)] text-[var(--color-brand-gold-ink)] font-semibold text-base bg-transparent hover:bg-[var(--color-brand-gold-ink)] hover:text-white transition-colors cursor-pointer"
        >
          Rozejrzyj się najpierw
        </button>
      </div>
    </dialog>
  );
}
