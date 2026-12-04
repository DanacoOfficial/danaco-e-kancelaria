// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "fs";
import { appendFile, mkdir, writeFile } from "fs/promises";
import { dirname } from "path";

/**
 * Rozdział dwóch usług AI serwisu (§ 5.2 zlecenia).
 *
 * W e-kancelaria.app pracują DWIE odrębne usługi i nie wolno ich łączyć:
 *
 *  1. WYSZUKIWARKA Danaco LEX — pośredniczy między pytającym a bazą. Model
 *     Sonnet 5. Długość odpowiedzi wynika z promptu, nie z ucinania:
 *     stałego limitu tokenów nie ma (decyzja właściciela z 12.10.2026,
 *     rejestr § 14 pkt 1). Limit można ustawić wyłącznie zmienną środowiska
 *     `LEX_WYSZUKIWARKA_MAKS_TOKENOW` (np. awaryjnie).
 *  2. ANALIZA PRAWNA — osobna usługa merytoryczna. Model Opus 5 w trybie low,
 *     limit odpowiedzi jej NIE dotyczy.
 *
 * Rozdział ma sięgać konfiguracji, tras, kluczy, liczników zużycia i dzienników.
 * Ten moduł trzyma wszystkie cztery ostatnie w jednym miejscu, żeby żadna trasa
 * nie mogła sięgnąć po klucz ani licznik drugiej usługi przez przeoczenie.
 */

export type NazwaUslugi = "wyszukiwarka" | "analiza";

export interface Usluga {
  nazwa: NazwaUslugi;
  /** Nazwa dla człowieka — do dziennika i komunikatów. */
  opis: string;
  model: string;
  /** Tryb rozumowania modelu; wyszukiwarka go nie używa. */
  tryb?: string;
  /** Limit odpowiedzi w tokenach. `null` = usługa limitowi nie podlega. */
  maksTokenowOdpowiedzi: number | null;
  adres: string;
  sekret: string;
  dziennik: string;
  /** Okno i próg licznika zużycia na adres wywołującego. */
  oknoMs: number;
  limitWOknie: number;
  limitDzienny: number | null;
}

const DZIENNIKI = process.env.LEX_DZIENNIKI_AI || "/srv/danaco/e-kancelaria/serwis/dzienniki/uslugi-ai";

/**
 * Wyszukiwarka ma własny adres i własny klucz. Wartości domyślne wskazują na
 * dotychczasowe `WORKER_*` tylko po to, żeby brak deklaracji nie wyłączył
 * usługi — docelowo obie usługi mają mieć klucze rozdzielone w środowisku.
 */
export const WYSZUKIWARKA: Usluga = {
  nazwa: "wyszukiwarka",
  opis: "Wyszukiwarka Danaco LEX",
  model: process.env.LEX_WYSZUKIWARKA_MODEL || "claude-sonnet-5-5",
  maksTokenowOdpowiedzi: Number(process.env.LEX_WYSZUKIWARKA_MAKS_TOKENOW) > 0
    ? Number(process.env.LEX_WYSZUKIWARKA_MAKS_TOKENOW)
    : null,
  adres: process.env.LEX_WYSZUKIWARKA_URL || process.env.WORKER_URL || "https://api.e-kancelaria.app",
  sekret: process.env.LEX_WYSZUKIWARKA_SEKRET || process.env.WORKER_SECRET || "",
  dziennik: `${DZIENNIKI}/wyszukiwarka.log`,
  oknoMs: 60_000,
  limitWOknie: 10,
  limitDzienny: null,
};

export const ANALIZA: Usluga = {
  nazwa: "analiza",
  opis: "Analiza prawna",
  model: process.env.ANALIZA_MODEL || "claude-opus-5-5",
  tryb: process.env.ANALIZA_TRYB || "low",
  // Limit odpowiedzi analizy NIE obowiązuje (§ 5.2). Wartość `null` jest tu
  // rozstrzygnięciem, nie brakiem konfiguracji.
  maksTokenowOdpowiedzi: null,
  adres: process.env.ANALIZA_URL || process.env.WORKER_URL || "https://api.e-kancelaria.app",
  sekret: process.env.ANALIZA_SEKRET || process.env.WORKER_SECRET || "",
  dziennik: `${DZIENNIKI}/analiza.log`,
  oknoMs: 60_000,
  // Ochrona przed nadużyciem z jednego adresu (licznik na minutę, odpowiedź 429).
  // Limitu dobowego na adres nie ma (rejestr § 14 pkt 1).
  limitWOknie: 20,
  limitDzienny: null,
};

