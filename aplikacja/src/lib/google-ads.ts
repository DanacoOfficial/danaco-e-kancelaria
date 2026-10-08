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

export type WalutaKonwersji = "PLN" | "EUR";

export interface DaneKonwersji {
  wartosc?: number;
  waluta?: WalutaKonwersji;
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
    parametry.currency = dane.waluta ?? "PLN";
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

export interface Koszyk {
  pakiet: string;
  kwotaZl: number;
  idSprawy: string;
}

// Koszyk wiąże kwotę z konkretną sprawą: zakup liczy się tylko dla sprawy, za którą klient przeszedł do płatności.
export function zapamietajKoszyk(idSprawy: string, pakiet: string, kwotaZl: number): void {
  if (!idSprawy || !maZgodeReklamowa() || !(kwotaZl > 0)) return;
  try {
    pamiec("local")?.setItem(KLUCZ_KOSZYKA, JSON.stringify({ pakiet, kwotaZl, idSprawy, t: Date.now() }));
  } catch { /* ignoruj */ }
}

export function odczytajKoszyk(): Koszyk | null {
  try {
    const d = JSON.parse(pamiec("local")?.getItem(KLUCZ_KOSZYKA) ?? "null") as Partial<Koszyk> & { t?: number } | null;
    if (!d || typeof d.pakiet !== "string" || typeof d.kwotaZl !== "number" || typeof d.idSprawy !== "string") return null;
    if (Date.now() - (d.t ?? 0) > 3 * 24 * 3600 * 1000) return null;
    return { pakiet: d.pakiet, kwotaZl: d.kwotaZl, idSprawy: d.idSprawy };
  } catch {
    return null;
  }
}

function usunKoszyk(): void {
  try {
    pamiec("local")?.removeItem(KLUCZ_KOSZYKA);
  } catch { /* ignoruj */ }
}

// Zdarzenia kreatora, które są konwersjami: start zgłoszenia (raz na sesję) i przejście do płatności.
// Koszyk do konwersji zakupu zapisuje kreator osobno (zapamietajKoszyk), bo numer sprawy nie idzie do pomiaru lejka.
export function przekazZdarzenieKreatora(zdarzenie: string, props: Record<string, unknown>): void {
  // Identyfikator sesji konwersji trafia do sessionStorage dopiero po zgodzie reklamowej.
  if (!maZgodeReklamowa()) return;
  const sesja = sesjaKonwersji();
  if (!sesja) return;
  if (zdarzenie === "category_selected") {
    wyslijKonwersje("zgloszenie", {}, sesja);
  } else if (zdarzenie === "checkout_redirect" && typeof props.planId === "string" && typeof props.totalZl === "number") {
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

const STATUSY_OPLACONEJ_SPRAWY = new Set(["paid", "analyzing", "completed"]);

// Strona wyniku: zakup po potwierdzeniu płatności, tylko dla sprawy z koszyka (sprawa demo i cudza sprawa nie są zakupem).
export function przekazStanSprawy(idSprawy: string, status: string): void {
  if (!idSprawy || !STATUSY_OPLACONEJ_SPRAWY.has(status)) return;
  const koszyk = odczytajKoszyk();
  if (koszyk && koszyk.idSprawy === idSprawy) {
    wyslijKonwersje("zakup", { wartosc: koszyk.kwotaZl, idTransakcji: idSprawy, pakiet: koszyk.pakiet });
    if (odczytajWyslane()[`zakup:${idSprawy}`]) usunKoszyk();
  }
  if (status === "completed") wyslijKonwersje("wynik", { idTransakcji: idSprawy });
}

// Produkty spoza kreatora (pakiety, abonamenty, LexArena): przejście do płatności Stripe.
export function przekazPlatnoscZamowienia(idZamowienia: string, produktId: string, kwotaGr: number | null, waluta: string): void {
  if (!idZamowienia) return;
  wyslijKonwersje("koszyk", { ...wartoscZamowienia(kwotaGr, waluta), pakiet: produktId }, `zamowienie:${idZamowienia}`);
}

// Strona zamówienia: zakup po zaksięgowaniu płatności przez Stripe (status „oplacone”), z kwotą i walutą zamówienia.
export function przekazStanZamowienia(idZamowienia: string, status: string, produktId: string, kwotaGr: number | null, waluta: string): void {
  if (!idZamowienia || status !== "oplacone") return;
  wyslijKonwersje("zakup", { ...wartoscZamowienia(kwotaGr, waluta), idTransakcji: `zamowienie-${idZamowienia}`, pakiet: produktId });
}

function wartoscZamowienia(kwotaGr: number | null, waluta: string): Pick<DaneKonwersji, "wartosc" | "waluta"> {
  if (typeof kwotaGr !== "number" || !(kwotaGr > 0)) return {};
  return { wartosc: Math.round(kwotaGr) / 100, waluta: waluta.toUpperCase() === "EUR" ? "EUR" : "PLN" };
}

const PARAMETRY_KLIKNIECIA = ["gclid", "gbraid", "wbraid", "gad_source", "gad_campaignid"];

// Parametry kliknięcia reklamy z adresu (np. „gclid=…&gad_source=1”); pusty napis, gdy wejście nie było z reklamy.
export function parametryKlikniecia(adres: string): string {
  try {
    const q = new URL(adres).searchParams;
    if (!["gclid", "gbraid", "wbraid"].some((p) => q.has(p))) return "";
    const wynik = new URLSearchParams();
    for (const p of PARAMETRY_KLIKNIECIA) {
      const v = q.get(p);
      if (v) wynik.set(p, v.slice(0, 200));
    }
    return wynik.toString();
  } catch {
    return "";
  }
}

// Adres bieżącej strony z dopisanymi parametrami kliknięcia; bez zmian, gdy już je ma.
export function adresZParametramiKlikniecia(adres: string, parametry: string): string {
  if (!parametry) return adres;
  try {
    const url = new URL(adres);
    if (["gclid", "gbraid", "wbraid"].some((p) => url.searchParams.has(p))) return adres;
    new URLSearchParams(parametry).forEach((v, k) => url.searchParams.set(k, v));
    return url.toString();
  } catch {
    return adres;
  }
}
