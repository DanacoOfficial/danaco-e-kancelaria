/**
 * Retencja danych (RODO) w D1 i R2 zgodnie z Polityką prywatności § 9 ust. 2.
 *
 * Uruchamia ją zegar dobowy (wrangler.toml, 02:30 UTC) i trasa /internal/retencja.
 * Tryb „proba” tylko liczy, co zostałoby usunięte; tryb „wykonaj” usuwa.
 * Każdy krok jest niezależny: błąd jednego nie zatrzymuje pozostałych.
 */

import type { Env } from "../index";
import { kluczePlikow } from "./pliki";

const DZIEN_MS = 24 * 60 * 60 * 1000;

/** Okresy przechowywania w dniach; wartości muszą zgadzać się z Polityką prywatności (§ 9 ust. 2). */
export const OKRESY_DNI = {
  trescSprawy: 30,
  sprawaWToku: 90,
  wynikBieguSilnika: 30,
  metadaneBieguSilnika: 365,
  zdarzeniaStatystyczne: 365,
  wpisyNaduzyc: 30,
  zdarzeniaPlatnosci: 90,
  konsultacja: 30,
  kontoNiepotwierdzone: 30,
  odsylaczeLogowania: 30,
  dziennikPoczty: 90,
  porzuconyKoszyk: 30,
  dokumentacjaRozliczeniowa: 6 * 365,
} as const;

/** Ta sama domena pseudonimów co przy usunięciu konta (routes/users.ts). */
const DOMENA_USUNIETYCH = "@e-kancelaria.invalid";
const MAKS_SPRAW_NA_PRZEBIEG = 50;

export type TrybRetencji = "proba" | "wykonaj";

export interface WynikKroku {
  kandydaci: number;
  zmienione: number;
  pliki?: number;
  blad?: string;
}

export interface RaportRetencji {
  tryb: TrybRetencji;
  czas: number;
  kroki: Record<string, WynikKroku>;
  przyklady: Array<{ id: string; status: string; wiek_dni: number; plikow: number }>;
}

interface Opcje {
  tryb: TrybRetencji;
  teraz?: number;
  maksSpraw?: number;
}

export function pseudonimSprawy(id: string): string {
  return `usuniete-${id.slice(0, 8)}${DOMENA_USUNIETYCH}`;
}

async function licz(env: Env, sql: string, ...param: unknown[]): Promise<number> {
  const w = await env.DB.prepare(sql).bind(...param).first<{ n: number }>();
  return Number(w?.n ?? 0);
}

async function zmien(env: Env, sql: string, ...param: unknown[]): Promise<number> {
  const w = await env.DB.prepare(sql).bind(...param).run();
  return Number(w.meta?.changes ?? 0);
}

/** Usuwa z R2 pliki sprawy: klucze z cases.file_keys oraz ewentualne osierocone obiekty o prefiksie sprawy. */
async function usunPlikiSprawy(env: Env, id: string, fileKeys: unknown): Promise<number> {
  const klucze = kluczePlikow(fileKeys).filter((k) => k.startsWith(`${id}/`));
  let usuniete = 0;
  if (klucze.length) {
    await env.FILES.delete(klucze);
    usuniete += klucze.length;
  }
  if (klucze.length) {
    const lista = await env.FILES.list({ prefix: `${id}/`, limit: 1000 });
    const reszta = lista.objects.map((o) => o.key);
    if (reszta.length) {
      await env.FILES.delete(reszta);
      usuniete += reszta.length;
    }
  }
  return usuniete;
}

// Sprawa wygasa po okresie z polityki liczonym od ostatniej zmiany: zakończona, błędna albo nieopłacona po 30 dniach,
// opłacona lecz zawieszona w toku po 90. Wiersz wymaga czyszczenia, dopóki trzyma treść albo adres.
const WARUNEK_WYGASLEJ_SPRAWY = `(
    (status IN ('completed', 'error', 'pending') AND updated_at < ?1) OR updated_at < ?2
  ) AND (
    access_token IS NOT NULL OR result IS NOT NULL
    OR (answers IS NOT NULL AND answers NOT IN ('', '{}'))
    OR (file_keys IS NOT NULL AND file_keys NOT IN ('', '[]'))
    OR dane_pisma IS NOT NULL
    OR email NOT LIKE '%${DOMENA_USUNIETYCH}'
  )`;

