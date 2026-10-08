"use client";

import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { czytelnyRozmiar, mozeTrafiacDoAnalizy, type PozycjaPrzestrzeni } from "@/lib/konto";
import { adresStrefy } from "@/lib/strefa-klienta";

interface Props {
  pliki: PozycjaPrzestrzeni[];
  wybrane: string[];
  /** Ile plików z przestrzeni zmieści się jeszcze w zgłoszeniu (łącznie najwyżej 10). */
  limitPlikow: number;
  onZmiana: (wybrane: string[]) => void;
}

/** Wybór dokumentów z przestrzeni konta do zlecanej analizy (kopiowane do sprawy po jej zapisaniu). */
export default function WyborPlikowKonta({ pliki, wybrane, limitPlikow, onZmiana }: Props) {
  const dostepne = pliki.filter(mozeTrafiacDoAnalizy);
  const przelacz = (id: string, zaznacz: boolean) => {
    if (zaznacz && wybrane.length >= limitPlikow) return;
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
                      disabled={!zaznaczony && wybrane.length >= limitPlikow}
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
          {wybrane.length >= limitPlikow && (
            <p className="text-xs text-[var(--color-text-muted)] mt-2">Zgłoszenie mieści najwyżej 10 plików łącznie.</p>
          )}
        </>
      )}
    </fieldset>
  );
}
