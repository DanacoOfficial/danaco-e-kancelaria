import type { ReactNode } from "react";
import { Badge } from "./Badge";

type Stan = "przyjeta" | "w-toku" | "gotowa" | "zamknieta";

export interface CaseCardProps {
  sygnatura: string;
  tytul: string;
  sad?: string;
  stan: Stan;
  terminDni?: number;
  dataTerminu?: string;
  akcja?: ReactNode;
}

const STANY: Record<Stan, { etykieta: string; barwa: "neutralna" | "marka" | "akcent" | "informacja" }> = {
  przyjeta: { etykieta: "Przyjęta", barwa: "neutralna" },
  "w-toku": { etykieta: "W toku", barwa: "informacja" },
  gotowa: { etykieta: "Gotowa", barwa: "marka" },
  zamknieta: { etykieta: "Zamknięta", barwa: "neutralna" },
};

// Termin nie jest ozdobą karty — decyduje o kolejności działania, więc ma własną hierarchię.
function pilnosc(dni: number): { klasa: string; opis: string } {
  if (dni <= 3) return { klasa: "text-[var(--stan-blad)]", opis: "termin krytyczny" };
  if (dni <= 7) return { klasa: "text-[var(--akcent-tekst-na-jasnym)]", opis: "termin bliski" };
  return { klasa: "text-[var(--marka-mocna)]", opis: "termin odległy" };
}

export function CaseCard({ sygnatura, tytul, sad, stan, terminDni, dataTerminu, akcja }: CaseCardProps) {
  const s = STANY[stan];
  const p = terminDni !== undefined ? pilnosc(terminDni) : null;
  return (
    <article className="rounded-[var(--promien-karty)] border border-[var(--karta-obramowanie)] bg-[var(--karta-tlo)] p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] tracking-[0.1em] text-[var(--tekst-etykiety)]">{sygnatura}</p>
          <h3 className="mt-1.5 font-display text-xl font-semibold">{tytul}</h3>
          {sad && <p className="mt-1 text-sm text-[var(--tekst-uzupelniajacy)]">{sad}</p>}
        </div>
        <Badge barwa={s.barwa}>{s.etykieta}</Badge>
      </div>

      {p && terminDni !== undefined && (
        <div className="mt-5 flex items-baseline gap-3 border-t border-[var(--obramowanie-subtelne)] pt-4">
          <span className={`font-display text-3xl font-semibold leading-none ${p.klasa}`}>
            {terminDni} dni
          </span>
          <span className="text-sm text-[var(--tekst-uzupelniajacy)]">
            {p.opis}
            {dataTerminu ? ` · do ${dataTerminu}` : ""}
          </span>
        </div>
      )}

      {akcja && <div className="mt-5">{akcja}</div>}
    </article>
  );
}
