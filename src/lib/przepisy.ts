// Klient strefy przepisów — wołany wyłącznie po stronie serwera (SSR).
// Nigdy nie sięga bazy wprost: idzie przez most na 127.0.0.1:3200, który
// realizuje białą listę czynności i ogranicza obciążenie bazy produkcyjnej.

const MOST = process.env.PRZEPISY_MOST_URL || "http://127.0.0.1:3200";

type OdpowiedzMostu<T> = { ok: boolean; dane?: T; kod?: string };

async function wolaj<T>(czynnosc: string, ladunek: Record<string, unknown>, limitMs = 6000): Promise<T | null> {
  try {
    const res = await fetch(`${MOST}/${czynnosc}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ladunek),
      signal: AbortSignal.timeout(limitMs),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const koperta = (await res.json()) as OdpowiedzMostu<T>;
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
  status?: string;
  wejscie_w_zycie?: string;
  publikator?: string;
  wersja_od?: string;
};

export async function pobierzArtykul(akt: string, numer: string): Promise<TrescArtykulu | null> {
  return wolaj<TrescArtykulu>("artykul", { akt, jednostka: numer }, 4000);
}

export async function pobierzMetryke(akt: string): Promise<MetrykaAktu | null> {
  const dzis = new Date().toISOString().slice(0, 10);
  const wynik = await wolaj<{ metryka_aktu?: MetrykaAktu }>("metryka", { akt, jednostka: null, data: dzis }, 4000);
  return wynik?.metryka_aktu ?? (wynik as MetrykaAktu | null);
}

// ─── Wyszukiwanie w bazie Danaco LEX ───────────────────────────────────
// Baza zwraca cztery rodzaje trafien naraz. Kazde niesie „warstwy" — ktora
// droga je znalazla: `fts` to dopasowanie slow, `wektor` to blizkosc
// znaczeniowa. Pokazujemy to uzytkownikowi, bo tlumaczy, dlaczego wynik bez
// wspolnego slowa z zapytaniem bywa trafny.

export type WarstwaWyszukiwania = "fts" | "wektor" | "lsa" | string;

export interface TrafieniePrzepis {
  akt_skrot: string;
  numer: string;
  oznaczenie: string;
  tytul: string | null;
  ranga: number;
  warstwy: WarstwaWyszukiwania[];
  migawka: string;
  orzeczen_przypisanych?: number;
}

export interface TrafienieOrzeczenie {
  sygnatura: string;
  sad_typ: string | null;
  dziedzina: string | null;
  data_wyroku: string | null;
  lex_nr: string | null;
  teza: string | null;
  ranga: number;
  warstwy: WarstwaWyszukiwania[];
  migawka: string;
}

export interface TrafienieKomentarz {
  kodeks: string | null;
  numer_artykulu: string | null;
  autor: string | null;
  sciezka: string | null;
  ranga: number;
  warstwy: WarstwaWyszukiwania[];
  migawka: string;
}

export interface TrafienieLinia {
  tytul: string | null;
  autor: string | null;
  zagadnienie: string | null;
  ranga: number;
  warstwy: WarstwaWyszukiwania[];
  migawka: string;
}

export interface WynikSzukania {
  fraza: string;
  trasa: string;
  przepisy: TrafieniePrzepis[];
  orzecznictwo: TrafienieOrzeczenie[];
  komentarze: TrafienieKomentarz[];
  linie: TrafienieLinia[];
}

export async function szukajWBazie(
  zapytanie: string,
  limit = 10,
): Promise<WynikSzukania | null> {
  const fraza = zapytanie.trim().slice(0, 300);
  if (fraza.length < 3) return null;

  // Zakres "wszystko" liczy sie po stronie bazy szeregowo — 15-17 s.
  // Te same cztery zapytania puszczone rownolegle konczy najwolniejsze
  // (orzecznictwo, okolo 8 s), wiec czekanie skraca sie o polowe.
  const zakresy = ["przepisy", "orzecznictwo", "komentarze", "linie"] as const;

  const odpowiedzi = await Promise.all(
    zakresy.map((zakres) =>
      wolajSzukanie(fraza, zakres, limit).catch(() => null),
    ),
  );

  const [przepisy, orzecznictwo, komentarze, linie] = odpowiedzi;
  if (odpowiedzi.every((o) => o === null)) return null;

  return {
    fraza,
    trasa: "hybryda",
    przepisy: (przepisy ?? []) as unknown as TrafieniePrzepis[],
    orzecznictwo: (orzecznictwo ?? []) as unknown as TrafienieOrzeczenie[],
    komentarze: (komentarze ?? []) as unknown as TrafienieKomentarz[],
    linie: (linie ?? []) as unknown as TrafienieLinia[],
  };
}

/** Pojedynczy zakres. Baza zwraca tu pola z podkresleniem — ujednolicamy. */
async function wolajSzukanie(
  zapytanie: string,
  zakres: string,
  liczba: number,
): Promise<Record<string, unknown>[] | null> {
  const res = await fetch(`${MOST}/szukaj`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ zapytanie, zakres, liczba }),
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const koperta = (await res.json()) as OdpowiedzMostu<{ scalone?: Record<string, unknown>[] }>;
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
