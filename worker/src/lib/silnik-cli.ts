/**
 * Polaczenie Workera z silnikiem Claude Code CLI (konto support@danaco-core.pl).
 * Wywolanie idzie przez most na witrynie; podpis HMAC jak w /webhook.
 */

import type { Env } from "../index";
import type { PlikSprawy } from "./pliki";
import type { DaneDlaSilnika } from "./dane-pisma";

export type TrybSilnika = "wylaczony" | "cien" | "pierwszy" | "wylacznie";

export interface ZadanieCli {
  sprawa_id: string;
  kategoria: string;
  podtyp?: string | null;
  odpowiedzi?: Record<string, string>;
  plan?: string;
  dodatki?: string[];
  rodzic?: { plan: string; dodatki: string[]; wynik: unknown; odpowiedzi: Record<string, string> };
  /** Dokumenty klienta (metadane); treść most pobiera z /internal/plik/<klucz>. */
  pliki?: PlikSprawy[];
  /** Dane stron podane przez klienta (bez PESEL) — do nagłówka sprawy i komparycji pisma. */
  dane_stron?: DaneDlaSilnika;
}

export interface OdpowiedzCli {
  ok: boolean;
  kod?: string;
  wynik?: Record<string, unknown>;
  czas_ms?: number;
  model?: string;
  /** Profil konta abonamentowego, na ktorym liczyl silnik. Sluzy rozlozeniu
      zuzycia na cztery konta w rotacji — bez tego nie wiadomo, ktore sie konczy. */
  konto?: string;
}

export function trybSilnika(env: Env): TrybSilnika {
  const tryb = (env.SILNIK_TRYB || "wylaczony").trim();
  return tryb === "cien" || tryb === "pierwszy" || tryb === "wylacznie" ? tryb : "wylaczony";
}

async function podpisz(sekret: string, znacznik: string, cialo: string): Promise<string> {
  const klucz = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(sekret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", klucz, new TextEncoder().encode(`${znacznik}.${cialo}`));
  return Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function wywolajSilnikCli(zadanie: ZadanieCli, env: Env): Promise<OdpowiedzCli> {
  const adres = env.SILNIK_URL;
  const sekret = env.SILNIK_SEKRET;
  if (!adres || !sekret) return { ok: false, kod: "brak_konfiguracji" };

  const cialo = JSON.stringify(zadanie);
  const znacznik = Math.floor(Date.now() / 1000).toString();
  const podpis = await podpisz(sekret, znacznik, cialo);

  const przerwanie = new AbortController();
  const zegar = setTimeout(() => przerwanie.abort(), 900_000);
  try {
    const odp = await fetch(`${adres}/silnik/analiza`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Timestamp": znacznik,
        "X-Worker-Signature": podpis,
      },
      body: cialo,
      signal: przerwanie.signal,
    });
    clearTimeout(zegar);
    const dane = (await odp.json()) as OdpowiedzCli;
    return dane;
  } catch (blad) {
    clearTimeout(zegar);
    return { ok: false, kod: "most_nieosiagalny", wynik: { blad: String(blad).slice(0, 200) } };
  }
}

/**
 * Zapis biegu silnika do `analizy_cli`. Nie dotyka tabeli `cases`.
 *
 * Do 03.09.2026 wywolywana byla wylacznie przy niepowodzeniu, wiec udane analizy
 * nie zostawialy zadnego sladu poza metadanymi sprawy. Nie dalo sie odpowiedziec,
 * ile trwa przecietna analiza ani ile zuzywa abonamentu — a wlasnie te dwie
 * liczby rozstrzygaja, czy platny ruch da sie obsluzyc.
 */
export async function zapiszPorownanie(
  caseId: string,
  odpowiedz: OdpowiedzCli,
  env: Env,
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO analizy_cli (case_id, ok, kod, wynik, czas_ms, model, konto, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    caseId,
    odpowiedz.ok ? 1 : 0,
    odpowiedz.kod || null,
    odpowiedz.wynik ? JSON.stringify(odpowiedz.wynik) : null,
    odpowiedz.czas_ms || null,
    odpowiedz.model || null,
    odpowiedz.konto || null,
    Date.now(),
  ).run();
}

/**
 * Ile razy silnik CLI odpadl na tej sprawie od ostatniego udanego biegu,
 * w ostatniej dobie. Starsze awarie nie blokuja ponownej analizy sprawy.
 */
