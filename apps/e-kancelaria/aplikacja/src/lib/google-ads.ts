// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { celGa4, tagAdsDziala, wartoscZgody, zgodaAnalityczna, zgodaReklamowa } from "@/lib/consent-mode";
import { kwotaZamowienia } from "@/lib/pricing";

// Konto Google Ads witryny (publiczny identyfikator tagu, widoczny w źródle strony). Zmienna środowiskowa
// ma pierwszeństwo, ale jej brak po przeprowadzce na danaco-server nie może już wyłączyć tagu.
export const ID_GOOGLE_ADS_DOMYSLNY = "AW-18428421445";
export const ID_GOOGLE_ADS = (process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || ID_GOOGLE_ADS_DOMYSLNY).trim();

// Tryb zaawansowany (domyślny od 12.10.2026, decyzja właściciela): tag Google ładuje się od pierwszej wizyty ze zgodami
// ustawionymi domyślnie na „denied”, bez plików cookie do czasu zgody, ale z pingami do Google (modelowanie konwersji
// w GA4 i Google Ads); po zgodzie idzie aktualizacja zgód. Podstawowy (NEXT_PUBLIC_GOOGLE_ADS_TRYB=podstawowy):
// gtag.js i pomiar ładują się dopiero po zgodzie.
// Samodzielny strumień GA4 (G-EDD0F5RSYN jest połączony z tagiem Ads i bez niego nie zbiera): pomiar przy samej zgodzie analitycznej.
export const ID_GA4_SAMODZIELNY_DOMYSLNY = "G-J1RQP5VRQX";
export const ID_GA4_SAMODZIELNY = (process.env.NEXT_PUBLIC_GA4_SAMODZIELNY_ID || ID_GA4_SAMODZIELNY_DOMYSLNY).trim();

export const TAG_TYLKO_PO_ZGODZIE = (process.env.NEXT_PUBLIC_GOOGLE_ADS_TRYB || "zaawansowany") === "podstawowy";

export type RodzajKonwersji = "zgloszenie" | "koszyk" | "zakup" | "wynik";

