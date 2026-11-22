// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Klient bazy Danaco LEX dla repozytorium — wołany wyłącznie po stronie serwera.
// Osobny od `src/lib/przepisy.ts`, bo tamten obsługuje kartę wyniku wyszukiwarki
// (cztery zakresy naraz, doczyt pełnych treści); tu potrzebny jest odczyt
// pojedynczych jednostek i metryk aktów, z innym profilem obciążenia.
// Droga jest ta sama: proxy na 127.0.0.1:3200 → API bazy na 10.66.0.2:8761.

const PROXY = process.env.PRZEPISY_PROXY_URL || "http://127.0.0.1:3200";

// Proxy trzyma semafor na cztery równoczesne żądania i odrzuca piąte po ośmiu
// sekundach czekania. Nasze partie mają więc szerokość cztery — szersze nie
// przyspieszają, tylko zamieniają odczyt w 503.
const SZEROKOSC_PARTII = 4;

type Koperta<T> = { ok: boolean; dane?: T; kod?: string };

async function wolaj<T>(
  czynnosc: string,
  ladunek: Record<string, unknown>,
  limitMs: number,
  rewalidacja: number,
): Promise<T | null> {
  try {
    const res = await fetch(`${PROXY}/${czynnosc}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ladunek),
      signal: AbortSignal.timeout(limitMs),
      next: { revalidate: rewalidacja },
    });
    if (!res.ok) return null;
    const koperta = (await res.json()) as Koperta<T>;
    return koperta.ok ? (koperta.dane ?? null) : null;
  } catch {
    return null;
  }
}

async function partiami<T, W>(elementy: T[], praca: (e: T) => Promise<W>): Promise<W[]> {
  const wyniki: W[] = [];
  for (let i = 0; i < elementy.length; i += SZEROKOSC_PARTII) {
    const partia = elementy.slice(i, i + SZEROKOSC_PARTII);
    wyniki.push(...(await Promise.all(partia.map((e) => praca(e)))));
  }
  return wyniki;
}

// ── Klucz aktu w adresie ────────────────────────────────────────────────────
// Baza oznacza akty na dwa sposoby: krótkim skrótem („KC", „KSH") albo adresem
// publikatora („DU/2023/1610"). Ukośnik w drugiej postaci rozbiłby ścieżkę URL,
// więc w adresie zastępuje go tylda — znak, którego w żadnym z 37 944 oznaczeń
// aktów nie ma (sprawdzone zapytaniem do bazy 05.09.2026).

export function kluczDoSegmentu(klucz: string): string {
  return String(klucz).replace(/\//g, "~");
}

export function segmentDoKlucza(segment: string): string {
  const surowy = String(segment || "");
  let klucz = surowy;
  try { klucz = decodeURIComponent(surowy); } catch { /* segment bez kodowania procentowego */ }
  return klucz.replace(/~/g, "/");
}

// ── Jednostka redakcyjna ────────────────────────────────────────────────────

export type JednostkaBazy = {
  aktSkrot: string;
  aktNazwa: string | null;
  numer: string;
  numerKanon: string | null;
  oznaczenie: string;
  tytul: string | null;
  tekst: string;
  /** Liczba znaków tekstu tak, jak przyszedł z bazy — bez skracania. */
  znakow: number;
  cytat: string | null;
  publikator: string | null;
};

type OdpArtykul = {
  znaleziono?: boolean;
  akt_skrot?: string;
  akt?: string;
  numer?: string;
  numer_kanon?: string | null;
  oznaczenie?: string;
  tytul?: string | null;
  tekst?: string;
  cytat?: string | null;
  publikator?: string | null;
};

function naJednostke(d: OdpArtykul): JednostkaBazy | null {
  if (!d || d.znaleziono !== true) return null;
  const tekst = typeof d.tekst === "string" ? d.tekst : "";
  return {
    aktSkrot: d.akt_skrot ?? "",
    aktNazwa: d.akt ?? null,
    numer: d.numer ?? "",
    numerKanon: d.numer_kanon ?? null,
    oznaczenie: d.oznaczenie ?? "",
    tytul: d.tytul ?? null,
    tekst,
    znakow: tekst.length,
    cytat: d.cytat ?? null,
    publikator: d.publikator ?? null,
  };
}

/** Pełna treść jednostki. Zwracana w całości — nigdy nie skracana. */
export async function pobierzJednostke(
  kluczAktu: string,
  jednostka: string,
): Promise<JednostkaBazy | null> {
  const d = await wolaj<OdpArtykul>("artykul", { akt: kluczAktu, jednostka }, 8000, 3600);
  return d ? naJednostke(d) : null;
}

// ── Metryka aktu ────────────────────────────────────────────────────────────

export type MetrykaAktu = {
  nazwa: string | null;
  status: string | null;
  publikator: string | null;
  wejscieWZycie: string | null;
  wersjaOd: string | null;
};

type OdpMetryka = {
  metryka_aktu?: {
    nazwa?: string | null;
    status?: string | null;
    publikator?: string | null;
    wejscie_w_zycie?: string | null;
    wersja_od?: string | null;
  };
};

export async function pobierzMetrykeAktu(kluczAktu: string): Promise<MetrykaAktu | null> {
  const dzis = new Date().toISOString().slice(0, 10);
  const d = await wolaj<OdpMetryka>(
    "metryka",
    { akt: kluczAktu, jednostka: null, data: dzis },
    8000,
    3600,
  );
  const m = d?.metryka_aktu;
  if (!m) return null;
  return {
    nazwa: m.nazwa ?? null,
    status: m.status ?? null,
    publikator: m.publikator ?? null,
    wejscieWZycie: m.wejscie_w_zycie ?? null,
    wersjaOd: m.wersja_od ?? null,
  };
}

// ── Spis jednostek aktu ─────────────────────────────────────────────────────
// API bazy nie ma trasy listującej jednostki aktu (sprawdzone w `api_lex.py`
// 05.09.2026: /artykul, /aktualnosc, /komentarz, /szukaj, /szukaj_pakiet,
// /orzecznictwo, /orzeczenie, /pakiet, /eksport, /prowenancja, /wiernosc,
// /manifest, /synchronizacja, /stan — żadna nie zwraca listy jednostek).
// Do czasu jej dodania spis składamy odczytem po numerach: okno numerów
// podstawowych plus ich odmiany z indeksem górnym. Odczyt okna 24 numerów
// zmierzony na proxy: 1,13 s. Wprost nazwane ograniczenie tej metody: pokazuje
// wyłącznie numerację ciągłą, więc jednostka o numerze spoza okna wymaga
// przejścia dalej albo wyszukiwania.

// Pytanie o kolejny indeks górny kończy pierwsze chybienie, więc koszt to liczba
// faktycznych odmian plus jedno zapytanie. Granica jest zabezpieczeniem przed
// pętlą, nie limitem spisu: Kodeks spółek handlowych ma art. 21(1)–21(16),
// a przy granicy 12 spis urywałby się na 21(12) — czyli ucinałby treść.
const INDEKSY_GORNE_MAKS = 60;

export async function spisJednostek(
  kluczAktu: string,
  odNumeru: number,
  ile: number,
): Promise<JednostkaBazy[]> {
  const numery = Array.from({ length: ile }, (_, i) => odNumeru + i).filter((n) => n >= 1);
  const podstawowe = await partiami(numery, (n) => pobierzJednostke(kluczAktu, String(n)));

  const spis: JednostkaBazy[] = [];
  for (let i = 0; i < numery.length; i++) {
    const j = podstawowe[i];
    if (!j) continue;
    // Numer sklejony („211") potrafi oznaczać inny przepis niż postać kanoniczna
    // („21^1"). Do spisu numerów podstawowych bierzemy tylko trafienie, które
    // faktycznie jest numerem podstawowym.
    if (j.numerKanon && j.numerKanon.includes("^")) continue;
    spis.push(j);
  }

  // Odmiany z indeksem górnym: art. 21(1), 21(2)… Pytamy dopóki baza odpowiada.
  const zIndeksem: JednostkaBazy[] = [];
  const pierwszeOdmiany = await partiami(numery, (n) =>
    pobierzJednostke(kluczAktu, `${n}(1)`),
  );
  for (let i = 0; i < numery.length; i++) {
    const j = pierwszeOdmiany[i];
    if (!j || !j.numerKanon || !j.numerKanon.includes("^")) continue;
    zIndeksem.push(j);
    const podstawa = numery[i];
    for (let k = 2; k <= INDEKSY_GORNE_MAKS; k++) {
      const kolejna = await pobierzJednostke(kluczAktu, `${podstawa}(${k})`);
      if (!kolejna || !kolejna.numerKanon || !kolejna.numerKanon.includes("^")) break;
      zIndeksem.push(kolejna);
    }
  }

  const razem = [...spis, ...zIndeksem];
  razem.sort((a, b) => {
    const rozbior = (j: JednostkaBazy): [number, number] => {
      const kanon = j.numerKanon || j.numer;
      const [podstawa, indeks] = String(kanon).split("^");
      return [parseInt(podstawa, 10) || 0, indeks ? parseInt(indeks, 10) || 0 : 0];
    };
    const [pa, ia] = rozbior(a);
    const [pb, ib] = rozbior(b);
    return pa === pb ? ia - ib : pa - pb;
  });
  return razem;
}

// ── Wyszukiwanie jednostek w całej bazie ────────────────────────────────────

export type TrafienieJednostki = {
  aktSkrot: string;
  aktNazwa: string | null;
  numer: string;
  numerKanon: string | null;
  oznaczenie: string;
  tytul: string | null;
  publikator: string | null;
};

type OdpSzukaj = { scalone?: Record<string, unknown>[] };

/** Wyszukiwanie po całej bazie aktów, nie po liście indeksowanej. */
export async function szukajJednostek(
  fraza: string,
  liczba: number,
): Promise<TrafienieJednostki[] | null> {
  const zapytanie = fraza.trim().slice(0, 300);
  if (zapytanie.length < 3) return null;
  const d = await wolaj<OdpSzukaj>(
    "szukaj",
    { zapytanie, zakres: "przepisy", liczba },
    25000,
    600,
  );
  if (!d) return null;
  const scalone = d.scalone ?? [];
  return scalone.map((w) => ({
    aktSkrot: String(w.akt_skrot ?? ""),
    aktNazwa: (w.akt as string) ?? null,
    numer: String(w.numer ?? ""),
    numerKanon: (w.numer_kanon as string) ?? null,
    oznaczenie: String(w.oznaczenie ?? ""),
    tytul: (w.tytul as string) ?? null,
    publikator: (w.publikator as string) ?? null,
  }));
}
