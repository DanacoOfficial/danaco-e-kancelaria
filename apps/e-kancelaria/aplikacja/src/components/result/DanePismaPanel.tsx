// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import PolaDanychPisma from "@/components/form/DanePisma";
import Przycisk from "@/components/ui/Przycisk";
import {
  danePismaDoWyslania, formularzPusty, formularzZDanychPisma, walidujFormularzDanychPisma,
  type DanePisma, type FormularzDanePisma, type PoleDanychPisma,
} from "@/lib/dane-pisma";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

interface PanelProps {
  sessionId: string;
  /** Token sprawy z tej przeglądarki; bez niego liczy się sesja właściciela (cookie). */
  token: string | null;
  zapisane: DanePisma | null;
  /** Po zapisie: dokumenty PDF trzeba złożyć ponownie z nowymi danymi. */
  onZapisano: (dane: DanePisma | null) => void;
}

/**
 * Krok po płatności: klient uzupełnia albo poprawia dane stron, a pismo i raport składają się od nowa
 * z tych danych (zamiast nawiasów kwadratowych). Dane są opcjonalne i służą wyłącznie do pisma.
 */
export default function DanePismaPanel({ sessionId, token, zapisane, onZapisano }: PanelProps) {
  const [wartosci, setWartosci] = useState<FormularzDanePisma>(() => formularzZDanychPisma(zapisane));
  const [pokazBledy, setPokazBledy] = useState(false);
  const [zapisuje, setZapisuje] = useState(false);
  const [komunikat, setKomunikat] = useState<{ rodzaj: "ok" | "blad"; tekst: string } | null>(null);
  const bledy = walidujFormularzDanychPisma(wartosci);
  const maZapisane = zapisane !== null;

  const zapisz = async (e: React.FormEvent) => {
    e.preventDefault();
    setKomunikat(null);
    if (Object.keys(bledy).length > 0) {
      setPokazBledy(true);
      return;
    }
    const dane = danePismaDoWyslania(wartosci);
    setZapisuje(true);
    try {
      const url = `${WORKER_URL}/cases/${encodeURIComponent(sessionId)}/dane-pisma${token ? `?token=${encodeURIComponent(token)}` : ""}`;
      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ danePisma: dane }),
      });
      const odp = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !odp.ok) {
        setKomunikat({ rodzaj: "blad", tekst: odp.error || "Nie udało się zapisać danych. Spróbuj ponownie." });
        return;
      }
      setKomunikat({ rodzaj: "ok", tekst: dane ? "Zapisano. Pismo i raport składam ponownie z Twoimi danymi — za chwilę pobierzesz gotowy PDF." : "Dane usunięte. Pismo wraca do wersji z polami do uzupełnienia." });
      onZapisano(dane);
    } catch {
      setKomunikat({ rodzaj: "blad", tekst: "Brak połączenia z serwerem. Spróbuj ponownie." });
    } finally {
      setZapisuje(false);
    }
  };

  return (
    <details
      className="mb-8 bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6"
      open={!maZapisane}
    >
      <summary className="cursor-pointer list-none">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-brand-primary)] mb-1">Dane do pisma</p>
        <h3 className="text-lg font-bold font-display">
          {maZapisane ? "Dane stron zapisane — możesz je zmienić" : "Uzupełnij dane stron, a pismo będzie gotowe do podpisu"}
        </h3>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Pola, których nie podasz, zostają w pismie w nawiasach kwadratowych do uzupełnienia odręcznie. Wszystko opcjonalne.
        </p>
      </summary>
      <form onSubmit={(e) => void zapisz(e)} className="mt-5 space-y-5" noValidate>
        <PolaDanychPisma
          idPrefiks="wynik-dane-pisma"
          wartosci={wartosci}
          bledy={pokazBledy ? bledy : {}}
          onZmiana={(pole: PoleDanychPisma, wartosc: string) => {
            setWartosci((prev) => ({ ...prev, [pole]: wartosc }));
            setKomunikat(null);
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Przycisk type="submit" disabled={zapisuje || (formularzPusty(wartosci) && !maZapisane)}>
            {zapisuje ? "Zapisuję…" : "Zapisz i odśwież pismo"}
          </Przycisk>
          {komunikat && (
            <p role={komunikat.rodzaj === "blad" ? "alert" : "status"}
              className={`text-sm ${komunikat.rodzaj === "blad" ? "text-[var(--color-error)]" : "text-[var(--color-text-secondary)]"}`}>
              {komunikat.tekst}
            </p>
          )}
        </div>
      </form>
    </details>
  );
}
