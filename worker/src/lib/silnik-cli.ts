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
  /** Identyfikator próby biegu (cases.proba_cli); most odsyła go w oddzwonieniu. */
  proba_id?: string;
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
  /** Czas po stronie mostu: oczekiwanie w kolejce silnika razem z biegiem (czas_ms to sam bieg). */
  czas_mostu_ms?: number;
  /** Próba biegu z oddzwonienia mostu: druga dostawa tej samej próby nie tworzy drugiego wpisu. */
  proba_id?: string;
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
): Promise<boolean> {
  const wspolne = [
    caseId,
    odpowiedz.ok ? 1 : 0,
    odpowiedz.kod || null,
    odpowiedz.wynik ? JSON.stringify(odpowiedz.wynik) : null,
    odpowiedz.czas_ms || null,
    odpowiedz.model || null,
    odpowiedz.konto || null,
    Date.now(),
  ];
  try {
    // OR IGNORE: indeks unikalny (case_id, proba_id) odrzuca ponowioną dostawę tej samej próby (API-04).
    const wynik = await env.DB.prepare(
      `INSERT OR IGNORE INTO analizy_cli (case_id, ok, kod, wynik, czas_ms, model, konto, created_at, czas_calkowity_ms, proba_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(...wspolne, odpowiedz.czas_mostu_ms || null, odpowiedz.proba_id || null).run();
    return (wynik.meta?.changes ?? 0) > 0;
  } catch (blad) {
    // Worker wdrozony przed migracja: bez kolumny zapis nie moze zniknac,
    // bo licznik nieudanych biegow (nieudaneBiegiCli) liczy sie z tej tabeli.
    if (!/czas_calkowity_ms|proba_id/.test(String(blad))) throw blad;
    await env.DB.prepare(
      `INSERT INTO analizy_cli (case_id, ok, kod, wynik, czas_ms, model, konto, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(...wspolne).run();
    return true;
  }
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

export interface StanZlecenia {
  /** Most trzyma zlecenie tej sprawy: czeka w kolejce silnika albo sie liczy. */
  w_toku: boolean;
  od_s: number | null;
  zlecen: number;
}

/**
 * Pytanie strazniczego zegara do mostu: czy zlecenie sprawy jeszcze trwa (kolejka
 * silnika przy dwoch biegach rownoleglych potrafi przekroczyc 35 minut przy zdrowym
 * biegu). Zwraca null przy niejasnej odpowiedzi (stary most, siec): wtedy brak
 * oddzwonienia liczy sie jak dotad.
 */
export async function stanZleceniaWMoscie(caseId: string, env: Env): Promise<StanZlecenia | null> {
  const adres = env.SILNIK_URL;
  const sekret = env.SILNIK_SEKRET;
  if (!adres || !sekret) return null;

  const cialo = JSON.stringify({ sprawa_id: caseId });
  const znacznik = Math.floor(Date.now() / 1000).toString();
  const podpis = await podpisz(sekret, znacznik, cialo);

  const przerwanie = new AbortController();
  const zegar = setTimeout(() => przerwanie.abort(), 10_000);
  try {
    const odp = await fetch(`${adres}/silnik/sprawa`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Timestamp": znacznik,
        "X-Worker-Signature": podpis,
      },
      body: cialo,
      signal: przerwanie.signal,
    });
    if (odp.status !== 200) return null;
    const dane = (await odp.json().catch(() => null)) as Partial<StanZlecenia> & { ok?: boolean } | null;
    if (!dane || dane.ok !== true || typeof dane.w_toku !== "boolean") return null;
    return {
      w_toku: dane.w_toku,
      od_s: typeof dane.od_s === "number" ? dane.od_s : null,
      zlecen: typeof dane.zlecen === "number" ? dane.zlecen : 0,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(zegar);
  }
}

export interface ZadanieAsystenta {
  pytanie: string;
  tryb: "czat" | "wyszukiwanie";
  historia?: Array<{ rola?: string; tresc?: string }>;
  strona?: string;
  trafienia?: Array<{ typ?: string; etykieta?: string; migawka?: string }>;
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

export type KrokLexArena = "zrodla" | "runda" | "ocena" | "skrypt";

export interface OdpowiedzLexArena {
  ok: boolean;
  kod?: string;
  odpowiedz?: string;
  /** Tylko krok „zrodla”: obiekt źródeł z LEX w kontrakcie silnika LexArena. */
  zrodla?: Record<string, unknown>;
  czas_ms?: number;
  model?: string;
  konto?: string;
}

/**
 * Wywołanie osobnego silnika LexArena przez most (/silnik/lexarena/<krok>), podpis HMAC jak w zapytajAsystentaCli.
 * Abort Workera: 58 s (limitMs podaje krótszy limit, np. 55 s dla /zrodla); most czeka 60 s (/zrodla 55 s).
 */
export async function wywolajLexArene(
  krok: KrokLexArena,
  cialoZadania: Record<string, unknown>,
  env: Env,
  limitMs = 58_000,
): Promise<OdpowiedzLexArena> {
  const adres = env.SILNIK_URL;
  const sekret = env.SILNIK_SEKRET;
  if (!adres || !sekret) return { ok: false, kod: "brak_konfiguracji" };

  const cialo = JSON.stringify(cialoZadania);
  const znacznik = Math.floor(Date.now() / 1000).toString();
  const podpis = await podpisz(sekret, znacznik, cialo);

  const przerwanie = new AbortController();
  const zegar = setTimeout(() => przerwanie.abort(), limitMs);
  try {
    const odp = await fetch(`${adres}/silnik/lexarena/${krok}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Timestamp": znacznik,
        "X-Worker-Signature": podpis,
      },
      body: cialo,
      signal: przerwanie.signal,
    });
    const dane = (await odp.json().catch(() => ({}))) as {
      ok?: boolean; kod?: string; odpowiedz?: string; zrodla?: unknown; czas_ms?: number; model?: string; konto?: string;
    };
    if (!odp.ok || !dane.ok) return { ok: false, kod: dane.kod || `most_kod_${odp.status}`, czas_ms: dane.czas_ms };
    if (krok === "zrodla") {
      const z = dane.zrodla;
      if (!z || typeof z !== "object" || Array.isArray(z)) return { ok: false, kod: "pusta_odpowiedz", czas_ms: dane.czas_ms };
      return { ok: true, zrodla: z as Record<string, unknown>, czas_ms: dane.czas_ms };
    }
    const odpowiedz = String(dane.odpowiedz ?? "").trim();
    if (!odpowiedz) return { ok: false, kod: "pusta_odpowiedz", czas_ms: dane.czas_ms };
    return { ok: true, odpowiedz, czas_ms: dane.czas_ms, model: dane.model, konto: dane.konto };
  } catch {
    return { ok: false, kod: "most_nieosiagalny" };
  } finally {
    clearTimeout(zegar);
  }
}
