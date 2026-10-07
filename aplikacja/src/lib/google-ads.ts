import { wartoscZgody, zgodaReklamowa } from "@/lib/consent-mode";

// Konto Google Ads witryny (publiczny identyfikator tagu, widoczny w źródle strony). Zmienna środowiskowa
// ma pierwszeństwo, ale jej brak po przeprowadzce na danaco-server nie może już wyłączyć tagu.
export const ID_GOOGLE_ADS_DOMYSLNY = "AW-18428421445";
export const ID_GOOGLE_ADS = (process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || ID_GOOGLE_ADS_DOMYSLNY).trim();

// Tryb podstawowy (domyślny): gtag.js i pomiar ładują się dopiero po „Akceptuję wszystkie”, zgodnie z polityką prywatności
// (narzędzia reklamowe tylko za zgodą). Zaawansowany: tag od pierwszej wizyty, bez cookies do czasu zgody, ale z pingami do Google.
export const TAG_TYLKO_PO_ZGODZIE = (process.env.NEXT_PUBLIC_GOOGLE_ADS_TRYB || "podstawowy") !== "zaawansowany";

export type RodzajKonwersji = "zgloszenie" | "koszyk" | "zakup" | "wynik";

// Etykiety działań konwersji (Google Ads → Cele → Konwersje → Tag). Brak etykiety = zdarzenie idzie tylko pod nazwą.
const ETYKIETY: Record<RodzajKonwersji, string | undefined> = {
  zgloszenie: process.env.NEXT_PUBLIC_GOOGLE_ADS_ETYKIETA_ZGLOSZENIE,
  koszyk: process.env.NEXT_PUBLIC_GOOGLE_ADS_ETYKIETA_KOSZYK,
  zakup: process.env.NEXT_PUBLIC_GOOGLE_ADS_ETYKIETA_ZAKUP,
  wynik: process.env.NEXT_PUBLIC_GOOGLE_ADS_ETYKIETA_WYNIK,
};

const NAZWY_ZDARZEN: Record<RodzajKonwersji, string> = {
  zgloszenie: "rozpoczecie_zgloszenia",
  koszyk: "begin_checkout",
  zakup: "purchase",
  wynik: "wynik_wyswietlony",
};

const KLUCZ_KOSZYKA = "ek_koszyk_ads";
const KLUCZ_WYSLANYCH = "ek_konwersje_ads";
const WAZNOSC_MS = 30 * 24 * 3600 * 1000;

export interface DaneKonwersji {
  wartosc?: number;
  idTransakcji?: string;
  pakiet?: string;
}

type Wywolanie = [string, string, Record<string, unknown>];

// Wywołania gtag dla konwersji; czysta funkcja bez zapisu. Tylko wartość, waluta, numer transakcji i pakiet.
export function wywolaniaKonwersji(
  rodzaj: RodzajKonwersji,
  dane: DaneKonwersji,
  idKonta: string = ID_GOOGLE_ADS,
  etykiety: Record<RodzajKonwersji, string | undefined> = ETYKIETY,
): Wywolanie[] {
  const parametry: Record<string, unknown> = {};
  if (typeof dane.wartosc === "number" && Number.isFinite(dane.wartosc) && dane.wartosc > 0) {
    parametry.value = dane.wartosc;
    parametry.currency = "PLN";
  }
  if (dane.idTransakcji) parametry.transaction_id = dane.idTransakcji;
  if (dane.pakiet && parametry.value !== undefined) {
    parametry.items = [{ item_id: dane.pakiet, item_name: dane.pakiet, price: parametry.value, quantity: 1 }];
  }
  const wywolania: Wywolanie[] = [["event", NAZWY_ZDARZEN[rodzaj], { ...parametry }]];
  const etykieta = etykiety[rodzaj]?.trim();
  if (etykieta) wywolania.push(["event", "conversion", { send_to: `${idKonta}/${etykieta}`, ...parametry }]);
  return wywolania;
}

