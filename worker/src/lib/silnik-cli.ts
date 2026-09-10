/**
 * Polaczenie Workera z silnikiem Claude Code CLI (konto support@danaco-core.pl).
 * Wywolanie idzie przez most na witrynie; podpis HMAC jak w /webhook.
 */

import type { Env } from "../index";

export type TrybSilnika = "wylaczony" | "cien" | "pierwszy";

export interface ZadanieCli {
  sprawa_id: string;
  kategoria: string;
  podtyp?: string | null;
  odpowiedzi?: Record<string, string>;
  plan?: string;
  dodatki?: string[];
  kontekst_prawny?: string;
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
  return tryb === "cien" || tryb === "pierwszy" ? tryb : "wylaczony";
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