export async function nieudaneBiegiCli(caseId: string, env: Env): Promise<number> {
  try {
    const r = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM analizy_cli
       WHERE case_id = ? AND ok = 0 AND created_at > ?
         AND created_at > COALESCE((SELECT MAX(created_at) FROM analizy_cli WHERE case_id = ? AND ok = 1), 0)`,
    ).bind(caseId, Date.now() - 24 * 60 * 60 * 1000, caseId).first<{ n: number }>();
    return Number(r?.n || 0);
  } catch {
    return 0;
  }
}

/**
 * Zlecenie analizy bez czekania na wynik. Most odpowiada od razu kodem 202
 * i sam odsyla gotowy wynik na /wynik-cli/<sprawa>. Konieczne, bo Cloudflare
 * zrywa subzadanie Workera po okolo 100 s, a analiza trwa dluzej.
 */
export async function zlecSilnikCli(zadanie: ZadanieCli, env: Env): Promise<OdpowiedzCli> {
  const adres = env.SILNIK_URL;
  const sekret = env.SILNIK_SEKRET;
  if (!adres || !sekret) return { ok: false, kod: "brak_konfiguracji" };

  const cialo = JSON.stringify(zadanie);
  const znacznik = Math.floor(Date.now() / 1000).toString();
  const podpis = await podpisz(sekret, znacznik, cialo);

  const przerwanie = new AbortController();
  const zegar = setTimeout(() => przerwanie.abort(), 20_000);
  try {
    const odp = await fetch(`${adres}/silnik/zlec`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Timestamp": znacznik,
        "X-Worker-Signature": podpis,
      },
      body: cialo,
      signal: przerwanie.signal,
    });
    clearTimeout(zegar);
    if (odp.status !== 202) return { ok: false, kod: `most_kod_${odp.status}` };
    return { ok: true, kod: "przyjete" };
  } catch (blad) {
    clearTimeout(zegar);
    return { ok: false, kod: "most_nieosiagalny", wynik: { blad: String(blad).slice(0, 200) } };
  }
}

export interface ZadanieAsystenta {
  pytanie: string;
  tryb: "czat" | "wyszukiwanie" | "lexarena-runda" | "lexarena-ocena" | "lexarena-skrypt";
  historia?: Array<{ rola?: string; tresc?: string }>;
  strona?: string;
  trafienia?: Array<{ typ?: string; etykieta?: string; migawka?: string }>;
  /** Symulator rozprawy LexArena: rodzaj sprawy i opis (brief) podany przez klienta. */
  kategoria?: string;
  brief?: string;
}

/**
 * Czat i omowienie trafien przez most (/silnik/asystent) zamiast API Anthropic.
 * Bieg asystenta w CLI trwa najwyzej 45 s, most czeka 60 s.
 */
export async function zapytajAsystentaCli(zadanie: ZadanieAsystenta, env: Env): Promise<OdpowiedzCli & { odpowiedz?: string }> {
  const adres = env.SILNIK_URL;
  const sekret = env.SILNIK_SEKRET;
  if (!adres || !sekret) return { ok: false, kod: "brak_konfiguracji" };

  const cialo = JSON.stringify(zadanie);
  const znacznik = Math.floor(Date.now() / 1000).toString();
  const podpis = await podpisz(sekret, znacznik, cialo);

  const przerwanie = new AbortController();
  const zegar = setTimeout(() => przerwanie.abort(), 58_000);
  try {
    const odp = await fetch(`${adres}/silnik/asystent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Timestamp": znacznik,
        "X-Worker-Signature": podpis,
      },
      body: cialo,
      signal: przerwanie.signal,
    });
    const dane = (await odp.json().catch(() => ({}))) as { ok?: boolean; kod?: string; odpowiedz?: string; czas_ms?: number; model?: string; konto?: string };
    const odpowiedz = String(dane.odpowiedz ?? "").trim();
    if (!odp.ok || !dane.ok || !odpowiedz) {
      return { ok: false, kod: dane.kod || `most_kod_${odp.status}`, czas_ms: dane.czas_ms };
    }
    return { ok: true, odpowiedz, czas_ms: dane.czas_ms, model: dane.model, konto: dane.konto };
  } catch {
    return { ok: false, kod: "most_nieosiagalny" };
  } finally {
    clearTimeout(zegar);
  }
}