function pamiec(rodzaj: "local" | "session"): Storage | null {
  try {
    return rodzaj === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function odczytajWyslane(): Record<string, number> {
  try {
    return JSON.parse(pamiec("local")?.getItem(KLUCZ_WYSLANYCH) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

function oznaczWyslana(klucz: string): void {
  const teraz = Date.now();
  const zapis = Object.fromEntries(Object.entries(odczytajWyslane()).filter(([, t]) => teraz - t < WAZNOSC_MS));
  zapis[klucz] = teraz;
  try {
    pamiec("local")?.setItem(KLUCZ_WYSLANYCH, JSON.stringify(zapis));
  } catch { /* brak pamięci: w najgorszym razie zdarzenie pójdzie ponownie przy kolejnej wizycie */ }
}

export function maZgodeReklamowa(): boolean {
  if (typeof document === "undefined") return false;
  return zgodaReklamowa(wartoscZgody(document.cookie));
}

// Wysyła konwersję najwyżej raz na klucz; wyłącznie przy zgodzie reklamowej („Akceptuję wszystkie”).
export function wyslijKonwersje(rodzaj: RodzajKonwersji, dane: DaneKonwersji = {}, klucz?: string): boolean {
  if (typeof window === "undefined" || typeof window.gtag !== "function" || !maZgodeReklamowa()) return false;
  const k = `${rodzaj}:${klucz ?? dane.idTransakcji ?? ""}`;
  if (klucz !== undefined || dane.idTransakcji) {
    if (odczytajWyslane()[k]) return false;
  }
  try {
    for (const [polecenie, nazwa, parametry] of wywolaniaKonwersji(rodzaj, dane)) {
      (window.gtag as (...a: unknown[]) => void)(polecenie, nazwa, parametry);
    }
  } catch {
    return false;
  }
  if (klucz !== undefined || dane.idTransakcji) oznaczWyslana(k);
  return true;
}

export function zapamietajKoszyk(pakiet: string, kwotaZl: number): void {
  if (!maZgodeReklamowa() || !(kwotaZl > 0)) return;
  try {
    pamiec("local")?.setItem(KLUCZ_KOSZYKA, JSON.stringify({ pakiet, kwotaZl, t: Date.now() }));
  } catch { /* ignoruj */ }
}

export function odczytajKoszyk(): { pakiet: string; kwotaZl: number } | null {
  try {
    const d = JSON.parse(pamiec("local")?.getItem(KLUCZ_KOSZYKA) ?? "null") as { pakiet?: string; kwotaZl?: number; t?: number } | null;
    if (!d || typeof d.pakiet !== "string" || typeof d.kwotaZl !== "number" || Date.now() - (d.t ?? 0) > 3 * 24 * 3600 * 1000) return null;
    return { pakiet: d.pakiet, kwotaZl: d.kwotaZl };
  } catch {
    return null;
  }
}

// Zdarzenia kreatora, które są konwersjami: start zgłoszenia (raz na sesję) i przejście do płatności.
export function przekazZdarzenieKreatora(zdarzenie: string, props: Record<string, unknown>): void {
  const sesja = sesjaKonwersji();
  if (!sesja) return;
  if (zdarzenie === "category_selected") {
    wyslijKonwersje("zgloszenie", {}, sesja);
  } else if (zdarzenie === "checkout_redirect" && typeof props.planId === "string" && typeof props.totalZl === "number") {
    zapamietajKoszyk(props.planId, props.totalZl);
    wyslijKonwersje("koszyk", { wartosc: props.totalZl, pakiet: props.planId }, `${sesja}:${props.planId}`);
  }
}

function sesjaKonwersji(): string {
  try {
    const s = pamiec("session");
    let id = s?.getItem("ek_sesja_ads");
    if (!id && s) {
      id = Math.random().toString(36).slice(2, 12);
      s.setItem("ek_sesja_ads", id);
    }
    return id ?? "";
  } catch {
    return "";
  }
}

// Strona wyniku: zakup po potwierdzeniu płatności (status analyzing lub completed), wynik po ukończeniu analizy.
export function przekazStanSprawy(idSprawy: string, status: string): void {
  if (!idSprawy || (status !== "analyzing" && status !== "completed")) return;
  const koszyk = odczytajKoszyk();
  if (koszyk) {
    wyslijKonwersje("zakup", { wartosc: koszyk.kwotaZl, idTransakcji: idSprawy, pakiet: koszyk.pakiet });
  }
  if (status === "completed") wyslijKonwersje("wynik", { idTransakcji: idSprawy });
}
