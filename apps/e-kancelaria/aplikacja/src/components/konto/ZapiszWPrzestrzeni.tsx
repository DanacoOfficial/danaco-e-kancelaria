// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import Link from "next/link";
import { BookmarkPlus, FileDown, Loader2 } from "lucide-react";
import { adresStrefy } from "@/lib/strefa-klienta";

type Pozycja = { rodzaj: "jednostka"; akt: string; numer: string } | { rodzaj: "orzeczenie"; id: number };

/** Zapis przepisu albo orzeczenia z bazy LEX w przestrzeni konta: jako notatka albo dokument PDF. */
export default function ZapiszWPrzestrzeni({ pozycja }: { pozycja: Pozycja }) {
  const [trwa, setTrwa] = useState<"notatka" | "pdf" | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [blad, setBlad] = useState<{ tekst: string; miejsce: boolean } | null>(null);

  const zapisz = async (forma: "notatka" | "pdf") => {
    setTrwa(forma);
    setInfo(null);
    setBlad(null);
    try {
      const res = await fetch("/api/konto/zapisz-lex", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...pozycja, forma }),
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string; kod?: string };
      if (!res.ok) {
        setBlad({ tekst: d.error || "Nie udało się zapisać.", miejsce: d.kod === "brak_miejsca" });
        return;
      }
      setInfo(forma === "pdf" ? "Zapisano dokument PDF w przestrzeni konta." : "Zapisano notatkę w przestrzeni konta.");
    } catch {
      setBlad({ tekst: "Błąd połączenia. Spróbuj ponownie.", miejsce: false });
    } finally {
      setTrwa(null);
    }
  };

  const przycisk = "inline-flex items-center gap-2 rounded-xl border border-[var(--color-border-default)] px-3.5 py-2 text-sm font-medium hover:border-[var(--color-brand-primary)] disabled:opacity-60";
  return (
    <div className="flex flex-wrap items-center gap-3" aria-live="polite">
      <button type="button" onClick={() => void zapisz("notatka")} disabled={!!trwa} className={przycisk}>
        {trwa === "notatka" ? <Loader2 size={15} className="animate-spin" /> : <BookmarkPlus size={15} aria-hidden="true" />}
        Zapisz jako notatkę
      </button>
      <button type="button" onClick={() => void zapisz("pdf")} disabled={!!trwa} className={przycisk}>
        {trwa === "pdf" ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} aria-hidden="true" />}
        Zapisz PDF w moich plikach
      </button>
      {info && <span className="text-sm text-[var(--color-success)]">{info} <Link href={adresStrefy("/panel/pliki")} className="underline">Moje pliki</Link></span>}
      {blad && (
        <span role="alert" className="text-sm text-[var(--color-error)]">
          {blad.tekst} {blad.miejsce && <Link href={adresStrefy("/panel/plan")} className="underline">Plany konta</Link>}
        </span>
      )}
    </div>
  );
}