// Liczniki zużycia trzymane osobno dla każdej usługi — jedna mapa na obie
// znaczyłaby, że rozmowa z wyszukiwarką zjada budżet analizy.
const liczniki: Record<NazwaUslugi, Map<string, number[]>> = {
  wyszukiwarka: new Map(),
  analiza: new Map(),
};
const licznikiDzienne: Record<NazwaUslugi, Map<string, { dzien: string; ile: number }>> = {
  wyszukiwarka: new Map(),
  analiza: new Map(),
};

// Liczniki dobowe przeżywają restart usługi (07.10.2026: zerowały się przy każdym wydaniu).
const PLIK_LICZNIKOW = process.env.LICZNIKI_AI_PLIK || "/var/lib/ekancelaria/liczniki-ai.json";
let zapisZaplanowany = false;

function wczytajLicznikiDzienne(): void {
  try {
    const dzien = new Date().toISOString().slice(0, 10);
    const dane = JSON.parse(readFileSync(PLIK_LICZNIKOW, "utf-8")) as
      { dzien?: string } & Partial<Record<NazwaUslugi, Record<string, number>>>;
    if (dane.dzien !== dzien) return;
    for (const nazwa of ["wyszukiwarka", "analiza"] as NazwaUslugi[]) {
      for (const [klucz, ile] of Object.entries(dane[nazwa] || {})) {
        licznikiDzienne[nazwa].set(klucz, { dzien, ile: Number(ile) || 0 });
      }
    }
  } catch {
    // Brak pliku albo uszkodzony: liczymy od zera.
  }
}
wczytajLicznikiDzienne();

function zaplanujZapisLicznikow(): void {
  if (zapisZaplanowany) return;
  zapisZaplanowany = true;
  const zegar = setTimeout(() => {
    zapisZaplanowany = false;
    const dzien = new Date().toISOString().slice(0, 10);
    const dane: Record<string, unknown> = { dzien };
    for (const nazwa of ["wyszukiwarka", "analiza"] as NazwaUslugi[]) {
      dane[nazwa] = Object.fromEntries(
        [...licznikiDzienne[nazwa]].filter(([, v]) => v.dzien === dzien).map(([k, v]) => [k, v.ile]),
      );
    }
    writeFile(PLIK_LICZNIKOW, JSON.stringify(dane), "utf-8").catch(() => {});
  }, 2_000);
  zegar.unref?.();
}

/** Zużycie w bieżącym oknie i w dobie — do dziennika i do decyzji o odmowie. */
export interface StanLicznika {
  wOknie: number;
  wDobie: number;
  przekroczony: "okno" | "doba" | null;
}

export function policzWywolanie(usluga: Usluga, klucz: string): StanLicznika {
  const teraz = Date.now();
  const mapa = liczniki[usluga.nazwa];
  const wpisy = (mapa.get(klucz) || []).filter((t) => teraz - t < usluga.oknoMs);
  if (wpisy.length >= usluga.limitWOknie) {
    return { wOknie: wpisy.length, wDobie: licznikiDzienne[usluga.nazwa].get(klucz)?.ile ?? 0, przekroczony: "okno" };
  }
  wpisy.push(teraz);
  mapa.set(klucz, wpisy);

  const dzien = new Date().toISOString().slice(0, 10);
  const mapaD = licznikiDzienne[usluga.nazwa];
  const biezacy = mapaD.get(klucz);
  const stan = biezacy && biezacy.dzien === dzien ? biezacy : { dzien, ile: 0 };
  if (usluga.limitDzienny !== null && stan.ile >= usluga.limitDzienny) {
    return { wOknie: wpisy.length, wDobie: stan.ile, przekroczony: "doba" };
  }
  stan.ile += 1;
  mapaD.set(klucz, stan);
  zaplanujZapisLicznikow();

  if (mapa.size > 5000) {
    for (const [k, v] of mapa) if (v.every((t) => teraz - t > usluga.oknoMs)) mapa.delete(k);
  }
  return { wOknie: wpisy.length, wDobie: stan.ile, przekroczony: null };
}

