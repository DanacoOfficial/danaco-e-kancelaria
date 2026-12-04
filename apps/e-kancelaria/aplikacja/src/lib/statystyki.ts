// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFile } from "fs/promises";

/**
 * Zestawienie danych zaplecza. Trzy niezależne źródła:
 *   • ruch — podsumowania z dzienników nginx (zbieracz co 15 min),
 *   • sprzedaż i błędy analiz — baza D1 przez Worker,
 *   • płatności — Stripe.
 * Każde źródło może zawieść osobno; brak jednego nie gasi całej strony.
 */

const PLIK_RUCHU = process.env.STATYSTYKI_PLIK || "/srv/danaco/e-kancelaria/serwis/statystyki/dzienne.json";
const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export interface DzienRuchu {
  dzien: string;
  odslony: number;
  goscie: number;
  boty: number;
  zasoby: number;
  bledy_4xx: number;
  bledy_5xx: number;
  sredni_czas_ms: number | null;
  lejek: Record<string, number>;
}

export interface Ruch {
  wygenerowano: string;
  dni: DzienRuchu[];
  top_strony: Array<[string, number]>;
  top_bledy: Array<[string, number]>;
  top_odsylajacy: Array<[string, number]>;
}

export async function wczytajRuch(): Promise<Ruch | null> {
  try {
    // Sciezka pochodzi z konfiguracji i lezy poza drzewem projektu; bez
    // tego znacznika budowanie sledzi cale repozytorium jako zaleznosc.
    const surowe = await readFile(/* turbopackIgnore: true */ PLIK_RUCHU, "utf-8");
    return JSON.parse(surowe) as Ruch;
  } catch {
    return null;
  }
}

export interface StanSprzedazy {
  spraw: number;
  wgStatusu: Record<string, number>;
  wgPakietu: Record<string, number>;
  oplaconych: number;
  bezPlatnosci: number;
  ostatnie: Array<{ id: string; status: string; plan: string; category: string; created_at: number; oplacona: boolean }>;
  porzucone: number;
  porzuceniaWgKroku?: Array<{ krok: number; ile: number }>;
  lejek?: {
    wgZdarzenia: Record<string, number>;
    wgDnia: Array<{ dzien: string; ile: number }>;
    kasaRozpoczete: number;
    kasaPrzekierowane: number;
    kasaNieudane: number;
  };
  bledyFormularza?: Array<{ szczegoly: string; ile: number }>;
  czasNaStronie?: Array<{ strona: string; pomiarow: number; sredniCzasS: number; sredniZasiegPrzewiniecia: number }>;
  poczta?: {
    wyslanych: number;
    nieudanych: number;
    ostatnieNieudane: Array<{ rodzaj: string; adres: string; blad: string; kiedy: number }>;
  };
  engine?: {
    biegow: number;
    udanych: number;
    nieudanych: number;
    sredniCzasMs: number | null;
    najdluzszyMs: number | null;
    wgKonta: Record<string, number>;
    bezOrzecznictwa?: number;
  };
}

export async function pobierzSprzedaz(): Promise<StanSprzedazy | null> {
  const sekret = process.env.WORKER_SECRET;
  if (!sekret) return null;
  try {
    const res = await fetch(`${WORKER_URL}/internal/statystyki`, {
      headers: { "X-Worker-Secret": sekret },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    return (await res.json()) as StanSprzedazy;
  } catch {
    return null;
  }
}

export interface StanPlatnosci {
  okno_dni: number;
  sesji: number;
  oplaconych: number;
  otwartych: number;
  wygaslych: number;
  /** Suma opłaconych sesji w PLN; sesje w innej walucie (LexArena w EUR) liczone osobno. */
  kwota_oplacona_zl: number;
  kwota_oplacona_eur: number;
  /** `kwota_zl` zostaje nazwą pola dla zgodności; kwota jest w walucie z pola `waluta`. */
  ostatnie: Array<{ id: string; status: string; payment_status: string; kwota_zl: number; waluta: string; utworzona: number }>;
  /** true: okno ma więcej sesji niż MAKS_STRON_STRIPE × 100 i liczby obejmują tylko najnowsze. */
  niepelne: boolean;
}

// Górna granica stronicowania: panel ładuje się w czasie odpowiedzi strony, a każda strona to osobne żądanie do Stripe.
const MAKS_STRON_STRIPE = 50;

export async function pobierzPlatnosci(dni = 30): Promise<StanPlatnosci | null> {
  const klucz = process.env.STRIPE_SECRET_KEY;
  if (!klucz) return null;
  const od = Math.floor(Date.now() / 1000) - dni * 86400;
  try {
    type Sesja = { id: string; status: string; payment_status: string; amount_total: number | null; currency?: string | null; created: number };
    let startAfter: string | null = null;
    let liczbaSesji = 0;
    let oplaconych = 0;
    let otwartych = 0;
    let wygaslych = 0;
    let kwotaOplacona = 0;
    let kwotaOplaconaEur = 0;
    const ostatnie: Sesja[] = [];
    let niepelne = false;
    for (let numerStrony = 1; ; numerStrony++) {
      const params = new URLSearchParams({ limit: "100", "created[gte]": String(od) });
      if (startAfter) params.set("starting_after", startAfter);
      const res = await fetch(`https://api.stripe.com/v1/checkout/sessions?${params.toString()}`, {
        headers: { Authorization: `Basic ${Buffer.from(`${klucz}:`).toString("base64")}` },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) return null;
      const d = (await res.json()) as { data?: Sesja[]; has_more?: boolean };
      const sesjeStrony = d.data ?? [];
      liczbaSesji += sesjeStrony.length;
      for (const sesja of sesjeStrony) {
        if (sesja.status === "open") otwartych++;
        if (sesja.status === "expired") wygaslych++;
        if (sesja.payment_status === "paid") {
          oplaconych++;
          const waluta = (sesja.currency || "pln").toLowerCase();
          if (waluta === "pln") kwotaOplacona += sesja.amount_total || 0;
          else if (waluta === "eur") kwotaOplaconaEur += sesja.amount_total || 0;
        }
        if (ostatnie.length < 12) ostatnie.push(sesja);
      }
      if (!d.has_more) break;
      if (numerStrony >= MAKS_STRON_STRIPE) {
        niepelne = true;
        break;
      }
      const ostatnia = sesjeStrony[sesjeStrony.length - 1]?.id;
      if (!ostatnia || ostatnia === startAfter) return null;
      startAfter = ostatnia;
    }
    return {
      okno_dni: dni,
      sesji: liczbaSesji,
      oplaconych,
      otwartych,
      wygaslych,
      kwota_oplacona_zl: Math.round(kwotaOplacona / 100),
      kwota_oplacona_eur: Math.round(kwotaOplaconaEur / 100),
      ostatnie: ostatnie.map((s) => ({
        id: s.id,
        status: s.status,
        payment_status: s.payment_status,
        kwota_zl: Math.round((s.amount_total || 0) / 100),
        waluta: (s.currency || "pln").toLowerCase(),
        utworzona: s.created * 1000,
      })),
      niepelne,
    };
  } catch {
    return null;
  }
}
