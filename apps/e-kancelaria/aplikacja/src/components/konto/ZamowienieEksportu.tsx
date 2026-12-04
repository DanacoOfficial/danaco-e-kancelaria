// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useId, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { CENA_EKSPORTU_NETTO_GR, zadanieKonta } from "@/lib/konto";
import { formatKwoty } from "@/lib/produkty";

const MAKS_UWAG = 2000;

/**
 * Zamówienie odpłatnego eksportu danych konta z serwera (Regulamin § 8d ust. 11–12). Zgłoszenie trafia mailem
 * do obsługi serwisu; dostęp do danych i ich kopia na podstawie RODO pozostają bezpłatne na żądanie mailowe.
 */
export default function ZamowienieEksportu({ email }: { email: string }) {
  const id = useId();
  const [otwarty, setOtwarty] = useState(false);
  const [zgoda, setZgoda] = useState(false);
  const [uwagi, setUwagi] = useState("");
  const [trwa, setTrwa] = useState(false);
  const [wyslano, setWyslano] = useState(false);
  const [blad, setBlad] = useState<string | null>(null);
  const cena = `${formatKwoty(CENA_EKSPORTU_NETTO_GR, "pln")} netto`;

  const wyslij = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zgoda) return;
    setTrwa(true);
    setBlad(null);
    try {
      await zadanieKonta("/konto/eksport-danych", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zgodaNaPlatnosc: true, uwagi: uwagi.trim() }),
      });
      setWyslano(true);
      setOtwarty(false);
    } catch (err) {
      setBlad(err instanceof Error ? err.message : "Nie udało się wysłać zamówienia.");
    } finally {
      setTrwa(false);
    }
  };

  return (
    <section id="eksport-danych" aria-labelledby={`${id}-naglowek`} className="mt-10 scroll-mt-24 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
      <h2 id={`${id}-naglowek`} className="text-xl font-bold font-display mb-1">Eksport danych konta</h2>
      <p className="text-sm text-[var(--color-text-secondary)] max-w-3xl">
        Techniczna kopia danych konta z serwera (sprawy, wyniki, przestrzeń konta) przygotowywana przez obsługę serwisu.
        Cena: {cena} (do ceny doliczamy VAT 23%). Szczegóły płatności i przekazania kopii uzgodnimy mailowo przed wykonaniem eksportu.
      </p>
      <p className="text-xs text-[var(--color-text-muted)] mt-2 max-w-3xl">
        Dostęp do danych osobowych i ich kopia na podstawie RODO (art. 15 i 20) są bezpłatne: wystarczy napisać na
        politykaprywatnosci@e-kancelaria.app.
      </p>

      {wyslano && (
        <p role="status" className="mt-4 text-sm text-[var(--color-success)]">
          Zamówienie eksportu zostało wysłane. Odpowiemy na adres {email}.
        </p>
      )}

      {!otwarty && !wyslano && (
        <button
          type="button"
          onClick={() => setOtwarty(true)}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)] text-sm font-semibold text-[var(--color-brand-primary)]"
        >
          <Download size={15} aria-hidden="true" /> Zamów eksport danych
        </button>
      )}

      {otwarty && (
        <form onSubmit={wyslij} className="mt-4 space-y-3 max-w-xl">
          <div>
            <label htmlFor={`${id}-email`} className="text-sm font-medium">Adres konta</label>
            <input
              id={`${id}-email`} value={email} readOnly
              className="mt-1 w-full rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface-2)] p-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor={`${id}-uwagi`} className="text-sm font-medium">Uwagi (opcjonalnie)</label>
            <textarea
              id={`${id}-uwagi`} value={uwagi} onChange={(e) => setUwagi(e.target.value)} rows={3} maxLength={MAKS_UWAG}
              placeholder="Zakres danych, format"
              className="mt-1 w-full rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-3 text-sm"
            />
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={zgoda} onChange={(e) => setZgoda(e.target.checked)} className="mt-1" />
            <span>Zamawiam eksport danych konta i zobowiązuję się do zapłaty {cena} powiększonych o VAT 23%.</span>
          </label>
          <div className="flex gap-3">
            <button
              type="submit" disabled={!zgoda || trwa}
              className="px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold disabled:opacity-60"
            >
              {trwa ? <><Loader2 size={15} className="inline animate-spin" aria-hidden="true" /><span className="sr-only">Wysyłam zamówienie…</span></> : "Wyślij zamówienie"}
            </button>
            <button type="button" onClick={() => setOtwarty(false)} className="px-5 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm">
              Anuluj
            </button>
          </div>
        </form>
      )}
      {blad && <p role="alert" className="mt-3 text-sm text-[var(--color-error)]">{blad}</p>}
    </section>
  );
}
