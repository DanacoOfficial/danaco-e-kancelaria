// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { X, ArrowRight } from "lucide-react";
import { NAJTANSZY_PAKIET } from "@/data/plans";
import { ZDARZENIE_ZGODY, czyJestZgoda } from "@/lib/zgoda-cookies";

const KLUCZ_ZAMKNIECIA = "pasek_cta_zamkniety";

// Pasek pojawia się dopiero po decyzji o cookies: wcześniej leżał na przyciskach banera zgody
// (UX-WYDAJNOSC-1). Zamknięcie obowiązuje do końca sesji przeglądarki.
const subskrybujZgode = (zmiana: () => void) => {
  window.addEventListener(ZDARZENIE_ZGODY, zmiana);
  return () => window.removeEventListener(ZDARZENIE_ZGODY, zmiana);
};

function zamknietyWSesji(): boolean {
  try {
    return typeof sessionStorage !== "undefined" && Boolean(sessionStorage.getItem(KLUCZ_ZAMKNIECIA));
  } catch {
    return false;
  }
}

export default function MobileCtaBar() {
  const zgoda = useSyncExternalStore(subskrybujZgode, () => czyJestZgoda(), () => false);
  const [visible, setVisible] = useState(false);
  // Pasek startuje ukryty (visible=false), więc odczyt sesji przy pierwszym renderze nie psuje hydracji.
  const [dismissed, setDismissed] = useState(zamknietyWSesji);

  useEffect(() => {
    if (!zgoda || dismissed) return;
    const timer = setTimeout(() => setVisible(true), 2000);
    return () => clearTimeout(timer);
  }, [zgoda, dismissed]);

  if (dismissed || !visible) return null;

  const zamknij = () => {
    setDismissed(true);
    setVisible(false);
    try {
      sessionStorage.setItem(KLUCZ_ZAMKNIECIA, "1");
    } catch { /* tryb prywatny bez sessionStorage */ }
  };

  return (
    <div className="ukryj-bez-zgody md:hidden fixed bottom-0 left-0 right-0 z-50 animate-fade-up">
      {/* Soft shadow gradient above bar */}
      <div className="h-8 bg-gradient-to-t from-black/10 to-transparent pointer-events-none" />
      <div className="bg-[var(--color-brand-dark)] border-t border-white/10 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-3">
        <Link
          href="/zgloszenie"
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--color-brand-gold-dark)] text-white font-bold text-[15px] shadow-lg active:scale-95 transition-transform"
        >
          Rozpocznij analizę · od {NAJTANSZY_PAKIET.price} zł netto
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <button
          onClick={zamknij}
          aria-label="Zamknij pasek"
          className="p-3 rounded-lg text-white/70 hover:text-white transition-colors shrink-0"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
