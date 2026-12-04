// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { wczytajRuch, pobierzSprzedaz } from "@/lib/statystyki";
import { Karta, Liczba, Wykaz, BrakDanych } from "../karta";

export const dynamic = "force-dynamic";

export default async function LejekAdministracji() {
  const [ruch, sprzedaz] = await Promise.all([wczytajRuch(), pobierzSprzedaz()]);
  const lejek = sprzedaz?.lejek;
  const bledy = sprzedaz?.bledyFormularza ?? [];

  return (
    <div className="space-y-6">
      <Karta
        tytul="Zdarzenia z przeglądarki"
        opis="Kliknięcia i kroki kreatora. Jedyne źródło, które widzi zachowanie klienta — dzienniki serwera kończą się na wejściu na stronę. Zbierane po zgodzie na ciasteczka analityczne."
      >
        {lejek && Object.keys(lejek.wgZdarzenia).length ? (
          <Wykaz dane={lejek.wgZdarzenia} pusty="Brak zdarzeń." />
        ) : (
          <BrakDanych tresc="Ani jednego zdarzenia w ostatnich 30 dniach. Zbieranie ruszyło 3 września 2026 i wymaga zgody na ciasteczka analityczne." />
        )}
      </Karta>

      <Karta
        tytul="Czas na stronie"
        opis="Pomiar po zgodzie na ciasteczka analityczne: najczęściej mierzone podstrony ze średnim czasem widoczności i średnim zasięgiem przewinięcia (ostatnie 30 dni)."
      >
        {sprzedaz?.czasNaStronie?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--color-text-muted)] border-b border-[var(--color-border-subtle)]">
                  <th className="py-2 pr-4 font-semibold">Podstrona</th>
                  <th className="py-2 pr-4 font-semibold text-right">Pomiarów</th>
                  <th className="py-2 pr-4 font-semibold text-right">Średni czas</th>
                  <th className="py-2 font-semibold text-right">Przewinięcie</th>
                </tr>
              </thead>
              <tbody>
                {sprzedaz.czasNaStronie.map((c) => (
                  <tr key={c.strona} className="border-b border-[var(--color-border-subtle)] last:border-0">
                    <td className="py-2 pr-4 break-all">{c.strona}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{c.pomiarow}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{c.sredniCzasS} s</td>
                    <td className="py-2 text-right tabular-nums">{c.sredniZasiegPrzewiniecia}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <BrakDanych tresc="Brak pomiarów czasu na stronie w ostatnich 30 dniach. Pomiar ruszy po wdrożeniu i wymaga zgody na ciasteczka analityczne." />
        )}
      </Karta>

      <Karta
        tytul="Błędy formularza"
        opis="Co odrzuciło klienta przy wypełnianiu zgłoszenia — pole, komunikat i krok."
      >
        {bledy.length ? (
          <ul className="space-y-2">
            {bledy.map((b, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <span className="font-semibold text-[var(--color-text-primary)] w-10 shrink-0">{b.ile}×</span>
                <span className="text-[var(--color-text-secondary)] break-all">{b.szczegoly}</span>
              </li>
            ))}
          </ul>
        ) : (
          <BrakDanych tresc="Żadnego błędu formularza. Przy zerowym ruchu to stan oczekiwany, nie dowód poprawności." />
        )}
      </Karta>

      <Karta
        tytul="Nieudane zakupy"
        opis="Kliknięcia w płatność bez przekierowania do Stripe. Różnica to błąd kasy albo odrzucone żądanie — szczegóły w błędach formularza (powód: kasa)."
      >
        {lejek ? (
          <div className="grid grid-cols-3 gap-6">
            <Liczba wartosc={lejek.kasaRozpoczete} podpis="rozpoczętych" />
            <Liczba wartosc={lejek.kasaPrzekierowane} podpis="przekierowanych do Stripe" />
            <Liczba
              wartosc={lejek.kasaNieudane}
              podpis="bez przekierowania"
              uwaga={lejek.kasaNieudane > 0 ? "do wyjaśnienia" : undefined}
            />
          </div>
        ) : (
          <BrakDanych tresc="Brak zdarzeń kasy w ostatnich 30 dniach." />
        )}
      </Karta>

      <Karta
        tytul="Porzucenia wg kroku formularza"
        opis="Na którym kroku klient zamknął zgłoszenie. Osobny rejestr, niezależny od zdarzeń przeglądarki."
      >
        {sprzedaz?.porzuceniaWgKroku?.length ? (
          <Wykaz
            dane={Object.fromEntries(sprzedaz.porzuceniaWgKroku.map((p) => [`krok ${p.krok}`, p.ile]))}
            pusty="Brak porzuceń."
          />
        ) : (
          <BrakDanych tresc="Rejestr porzuceń jest pusty." />
        )}
      </Karta>

      <Karta tytul="Ruch dzienny" opis="Z dzienników serwera, boty odsiane po nagłówku przeglądarki.">
        {ruch?.dni?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--color-text-muted)] border-b border-[var(--color-border-subtle)]">
                  <th className="py-2 pr-4 font-semibold">Dzień</th>
                  <th className="py-2 pr-4 font-semibold text-right">Goście</th>
                  <th className="py-2 pr-4 font-semibold text-right">Odsłony</th>
                  <th className="py-2 pr-4 font-semibold text-right">Boty</th>
                  <th className="py-2 pr-4 font-semibold text-right">Błędy 4xx</th>
                  <th className="py-2 font-semibold text-right">Formularz</th>
                </tr>
              </thead>
              <tbody>
                {[...ruch.dni].reverse().map((d) => (
                  <tr key={d.dzien} className="border-b border-[var(--color-border-subtle)] last:border-0">
                    <td className="py-2 pr-4">{d.dzien}</td>
                    <td className="py-2 pr-4 text-right font-semibold">{d.goscie}</td>
                    <td className="py-2 pr-4 text-right">{d.odslony}</td>
                    <td className="py-2 pr-4 text-right text-[var(--color-text-muted)]">{d.boty}</td>
                    <td className="py-2 pr-4 text-right">{d.bledy_4xx}</td>
                    <td className="py-2 text-right">{d.lejek?.formularz ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <BrakDanych tresc="Brak pliku ruchu." />
        )}
      </Karta>
    </div>
  );
}
