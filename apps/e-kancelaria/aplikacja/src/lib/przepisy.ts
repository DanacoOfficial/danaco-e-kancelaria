// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Klient strefy przepisów — wołany wyłącznie po stronie serwera (SSR).
// Nigdy nie sięga bazy wprost: idzie przez proxy na 127.0.0.1:3200, który
// realizuje białą listę czynności i ogranicza obciążenie bazy produkcyjnej.

const PROXY = process.env.PRZEPISY_PROXY_URL || "http://127.0.0.1:3200";

// Budżet klienta obejmuje cały budżet proxy: do 8 s czekania na wolne miejsce w kolejce, potem 8 s (trasy szybkie)
// albo 25 s (wyszukiwanie) na API, plus sekunda na sieć. Krótszy limit przerywał żądania, które proxy
// jeszcze poprawnie kończył (przepisy_proxy.py: PROXY_LIMIT_SZYBKI, PROXY_LIMIT_SZUKAJ, kolejka 8 s).
function limitMs(nazwa: string, domyslny: number): number {
  const w = Number(process.env[nazwa]);
  return Number.isFinite(w) && w > 0 ? w : domyslny;
}
export const LIMIT_SZYBKI_MS = limitMs("PRZEPISY_LIMIT_SZYBKI_MS", 17_000);
export const LIMIT_SZUKAJ_MS = limitMs("PRZEPISY_LIMIT_SZUKAJ_MS", 34_000);
/** Doczyt jednej strony wyników idzie po cztery żądania naraz, żeby jedno wyszukiwanie nie zajmowało puli połączeń bazy
 *  (proxy nie ma już stałego limitu równoległości — rejestr § 14 pkt 1; granicą jest pula połączeń bazy i wolna pamięć). */
export const DOCZYT_ROWNOLEGLE = 4;

type OdpowiedzProxy<T> = { ok: boolean; dane?: T; kod?: string };

