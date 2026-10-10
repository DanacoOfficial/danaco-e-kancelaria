"use client";

import { useState, useEffect } from "react";
import { Check, Zap, Sparkles, User, ChevronDown, ChevronUp } from "lucide-react";
import { BASE_PLANS, PREMIUM_PLAN, ADDONS, OVERAGE } from "@/data/plans";
import { trackFunnel } from "@/lib/analytics";
import { normalizujDodatki, przelaczDodatek } from "@/lib/pricing";
import CenaNetto from "@/components/ui/CenaNetto";
import RozbicieVat from "@/components/ui/RozbicieVat";

// ── Mapowanie iconId na komponenty ikon ───────────────────────────────────
const ADDON_ICON_MAP = {
  zap: Zap,
  sparkles: Sparkles,
  user: User,
} as const;

// ── Typy ───────────────────────────────────────────────────────────────────
export interface CartState {
  planId: string;
  addons: string[];
  /** Netto w groszach; kasa pobiera brutto (lib/vat.ts). */
  totalAmount: number;
  /** Netto w złotych. */
  totalZl: number;
}

interface StepCartProps {
  fileCount: number;
  estimatedPages?: number;
  estimatedMb?: number;
  initialPlanId?: string;
  /** Dodatki z odsyłacza cennika (`/zgloszenie?addon=`). */
  initialAddons?: string[];
  onChange: (cart: CartState) => void;
}

