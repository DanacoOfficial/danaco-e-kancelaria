import { wczytajRuch, pobierzSprzedaz, pobierzPlatnosci } from "@/lib/statystyki";
import { Karta, Liczba, Wykaz, BrakDanych } from "./karta";

export const dynamic = "force-dynamic";

function zl(n: number): string {
  return n.toLocaleString("pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
}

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

      <Karta tytul="Płatności w Stripe" opis="Sesje z ostatnich 30 dni, prosto z konta Stripe.">
        {platnosci ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <Liczba wartosc={platnosci.sesji} podpis="sesji" />
            <Liczba wartosc={platnosci.oplaconych} podpis="opłaconych" />
            <Liczba wartosc={platnosci.otwartych} podpis="otwartych" uwaga={`${platnosci.wygaslych} wygasłych`} />
            <Liczba wartosc={zl(platnosci.kwota_oplacona_zl)} podpis="wpłynęło" />
          </div>
        ) : (
          <BrakDanych tresc="Brak klucza Stripe albo konto nie odpowiedziało." />
        )}
      </Karta>
    </div>
  );
}