async function wolaj<T>(czynnosc: string, ladunek: Record<string, unknown>, limitMs = LIMIT_SZYBKI_MS): Promise<T | null> {
  try {
    const res = await fetch(`${PROXY}/${czynnosc}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ladunek),
      signal: AbortSignal.timeout(limitMs),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const koperta = (await res.json()) as OdpowiedzProxy<T>;
    return koperta.ok ? (koperta.dane ?? null) : null;
  } catch {
    return null;
  }
}

export type TrescArtykulu = {
  znaleziono: boolean;
  oznaczenie?: string;
  tytul?: string;
  tekst?: string;
};

export type MetrykaAktu = {
  status?: string | null;
  wejscie_w_zycie?: string | null;
  publikator?: string | null;
  wersja_od?: string | null;
  nazwa?: string | null;
};

export async function pobierzArtykul(akt: string, numer: string): Promise<TrescArtykulu | null> {
  return wolaj<TrescArtykulu>("artykul", { akt, jednostka: numer }, LIMIT_SZYBKI_MS);
}

/** Błąd zaplecza (proxy lub baza nie odpowiedziały) — odróżniony od braku przepisu. */
export class BladZapleczaPrzepisow extends Error {}

/**
 * Jak pobierzArtykul, ale awaria zaplecza rzuca wyjątek zamiast dawać null.
 * Strona artykułu nie może wtedy odpowiedzieć 404: Googlebot usunąłby ją z indeksu.
 */
export async function pobierzArtykulScisle(akt: string, numer: string): Promise<TrescArtykulu> {
  for (let proba = 1; ; proba++) {
    try {
      const res = await fetch(`${PROXY}/artykul`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ akt, jednostka: numer }),
        signal: AbortSignal.timeout(LIMIT_SZYBKI_MS),
        next: { revalidate: 86400 },
      });
      if (!res.ok) throw new BladZapleczaPrzepisow(`przepisy-proxy: ${res.status}`);
      const koperta = (await res.json()) as OdpowiedzProxy<TrescArtykulu>;
      if (!koperta.ok || !koperta.dane) throw new BladZapleczaPrzepisow(`przepisy-proxy: ${koperta.kod ?? "brak danych"}`);
      return koperta.dane;
    } catch (blad) {
      if (proba >= 2) throw blad instanceof BladZapleczaPrzepisow ? blad : new BladZapleczaPrzepisow(String(blad));
    }
  }
}

// Metryka aktu (stan prawny, publikator, wejście w życie) zmienia się przy
// nowelizacji, nie przy każdym wyszukiwaniu. Krótka pamięć w procesie zdejmuje
// z bazy jedno zapytanie na akt na każdą kartę wyników — przy 12 trafieniach
// z jednego kodeksu to jedno zapytanie zamiast dwunastu.
const METRYKA_MS = 60 * 60_000;
const pamiecMetryk = new Map<string, { czas: number; dane: MetrykaAktu | null }>();

export async function pobierzMetryke(akt: string): Promise<MetrykaAktu | null> {
  const teraz = Date.now();
  const z = pamiecMetryk.get(akt);
  if (z && teraz - z.czas < METRYKA_MS) return z.dane;
  const dzis = new Date().toISOString().slice(0, 10);
  const wynik = await wolaj<{ metryka_aktu?: MetrykaAktu }>("metryka", { akt, jednostka: null, data: dzis }, LIMIT_SZYBKI_MS);
  const dane = wynik?.metryka_aktu ?? (wynik as MetrykaAktu | null);
  // Brak odpowiedzi nie trafia do pamięci: chwilowa awaria proxy nie może
  // zamrozić karty bez metryki na godzinę.
  if (dane) pamiecMetryk.set(akt, { czas: teraz, dane });
  if (pamiecMetryk.size > 200) {
    for (const [k, v] of pamiecMetryk) if (teraz - v.czas > METRYKA_MS) pamiecMetryk.delete(k);
  }
  return dane;
}

// ─── Wyszukiwanie w bazie Danaco LEX ───────────────────────────────────
// Baza zwraca cztery rodzaje trafien naraz. Kazde niesie „warstwy” — ktora
// droga je znalazla: `fts` to dopasowanie slow, `wektor` to blizkosc
// znaczeniowa. Pokazujemy to uzytkownikowi, bo tlumaczy, dlaczego wynik bez
// wspolnego slowa z zapytaniem bywa trafny.

export type WarstwaWyszukiwania = "fts" | "wektor" | "lsa" | string;

export const ZAKRESY_SZUKANIA = ["przepisy", "orzecznictwo", "komentarze", "linie"] as const;
export type ZakresSzukania = (typeof ZAKRESY_SZUKANIA)[number];

export interface TrafieniePrzepis {
  akt_skrot: string;
  numer: string;
  oznaczenie: string;
  tytul: string | null;
  ranga: number;
  warstwy: WarstwaWyszukiwania[];
  migawka: string;
  orzeczen_przypisanych?: number;
  /** Pelne brzmienie jednostki, dociagniete trasa /artykul. Nigdy nie ucinane. */
  tresc_pelna?: string | null;
  brak_pelnej?: boolean;
  /** Metryka aktu (stan prawny, publikator, obowiazywanie) — trasa /aktualnosc. */
  metryka?: MetrykaAktu | null;
}

export interface TrafienieOrzeczenie {
  id?: number;
  sygnatura: string;
  sad?: string | null;
  sad_typ: string | null;
  dziedzina: string | null;
  data_wyroku: string | null;
  lex_nr: string | null;
  teza: string | null;
  ranga: number;
  warstwy: WarstwaWyszukiwania[];
  migawka: string;
  /** Pelna teza, dociagnieta trasa /orzeczenie. Teza z /szukaj jest ucieta do 300 znakow. */
  teza_pelna?: string | null;
  tekst_znakow?: number;
  brak_pelnej?: boolean;
}

export interface TrafienieKomentarz {
  kodeks: string | null;
  numer_artykulu: string | null;
  autor: string | null;
  sciezka: string | null;
  ranga: number;
  warstwy: WarstwaWyszukiwania[];
  migawka: string;
  /** Pelna tresc komentarza, dociagnieta trasa /komentarz. */
  tresc_pelna?: string | null;
  brak_pelnej?: boolean;
}

export interface TrafienieLinia {
  tytul: string | null;
  autor: string | null;
  zagadnienie: string | null;
  ranga: number;
  warstwy: WarstwaWyszukiwania[];
  migawka: string;
  tresc_pelna?: string | null;
  brak_pelnej?: boolean;
}

/** Filtry bazy — dotyczą wyłącznie orzecznictwa (pozostałe zakresy nie mają
 *  tych pól w rekordzie). Puste pole = filtr nieaktywny. */
export interface FiltryOrzecznictwa {
  sad_typ?: string[];
  dziedzina?: string[];
  /** Granice zakresu dat w postaci RRRR-MM-DD (włącznie). */
  data_od?: string | null;
  data_do?: string | null;
}

export type Sortowanie = "trafnosc" | "data_malejaco" | "data_rosnaco";

/** Opis strony wyników. Rozdziela „ile przysłano” od „ile dopasowano” —
 *  licznik w zakładce nie może udawać liczby trafień w bazie. */
export interface OpisStrony {
  od: number;
  ile: number;
  /** Ile rekordów niesie ta strona. */
  zwrocono: number;
  /** Ile rekordów przeszło filtr w pobranym oknie kandydatów. */
  dopasowanych_w_oknie: number;
  /** Ile kandydatów baza oddała do odsiania. */
  okno_kandydatow: number;
  /** Czy okno kandydatów zostało wyczerpane (false = są dalsze strony na pewno). */
  okno_wyczerpane: boolean;
  wiecej: boolean;
  /** Łączna liczba trafień w bazie. Zawsze null — powód w `WynikSzukania.uwaga_o_licznikach`. */
  laczna_w_bazie: number | null;
  /** Ostatnia pozycja, do której ta trasa stronicuje. Dalej trzeba zawęzić zapytanie. */
  granica_stronicowania: number;
}

export interface WynikSzukania {
  fraza: string;
  trasa: string;
  przepisy: TrafieniePrzepis[];
  orzecznictwo: TrafienieOrzeczenie[];
  komentarze: TrafienieKomentarz[];
  linie: TrafienieLinia[];
  /** Stronicowanie osobno dla każdego zakresu. */
  stronicowanie: Record<ZakresSzukania, OpisStrony>;
  filtry: FiltryOrzecznictwa;
  sortowanie: Sortowanie;
  /** Które zakresy w ogóle odpytano w tym żądaniu. */
  zakresy_pobrane: ZakresSzukania[];
  /** Zakresy, których baza nie zdążyła oddać (błąd/limit czasu) — nazwane wprost. */
  zakresy_bez_odpowiedzi: ZakresSzukania[];
  /** Dlaczego `laczna_w_bazie` jest pusta. Jedno zdanie dla całej odpowiedzi. */
  uwaga_o_licznikach: string;
  /** Nad czym pracował dobór materiału dla omówienia — patrz `materialOmowienia`. */
  omowienie?: OpisOmowienia;
}

export interface OpcjeSzukania {
  /** Przesunięcie strony (liczone osobno w każdym zakresie). */
  od?: number;
  filtry?: FiltryOrzecznictwa;
  sortowanie?: Sortowanie;
  /** Które zakresy odpytać. Domyślnie wszystkie cztery. */
  zakresy?: ZakresSzukania[];
}

// Okno kandydatów jest STAŁE — nie zależy ani od numeru strony, ani od tego,
// czy filtr jest włączony. Powód jest zmierzony, nie teoretyczny: wspólny ranking
// `scalone` powstaje z fuzji RRF, a rangi RRF zależą od długości list wejściowych.
// Pomiar 05.09.2026, „zachowek", zakres orzecznictwo: pierwsze 12 pozycji przy
// `liczba=96` to INNY zbiór niż przy `liczba=12`. Okno rosnące razem z numerem
// strony dawało więc strony liczone z dwóch różnych rankingów — i ten sam rekord
// (id 819960) wypadał zarówno na stronie 1, jak i na 2. Jedno okno na całe
// zapytanie usuwa tę wadę u źródła.
// Rozmiary dobrane pomiarem 05.09.2026 (mediana całego wyszukiwania < 2 s):
// orzecznictwo ma filtry, więc potrzebuje zapasu na odsiew; pozostałe zakresy
// filtrów nie mają, więc okno pokrywa tam samą głębokość stronicowania.
const OKNO_ORZECZNICTWO = 96;
const OKNO_POZOSTALE = 36;
// Poza to okno ta trasa nie stronicuje — i mówi o tym wprost polem
// `granica_stronicowania`, zamiast udawać, że dalszych stron nie ma.
const GRANICA_STRONICOWANIA = OKNO_ORZECZNICTWO;

const POWOD_BRAKU_LACZNEJ =
  "Baza Danaco LEX nie podaje łącznej liczby trafień dla wyszukiwania " +
  "hybrydowego: ranking powstaje z fuzji warstwy tekstowej i znaczeniowej, " +
  "a nie z jednego zapytania, które dałoby się policzyć. Podane liczby " +
  "dotyczą pobranego okna kandydatów (" + String(OKNO_ORZECZNICTWO) + " pozycji w orzecznictwie, " + String(OKNO_POZOSTALE) + " w pozostałych zakresach), nie całej bazy.";

function normalizujListe(wartosc: string[] | undefined): string[] | null {
  if (!Array.isArray(wartosc)) return null;
  const czlony = wartosc.map((x) => String(x || "").trim().toLowerCase()).filter(Boolean);
  return czlony.length ? [...new Set(czlony)].slice(0, 20) : null;
}

function normalizujDate(wartosc: string | null | undefined): string | null {
  const t = String(wartosc || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}

/** Czy pojedyncze orzeczenie przechodzi filtr. Rekord bez wartości w polu,
 *  po którym filtrujemy, NIE przechodzi — inaczej filtr milcząco przepuszczałby
 *  braki w bazie jako trafienia. */
function przepuszcza(o: TrafienieOrzeczenie, f: FiltryOrzecznictwa): boolean {
  const sady = normalizujListe(f.sad_typ);
  if (sady) {
    const w = String(o.sad_typ || "").trim().toLowerCase();
    if (!w || !sady.includes(w)) return false;
  }
  const dziedziny = normalizujListe(f.dziedzina);
  if (dziedziny) {
    const w = String(o.dziedzina || "").trim().toLowerCase();
    if (!w || !dziedziny.includes(w)) return false;
  }
  const od = normalizujDate(f.data_od);
  const doo = normalizujDate(f.data_do);
  if (od || doo) {
    const d = String(o.data_wyroku || "").trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    if (od && d < od) return false;
    if (doo && d > doo) return false;
  }
  return true;
}

function filtrAktywny(f: FiltryOrzecznictwa): boolean {
  return Boolean(
    normalizujListe(f.sad_typ) ||
      normalizujListe(f.dziedzina) ||
      normalizujDate(f.data_od) ||
      normalizujDate(f.data_do),
  );
}

function posortuj<T extends { data_wyroku?: string | null }>(lista: T[], jak: Sortowanie): T[] {
  if (jak === "trafnosc") return lista;
  const kierunek = jak === "data_rosnaco" ? 1 : -1;
  // Rekord bez daty ląduje na końcu w obu kierunkach — sortowanie nie może
  // wypychać na czoło listy pozycji, o których nic nie wiadomo.
  return [...lista].sort((a, b) => {
    const da = String(a.data_wyroku || "");
    const db = String(b.data_wyroku || "");
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    return da < db ? -kierunek : da > db ? kierunek : 0;
  });
}

function opisStrony(
  od: number,
  ile: number,
  dopasowanych: number,
  kandydatow: number,
  zwrocono: number,
  zadano: number,
): OpisStrony {
  return {
    od,
    ile,
    zwrocono,
    dopasowanych_w_oknie: dopasowanych,
    okno_kandydatow: kandydatow,
    // Okno wyczerpane = baza oddała mniej kandydatów, niż o ile poprosiliśmy,
    // czyli widzieliśmy WSZYSTKO, co dla tej frazy istnieje w tym zakresie.
    okno_wyczerpane: kandydatow < zadano,
    wiecej: dopasowanych > od + ile,
    laczna_w_bazie: null,
    granica_stronicowania: zadano,
  };
}

function pustaStrona(od: number, ile: number): OpisStrony {
  return opisStrony(od, ile, 0, 0, 0, 0);
}

export async function szukajWBazie(
  zapytanie: string,
  limit = 10,
  opcje: OpcjeSzukania = {},
): Promise<WynikSzukania | null> {
  const fraza = zapytanie.trim().slice(0, 300);
  if (fraza.length < 3) return null;

  // Przesunięcie nie może wyjść poza okno kandydatów — inaczej strona byłaby
  // pusta nie dlatego, że trafień nie ma, tylko dlatego, że ich nie pobrano.
  const od = Math.max(0, Math.min(Number(opcje.od) || 0, Math.max(0, GRANICA_STRONICOWANIA - 1)));
  const filtry: FiltryOrzecznictwa = opcje.filtry || {};
  const sortowanie: Sortowanie = opcje.sortowanie || "trafnosc";
  const zakresy = (opcje.zakresy?.length ? opcje.zakresy : [...ZAKRESY_SZUKANIA]).filter(
    (z): z is ZakresSzukania => (ZAKRESY_SZUKANIA as readonly string[]).includes(z),
  );

  // Zakres "wszystko" liczy sie po stronie bazy szeregowo — 15-17 s.
  // Te same cztery zapytania puszczone rownolegle konczy najwolniejsze
  // (orzecznictwo, okolo 8 s), wiec czekanie skraca sie o polowe.
  const zFiltrem = filtrAktywny(filtry);

  const odpowiedzi = await Promise.all(
    zakresy.map((zakres) =>
      wolajSzukanie(fraza, zakres, zakres === "orzecznictwo" ? OKNO_ORZECZNICTWO : OKNO_POZOSTALE)
        .catch(() => null),
    ),
  );

  if (odpowiedzi.every((o) => o === null)) return null;

  const surowe = new Map<ZakresSzukania, Record<string, unknown>[] | null>();
  zakresy.forEach((z, i) => surowe.set(z, odpowiedzi[i]));

  const stronicowanie = {} as Record<ZakresSzukania, OpisStrony>;
  for (const z of ZAKRESY_SZUKANIA) stronicowanie[z] = pustaStrona(od, limit);

  // Orzecznictwo: odsiew + sortowanie + strona po naszej stronie. Filtry API LEX
  // (`sad_typ`, `od` w /szukaj) odsiewają wyłącznie listy `tekstowo`/`pojeciowo`,
  // a interfejs czyta wspólny ranking `scalone`, którego odsiew nie dotyka
  // (api_lex.py:1375, lex_query.py:1055) — przepuszczenie ich przez proxy dałoby
  // filtr, który nie filtruje. Dlatego poszerzamy okno kandydatów i odsiewamy tu.
  const orzSurowe = (surowe.get("orzecznictwo") ?? null) as TrafienieOrzeczenie[] | null;
  let orzecznictwo: TrafienieOrzeczenie[] = [];
  if (orzSurowe) {
    const dopasowane = zFiltrem ? orzSurowe.filter((o) => przepuszcza(o, filtry)) : orzSurowe;
    const uporzadkowane = posortuj(dopasowane, sortowanie);
    orzecznictwo = uporzadkowane.slice(od, od + limit);
    stronicowanie.orzecznictwo = opisStrony(
      od, limit, dopasowane.length, orzSurowe.length, orzecznictwo.length, OKNO_ORZECZNICTWO,
    );
  }

  const przepisySurowe = (surowe.get("przepisy") ?? null) as TrafieniePrzepis[] | null;
  const przepisy = przepisySurowe ? przepisySurowe.slice(od, od + limit) : [];
  if (przepisySurowe) {
    stronicowanie.przepisy = opisStrony(
      od, limit, przepisySurowe.length, przepisySurowe.length, przepisy.length, OKNO_POZOSTALE,
    );
  }

  const komSurowe = (surowe.get("komentarze") ?? null) as TrafienieKomentarz[] | null;
  const komentarze = komSurowe ? komSurowe.slice(od, od + limit) : [];
  if (komSurowe) {
    stronicowanie.komentarze = opisStrony(
      od, limit, komSurowe.length, komSurowe.length, komentarze.length, OKNO_POZOSTALE,
    );
  }

  const linSurowe = (surowe.get("linie") ?? null) as TrafienieLinia[] | null;
  const linie = linSurowe ? linSurowe.slice(od, od + limit) : [];
  if (linSurowe) {
    stronicowanie.linie = opisStrony(
      od, limit, linSurowe.length, linSurowe.length, linie.length, OKNO_POZOSTALE,
    );
  }

  const wynik: WynikSzukania = {
    fraza,
    trasa: "hybryda",
    przepisy,
    orzecznictwo,
    komentarze,
    linie,
    stronicowanie,
    filtry: {
      sad_typ: normalizujListe(filtry.sad_typ) ?? undefined,
      dziedzina: normalizujListe(filtry.dziedzina) ?? undefined,
      data_od: normalizujDate(filtry.data_od),
      data_do: normalizujDate(filtry.data_do),
    },
    sortowanie,
    uwaga_o_licznikach: POWOD_BRAKU_LACZNEJ,
    zakresy_pobrane: zakresy,
    zakresy_bez_odpowiedzi: zakresy.filter((z) => surowe.get(z) === null),
  };

  // Wyszukiwarka bazy oddaje wylacznie migawki po 300 znakow — a migawka to
  // tekst ucięty w polowie slowa. Do interfejsu nie trafia. Pelna tresc kazdego
  // trafienia dociagamy tu, osobnymi trasami odczytu. Dociagamy WYLACZNIE
  // widoczna strone: okno kandydatow bywa 300-elementowe, a doczyt kazdego
  // rekordu to osobne zapytanie do bazy.
  await uzupelnijPelneTresci(wynik);
  wynik.omowienie = opiszOmowienie(wynik);
  return wynik;
}

/** Wykonuje zadania z jednej puli o stałej współbieżności; błąd zadania nie przerywa pozostałych. */
async function wPuli(zadania: Array<() => Promise<void>>, ile: number): Promise<void> {
  let nastepne = 0;
  const pracownik = async () => {
    while (nastepne < zadania.length) {
      const zadanie = zadania[nastepne++];
      await zadanie().catch(() => undefined);
    }
  };
  await Promise.all(Array.from({ length: Math.min(ile, zadania.length) }, pracownik));
}

const normalizujAutora = (a: string | null | undefined) => String(a || "").trim().replace(/\s+/g, " ").toLowerCase();
const normalizujTekst = (t: string | null | undefined) => String(t || "").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Pełna treść komentarza dla trafienia: tylko rekord tego samego autora, a przy kilku opracowaniach jednego
 * autora — ten, który zawiera migawkę z wyszukiwania. Bez jednoznacznego dopasowania zwraca null.
 */
export function dopasujKomentarz(
  trafienie: Pick<TrafienieKomentarz, "autor" | "migawka">,
  dostepne: Array<{ autor?: string | null; tresc?: string | null }>,
): string | null {
  const autor = normalizujAutora(trafienie.autor);
  const zTresc = dostepne.filter((c) => c.tresc && normalizujAutora(c.autor) === autor);
  if (zTresc.length === 1) return zTresc[0].tresc as string;
  if (zTresc.length === 0) return null;
  const migawka = normalizujTekst(trafienie.migawka).replace(/\.{3}$|…$/, "").slice(0, 120);
  if (migawka.length < 20) return null;
  const zMigawka = zTresc.filter((c) => normalizujTekst(c.tresc).includes(migawka));
  return zMigawka.length === 1 ? (zMigawka[0].tresc as string) : null;
}

type OdpKomentarze = { komentarze?: Array<{ autor?: string | null; tresc?: string | null }> };
type OdpOrzeczenie = { znaleziono?: boolean; teza?: string | null; sad?: string | null; tekst_znakow?: number };

async function uzupelnijPelneTresci(wynik: WynikSzukania): Promise<void> {
  // Jedna pula na wszystkie doczyty strony: trzy osobne grupy dawały do 11 żądań naraz wobec 4 miejsc w proxy.
  const zadania: Array<() => Promise<void>> = [];

  // Pelne brzmienie jednostki i metryka aktu przychodza jednym zapytaniem trasy /metryka.
  for (const p of wynik.przepisy) {
    zadania.push(async () => {
      const d = await wolaj<{ znaleziono?: boolean; artykul?: TrescArtykulu & { tekst?: string }; metryka_aktu?: MetrykaAktu }>(
        "metryka", { akt: p.akt_skrot, jednostka: p.numer }, LIMIT_SZYBKI_MS);
      const tekst = d?.artykul?.tekst;
      if (tekst) p.tresc_pelna = tekst;
      else p.brak_pelnej = true;
      if (d?.metryka_aktu) p.metryka = d.metryka_aktu;
    });
  }

  for (const o of wynik.orzecznictwo) {
    zadania.push(async () => {
      const klucz = o.id ? { id: o.id } : { sygnatura: o.sygnatura };
      const d = await wolaj<OdpOrzeczenie>("orzeczenie_pelne", { ...klucz, od: 0, dlugosc: 0 }, LIMIT_SZYBKI_MS);
      if (d?.znaleziono) {
        o.teza_pelna = d.teza || null;
        o.sad = d.sad ?? null;
        o.tekst_znakow = d.tekst_znakow;
        if (!d.teza) o.brak_pelnej = true;
      } else {
        o.brak_pelnej = true;
      }
    });
  }

  // Komentarze do tego samego artykulu odczytujemy raz — baza oddaje je hurtem.
  const grupy = new Map<string, TrafienieKomentarz[]>();
  for (const k of wynik.komentarze) {
    if (!k.kodeks || !k.numer_artykulu) { k.brak_pelnej = true; continue; }
    const g = `${k.kodeks}|${k.numer_artykulu}`;
    if (!grupy.has(g)) grupy.set(g, []);
    grupy.get(g)!.push(k);
  }
  for (const [g, lista] of grupy) {
    zadania.push(async () => {
      const [akt, jednostka] = g.split("|");
      const d = await wolaj<OdpKomentarze>("komentarz", { akt, jednostka }, LIMIT_SZYBKI_MS);
      for (const k of lista) {
        const tresc = dopasujKomentarz(k, d?.komentarze ?? []);
        if (tresc) k.tresc_pelna = tresc;
        else k.brak_pelnej = true;
      }
    });
  }

  // Linie orzecznicze nie maja w API trasy odczytu pelnej tresci; karta pokazuje sam tytul.
  for (const l of wynik.linie) l.brak_pelnej = true;

  await wPuli(zadania, DOCZYT_ROWNOLEGLE);
}

// ─── Materiał dla omówienia (asystent) ─────────────────────────────────
// Trasa `szukaj` odpowiada za to, CO oddaje do omówienia. Dobór i granica
// długości muszą być jawne, bo omówienie zbudowane na komparycji wyroku
// wygląda jak omówienie całego orzeczenia, a nim nie jest.

export interface PozycjaOmowienia {
  typ: "przepis" | "orzeczenie" | "komentarz" | "linia";
  etykieta: string;
  tresc: string;
  /** Ile znaków ma pełna treść w bazie. */
  znakow_calosci: number;
  /** Ile znaków oddano do omówienia. */
  znakow_przekazanych: number;
  /** Czy przekazano całość. */
  calosc: boolean;
}

export interface OpisOmowienia {
  pozycje: PozycjaOmowienia[];
  /** Ile pozycji w każdym zakresie widzi użytkownik, a ile poszło do omówienia. */
  objeto: Record<ZakresSzukania, { na_stronie: number; w_omowieniu: number }>;
  /** Zakresy pominięte w omówieniu w całości — do wypisania użytkownikowi. */
  pominieto: ZakresSzukania[];
  /** Zdanie do pokazania pod omówieniem, gdy zakres nie jest pełny. */
  zastrzezenie: string | null;
}

// Granica długości pojedynczej pozycji. 1200 znaków to przy orzeczeniu zwykle
// sama komparycja i oznaczenie stron — nie argumentacja. Bierzemy tezę
// (streszczenie sporządzone przez sąd albo redakcję), a dopiero gdy jej nie ma,
// początek tekstu — i wtedy mówimy o tym wprost polem `calosc: false`.
const GRANICA_POZYCJI = 4000;
const POZYCJI_NA_ZAKRES = 5;

function przytnij(tekst: string): { tresc: string; calosc: boolean; calosci: number } {
  const t = String(tekst || "");
  if (t.length <= GRANICA_POZYCJI) return { tresc: t, calosc: true, calosci: t.length };
  return { tresc: t.slice(0, GRANICA_POZYCJI), calosc: false, calosci: t.length };
}

function opiszOmowienie(w: WynikSzukania): OpisOmowienia {
  const pozycje: PozycjaOmowienia[] = [];
  // `pelna` mówi, czy `zrodlo` to treść w całości z bazy, czy tylko migawka
  // (300-znakowy skrót, który baza oddaje w wyniku wyszukiwania). Migawka
  // NIGDY nie jest całością — nawet gdy mieści się w granicy długości.
  // `znakowWBazie` to miara całości tam, gdzie ją znamy (np. `tekst_znakow`).
  const dodaj = (
    typ: PozycjaOmowienia["typ"],
    etykieta: string,
    zrodlo: string,
    pelna: boolean,
    znakowWBazie?: number,
  ) => {
    const { tresc, calosc, calosci } = przytnij(zrodlo);
    if (!tresc) return;
    pozycje.push({
      typ,
      etykieta,
      tresc,
      znakow_calosci: Math.max(calosci, Number(znakowWBazie) || 0),
      znakow_przekazanych: tresc.length,
      calosc: pelna && calosc,
    });
  };

  for (const p of w.przepisy.slice(0, POZYCJI_NA_ZAKRES)) {
    const pelna = Boolean(p.tresc_pelna);
    dodaj("przepis", p.oznaczenie || `art. ${p.numer} ${p.akt_skrot}`, p.tresc_pelna || p.migawka || "", pelna);
  }
  for (const o of w.orzecznictwo.slice(0, POZYCJI_NA_ZAKRES)) {
    const pelna = Boolean(o.teza_pelna);
    dodaj("orzeczenie", o.sygnatura, o.teza_pelna || o.teza || o.migawka || "", pelna, o.tekst_znakow);
  }
  for (const k of w.komentarze.slice(0, POZYCJI_NA_ZAKRES)) {
    const et = `${k.kodeks ?? ""}${k.numer_artykulu ? ` art. ${k.numer_artykulu}` : ""}`.trim();
    dodaj("komentarz", et || "komentarz", k.tresc_pelna || k.migawka || "", Boolean(k.tresc_pelna));
  }
  // Linie orzecznicze wchodzą do omówienia tytułem i migawką — jedyną treścią,
  // jaką baza dla nich oddaje (trasy odczytu pełnego opracowania w API nie ma).
  // Pomijanie ich w całości było ukrytym brakiem; oznaczamy je jako niepełne.
  for (const l of w.linie.slice(0, POZYCJI_NA_ZAKRES)) {
    dodaj("linia", l.tytul || "linia orzecznicza", l.tresc_pelna || l.migawka || "", Boolean(l.tresc_pelna));
  }

  const objeto = {} as OpisOmowienia["objeto"];
  const naStronie: Record<ZakresSzukania, number> = {
    przepisy: w.przepisy.length,
    orzecznictwo: w.orzecznictwo.length,
    komentarze: w.komentarze.length,
    linie: w.linie.length,
  };
  const wOmowieniu: Record<ZakresSzukania, number> = {
    przepisy: pozycje.filter((p) => p.typ === "przepis").length,
    orzecznictwo: pozycje.filter((p) => p.typ === "orzeczenie").length,
    komentarze: pozycje.filter((p) => p.typ === "komentarz").length,
    linie: pozycje.filter((p) => p.typ === "linia").length,
  };
  const pominieto: ZakresSzukania[] = [];
  for (const z of ZAKRESY_SZUKANIA) {
    objeto[z] = { na_stronie: naStronie[z], w_omowieniu: wOmowieniu[z] };
    if (naStronie[z] > 0 && wOmowieniu[z] === 0) pominieto.push(z);
  }

  const braki: string[] = [];
  for (const z of ZAKRESY_SZUKANIA) {
    if (objeto[z].na_stronie > objeto[z].w_omowieniu) {
      braki.push(`${z}: ${objeto[z].w_omowieniu} z ${objeto[z].na_stronie}`);
    }
  }
  const niepelne = pozycje.filter((p) => !p.calosc).length;
  const czesci: string[] = [];
  if (braki.length) czesci.push(`omówienie objęło ${braki.join(", ")}`);
  if (niepelne) czesci.push(`${niepelne} z ${pozycje.length} pozycji trafiło do omówienia bez pełnej treści (baza oddaje dla nich tylko skrót albo treść przekracza ${GRANICA_POZYCJI} znaków na pozycję)`);

  return {
    pozycje,
    objeto,
    pominieto,
    zastrzezenie: czesci.length
      ? `Omówienie nie objęło całości wyników: ${czesci.join("; ")}. Pełna treść każdego trafienia jest na karcie wyniku.`
      : null,
  };
}

/** Materiał dla trasy asystenta w kształcie, który wolno wysłać do modelu. */
export function materialOmowienia(w: WynikSzukania): OpisOmowienia {
  return w.omowienie ?? opiszOmowienie(w);
}

/** Pojedynczy zakres. Baza zwraca tu pola z podkresleniem — ujednolicamy. */
async function wolajSzukanie(
  zapytanie: string,
  zakres: string,
  liczba: number,
): Promise<Record<string, unknown>[] | null> {
  const res = await fetch(`${PROXY}/szukaj`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ zapytanie, zakres, liczba }),
    signal: AbortSignal.timeout(LIMIT_SZUKAJ_MS),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const koperta = (await res.json()) as OdpowiedzProxy<{ scalone?: Record<string, unknown>[] }>;
  if (!koperta.ok || !koperta.dane) return null;
  const scalone = koperta.dane.scalone ?? [];
  return scalone.map((w) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(w)) {
      out[k.startsWith("_") ? k.slice(1) : k] = v;
    }
    // Przepis bez gotowego oznaczenia — skladamy je z aktu i numeru.
    if (!out.oznaczenie && out.akt_skrot && out.numer) {
      out.oznaczenie = `art. ${out.numer} ${out.akt_skrot}`;
    }
    if (!out.migawka && typeof out.tresc === "string") {
      out.migawka = (out.tresc as string).slice(0, 400);
    }
    if (!Array.isArray(out.warstwy)) out.warstwy = [];
    if (typeof out.ranga !== "number") out.ranga = 0;
    return out;
  });
}


// ─── Pelna tresc orzeczenia (doczytywanie stronicowane) ─────────────────
// API oddaje tekst kawalkami (`od`, `dlugosc` <= 20 000). Sklejamy calosc:
// uzytkownik ma dostac dokument w calosci, nie jego okrojona wersje.

export type PelneOrzeczenie = {
  znaleziono: boolean;
  sygnatura?: string;
  sad?: string | null;
  data_wyroku?: string | null;
  rodzaj?: string | null;
  teza?: string | null;
  tekst?: string;
  tekst_znakow?: number;
  kompletny?: boolean;
};

const KAWALEK = 20000;
const MAKS_KAWALKOW = 60;

export async function pobierzPelneOrzeczenie(
  klucz: { id?: number; sygnatura?: string },
): Promise<PelneOrzeczenie | null> {
  const pierwsze = await wolaj<Record<string, unknown>>(
    "orzeczenie_pelne", { ...klucz, od: 0, dlugosc: KAWALEK }, LIMIT_SZYBKI_MS);
  if (!pierwsze || pierwsze.znaleziono !== true) return { znaleziono: false };

  const razem = Number(pierwsze.tekst_znakow ?? 0);
  let tekst = String(pierwsze.fragment ?? pierwsze.tekst ?? "");
  let kompletny = true;
  for (let i = 1; tekst.length < razem && i < MAKS_KAWALKOW; i++) {
    const dalej = await wolaj<Record<string, unknown>>(
      "orzeczenie_pelne", { ...klucz, od: tekst.length, dlugosc: KAWALEK }, LIMIT_SZYBKI_MS);
    const kawalek = String(dalej?.fragment ?? dalej?.tekst ?? "");
    if (!kawalek) { kompletny = false; break; }
    tekst += kawalek;
  }
  if (tekst.length < razem) kompletny = false;

  return {
    znaleziono: true,
    sygnatura: (pierwsze.sygnatura as string) ?? undefined,
    sad: (pierwsze.sad as string) ?? null,
    data_wyroku: (pierwsze.data_wyroku as string) ?? null,
    rodzaj: (pierwsze.rodzaj as string) ?? null,
    teza: (pierwsze.teza as string) ?? null,
    tekst,
    tekst_znakow: razem,
    kompletny,
  };
}


// ─── Linia orzecznicza (SPEC wyszukiwarki § 11.2, 05.09.2026) ───────────────
// Graf cytowań liczony na żywo dla frazy. Źródłem jest wyłącznie trasa API
// `/linia_orzecznicza` przez proxy (biała lista). Ten plik niczego nie dolicza:
// porządek członków nurtu ustala `dopasowanie_procent` z bazy, a nie ranga
// sądu, rodzaj orzeczenia czy świeżość (§ 11.3 — zakaz takiej heurystyki).
// Nazwanie stanowiska dominującego i rozbieżności należy do modelu (§ 11.4).

export interface OrzeczenieNurtu {
  id: number;
  sygnatura: string | null;
  sad: string | null;
  sad_typ: string | null;
  rodzaj: string | null;
  data_wyroku: string | null;
  /** Procent w skali frazy. `null` = zapytanie bez frazy, procentu nie ma. */
  dopasowanie_procent: number | null;
}

export interface FilarLinii extends OrzeczenieNurtu {
  /** Pełna teza filaru — bez ucinania. */
  teza: string | null;
  powolan: number | null;
  dopasowanie: number | null;
}

export interface NurtLinii {
  filar: FilarLinii;
  powolan_wszystkich: number | null;
  pokazano: number | null;
  okres: { od: string | null; do: string | null };
  czlonkowie: OrzeczenieNurtu[];
}

export interface SkalaFrazy { gora: number; dol: number }

export interface LiniaOrzecznicza {
  znaleziono: boolean;
  zapytanie: string | null;
  skala_frazy: SkalaFrazy | null;
  nurtow: number;
  nurty: NurtLinii[];
  uwaga?: string | null;
}

export interface PozycjaPowolania extends OrzeczenieNurtu {
  dopasowanie: number | null;
}

export interface Powolania {
  znaleziono: boolean;
  id?: number;
  sygnatura?: string | null;
  /** Ile powołań jest w bazie — osobno od `pokazano`. */
  liczba_wszystkich: number | null;
  pokazano: number;
  /** Czym uszeregowano listę (np. „dopasowanie do frazy”, „od najnowszych”). */
  uszeregowane: string | null;
  zapytanie: string | null;
  skala_frazy: SkalaFrazy | null;
  pozycje: PozycjaPowolania[];
}

export async function pobierzLinieOrzecznicza(
  zapytanie: string,
  filary = 4,
  naFilar = 6,
): Promise<LiniaOrzecznicza | null> {
  const fraza = zapytanie.trim().slice(0, 300);
  if (fraza.length < 3) return null;
  return wolaj<LiniaOrzecznicza>(
    "linia_orzecznicza",
    { zapytanie: fraza, filary, na_filar: naFilar },
    LIMIT_SZUKAJ_MS,
  );
}

export async function pobierzPowolania(
  klucz: { id?: number; sygnatura?: string },
  zapytanie?: string,
  limit = 12,
): Promise<Powolania | null> {
  const ladunek: Record<string, unknown> = { ...klucz, limit };
  const fraza = (zapytanie || "").trim();
  if (fraza.length >= 3) ladunek.zapytanie = fraza.slice(0, 300);
  return wolaj<Powolania>("cytowane_przez", ladunek, LIMIT_SZUKAJ_MS);
}
