"use client";

import { useState, useEffect } from "react";
import { Cookie, Shield, X } from "lucide-react";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const consent = document.cookie
      .split("; ")
      .find((c) => c.startsWith("cookie_consent="));
    if (!consent) {
      // Small delay so it doesn't flash on load
      const t = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  const accept = (all: boolean) => {
    const val = all ? "all" : analytics ? "analytics" : "essential";
    document.cookie = `cookie_consent=${val}; path=/; max-age=31536000; SameSite=Lax`;
    // Powiadamiamy resztę strony (np. gating GA4) o zmianie zgody
    try {
      window.dispatchEvent(new CustomEvent("cookie-consent:change", { detail: { value: val } }));
    } catch { /* ignore */ }
    setVisible(false);
  };

  const openPrivacyPolicy = () => {
    try {
      window.dispatchEvent(new CustomEvent("legal-hub:open", { detail: { panel: "polityka-prywatnosci" } }));
    } catch { /* ignore */ }
  };

  if (!visible) return null;

  return (
    // Pasek u dołu bez zaciemnienia strony: pełnoekranowe okno zasłaniało treść
    // przy pierwszym wejściu z Google i pogarszało LCP na telefonie (07.10.2026).
    <div className="fixed inset-x-0 bottom-0 z-[var(--z-modal)] flex justify-center p-3 sm:p-4 pointer-events-none">
      <div
        role="dialog"
        aria-label="Zgoda na pliki cookies"
        className="pointer-events-auto w-full max-w-2xl max-h-[80dvh] overflow-y-auto bg-[var(--color-bg-surface)] rounded-2xl border border-[var(--color-border-subtle)] shadow-2xl animate-fade-in"
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-5 pt-4 pb-2">
          <div className="w-9 h-9 rounded-xl bg-[var(--color-brand-gold-muted)] flex items-center justify-center">
            <Cookie size={20} className="text-[var(--color-brand-gold)]" />
          </div>
          <div className="flex-1">
            <h3 className="text-base font-semibold">Szanujemy Twoją prywatność</h3>
          </div>
          <button
            onClick={() => accept(false)}
            className="p-1.5 rounded-lg hover:bg-[var(--color-bg-surface-2)] text-[var(--color-text-muted)] transition-colors"
            aria-label="Zamknij"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 pb-3">
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Używamy plików cookies niezbędnych do działania serwisu oraz
            opcjonalnych cookies analitycznych, które pomagają nam ulepszać
            platformę. Szczegóły znajdziesz w{" "}
            <button
              onClick={openPrivacyPolicy}
              className="text-[var(--color-brand-primary)] font-medium hover:underline"
            >
              Polityce prywatności
            </button>
            .{" "}
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="text-[var(--color-brand-primary)] font-medium hover:underline"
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
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-5 pb-4 pt-1">
          <button
            onClick={() => accept(false)}
            className="flex-1 px-5 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-medium hover:bg-[var(--color-bg-surface-2)] transition-colors"
          >
            Tylko niezbędne
          </button>
          <button
            onClick={() => accept(true)}
            className="flex-1 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
          >
            Akceptuję wszystkie
          </button>
        </div>
      </div>
    </div>
  );
}