export default function StepCart({
  fileCount,
  estimatedPages = 0,
  estimatedMb = 0,
  initialPlanId,
  initialAddons = [],
  onChange,
}: StepCartProps) {
  // Konsultacja ekspercka (osobny produkt 1000 zł) jest w koszyku tylko po wejściu z jej odsyłacza.
  const planyKoszyka = initialPlanId === PREMIUM_PLAN.id ? [...BASE_PLANS, PREMIUM_PLAN] : BASE_PLANS;
  // Pakiet startowy przychodzi z kreatora (adres ?pakiet=, stan zapisany w sesji).
  // Wlasny domyslny "pro" nadpisywal wybor klienta: po wejsciu po Demo koszyk
  // pokazywal 399 zl.
  const [selectedPlanId, setSelectedPlanId] = useState(
    initialPlanId && planyKoszyka.some((p) => p.id === initialPlanId) ? initialPlanId : "pro"
  );
  const [selectedAddons, setSelectedAddons] = useState<string[]>(() => {
    const startowy = planyKoszyka.find((p) => p.id === (initialPlanId ?? "pro")) ?? planyKoszyka.find((p) => p.id === "pro");
    return normalizujDodatki(initialAddons.filter((a) => startowy?.addonsAllowed.includes(a)));
  });
  const [expandedAddon, setExpandedAddon] = useState<string | null>(null);

  // Fallback do pierwszego dostępnego planu jeśli selectedPlanId nie istnieje
  // (np. po deeplinku do legacy planId który został usunięty)
  const plan = planyKoszyka.find(p => p.id === selectedPlanId) || BASE_PLANS[0];

  // Oblicz nadwyżki dokumentów
  const overagePages = Math.max(0, estimatedPages - plan.docLimit.pages);
  const overageMb = Math.max(0, estimatedMb - plan.docLimit.mb);
  const overageCost = overagePages * OVERAGE.perExtraPage + Math.ceil(overageMb) * OVERAGE.perExtraMb;

  // Suma
  const addonsCost = selectedAddons.reduce((sum, id) => {
    const addon = ADDONS.find(a => a.id === id);
    return sum + (addon?.price || 0);
  }, 0);

  const totalZl = plan.price + addonsCost + overageCost;
  const totalAmount = totalZl * 100; // grosz

  // Powiadom rodzica
  useEffect(() => {
    onChange({ planId: selectedPlanId, addons: selectedAddons, totalAmount, totalZl });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onChange is a stable state setter
  }, [selectedPlanId, selectedAddons, totalAmount, totalZl]);

  const [addonRemovedMsg, setAddonRemovedMsg] = useState<string | null>(null);

  const handleSelectPlan = (id: string) => {
    setSelectedPlanId(id);
    trackFunnel("plan_selected", { pakiet: id, poprzedni: selectedPlanId });
    const newPlan = planyKoszyka.find(p => p.id === id)!;
    const removed = selectedAddons.filter(a => !newPlan.addonsAllowed.includes(a));
    if (removed.length > 0) {
      const names = removed.map(r => ADDONS.find(a => a.id === r)?.name).filter(Boolean).join(", ");
      setAddonRemovedMsg(`Usunięto: ${names} (niedostępne w tym pakiecie)`);
      setTimeout(() => setAddonRemovedMsg(null), 4000);
    }
    setSelectedAddons(prev => prev.filter(a => newPlan.addonsAllowed.includes(a)));
  };

  // Lex Boost+ zawiera Lex Boost: wybór jednego odznacza drugi.
  const toggleAddon = (id: string) => {
    setSelectedAddons(prev => przelaczDodatek(prev, id));
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-1">
        Skonfiguruj zamówienie
      </h2>
      <p className="text-sm text-[var(--color-text-muted)] mb-5">
        Wybierz pakiet i dodaj opcje rozszerzające
      </p>

      {/* ── Pakiet bazowy ───────────────────────────────────────────────── */}
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
        Pakiet bazowy
      </p>
      <div className="space-y-1.5 mb-5">
        {planyKoszyka.map(p => {
          const isSelected = selectedPlanId === p.id;
          const isGold = p.color === "gold";

          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleSelectPlan(p.id)}
              className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${
                isSelected
                  ? isGold
                    ? "border-[var(--color-brand-gold)] bg-[var(--color-brand-gold)]/5"
                    : "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)]"
                  : "border-[var(--color-border-subtle)] hover:border-[var(--color-border-default)] bg-[var(--color-bg-surface)]"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    isSelected
                      ? isGold ? "border-[var(--color-brand-gold)] bg-[var(--color-brand-gold)]"
                               : "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]"
                      : "border-[var(--color-border-default)]"
                  }`}>
                    {isSelected && <Check size={9} className="text-white" strokeWidth={3} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{p.name}</span>
                      {p.badge && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          isGold ? "bg-[var(--color-brand-gold)]/15 text-[var(--color-brand-gold-ink)]"
                                 : "bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)]"
                        }`}>{p.badge}</span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {p.tagline} · do {p.docLimit.pages} str. / {p.docLimit.mb} MB
                    </p>
                  </div>
                </div>
                <CenaNetto kwota={`${p.price} zł`} className={`text-base font-bold shrink-0 ${isGold ? "text-[var(--color-brand-gold-ink)]" : ""}`} />
              </div>

              {/* Rozwinięte features */}
              {isSelected && (
                <ul className="mt-2 ml-7 space-y-0.5">
                  {p.features.map(f => (
                    <li key={f} className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
                      <Check size={10} className="text-[var(--color-brand-primary)] shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Porównanie pakietów ────────────────────────────────────────── */}
      <details className="mb-5 text-xs">
        <summary className="cursor-pointer text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)] font-medium py-1">
          Porównaj pakiety — co zawiera każdy?
        </summary>
        <div className="mt-2 overflow-x-auto rounded-xl border border-[var(--color-border-subtle)]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[var(--color-bg-surface-2)]">
                <th className="px-3 py-2 font-semibold">Zawartość</th>
                {BASE_PLANS.map(p => (
                  <th key={p.id} className={`px-3 py-2 font-semibold text-center ${p.id === selectedPlanId ? "text-[var(--color-brand-primary)]" : ""}`}>
                    {p.name.split(" + ").pop()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {["Analiza prawna", "Podstawy prawne", "Strategia A/B/C", "Pismo procesowe PDF", "Orzecznictwo SN/SA", "Mapa sprawy"].map(feature => (
                <tr key={feature}>
                  <td className="px-3 py-1.5">{feature}</td>
                  {BASE_PLANS.map(p => {
                    const has = ((): boolean => {
                      const all = p.features.join(" ").toLowerCase();
                      const f = feature.toLowerCase();
                      if (f.includes("analiza")) return true;
                      if (f.includes("podstawy")) return true;
                      if (f.includes("strategia")) return p.id !== "basic";
                      if (f.includes("pismo")) return p.id === "pro" || p.id === "pakiet-sprawy";
                      if (f.includes("orzecznictwo")) return p.id === "enterprise" || p.id === "pakiet-sprawy";
                      if (f.includes("mapa")) return p.id === "pakiet-sprawy";
                      return all.includes(f);
                    })();
                    return (
                      <td key={p.id} className="px-3 py-1.5 text-center">
                        {has ? <Check size={14} className="inline text-[var(--color-brand-primary)]" /> : <span className="text-[var(--color-text-muted)]">—</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {/* ── Add-ony ─────────────────────────────────────────────────────── */}
      {plan.addonsAllowed.length > 0 && (
        <>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
            Opcje rozszerzające
          </p>
          <div className="space-y-1.5 mb-5">
            {ADDONS.filter(a => plan.addonsAllowed.includes(a.id)).map(addon => {
              const isSelected = selectedAddons.includes(addon.id);
              const Icon = ADDON_ICON_MAP[addon.iconId];
              const isExpanded = expandedAddon === addon.id;

              return (
                <div
                  key={addon.id}
                  className={`rounded-xl border transition-all ${
                    isSelected
                      ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)]"
                      : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]"
                  }`}
                >
                  <div className="flex items-center gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      aria-pressed={isSelected}
                      aria-label={`${isSelected ? "Usuń" : "Dodaj"} ${addon.name}`}
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]"
                          : "border-[var(--color-border-default)]"
                      }`}
                    >
                      {isSelected && <Check size={11} className="text-white" strokeWidth={3} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      aria-pressed={isSelected}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <Icon size={13} className="text-[var(--color-brand-primary)]" />
                        <span className="text-sm font-semibold">{addon.name}</span>
                        <span className="text-[10px] text-[var(--color-text-muted)]">{addon.label}</span>
                      </div>
                      <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{addon.tagline}</p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <CenaNetto kwota={`+${addon.price} zł`} className="text-sm font-bold text-[var(--color-brand-primary)]" />
                      <button
                        type="button"
                        onClick={() => setExpandedAddon(isExpanded ? null : addon.id)}
                        aria-expanded={isExpanded}
                        aria-label={`${isExpanded ? "Zwiń" : "Rozwiń"} opis: ${addon.name}`}
                        className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <ul className="px-4 pb-3 ml-8 space-y-0.5">
                      {addon.features.map(f => (
                        <li key={f} className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
                          <Check size={10} className="text-[var(--color-brand-primary)] shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ── Addon removed notification ──────────────────────────────────── */}
      {addonRemovedMsg && (
        <div className="mb-4 p-3 rounded-xl border border-blue-200 bg-blue-50 text-sm text-blue-800">
          {addonRemovedMsg}
        </div>
      )}

      {/* ── Nadwyżka dokumentów ─────────────────────────────────────────── */}
      {overageCost > 0 && (
        <div className="mb-4 p-3 rounded-xl border border-amber-200 bg-amber-50 text-sm">
          <p className="font-medium text-amber-800 mb-1">Przekroczono limit dokumentów pakietu</p>
          <p className="text-xs text-amber-700 mb-1">
            Limit pakietu: {plan.docLimit.pages} stron / {plan.docLimit.mb} MB.
            Twoje pliki: ~{estimatedPages} stron / {estimatedMb.toFixed(1)} MB.
          </p>
          {overagePages > 0 && (
            <p className="text-xs text-amber-700">+{overagePages} str. × {OVERAGE.perExtraPage} zł = +{overagePages * OVERAGE.perExtraPage} zł</p>
          )}
          {Math.ceil(overageMb) > 0 && (
            <p className="text-xs text-amber-700">+{Math.ceil(overageMb)} MB × {OVERAGE.perExtraMb} zł = +{Math.ceil(overageMb) * OVERAGE.perExtraMb} zł</p>
          )}
        </div>
      )}

      {/* ── Podsumowanie koszyka ─────────────────────────────────────────── */}
      <div className="border border-[var(--color-border-subtle)] rounded-xl p-4 bg-[var(--color-bg-surface)]">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
          Podsumowanie
        </p>
        <div className="space-y-1.5">
          <div className="flex justify-between text-sm">
            <span>{plan.name}</span>
            <span>{plan.price} zł netto</span>
          </div>
          {selectedAddons.map(id => {
            const addon = ADDONS.find(a => a.id === id)!;
            return (
              <div key={id} className="flex justify-between text-sm">
                <span className="text-[var(--color-text-secondary)]">{addon.name}</span>
                <span>+{addon.price} zł netto</span>
              </div>
            );
          })}
          {overageCost > 0 && (
            <div className="flex justify-between text-sm text-amber-700">
              <span>Nadwyżka dokumentów</span>
              <span>+{overageCost} zł netto</span>
            </div>
          )}
          <RozbicieVat nettoGr={totalAmount} className="border-t border-[var(--color-border-subtle)] pt-2 mt-1" />
        </div>
      </div>
    </div>
  );
}