/**
 * Dziennik usługi. Osobny plik na usługę — po zużyciu wyszukiwarki nie da się
 * pomylić z zużyciem analizy ani odwrotnie. Zapis nie może przewrócić żądania,
 * więc każdy błąd zapisu jest połykany.
 *
 * Deklaracja i pomiar stoją w osobnych polach. Do 11.09.2026 wiersz podawał
 * `model=` z konfiguracji usługi, więc świadczył o zamiarze, nie o przebiegu:
 * wpisywał `claude-opus-5` wywołaniom, które odbiorca obsłużył innym modelem.
 * `model_uzyty` i liczby tokenów pochodzą z odpowiedzi odbiorcy; gdy ich nie
 * poda, w dzienniku stoi `nieznany` — nigdy wartość zadeklarowana.
 */
export interface PomiarWywolania {
  model?: string;
  maks_tokenow?: number;
  tokeny_wejscia?: number;
  tokeny_wyjscia?: number;
  tokeny_z_pamieci?: number;
  tokeny_do_pamieci?: number;
  powod_konca?: string | null;
}

export async function zapiszZuzycie(
  usluga: Usluga,
  wpis: {
    trasa: string;
    kod: string;
    czasMs?: number;
    znakowWejscia?: number;
    znakowOdpowiedzi?: number;
    stan?: StanLicznika;
    pomiar?: PomiarWywolania;
  },
): Promise<void> {
  const p = wpis.pomiar;
  const wiersz = [
    new Date().toISOString(),
    `usluga=${usluga.nazwa}`,
    `model_zadeklarowany=${usluga.model}`,
    `model_uzyty=${p?.model ?? "nieznany"}`,
    usluga.tryb ? `tryb_zadeklarowany=${usluga.tryb}` : "",
    `maks_tokenow_zadeklarowany=${usluga.maksTokenowOdpowiedzi ?? "bez_limitu"}`,
    `maks_tokenow_uzyty=${p?.maks_tokenow ?? "nieznany"}`,
    p?.tokeny_wejscia !== undefined ? `tokeny_wejscia=${p.tokeny_wejscia}` : "",
    p?.tokeny_wyjscia !== undefined ? `tokeny_wyjscia=${p.tokeny_wyjscia}` : "",
    p?.tokeny_z_pamieci !== undefined ? `tokeny_z_pamieci=${p.tokeny_z_pamieci}` : "",
    p?.tokeny_do_pamieci !== undefined ? `tokeny_do_pamieci=${p.tokeny_do_pamieci}` : "",
    p?.powod_konca ? `powod_konca=${p.powod_konca}` : "",
    `trasa=${wpis.trasa}`,
    `kod=${wpis.kod}`,
    wpis.czasMs !== undefined ? `czas_ms=${wpis.czasMs}` : "",
    wpis.znakowWejscia !== undefined ? `znakow_wejscia=${wpis.znakowWejscia}` : "",
    wpis.znakowOdpowiedzi !== undefined ? `znakow_odpowiedzi=${wpis.znakowOdpowiedzi}` : "",
    wpis.stan ? `w_oknie=${wpis.stan.wOknie} w_dobie=${wpis.stan.wDobie}` : "",
  ]
    .filter(Boolean)
    .join(" ");
  try {
    await mkdir(dirname(usluga.dziennik), { recursive: true });
    await appendFile(usluga.dziennik, `${wiersz}\n`, "utf-8");
  } catch {
    // Dziennik jest świadectwem, nie warunkiem pracy usługi.
  }
}

/**
 * Ładunek wspólny dla wywołań modelu: jawnie niesie model, tryb i limit
 * odpowiedzi. Po stronie odbiorcy widać wtedy, która usługa woła — a ewentualny
 * limit tokenów (domyślnie brak) wychodzi z konfiguracji usługi, nie ze stałej w trasie.
 */
export function znacznikUslugi(usluga: Usluga): Record<string, string | number> {
  const z: Record<string, string | number> = { usluga: usluga.nazwa, model: usluga.model };
  if (usluga.tryb) z.tryb = usluga.tryb;
  if (usluga.maksTokenowOdpowiedzi !== null) z.max_tokens = usluga.maksTokenowOdpowiedzi;
  return z;
}
