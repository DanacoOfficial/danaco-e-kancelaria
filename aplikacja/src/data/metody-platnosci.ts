/**
 * Metody płatności, które klient faktycznie zobaczy w kasie przy zamówieniu w złotych.
 *
 * Kasa nie podaje jawnej listy metod (Stripe dobiera je z ustawień konta; jawna lista
 * odrzucała sesje przy metodzie nieaktywnej na koncie). Sesja live z 07.10.2026 miała
 * payment_method_types: card, blik, link, klarna, revolut_pay; Apple Pay i Google Pay to
 * portfele kart. MobilePay jest włączony na koncie, ale nie obsługuje PLN, więc nie
 * pojawia się w kasie i nie może być obiecywany. Zmiana ustawień płatności w Stripe
 * wymaga zmiany tego pliku — wszystkie teksty o metodach płatności biorą wartość stąd,
 * a test (metody-platnosci.test.ts) pilnuje, by nikt nie wpisał własnej listy.
 */
export const METODY_PLATNOSCI_PASEK = "Karta · BLIK · Google Pay · Apple Pay · Klarna · Revolut Pay · Link";

export const METODY_PLATNOSCI_ZDANIE =
  "karta płatnicza (Visa, Mastercard), BLIK, Google Pay, Apple Pay, Klarna, Revolut Pay oraz Link";

export function opisMetodPlatnosci(zWielkiejLitery = false): string {
  return zWielkiejLitery
    ? METODY_PLATNOSCI_ZDANIE.charAt(0).toUpperCase() + METODY_PLATNOSCI_ZDANIE.slice(1)
    : METODY_PLATNOSCI_ZDANIE;
}
