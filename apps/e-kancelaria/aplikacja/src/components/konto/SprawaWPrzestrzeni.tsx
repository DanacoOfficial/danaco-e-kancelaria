// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { zadanieKonta } from "@/lib/konto";

const dataPl = (ts: number) => new Date(ts).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });

interface Props {
  caseId: string;
  wPrzestrzeni: boolean;
  /** Treść analizy jeszcze istnieje (retencja jej nie usunęła). */
  tresc: boolean;
  usuwanaPo: number | null;
}

/** Zachowanie zakończonej analizy w przestrzeni konta albo jej zwolnienie (wraca 30-dniowy termin usunięcia). */
export default function SprawaWPrzestrzeni({ caseId, wPrzestrzeni, tresc, usuwanaPo }: Props) {
  const [zachowana, setZachowana] = useState(wPrzestrzeni);
  const [termin, setTermin] = useState<number | null>(usuwanaPo);
  const [trwa, setTrwa] = useState(false);
  const [blad, setBlad] = useState<string | null>(null);

  if (!tresc && !zachowana) return <span className="text-xs text-[var(--color-text-muted)]">treść usunięta</span>;

  const zmien = async (czynnosc: "zachowaj" | "zwolnij") => {
    setTrwa(true);
    setBlad(null);
    try {
      const d = await zadanieKonta<{ usunieciePo?: number }>(`/konto/sprawy/${caseId}/${czynnosc}`, { method: "POST" });
      setZachowana(czynnosc === "zachowaj");
      setTermin(czynnosc === "zwolnij" ? d.usunieciePo ?? null : null);
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Operacja nie powiodła się.");
    } finally {
      setTrwa(false);
    }
  };

  return (
    <div className="text-xs text-right max-w-xs">
      {zachowana ? (
        <span className="inline-flex items-center gap-2">
          <span className="text-[var(--color-success)] font-semibold">W przestrzeni konta</span>
          <button type="button" disabled={trwa} onClick={() => void zmien("zwolnij")} className="underline text-[var(--color-text-secondary)] disabled:opacity-60">
            Zwolnij miejsce
          </button>
        </span>
      ) : (
        <span className="inline-flex flex-wrap items-center justify-end gap-2">
          {termin && <span className="text-[var(--color-text-muted)]">treść do {dataPl(termin)}</span>}
          <button type="button" disabled={trwa} onClick={() => void zmien("zachowaj")}
            className="px-2.5 py-1 rounded-full border border-[var(--color-brand-primary)]/40 text-[var(--color-brand-primary)] font-semibold disabled:opacity-60">
            Zachowaj w przestrzeni
          </button>
        </span>
      )}
      {trwa && <Loader2 size={12} className="inline animate-spin ml-2" aria-label="Zapisuję" />}
      {blad && <p role="alert" className="text-[var(--color-error)] mt-1">{blad}</p>}
    </div>
  );
}
