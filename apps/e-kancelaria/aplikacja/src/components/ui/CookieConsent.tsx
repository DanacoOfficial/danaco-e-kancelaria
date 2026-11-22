// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useEffect, useState } from "react";
import { Cookie, Shield, X } from "lucide-react";
import { ZDARZENIE_USTAWIEN_ZGODY, ZDARZENIE_ZGODY, wartoscWyboruZgody, zapisZgody, type WyborZgody } from "@/lib/zgoda-cookies";
import { otworzDokumentPrawny } from "@/components/layout/legal-hub-zdarzenie";

export default function CookieConsent() {
  // Pasek jest w HTML od pierwszego renderu; przy zapisanej zgodzie chowa go CSS
  // (html[data-zgoda], skrypt w <head> layoutu) jeszcze przed pierwszym malowaniem.
  // Pokazywany dopiero po hydracji opóźniał LCP podstron o ok. 1,2 s (Lighthouse 07.10.2026).
  const [visible, setVisible] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  // Przycisk „Ustawienia cookies” w stopce (otworzUstawieniaCookies usuwa zapisany wybór): pasek od nowa.
  useEffect(() => {
    const otworz = () => {
      setAnalytics(false);
      setShowSettings(true);
      setVisible(true);
    };
    window.addEventListener(ZDARZENIE_USTAWIEN_ZGODY, otworz);
    return () => window.removeEventListener(ZDARZENIE_USTAWIEN_ZGODY, otworz);
  }, []);

  const accept = (wybor: WyborZgody) => {
    const val = wartoscWyboruZgody(wybor, analytics);
    document.cookie = zapisZgody(val);
    document.documentElement.setAttribute("data-zgoda", "1");
    // Powiadamiamy resztę strony (gating GA4, pasek CTA, powitanie) o zmianie zgody
    try {
      window.dispatchEvent(new CustomEvent(ZDARZENIE_ZGODY, { detail: { value: val } }));
    } catch { /* ignore */ }
    setVisible(false);
  };

  const openPrivacyPolicy = () => {
    otworzDokumentPrawny("prywatnosc");
  };

  if (!visible) return null;

  return (
    // Pasek u dołu bez zaciemnienia strony, niemodalny: region bez przejmowania fokusu.
    <div className="baner-zgody fixed inset-x-0 bottom-0 z-[var(--z-modal)] flex justify-center p-3 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
      <div
        role="region"
        aria-label="Zgoda na pliki cookies"
        className="pointer-events-auto w-full max-w-2xl max-h-[80dvh] overflow-y-auto bg-[var(--color-bg-surface)] rounded-2xl border border-[var(--color-border-subtle)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-5 pt-4 pb-2">
          <div className="w-9 h-9 rounded-xl bg-[var(--color-brand-gold-muted)] flex items-center justify-center">
            <Cookie size={20} className="text-[var(--color-brand-gold-ink)]" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <p className="text-base font-semibold">Szanujemy Twoją prywatność</p>
          </div>
          <button
            onClick={() => accept("niezbedne")}
            className="p-2.5 rounded-lg hover:bg-[var(--color-bg-surface-2)] text-[var(--color-text-muted)] transition-colors"
            aria-label="Zamknij — tylko niezbędne cookies"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 pb-3">
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Używamy plików cookies niezbędnych do działania serwisu oraz
            opcjonalnych cookies analitycznych i reklamowych (pomiar skuteczności
            reklam Google), które pomagają nam ulepszać platformę. Szczegóły znajdziesz w{" "}
            <button
              onClick={openPrivacyPolicy}
              className="text-[var(--color-brand-primary)] font-medium underline underline-offset-2"
            >
              Polityce prywatności
            </button>
            .{" "}
            <button
              onClick={() => setShowSettings(!showSettings)}
              aria-expanded={showSettings}
              className="text-[var(--color-brand-primary)] font-medium underline underline-offset-2"
            >
              {showSettings ? "Ukryj ustawienia" : "Ustawienia"}
            </button>
          </p>

          {/* Settings panel */}
          {showSettings && (
            <div className="mt-4 space-y-3 animate-fade-in">
              {/* Essential */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
                <div className="flex items-center gap-3">
                  <Shield size={16} className="text-[var(--color-brand-primary)]" />
                  <div>
                    <p className="text-sm font-medium">Niezbędne</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Wymagane do działania serwisu
                    </p>
                  </div>
                </div>
                <div className="px-2.5 py-0.5 rounded-full bg-[var(--color-bg-brand-subtle)] text-[var(--color-brand-primary)] text-[10px] font-bold uppercase">
                  Zawsze aktywne
                </div>
              </div>

              {/* Analytics */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
                <div className="flex items-center gap-3">
                  <Cookie size={16} className="text-[var(--color-text-muted)]" />
                  <div>
                    <p className="text-sm font-medium">Analityczne</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Pomagają nam ulepszać serwis
                    </p>
                  </div>
                </div>
                <button
                  role="switch"
                  aria-checked={analytics}
                  aria-label="Zgoda na statystyki odwiedzin"
                  onClick={() => setAnalytics(!analytics)}
                  className={`relative w-10 h-5.5 rounded-full transition-colors ${
                    analytics
                      ? "bg-[var(--color-brand-primary)]"
                      : "bg-[var(--color-border-default)]"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow-sm transition-transform ${
                      analytics ? "left-5" : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              {/* Reklamowe: bez osobnego przełącznika, włącza je wyłącznie „Akceptuję wszystkie” */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
                <div className="flex items-center gap-3">
                  <Cookie size={16} className="text-[var(--color-text-muted)]" />
                  <div>
                    <p className="text-sm font-medium">Reklamowe (Google Ads)</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Pomiar skuteczności reklam; włączane tylko przyciskiem „Akceptuję wszystkie”
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => accept("wybrane")}
                className="w-full px-5 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] text-sm font-medium hover:bg-[var(--color-bg-brand-subtle)] transition-colors"
              >
                Zapisz wybrane
              </button>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-5 pb-4 pt-1">
          <button
            onClick={() => accept("niezbedne")}
            className="flex-1 px-5 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-medium hover:bg-[var(--color-bg-surface-2)] transition-colors"
          >
            Tylko niezbędne
          </button>
          <button
            onClick={() => accept("wszystkie")}
            className="flex-1 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
          >
            Akceptuję wszystkie
          </button>
        </div>
      </div>
    </div>
  );
}
