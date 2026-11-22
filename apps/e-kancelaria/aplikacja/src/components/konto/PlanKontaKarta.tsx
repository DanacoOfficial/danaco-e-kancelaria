// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { HardDrive, Sparkles, CreditCard } from "lucide-react";
import { czytelnyRozmiar, procentPrzestrzeni, type StanKonta } from "@/lib/konto";

const dataPl = (ts: number) => new Date(ts).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Podsumowanie konta w panelu: plan, przestrzeń na pliki i zapytania wyszukiwarki AI. */
export default function PlanKontaKarta({ stan }: { stan: StanKonta }) {
  const { plan, przestrzen, lexAi } = stan;
  const procent = procentPrzestrzeni(przestrzen.zajeteB, przestrzen.limitB);
  const pozostalo = Math.max(0, lexAi.limitTygodniowy - lexAi.wykorzystaneWTygodniu);
  const ab = plan.abonament;
  return (
    <section aria-label="Plan konta" className="grid md:grid-cols-3 gap-4 mb-8">
      <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2 flex items-center gap-1.5">
          <CreditCard size={14} aria-hidden="true" /> Plan konta
        </h2>
        <p className="text-lg font-bold font-display">{plan.nazwa}</p>
        {ab?.dostep && ab.oplaconyDo && (
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            {ab.rezygnacjaAt ? `Rezygnacja złożona — plan działa do ${dataPl(ab.oplaconyDo)}` : `Opłacony do ${dataPl(ab.oplaconyDo)}, odnawia się ${ab.okresMiesiecy === 12 ? "co rok" : "co miesiąc"}`}
          </p>
        )}
        <Link href="/panel/plan" className="inline-block mt-3 text-sm underline text-[var(--color-text-link)]">
          {plan.id === "bezplatne" ? "Zobacz plany płatne" : "Zarządzaj planem"}
        </Link>
      </div>

      <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2 flex items-center gap-1.5">
          <HardDrive size={14} aria-hidden="true" /> Przestrzeń na pliki
        </h2>
        <p className="text-lg font-bold font-display">{czytelnyRozmiar(przestrzen.zajeteB)} z {czytelnyRozmiar(przestrzen.limitB)}</p>
        <div
          className="h-2 rounded-full bg-[var(--color-bg-surface-2)] overflow-hidden mt-2"
          role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={procent} aria-label="Zajęta przestrzeń konta"
        >
          <div className={`h-full ${przestrzen.przekroczona ? "bg-[var(--color-error)]" : "bg-[var(--color-brand-primary)]"}`} style={{ width: `${procent}%` }} />
        </div>
        {przestrzen.przekroczona && (
          <p className="text-xs text-[var(--color-error)] mt-2">Przestrzeń przekracza limit planu — dodawanie nowych treści jest wstrzymane.</p>
        )}
        {przestrzen.usuwanaPo && przestrzen.koniecPlanuAt && !przestrzen.terminMinal && (
          <p role="status" className="text-xs text-[var(--color-error)] mt-2">
            Plan konta nie jest opłacany. Treści zapisane do {dataPl(przestrzen.koniecPlanuAt)} zostaną usunięte {dataPl(przestrzen.usuwanaPo)},
            chyba że wcześniej opłacisz plan konta.
          </p>
        )}
        {przestrzen.usuwanaPo && przestrzen.koniecPlanuAt && przestrzen.terminMinal && (
          <p role="status" className="text-xs text-[var(--color-text-muted)] mt-2">
            Plan konta nie jest opłacany. Treści zapisane do {dataPl(przestrzen.koniecPlanuAt)} zostały usunięte {dataPl(przestrzen.usuwanaPo)}.
          </p>
        )}
        <Link href="/panel/pliki" className="inline-block mt-3 text-sm underline text-[var(--color-text-link)]">Moje pliki ({przestrzen.plikow})</Link>
      </div>

      <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2 flex items-center gap-1.5">
          <Sparkles size={14} aria-hidden="true" /> Wyszukiwarka z asystentem bazy LEX
        </h2>
        <p className="text-lg font-bold font-display">
          {lexAi.limitTygodniowy > 0 ? `${pozostalo} z ${lexAi.limitTygodniowy} w tym tygodniu` : "Brak zapytań w planie"}
        </p>
        <p className="text-xs text-[var(--color-text-muted)] mt-1">
          Kredyty analityczne: {lexAi.kredyty}{lexAi.zapytaniaJednorazowe > 0 ? ` · zapytania jednorazowe: ${lexAi.zapytaniaJednorazowe}` : ""}
          {lexAi.limitTygodniowy > 0 ? ` · odnowienie ${dataPl(lexAi.odnowienieAt)}` : ""}
        </p>
        <Link href="/panel/baza-lex" className="inline-block mt-3 text-sm underline text-[var(--color-text-link)]">Otwórz DanacoLex</Link>
      </div>
    </section>
  );
}
