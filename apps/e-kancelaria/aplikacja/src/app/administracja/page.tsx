// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { wczytajRuch, pobierzSprzedaz, pobierzPlatnosci } from "@/lib/statystyki";
import { Karta, Liczba, Wykaz, BrakDanych } from "./karta";
import { wplywy } from "./kwoty";

export const dynamic = "force-dynamic";

export default async function PrzegladAdministracji() {
  const [ruch, sprzedaz, platnosci] = await Promise.all([
    wczytajRuch(),
    pobierzSprzedaz(),
    pobierzPlatnosci(30),
  ]);

  const dzis = ruch?.dni?.[ruch.dni.length - 1];
  const lejek = sprzedaz?.lejek;

  return (
    <div className="space-y-6">
      <Karta tytul="Stan na dziś" opis="Ruch z dzienników serwera i sprzedaż z bazy. Boty odsiewane po nagłówku przeglądarki.">
        {dzis ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <Liczba wartosc={dzis.goscie} podpis="gości" uwaga={`${dzis.odslony} odsłon`} />
            <Liczba wartosc={dzis.boty} podpis="botów" uwaga="odsiane ze statystyk" />
            <Liczba wartosc={dzis.bledy_4xx} podpis="błędów 4xx" uwaga={`${dzis.bledy_5xx} błędów serwera`} />
            <Liczba wartosc={`${dzis.sredni_czas_ms} ms`} podpis="średni czas odpowiedzi" />
          </div>
        ) : (
          <BrakDanych tresc="Brak pliku ruchu. Kolektor uruchamia się zegarem co 15 minut na danaco-data." />
        )}
      </Karta>

      <Karta tytul="Sprzedaż" opis="Sprawy w bazie i ich stan. Opłacona = sprawa ma powiązaną sesję Stripe.">
        {sprzedaz ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
              <Liczba wartosc={sprzedaz.spraw} podpis="spraw łącznie" />
              <Liczba wartosc={sprzedaz.oplaconych} podpis="opłaconych" />
              <Liczba wartosc={sprzedaz.bezPlatnosci} podpis="bez płatności" />
              <Liczba wartosc={sprzedaz.porzucone} podpis="porzuconych zgłoszeń" />
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">Wg pakietu</p>
                <Wykaz dane={sprzedaz.wgPakietu} pusty="Brak spraw." />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">Wg statusu</p>
                <Wykaz dane={sprzedaz.wgStatusu} pusty="Brak spraw." />
              </div>
            </div>
          </>
        ) : (
          <BrakDanych tresc="Worker nie odpowiedział na zapytanie o statystyki." />
        )}
      </Karta>

      <Karta
        tytul="Przejścia do kasy"
        opis="Rozpoczęte to kliknięcie „Zapłać”. Przekierowane to faktyczne wejście na stronę Stripe. Różnica pokazuje, ilu klientów odpadło pomiędzy."
      >
        {lejek ? (
          <div className="grid grid-cols-3 gap-6">
            <Liczba wartosc={lejek.kasaRozpoczete} podpis="rozpoczętych" />
            <Liczba wartosc={lejek.kasaPrzekierowane} podpis="przekierowanych" />
            <Liczba
              wartosc={lejek.kasaNieudane}
              podpis="nieudanych"
              uwaga={lejek.kasaNieudane > 0 ? "wymaga sprawdzenia" : "bez strat"}
            />
          </div>
        ) : (
          <BrakDanych tresc="Zdarzenia lejka zbierają się od 3 września 2026. Wymagają zgody na ciasteczka analityczne." />
        )}
      </Karta>

      <Karta
        tytul="Silnik analiz"
        opis="Biegi z ostatnich 30 dni. Rejestr zbiera udane analizy od 3 września 2026 — wcześniej zapisywał wyłącznie awarie, więc pusta tabela nie oznaczała sprawności."
      >
        {sprzedaz?.engine && sprzedaz.engine.biegow > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
              <Liczba wartosc={sprzedaz.engine.biegow} podpis="biegów" />
              <Liczba wartosc={sprzedaz.engine.udanych} podpis="udanych" uwaga={`${sprzedaz.engine.nieudanych} nieudanych`} />
              <Liczba
                wartosc={sprzedaz.engine.sredniCzasMs ? `${Math.round(sprzedaz.engine.sredniCzasMs / 1000)} s` : "—"}
                podpis="średnio na analizę"
              />
              <Liczba
                wartosc={sprzedaz.engine.najdluzszyMs ? `${Math.round(sprzedaz.engine.najdluzszyMs / 1000)} s` : "—"}
                podpis="najdłuższa"
                uwaga="limit silnika: 1800 s"
              />
              <Liczba
                wartosc={sprzedaz.engine.bezOrzecznictwa ?? 0}
                podpis="zakończonych bez orzecznictwa"
                uwaga={(sprzedaz.engine.bezOrzecznictwa ?? 0) > 0 ? "sygnał: baza LEX padła w trakcie biegu" : undefined}
              />
            </div>
            <p className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">Rozkład na konta abonamentowe</p>
            <Wykaz dane={sprzedaz.engine.wgKonta} pusty="Brak danych o kontach." />
          </>
        ) : (
          <BrakDanych tresc="Żadnego biegu w ostatnich 30 dniach. Rejestr udanych analiz ruszył 3 września 2026." />
        )}
      </Karta>

      <Karta
        tytul="Poczta wychodząca"
        opis="Odsyłacze logowania, potwierdzenia i powiadomienia o wyniku z ostatnich 30 dni. Nieudana wysyłka odsyłacza to klient, który nie wejdzie do sprawy."
      >
        {sprzedaz?.poczta ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-6">
              <Liczba wartosc={sprzedaz.poczta.wyslanych} podpis="wysłanych" />
              <Liczba
                wartosc={sprzedaz.poczta.nieudanych}
                podpis="nieudanych"
                uwaga={sprzedaz.poczta.nieudanych > 0 ? "wymaga sprawdzenia" : undefined}
              />
            </div>
            {sprzedaz.poczta.ostatnieNieudane.length ? (
              <ul className="space-y-2">
                {sprzedaz.poczta.ostatnieNieudane.map((p, i) => (
                  <li key={i} className="text-sm flex flex-wrap gap-x-3 gap-y-1">
                    <span className="text-[var(--color-text-muted)]">{new Date(p.kiedy).toLocaleString("pl-PL")}</span>
                    <span className="font-semibold">{p.rodzaj}</span>
                    <span>{p.adres}</span>
                    <span className="text-[var(--color-text-secondary)] break-all">{p.blad}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <BrakDanych tresc="Żadnej nieudanej wysyłki w ostatnich 30 dniach." />
            )}
          </>
        ) : (
          <BrakDanych tresc="Dziennik poczty ruszył 4 września 2026 — Worker nie zwrócił jeszcze danych." />
        )}
      </Karta>

      <Karta tytul="Płatności w Stripe" opis="Sesje z ostatnich 30 dni, prosto z konta Stripe.">
        {platnosci ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <Liczba wartosc={platnosci.sesji} podpis="sesji" />
            <Liczba wartosc={platnosci.oplaconych} podpis="opłaconych" />
            <Liczba wartosc={platnosci.otwartych} podpis="otwartych" uwaga={`${platnosci.wygaslych} wygasłych`} />
            <Liczba wartosc={wplywy(platnosci.kwota_oplacona_zl, platnosci.kwota_oplacona_eur)} podpis="wpłynęło" />
          </div>
        ) : (
          <BrakDanych tresc="Brak klucza Stripe albo konto nie odpowiedziało." />
        )}
      </Karta>
    </div>
  );
}