// Etykiety działań konwersji (Google Ads → Cele → Konwersje → Tag). Brak etykiety = zdarzenie idzie tylko pod nazwą.
// Etykiety „Rozpoczęcie zgłoszenia” i „Przejście do kasy” (działania drugorzędne założone 12.10.2026, nie sterują stawkami)
// są publiczne (widoczne w źródle strony), więc mają wartości domyślne jak identyfikator tagu; zmienna środowiskowa ma pierwszeństwo.
const ETYKIETA_ZGLOSZENIE_DOMYSLNA = "fk6GCOD-sJodEMXKrdNE";
const ETYKIETA_KOSZYK_DOMYSLNA = "z0v-COP-sJodEMXKrdNE";
const ETYKIETY: Record<RodzajKonwersji, string | undefined> = {
  zgloszenie: process.env.NEXT_PUBLIC_GOOGLE_ADS_ETYKIETA_ZGLOSZENIE || ETYKIETA_ZGLOSZENIE_DOMYSLNA,
  koszyk: process.env.NEXT_PUBLIC_GOOGLE_ADS_ETYKIETA_KOSZYK || ETYKIETA_KOSZYK_DOMYSLNA,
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

export type KanalPomiaru = "ga4" | "ads";

export interface ZgodyPomiaru {
  analityczna: boolean;
  reklamowa: boolean;
}

export interface CeleKonwersji {
  ga4: string;
  ga4Samodzielny?: string;
  ads: string;
  etykiety: Record<RodzajKonwersji, string | undefined>;
}

const WZOR_GA4 = /^G-[A-Z0-9]+$/;

function celeDomyslne(): CeleKonwersji {
  return { ga4: (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim(), ga4Samodzielny: ID_GA4_SAMODZIELNY, ads: ID_GOOGLE_ADS, etykiety: ETYKIETY };
}

// Tryb podstawowy: zdarzenia e-commerce GA4 idą przy zgodzie analitycznej, konwersje Google Ads wyłącznie przy
// reklamowej (SALES-04). Tryb zaawansowany: oba kanały zawsze — bez zgody gtag (zgody „denied”) wysyła pingi bez cookies.
export function wywolaniaKonwersji(
  rodzaj: RodzajKonwersji,
  dane: DaneKonwersji,
  zgody: ZgodyPomiaru,
  cele: CeleKonwersji = celeDomyslne(),
  tylkoPoZgodzie: boolean = TAG_TYLKO_PO_ZGODZIE,
): { kanal: KanalPomiaru; wywolanie: Wywolanie }[] {
  const parametry: Record<string, unknown> = {};
  if (typeof dane.wartosc === "number" && Number.isFinite(dane.wartosc) && dane.wartosc > 0) {
    parametry.value = dane.wartosc;
    parametry.currency = dane.waluta ?? "PLN";
  }
  if (dane.idTransakcji) parametry.transaction_id = dane.idTransakcji;
  if (dane.pakiet && parametry.value !== undefined) {
    parametry.items = [{ item_id: dane.pakiet, item_name: dane.pakiet, price: parametry.value, quantity: 1 }];
  }
  const nazwa = NAZWY_ZDARZEN[rodzaj];
  const wynik: { kanal: KanalPomiaru; wywolanie: Wywolanie }[] = [];
  const ga4 = celGa4(tagAdsDziala(cele.ads, zgody.reklamowa, tylkoPoZgodzie), cele.ga4, cele.ga4Samodzielny);
  if ((zgody.analityczna || !tylkoPoZgodzie) && WZOR_GA4.test(ga4)) {
    wynik.push({ kanal: "ga4", wywolanie: ["event", nazwa, { ...parametry, send_to: ga4 }] });
  }
  if ((zgody.reklamowa || !tylkoPoZgodzie) && cele.ads) {
    wynik.push({ kanal: "ads", wywolanie: ["event", nazwa, { ...parametry, send_to: cele.ads }] });
    const etykieta = cele.etykiety[rodzaj]?.trim();
    if (etykieta) wynik.push({ kanal: "ads", wywolanie: ["event", "conversion", { send_to: `${cele.ads}/${etykieta}`, ...parametry }] });
  }
  return wynik;
}

function pamiec(rodzaj: "local" | "session"): Storage | null {
  try {
    return rodzaj === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

// Bez zgody analitycznej (tryb zaawansowany) nic nie trafia do pamięci przeglądarki: zdarzenia wysłane na tej karcie
// pamiętamy tylko w zmiennej. Powtórzenie po przeładowaniu karty Google odrzuca po identyfikatorze transakcji.
const wyslaneWPamieci: Record<string, number> = {};

function odczytajWyslane(): Record<string, number> {
  if (!maZgodeAnalityczna()) return { ...wyslaneWPamieci };
  try {
    return JSON.parse(pamiec("local")?.getItem(KLUCZ_WYSLANYCH) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

function oznaczWyslana(klucz: string): void {
  const teraz = Date.now();
  if (!maZgodeAnalityczna()) {
    wyslaneWPamieci[klucz] = teraz;
    return;
  }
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

export function maZgodeAnalityczna(): boolean {
  if (typeof document === "undefined") return false;
  return zgodaAnalityczna(wartoscZgody(document.cookie));
}

// Najwyżej raz na klucz w każdym kanale: zgoda reklamowa dana później wysyła tylko brakującą konwersję Ads.
export function wyslijKonwersje(rodzaj: RodzajKonwersji, dane: DaneKonwersji = {}, klucz?: string, cele?: CeleKonwersji): boolean {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return false;
  const zgody = { analityczna: maZgodeAnalityczna(), reklamowa: maZgodeReklamowa() };
  // Tryb podstawowy: bez żadnej zgody nic nie wychodzi. Zaawansowany: pingi bez cookies (zgody „denied” w gtag).
  if (TAG_TYLKO_PO_ZGODZIE && !zgody.analityczna && !zgody.reklamowa) return false;
  const wlasny = klucz !== undefined || !!dane.idTransakcji;
  const k = `${rodzaj}:${klucz ?? dane.idTransakcji ?? ""}`;
  const wyslane = odczytajWyslane();
  // Wpis bez kanału pochodzi sprzed rozdzielenia GA4 i Ads; obejmuje oba kanały.
  const juz = (kanal: KanalPomiaru) => wlasny && !!(wyslane[`${kanal}:${k}`] || wyslane[k]);
  const doWyslania = wywolaniaKonwersji(rodzaj, dane, zgody, cele).filter((w) => !juz(w.kanal));
  if (doWyslania.length === 0) return false;
  try {
    for (const { wywolanie: [polecenie, nazwa, parametry] } of doWyslania) {
      (window.gtag as (...a: unknown[]) => void)(polecenie, nazwa, parametry);
    }
  } catch {
    return false;
  }
  if (wlasny) for (const kanal of new Set(doWyslania.map((w) => w.kanal))) oznaczWyslana(`${kanal}:${k}`);
  return true;
}

export interface Koszyk {
  pakiet: string;
  kwotaZl: number;
  idSprawy: string;
}

// Koszyk wiąże kwotę z konkretną sprawą: zakup liczy się tylko dla sprawy, za którą klient przeszedł do płatności.
export function zapamietajKoszyk(idSprawy: string, pakiet: string, kwotaZl: number): void {
  if (!idSprawy || !maZgodeAnalityczna() || !(kwotaZl > 0)) return;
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
  // Identyfikator sesji konwersji trafia do sessionStorage dopiero po zgodzie analitycznej; w trybie zaawansowanym
  // bez zgody żyje tylko w zmiennej, a zdarzenie idzie jako ping bez cookies.
  if (TAG_TYLKO_PO_ZGODZIE && !maZgodeAnalityczna()) return;
  const sesja = sesjaKonwersji();
  if (!sesja) return;
  if (zdarzenie === "category_selected") {
    wyslijKonwersje("zgloszenie", {}, sesja);
  } else if (zdarzenie === "checkout_redirect" && typeof props.planId === "string" && typeof props.totalZl === "number") {
    wyslijKonwersje("koszyk", { wartosc: props.totalZl, pakiet: props.planId }, `${sesja}:${props.planId}`);
  }
}

let sesjaWPamieci = "";

function sesjaKonwersji(): string {
  if (!maZgodeAnalityczna()) {
    if (!sesjaWPamieci) sesjaWPamieci = Math.random().toString(36).slice(2, 12);
    return sesjaWPamieci;
  }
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
export function przekazStanSprawy(idSprawy: string, status: string, planId?: string | null): void {
  if (!idSprawy || !STATUSY_OPLACONEJ_SPRAWY.has(status)) return;
  const koszyk = odczytajKoszyk();
  if (!koszyk && !TAG_TYLKO_PO_ZGODZIE && !maZgodeAnalityczna() && planId) {
    // Bez zgody koszyk nie jest zapisany w przeglądarce: wartość zakupu to cena netto pakietu z cennika (bez dodatków);
    // powtórzenie zakupu o tym samym identyfikatorze Google odrzuca jako duplikat.
    const netto = kwotaZamowienia(planId);
    if (netto !== null) wyslijKonwersje("zakup", { wartosc: netto / 100, idTransakcji: idSprawy, pakiet: planId });
  }
  if (koszyk && koszyk.idSprawy === idSprawy) {
    wyslijKonwersje("zakup", { wartosc: koszyk.kwotaZl, idTransakcji: idSprawy, pakiet: koszyk.pakiet });
    // Koszyk zostaje, dopóki zakup nie poszedł do Ads: zgoda reklamowa dana później ma jeszcze wartość zakupu.
    const k = `zakup:${idSprawy}`;
    const wyslane = odczytajWyslane();
    if (wyslane[k] || wyslane[`ads:${k}`]) usunKoszyk();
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
