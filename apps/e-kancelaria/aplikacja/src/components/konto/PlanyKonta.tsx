// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import ZamowProdukt from "@/components/produkty/ZamowProdukt";
import { PAKIETY_KREDYTOW, PLANY_KONTA, opisCenyKredytow, opisCenyPlanu } from "@/data/plany-konta";
import { planBlokujacyZakup, type StanKonta } from "@/lib/konto";

const dataPl = (ts: number) => new Date(ts).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });

/**
 * Plany konta (bezpłatne, Podstawowe, Premium, Kancelaria) i pakiety kredytów wyszukiwarki AI.
 * Zakup przez formularz zamówienia produktu z adresem zalogowanego konta; rezygnacja z planu do końca okresu.
 */
export default function PlanyKonta({ stan, wyroznij }: { stan: StanKonta; wyroznij?: string }) {
  const [potwierdz, setPotwierdz] = useState(false);
  const [trwa, setTrwa] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const ab = stan.plan.abonament;
  const mozeRezygnowac = !!ab?.dostep && (ab.status === "aktywny" || ab.status === "zalegly");
  const maPlanPlatny = stan.plan.id !== "bezplatne";
  const zablokowany = planBlokujacyZakup(stan);

  const zrezygnuj = async () => {
    setTrwa(true);
    setBlad(null);
    try {
      const res = await fetch("/api/stripe/rezygnacja", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rodzaj: "konto" }),
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string; koniecOkresu?: number | null };
      if (!res.ok) throw new Error(d.error || "Nie udało się zapisać rezygnacji.");
      setPotwierdz(false);
      setInfo(`Rezygnacja zapisana. Plan działa do końca opłaconego okresu${d.koniecOkresu ? ` (${dataPl(d.koniecOkresu * 1000)})` : ""}; potem konto wraca do planu bezpłatnego.`);
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia.");
    } finally {
      setTrwa(false);
    }
  };

  return (
    <div className="space-y-10">
      <section aria-labelledby="plany-naglowek">
        <h2 id="plany-naglowek" className="text-xl font-bold font-display mb-1">Plany konta</h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-5 max-w-3xl">
          Plan konta to subskrypcja stałego użytkownika: przestrzeń na pliki i tygodniowy limit zapytań do wyszukiwarki z asystentem bazy LEX.
          Jest niezależny od opłat za analizy i pisma — ich ceny pozostają bez zmian. Ceny planów i kredytów są cenami netto w euro;
          do zapłaty doliczamy VAT 23%, a cenę netto, kwotę VAT i cenę brutto pokazuje podsumowanie zamówienia przed płatnością.
          Limit zapytań odnawia się w każdy poniedziałek o 00:00.
        </p>
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
          {PLANY_KONTA.map((p) => {
            const biezacy = stan.plan.id === p.id;
            return (
              <div
                key={p.id}
                className={`flex flex-col rounded-[var(--radius-card)] border p-5 bg-[var(--color-bg-surface)] ${
                  biezacy || wyroznij === p.id ? "border-[var(--color-brand-primary)] shadow-md" : "border-[var(--color-border-subtle)]"
                }`}
              >
                <h3 className="text-lg font-bold font-display">{p.nazwa}</h3>
                <p className="text-sm font-semibold text-[var(--color-brand-primary)] mt-1">{opisCenyPlanu(p)}</p>
                <ul className="mt-4 space-y-1.5 text-sm text-[var(--color-text-secondary)] flex-1">
                  {p.cechy.map((c) => (
                    <li key={c} className="flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />{c}</li>
                  ))}
                </ul>
                <div className="mt-5">
                  {biezacy ? (
                    <p className="text-sm font-semibold text-[var(--color-success)]">Twój plan</p>
                  ) : p.id === "bezplatne" ? (
                    <p className="text-xs text-[var(--color-text-muted)]">Każde konto bez planu płatnego.</p>
                  ) : stan.plan.przyznany ? (
                    <p className="text-xs text-[var(--color-text-muted)]">Konto ma plan przyznany przez obsługę serwisu.</p>
                  ) : zablokowany ? (
                    <p className="text-xs text-[var(--color-text-muted)]">Zakup nowego planu po uregulowaniu albo zakończeniu planu {zablokowany.nazwa}.</p>
                  ) : maPlanPlatny ? (
                    <p className="text-xs text-[var(--color-text-muted)]">Zmiana planu po zakończeniu bieżącego (rezygnacja poniżej).</p>
                  ) : (
                    <ZamowProdukt produktId={p.id} etykieta={p.okresMiesiecy === 12 ? "Wykup na rok" : "Wykup plan"} emailKonta={stan.email} />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {stan.plan.przyznany && (
          <p className="mt-6 text-sm text-[var(--color-text-secondary)]">
            Bieżący plan: <strong>{stan.plan.nazwa}</strong> — przyznany przez obsługę serwisu, bez opłat i bez terminu.
          </p>
        )}
        {!stan.plan.przyznany && zablokowany && (
          <p role="status" className="mt-6 text-sm text-[var(--color-error)]">
            Plan <strong>{zablokowany.nazwa}</strong> jest {zablokowany.status === "wstrzymany" ? "wstrzymany z powodu nieopłaconej subskrypcji" : "bez dostępu po terminie płatności"}:
            konto działa jak bezpłatne. Ureguluj płatność odsyłaczem z wiadomości od Stripe albo napisz na support@e-kancelaria.app.
          </p>
        )}
        {!stan.plan.przyznany && ab?.dostep && (
          <div className="mt-6 text-sm">
            <p className="text-[var(--color-text-secondary)]">
              Bieżący plan: <strong>{ab.nazwa}</strong>
              {ab.oplaconyDo ? `, opłacony do ${dataPl(ab.oplaconyDo)}` : ""}
              {ab.rezygnacjaAt ? " — rezygnacja złożona, plan działa do końca okresu." : `, odnawia się ${ab.okresMiesiecy === 12 ? "co rok" : "co miesiąc"}.`}
            </p>
            {mozeRezygnowac && !potwierdz && (
              <button type="button" onClick={() => setPotwierdz(true)} className="mt-2 underline text-[var(--color-text-secondary)]">Zrezygnuj z planu</button>
            )}
            {potwierdz && (
              <div className="mt-3 space-y-2">
                <p>Plan będzie działał do końca opłaconego okresu, a kolejna opłata nie zostanie pobrana. Treści w przestrzeni konta nie zostaną usunięte, ale powyżej 20 MB dodawanie nowych będzie wstrzymane. Potwierdzasz?</p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => void zrezygnuj()} disabled={trwa} className="px-4 py-2 rounded-[var(--radius-button)] bg-red-700 text-white font-semibold disabled:opacity-60">
                    {trwa ? <><Loader2 size={14} className="inline animate-spin" aria-hidden="true" /><span className="sr-only">Zapisuję rezygnację…</span></> : "Tak, rezygnuję"}
                  </button>
                  <button type="button" onClick={() => setPotwierdz(false)} className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)]">Zostaję</button>
                </div>
              </div>
            )}
          </div>
        )}
        {info && <p role="status" className="mt-3 text-sm">{info}</p>}
        {blad && <p role="alert" className="mt-3 text-sm text-[var(--color-error)]">{blad}</p>}
      </section>

      <section aria-labelledby="kredyty-naglowek">
        <h2 id="kredyty-naglowek" className="text-xl font-bold font-display mb-1">Dodatkowe zapytania i kredyty analityczne</h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-5 max-w-3xl">
          Gdy limit tygodniowy planu się wyczerpie (albo na koncie bezpłatnym), wyszukiwarka z asystentem korzysta najpierw z zapytań jednorazowych,
          a potem z kredytów. Kredyty nie wygasają z końcem tygodnia. Obecnie masz: zapytania jednorazowe — {stan.lexAi.zapytaniaJednorazowe},
          kredyty analityczne — {stan.lexAi.kredyty}.
        </p>
        <div className="grid sm:grid-cols-3 gap-4">
          {PAKIETY_KREDYTOW.map((k) => (
            <div key={k.id} className="flex flex-col rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
              <h3 className="font-bold font-display">{k.nazwa}</h3>
              <p className="text-sm font-semibold text-[var(--color-brand-primary)] mt-1">{opisCenyKredytow(k)}</p>
              <p className="text-sm text-[var(--color-text-secondary)] mt-2 flex-1">{k.opis}</p>
              <div className="mt-4">
                <ZamowProdukt produktId={k.id} etykieta="Kup" emailKonta={stan.email} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
