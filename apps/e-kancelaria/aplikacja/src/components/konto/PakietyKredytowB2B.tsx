// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { Check } from "lucide-react";
import ZamowProdukt from "@/components/produkty/ZamowProdukt";
import { PAKIETY_B2B, opisCenyPakietuB2B } from "@/data/pakiety-b2b";

/** Pakiety kredytów B2B w panelu konta: zakup z zalogowanego konta (kredyty trafiają na saldo konta). */
export default function PakietyKredytowB2B({ email }: { email: string }) {
  return (
    <section aria-labelledby="pakiety-b2b-naglowek" id="pakiety-b2b" className="mt-10" style={{ scrollMarginTop: "136px" }}>
      <h2 id="pakiety-b2b-naglowek" className="text-xl font-bold font-display mb-1">Pakiety kredytów dla kancelarii</h2>
      <p className="text-sm text-[var(--color-text-secondary)] mb-5 max-w-3xl">
        Kredyty na analizy i pisma procesowe zlecane w panelu i przez REST API. Zakup jednorazowy, bez abonamentu; kredyty nie odnawiają się
        automatycznie. Ceny netto w EUR.
      </p>
      <div className="grid sm:grid-cols-3 gap-4">
        {PAKIETY_B2B.map((p) => (
          <div key={p.id} className="flex flex-col rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <h3 className="font-bold font-display">{p.nazwa}</h3>
            <p className="text-sm font-semibold text-[var(--color-brand-primary)] mt-1">{opisCenyPakietuB2B(p)}</p>
            <ul className="text-sm text-[var(--color-text-secondary)] mt-2 flex-1 space-y-1">
              {p.zakres.map((z) => (
                <li key={z} className="flex items-start gap-2"><Check size={14} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" />{z}</li>
              ))}
            </ul>
            <div className="mt-4">
              <ZamowProdukt produktId={p.id} etykieta="Kup pakiet" emailKonta={email} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
