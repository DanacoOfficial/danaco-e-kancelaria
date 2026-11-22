// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { czytelnyRozmiar, mozeTrafiacDoAnalizy, type PozycjaPrzestrzeni } from "@/lib/konto";
import { adresStrefy } from "@/lib/strefa-klienta";

interface Props {
  pliki: PozycjaPrzestrzeni[];
  wybrane: string[];
  onZmiana: (wybrane: string[]) => void;
}

/** Wybór dokumentów z przestrzeni konta do zlecanej analizy (kopiowane do sprawy po jej zapisaniu). */
export default function WyborPlikowKonta({ pliki, wybrane, onZmiana }: Props) {
  const dostepne = pliki.filter(mozeTrafiacDoAnalizy);
  const przelacz = (id: string, zaznacz: boolean) => {
    onZmiana(zaznacz ? [...wybrane, id] : wybrane.filter((x) => x !== id));
  };

  return (
    <fieldset className="pt-2 border-t border-[var(--color-border-subtle)]">
      <legend className="text-xl md:text-2xl font-bold mb-1 font-display flex items-center gap-2">
        <FolderOpen size={20} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
        Pliki z Twojej przestrzeni
      </legend>
      {dostepne.length === 0 ? (
        <p className="text-sm text-[var(--color-text-secondary)]">
          W przestrzeni konta nie ma dokumentów, które można dołączyć (PDF, JPEG, PNG, DOC, DOCX do 20 MB).{" "}
          <Link href={adresStrefy("/panel/pliki")} className="underline text-[var(--color-text-link)]">Moje pliki</Link>
        </p>
      ) : (
        <>
          <p className="text-sm text-[var(--color-text-secondary)] mb-3">
            Zaznacz dokumenty do analizy. Kopie trafią do sprawy, a oryginały zostaną w przestrzeni konta.
          </p>
          <ul className="space-y-2">
            {dostepne.map((p) => {
              const zaznaczony = wybrane.includes(p.id);
              return (
                <li key={p.id}>
                  <label className="flex items-start gap-3 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={zaznaczony}
                      onChange={(e) => przelacz(p.id, e.target.checked)}
                      className="mt-0.5 w-5 h-5 shrink-0 accent-[var(--color-brand-primary)]"
                    />
                    <span>
                      <span className="font-medium">{p.nazwa}</span>
                      <span className="text-[var(--color-text-muted)]"> · {czytelnyRozmiar(p.rozmiar)}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </fieldset>
  );
}
