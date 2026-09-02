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