async function trescSpraw(env: Env, o: Required<Opcje>, raport: RaportRetencji): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.trescSprawy * DZIEN_MS;
  const progWToku = o.teraz - OKRESY_DNI.sprawaWToku * DZIEN_MS;
  const wynik: WynikKroku = {
    kandydaci: await licz(env, `SELECT COUNT(*) AS n FROM cases WHERE ${WARUNEK_WYGASLEJ_SPRAWY}`, prog, progWToku),
    zmienione: 0,
    pliki: 0,
  };
  const porcja = await env.DB.prepare(
    `SELECT id, status, file_keys, updated_at FROM cases WHERE ${WARUNEK_WYGASLEJ_SPRAWY} ORDER BY updated_at LIMIT ?3`,
  ).bind(prog, progWToku, o.maksSpraw).all<{ id: string; status: string; file_keys: string | null; updated_at: number }>();

  for (const s of porcja.results ?? []) {
    const plikow = kluczePlikow(s.file_keys).length;
    if (raport.przyklady.length < 20) {
      raport.przyklady.push({ id: s.id.slice(0, 8), status: s.status, wiek_dni: Math.floor((o.teraz - s.updated_at) / DZIEN_MS), plikow });
    }
    if (o.tryb === "proba") {
      wynik.pliki = (wynik.pliki ?? 0) + plikow;
      continue;
    }
    try {
      // Pliki najpierw: po anonimizacji wiersza nie byłoby już wiadomo, czyje są.
      wynik.pliki = (wynik.pliki ?? 0) + await usunPlikiSprawy(env, s.id, s.file_keys);
      await env.DB.prepare(
        `UPDATE cases SET email = ?, answers = '{}', result = NULL, file_keys = '[]', access_token = NULL,
                dane_pisma = NULL, dane_pisma_at = NULL WHERE id = ?`,
      ).bind(pseudonimSprawy(s.id), s.id).run();
      wynik.zmienione++;
    } catch (err) {
      wynik.blad = `sprawa ${s.id.slice(0, 8)}: ${err instanceof Error ? err.message : String(err)}`.slice(0, 200);
    }
  }
  return wynik;
}

async function wynikiBiegow(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.wynikBieguSilnika * DZIEN_MS;
  const kandydaci = await licz(env, "SELECT COUNT(*) AS n FROM analizy_cli WHERE created_at < ? AND wynik IS NOT NULL", prog);
  const zmienione = o.tryb === "wykonaj"
    ? await zmien(env, "UPDATE analizy_cli SET wynik = NULL WHERE created_at < ? AND wynik IS NOT NULL", prog)
    : 0;
  return { kandydaci, zmienione };
}

async function usunStare(env: Env, o: Required<Opcje>, tabela: string, kolumna: string, dni: number, warunek = ""): Promise<WynikKroku> {
  const prog = o.teraz - dni * DZIEN_MS;
  const gdzie = `${kolumna} < ?${warunek ? ` AND ${warunek}` : ""}`;
  const kandydaci = await licz(env, `SELECT COUNT(*) AS n FROM ${tabela} WHERE ${gdzie}`, prog);
  const zmienione = o.tryb === "wykonaj" ? await zmien(env, `DELETE FROM ${tabela} WHERE ${gdzie}`, prog) : 0;
  return { kandydaci, zmienione };
}

async function konsultacje(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.konsultacja * DZIEN_MS;
  const gdzie = `MAX(updated_at, COALESCE(dostep_do, 0)) < ?
    AND (email NOT LIKE '%${DOMENA_USUNIETYCH}' OR terminy_klienta IS NOT NULL OR kontakt IS NOT NULL OR uwagi IS NOT NULL)`;
  const kandydaci = await licz(env, `SELECT COUNT(*) AS n FROM konsultacje WHERE ${gdzie}`, prog);
  const zmienione = o.tryb === "wykonaj"
    ? await zmien(
      env,
      `UPDATE konsultacje SET email = 'usuniete-' || substr(case_id, 1, 8) || '${DOMENA_USUNIETYCH}',
              terminy_klienta = NULL, kontakt = NULL, uwagi = NULL WHERE ${gdzie}`,
      prog,
    )
    : 0;
  return { kandydaci, zmienione };
}

