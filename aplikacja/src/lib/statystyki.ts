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
  silnik?: {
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
  kwota_oplacona_zl: number;
  ostatnie: Array<{ id: string; status: string; payment_status: string; kwota_zl: number; utworzona: number }>;
}

export async function pobierzPlatnosci(dni = 30): Promise<StanPlatnosci | null> {
  const klucz = process.env.STRIPE_SECRET_KEY;
  if (!klucz) return null;
  const od = Math.floor(Date.now() / 1000) - dni * 86400;
  try {
    const res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions?limit=100&created[gte]=${od}`,
      {
        headers: { Authorization: `Basic ${Buffer.from(`${klucz}:`).toString("base64")}` },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!res.ok) return null;
    const d = (await res.json()) as {
      data: Array<{ id: string; status: string; payment_status: string; amount_total: number | null; created: number }>;
    };
    const sesje = d.data || [];
    const oplacone = sesje.filter((s) => s.payment_status === "paid");
    return {
      okno_dni: dni,
      sesji: sesje.length,
      oplaconych: oplacone.length,
      otwartych: sesje.filter((s) => s.status === "open").length,
      wygaslych: sesje.filter((s) => s.status === "expired").length,
      kwota_oplacona_zl: Math.round(oplacone.reduce((s, x) => s + (x.amount_total || 0), 0) / 100),
      ostatnie: sesje.slice(0, 12).map((s) => ({
        id: s.id,
        status: s.status,
        payment_status: s.payment_status,
        kwota_zl: Math.round((s.amount_total || 0) / 100),
        utworzona: s.created * 1000,
      })),
    };
  } catch {
    return null;
  }
}