async function dokumentacjaRozliczeniowa(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.dokumentacjaRozliczeniowa * DZIEN_MS;
  const kandydaci = await licz(env, "SELECT COUNT(*) AS n FROM cases WHERE created_at < ?", prog);
  if (o.tryb === "proba" || kandydaci === 0) return { kandydaci, zmienione: 0 };
  await zmien(env, "DELETE FROM analizy_cli WHERE case_id IN (SELECT id FROM cases WHERE created_at < ?)", prog);
  await zmien(env, "DELETE FROM konsultacje WHERE case_id IN (SELECT id FROM cases WHERE created_at < ?)", prog);
  return { kandydaci, zmienione: await zmien(env, "DELETE FROM cases WHERE created_at < ?", prog) };
}

/**
 * Wykonuje (albo tylko liczy) retencję. Zwraca raport z liczbą rekordów w każdym kroku,
 * a w trybie „wykonaj” zapisuje go w tabeli meta (klucz retencja_ostatni_bieg).
 */
export async function uruchomRetencje(env: Env, opcje: Opcje): Promise<RaportRetencji> {
  const o: Required<Opcje> = {
    tryb: opcje.tryb,
    teraz: opcje.teraz ?? Date.now(),
    maksSpraw: opcje.maksSpraw ?? MAKS_SPRAW_NA_PRZEBIEG,
  };
  const raport: RaportRetencji = { tryb: o.tryb, czas: o.teraz, kroki: {}, przyklady: [] };

  const kroki: Array<[string, () => Promise<WynikKroku>]> = [
    ["tresc_spraw", () => trescSpraw(env, o, raport)],
    ["wyniki_biegow_silnika", () => wynikiBiegow(env, o)],
    ["metadane_biegow_silnika", () => usunStare(env, o, "analizy_cli", "created_at", OKRESY_DNI.metadaneBieguSilnika)],
    ["zdarzenia_statystyczne", () => usunStare(env, o, "funnel_events", "created_at", OKRESY_DNI.zdarzeniaStatystyczne)],
    ["wpisy_naduzyc", () => usunStare(env, o, "demo_uzycia", "created_at", OKRESY_DNI.wpisyNaduzyc)],
    ["zdarzenia_platnosci", () => usunStare(env, o, "stripe_zdarzenia", "created_at", OKRESY_DNI.zdarzeniaPlatnosci)],
    ["konsultacje", () => konsultacje(env, o)],
    ["konta_niepotwierdzone", () => usunStare(
      env, o, "users", "created_at", OKRESY_DNI.kontoNiepotwierdzone,
      // Konto zakładane przy zakupie produktu (abonament, LexArena, VIP) nie ma spraw, a trzyma dostęp przez user_id.
      `email_verified_at IS NULL AND NOT EXISTS (SELECT 1 FROM cases WHERE cases.user_id = users.id)
       AND NOT EXISTS (SELECT 1 FROM zamowienia_produktow z WHERE z.user_id = users.id OR lower(z.email) = lower(users.email))
       AND NOT EXISTS (SELECT 1 FROM abonamenty a WHERE a.user_id = users.id OR lower(a.email) = lower(users.email))`,
    )],
    ["odsylacze_logowania", () => usunStare(env, o, "magic_links", "created_at", OKRESY_DNI.odsylaczeLogowania)],
    ["dziennik_poczty", () => usunStare(env, o, "poczta_dziennik", "created_at", OKRESY_DNI.dziennikPoczty)],
    ["porzucone_koszyki", () => usunStare(env, o, "abandonment", "first_seen_at", OKRESY_DNI.porzuconyKoszyk)],
    ["dokumentacja_rozliczeniowa", () => dokumentacjaRozliczeniowa(env, o)],
  ];

  for (const [nazwa, krok] of kroki) {
    try {
      raport.kroki[nazwa] = await krok();
    } catch (err) {
      raport.kroki[nazwa] = { kandydaci: 0, zmienione: 0, blad: (err instanceof Error ? err.message : String(err)).slice(0, 200) };
    }
  }

  if (o.tryb === "wykonaj") {
    try {
      await env.DB.prepare(
        `INSERT INTO meta (key, value, updated_at) VALUES ('retencja_ostatni_bieg', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      ).bind(JSON.stringify({ czas: o.teraz, kroki: raport.kroki }), o.teraz).run();
    } catch (err) {
      console.error("Retencja: zapis raportu w meta nie powiódł się:", err);
    }
  }
  return raport;
}

/** Tryb zegara dobowego: „wykonaj”, o ile RETENCJA_TRYB nie ustawia „proba”. */
export function trybZegara(env: Env): TrybRetencji {
  return env.RETENCJA_TRYB === "proba" ? "proba" : "wykonaj";
}
