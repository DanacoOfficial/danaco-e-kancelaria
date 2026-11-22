// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Retencja danych (RODO) w D1 i R2 zgodnie z Polityką prywatności § 9 ust. 2 (decyzja właściciela z 10.10.2026):
 * sprawa bez potwierdzonego konta traci treść po 30 dniach; zakończona analiza potwierdzonego konta zostaje
 * w przestrzeni konta; po 30 dniach od końca opłaconego planu konta znika zawartość przestrzeni sprzed tej chwili.
 */
// Zegar dobowy (02:30 UTC) i trasa /internal/retencja; „proba” liczy, „wykonaj” usuwa; kroki są niezależne.

import type { Env } from "../index";
import { alertOperatora } from "./alert-operatora";
import { zapiszZdarzenie } from "./dziennik";
import { kluczePlikow } from "./pliki";
import { planWygasly, zachowajSprawe } from "./plan-konta";
import { sqlRodziny } from "./produkty";

const DZIEN_MS = 24 * 60 * 60 * 1000;

/** Okresy przechowywania w dniach; wartości muszą zgadzać się z Polityką prywatności (§ 9 ust. 2). */
export const OKRESY_DNI = {
  trescSprawy: 30,
  sprawaWToku: 90,
  wynikBieguEngine: 30,
  metadaneBieguEngine: 365,
  zdarzeniaStatystyczne: 365,
  wpisyNaduzyc: 30,
  zdarzeniaPlatnosci: 90,
  konsultacja: 30,
  kontoNiepotwierdzone: 30,
  odsylaczeLogowania: 30,
  dziennikPoczty: 90,
  porzuconyKoszyk: 30,
  dokumentacjaRozliczeniowa: 6 * 365,
  rezerwacjaUploadu: 1,
  rezerwacjaPrzestrzeni: 1,
  zapytaniaAi: 90,
  przestrzenPoPlanie: 30,
  /** Dni po końcu okresu dostępu LexArena: 0 = od razu po końcu dostępu (Regulamin § 8b ust. 8). */
  sesjeLexArenaPoDostepie: 0,
} as const;

/** Ta sama domena pseudonimów co przy usunięciu konta (routes/users.ts). */
const DOMENA_USUNIETYCH = "@e-kancelaria.invalid";
const MAKS_SPRAW_NA_PRZEBIEG = 50;
/** Górny pułap liczby kandydatów w raporcie retencji (wartość równa pułapowi znaczy „co najmniej”). */
export const MAKS_LICZONYCH = 10_000;

export type TrybRetencji = "proba" | "wykonaj";

export interface WynikKroku {
  kandydaci: number;
  zmienione: number;
  pliki?: number;
  /** Analizy potwierdzonych kont zachowane w przestrzeni konta zamiast usunięcia treści. */
  zachowane?: number;
  /** Przestrzeń po planie konta (kandydaci i zmienione liczą konta): sprawy i wpisy plików do usunięcia albo usunięte. */
  elementy?: number;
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
  // Najpierw próbujemy znanych kluczy (także tych, których listowanie może już nie zwrócić).
  if (klucze.length) {
    await env.FILES.delete(klucze);
    usuniete += klucze.length;
  }
  // R2 może zawierać obiekty po przerwanym uploadzie albo klucze nieujęte w
  // cases.file_keys. Listujemy prefiks bezwarunkowo i przechodzimy wszystkie strony.
  let cursor: string | undefined;
  do {
    const lista = await env.FILES.list({ prefix: `${id}/`, limit: 1000, cursor });
    const reszta = lista.objects.map((o) => o.key);
    if (reszta.length) {
      await env.FILES.delete(reszta);
      usuniete += reszta.length;
    }
    cursor = lista.truncated ? lista.cursor : undefined;
  } while (cursor);
  return usuniete;
}

async function policzPlikiSprawy(env: Env, id: string, fileKeys: unknown): Promise<number> {
  const klucze = new Set(kluczePlikow(fileKeys).filter((k) => k.startsWith(`${id}/`)));
  let cursor: string | undefined;
  do {
    const lista = await env.FILES.list({ prefix: `${id}/`, limit: 1000, cursor });
    for (const obiekt of lista.objects) klucze.add(obiekt.key);
    cursor = lista.truncated ? lista.cursor : undefined;
  } while (cursor);
  return klucze.size;
}

// Sprawa wygasa po okresie z polityki liczonym od ostatniej zmiany: zakończona, błędna, nieopłacona albo po pełnym
// zwrocie (Polityka § 9 ust. 2 lit. h: 30 dni od zarejestrowania zwrotu, który ustawia updated_at) po 30 dniach,
// opłacona lecz zawieszona w toku po 90. Wiersz wymaga czyszczenia, dopóki trzyma treść albo adres.
// Pierwszy warunek jest zakresem po updated_at (indeks idx_cases_zmiana, PERF-02): ?2 (90 dni) jest wcześniejszy niż ?1
// (30 dni), więc `updated_at < ?2` mieści się w `updated_at < ?1`. Sprawa macierzysta czekającego dokupienia
// zachowuje treść do jego realizacji: rozbudowa liczy się na jej wyniku (API-10).
const WARUNEK_WYGASLEJ_SPRAWY = `updated_at < ?1 AND (
    status IN ('completed', 'error', 'pending', 'refunded') OR updated_at < ?2
  ) AND NOT EXISTS (
    SELECT 1 FROM cases d WHERE d.parent_case_id = cases.id AND d.status IN ('paid', 'analyzing')
  ) AND (
    access_token IS NOT NULL OR result IS NOT NULL
    OR (answers IS NOT NULL AND answers NOT IN ('', '{}'))
    OR (file_keys IS NOT NULL AND file_keys NOT IN ('', '[]'))
    OR dane_pisma IS NOT NULL
    OR email NOT LIKE '%${DOMENA_USUNIETYCH}'
    OR pliki_retencja_at IS NULL
  ) AND konto_zachowane_at IS NULL AND NOT EXISTS (
    SELECT 1 FROM case_file_upload_reservations r
    WHERE r.case_id = cases.id AND r.created_at >= ?3
  )`;

async function trescSpraw(env: Env, o: Required<Opcje>, raport: RaportRetencji): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.trescSprawy * DZIEN_MS;
  const progWToku = o.teraz - OKRESY_DNI.sprawaWToku * DZIEN_MS;
  const progRezerwacji = o.teraz - OKRESY_DNI.rezerwacjaUploadu * DZIEN_MS;
  const wynik: WynikKroku = {
    // Liczenie do raportu ma górny pułap: pełny COUNT skanował całą rosnącą historię przy każdym przebiegu (PERF-02).
    kandydaci: await licz(env, `SELECT COUNT(*) AS n FROM (SELECT 1 FROM cases WHERE ${WARUNEK_WYGASLEJ_SPRAWY} LIMIT ${MAKS_LICZONYCH})`,
      prog, progWToku, progRezerwacji),
    zmienione: 0,
    pliki: 0,
  };
  const porcja = await env.DB.prepare(
    `SELECT id, status, file_keys, updated_at, user_id, result IS NOT NULL AS tresc, konto_zwolniona_at FROM cases
     WHERE ${WARUNEK_WYGASLEJ_SPRAWY} ORDER BY updated_at LIMIT ?4`,
  ).bind(prog, progWToku, progRezerwacji, o.maksSpraw).all<{
    id: string; status: string; file_keys: string | null; updated_at: number; user_id: string | null; tresc: number;
    konto_zwolniona_at: number | null;
  }>();

  for (const s of porcja.results ?? []) {
    // Zakończona analiza potwierdzonego konta zostaje w przestrzeni konta bez względu na limit planu (decyzja
    // z 10.10.2026), chyba że użytkownik sam ją zwolnił: wtedy treść znika po 30 dniach, jak obiecuje panel.
    if (s.status === "completed" && s.tresc && s.user_id && s.konto_zwolniona_at == null
      && await kontoAktywneRetencji(env, s.user_id)) {
      const zachowana = o.tryb === "wykonaj" ? await zachowajSprawe(env, s.id, s.user_id, null, o.teraz, true) : true;
      if (zachowana) {
        wynik.zachowane = (wynik.zachowane ?? 0) + 1;
        continue;
      }
    }
    const plikow = kluczePlikow(s.file_keys).length;
    if (raport.przyklady.length < 20) {
      raport.przyklady.push({ id: s.id.slice(0, 8), status: s.status, wiek_dni: Math.floor((o.teraz - s.updated_at) / DZIEN_MS), plikow });
    }
    if (o.tryb === "proba") {
      wynik.pliki = (wynik.pliki ?? 0) + await policzPlikiSprawy(env, s.id, s.file_keys);
      continue;
    }
    try {
      // Pliki najpierw: po anonimizacji wiersza nie byłoby już wiadomo, czyje są.
      wynik.pliki = (wynik.pliki ?? 0) + await usunPlikiSprawy(env, s.id, s.file_keys);
      await env.DB.prepare(
        `UPDATE cases SET email = ?, answers = '{}', result = NULL, file_keys = '[]',
                file_bytes = 0, file_count = 0, pliki_retencja_at = ?, access_token = NULL,
                dane_pisma = NULL, dane_pisma_at = NULL WHERE id = ?`,
      ).bind(pseudonimSprawy(s.id), o.teraz, s.id).run();
      wynik.zmienione++;
    } catch (err) {
      wynik.blad = `sprawa ${s.id.slice(0, 8)}: ${err instanceof Error ? err.message : String(err)}`.slice(0, 200);
    }
  }
  return wynik;
}

/** Konto założone przez klienta: adres potwierdzony (logowanie odsyłaczem) i konto nieusunięte. */
async function kontoAktywneRetencji(env: Env, userId: string): Promise<boolean> {
  const w = await env.DB.prepare("SELECT 1 AS ok FROM users WHERE id = ? AND email NOT LIKE ? AND email_verified_at IS NOT NULL")
    .bind(userId, `%${DOMENA_USUNIETYCH}`).first();
  return !!w;
}

// Treść sprawy konta sprzed końca planu; sprawa w toku i sprawa macierzysta czekającego dokupienia zostają (jak w tresc_spraw).
const WARUNEK_SPRAWY_PO_PLANIE = `user_id = ?1 AND created_at < ?2 AND status NOT IN ('paid', 'analyzing') AND (
    access_token IS NOT NULL OR result IS NOT NULL OR konto_zachowane_at IS NOT NULL
    OR (answers IS NOT NULL AND answers NOT IN ('', '{}'))
    OR (file_keys IS NOT NULL AND file_keys NOT IN ('', '[]'))
    OR dane_pisma IS NOT NULL
  ) AND NOT EXISTS (SELECT 1 FROM cases d WHERE d.parent_case_id = cases.id AND d.status IN ('paid', 'analyzing'))`;

/**
 * Plan konta przestał być opłacany (rezygnacja, zaległość w terminie płatności, zakończenie): po 30 dniach od końca dostępu (przy zaległości: od terminu płatności)
 * znika zawartość przestrzeni konta zapisana przed tą chwilą — pliki, notatki, eksporty i treść spraw konta.
 * Treści dodane później, już na koncie bezpłatnym, zostają. Plan przyznany przez Operatora nie wygasa.
 */
async function przestrzenPoPlanie(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.przestrzenPoPlanie * DZIEN_MS;
  const konta = await env.DB.prepare(
    `SELECT DISTINCT a.user_id AS id FROM abonamenty a JOIN users u ON u.id = a.user_id
     WHERE ${sqlRodziny("konto", "a")} AND u.email NOT LIKE ?
       AND NOT EXISTS (SELECT 1 FROM konto_plany_przyznane p WHERE p.user_id = a.user_id)
     LIMIT ${MAKS_LICZONYCH}`,
  ).bind(`%${DOMENA_USUNIETYCH}`).all<{ id: string }>();
  const wynik: WynikKroku = { kandydaci: 0, zmienione: 0, pliki: 0, elementy: 0 };

  for (const { id: userId } of konta.results ?? []) {
    const wygasly = await planWygasly(env, userId, o.teraz);
    if (!wygasly || wygasly.koniec > prog) continue;
    const pliki = await env.DB.prepare(
      "SELECT id, klucz FROM konto_pliki WHERE user_id = ? AND created_at < ? ORDER BY created_at LIMIT 1000",
    ).bind(userId, wygasly.koniec).all<{ id: string; klucz: string }>();
    const sprawy = await env.DB.prepare(
      `SELECT id, file_keys FROM cases WHERE ${WARUNEK_SPRAWY_PO_PLANIE} ORDER BY created_at LIMIT ?3`,
    ).bind(userId, wygasly.koniec, o.maksSpraw).all<{ id: string; file_keys: string | null }>();
    const doUsuniecia = (pliki.results?.length ?? 0) + (sprawy.results?.length ?? 0);
    if (doUsuniecia === 0) continue;
    wynik.kandydaci++;

    if (o.tryb === "proba") {
      wynik.elementy = (wynik.elementy ?? 0) + doUsuniecia;
      wynik.pliki = (wynik.pliki ?? 0) + (pliki.results?.length ?? 0);
      for (const s of sprawy.results ?? []) wynik.pliki = (wynik.pliki ?? 0) + await policzPlikiSprawy(env, s.id, s.file_keys);
      continue;
    }
    try {
      for (const p of pliki.results ?? []) {
        if (p.klucz.startsWith(`konto/${userId}/`)) {
          await env.FILES.delete(p.klucz);
          wynik.pliki = (wynik.pliki ?? 0) + 1;
        }
        wynik.elementy = (wynik.elementy ?? 0) + await zmien(env, "DELETE FROM konto_pliki WHERE id = ?", p.id);
      }
      for (const s of sprawy.results ?? []) {
        wynik.pliki = (wynik.pliki ?? 0) + await usunPlikiSprawy(env, s.id, s.file_keys);
        wynik.elementy = (wynik.elementy ?? 0) + await zmien(env,
          `UPDATE cases SET email = ?, answers = '{}', result = NULL, file_keys = '[]', file_bytes = 0, file_count = 0,
                  pliki_retencja_at = ?, access_token = NULL, dane_pisma = NULL, dane_pisma_at = NULL,
                  konto_zachowane_at = NULL, konto_bajty = 0 WHERE id = ?`,
          pseudonimSprawy(s.id), o.teraz, s.id);
      }
      wynik.zmienione++;
    } catch (err) {
      wynik.blad = `konto ${userId.slice(0, 8)}: ${err instanceof Error ? err.message : String(err)}`.slice(0, 200);
    }
  }
  return wynik;
}

/** Przerwany zapis do przestrzeni konta: rezerwacja starsza niż doba znika razem z ewentualnym obiektem R2. */
async function rezerwacjePrzestrzeni(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.rezerwacjaPrzestrzeni * DZIEN_MS;
  const kandydaci = await licz(env, "SELECT COUNT(*) AS n FROM konto_pliki WHERE status = 'rezerwacja' AND created_at < ?", prog);
  if (o.tryb === "proba" || kandydaci === 0) return { kandydaci, zmienione: 0 };
  const stare = await env.DB.prepare(
    "SELECT id, klucz FROM konto_pliki WHERE status = 'rezerwacja' AND created_at < ? ORDER BY created_at LIMIT 100",
  ).bind(prog).all<{ id: string; klucz: string }>();
  let zmienione = 0;
  for (const r of stare.results ?? []) {
    if (r.klucz.startsWith("konto/")) await env.FILES.delete(r.klucz);
    zmienione += await zmien(env, "DELETE FROM konto_pliki WHERE id = ? AND status = 'rezerwacja'", r.id);
  }
  return { kandydaci, zmienione, pliki: zmienione };
}

async function wynikiBiegow(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.wynikBieguEngine * DZIEN_MS;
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

/**
 * Sesje LexArena (brief, transkrypt, raport) po końcu okresu dostępu: Regulamin § 8b ust. 8 przewiduje ich
 * usunięcie po upływie dostępu. Do 12.10.2026 ten przebieg usuwał je dopiero po 6 latach od zamówienia
 * (krok produkty_po_okresie), a od razu po końcu dostępu usuwał je tylko zegar w index.ts
 * (usunWygasleSesjeLexArena) — poza trybem próby i raportem retencji. Teraz obie drogi dają ten sam skutek,
 * a przebieg retencji go raportuje. Dostęp zwrócony w całości kończy się od razu (dostep_do = chwila zwrotu).
 */
async function sesjeLexArenaPoDostepie(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.sesjeLexArenaPoDostepie * DZIEN_MS;
  const gdzie = "dostep_id IN (SELECT id FROM lexarena_dostepy WHERE dostep_do < ?)";
  const kandydaci = await licz(env, `SELECT COUNT(*) AS n FROM lexarena_sesje WHERE ${gdzie}`, prog);
  const zmienione = o.tryb === "wykonaj" ? await zmien(env, `DELETE FROM lexarena_sesje WHERE ${gdzie}`, prog) : 0;
  return { kandydaci, zmienione };
}

/** Anonimowe dzienne liczniki lejka (kolumna `dzien` to data UTC jako tekst): jak zdarzenia statystyczne, 365 dni. */
async function licznikLejka(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const graniczny = new Date(o.teraz - OKRESY_DNI.zdarzeniaStatystyczne * DZIEN_MS).toISOString().slice(0, 10);
  const kandydaci = await licz(env, "SELECT COUNT(*) AS n FROM lejek_dzienny WHERE dzien < ?", graniczny);
  const zmienione = o.tryb === "wykonaj" ? await zmien(env, "DELETE FROM lejek_dzienny WHERE dzien < ?", graniczny) : 0;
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

// Wiersz sprawy znika dopiero po skutecznym wyczyszczeniu treści i plików R2 (pliki_retencja_at ustawia krok
// tresc_spraw po udanym usunięciu obiektów): błąd R2 nie osieroca dokumentu klienta bez śladu w D1 (DANE-05-03).
const WARUNEK_DOKUMENTACJI = `created_at < ? AND pliki_retencja_at IS NOT NULL AND result IS NULL AND access_token IS NULL
  AND (file_keys IS NULL OR file_keys IN ('', '[]'))`;

async function dokumentacjaRozliczeniowa(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.dokumentacjaRozliczeniowa * DZIEN_MS;
  const kandydaci = await licz(env, `SELECT COUNT(*) AS n FROM cases WHERE ${WARUNEK_DOKUMENTACJI}`, prog);
  if (o.tryb === "proba" || kandydaci === 0) return { kandydaci, zmienione: 0 };
  await zmien(env, `DELETE FROM analizy_cli WHERE case_id IN (SELECT id FROM cases WHERE ${WARUNEK_DOKUMENTACJI})`, prog);
  await zmien(env, `DELETE FROM konsultacje WHERE case_id IN (SELECT id FROM cases WHERE ${WARUNEK_DOKUMENTACJI})`, prog);
  return { kandydaci, zmienione: await zmien(env, `DELETE FROM cases WHERE ${WARUNEK_DOKUMENTACJI}`, prog) };
}

/**
 * Zamówienie po sześciu latach zostaje dowodem rozliczenia bez danych kontaktowych i danych realizacji.
 * Dostępy LexArena wygasają z treścią; zakończone abonamenty są pseudonimizowane, aktywne nie.
 */
async function retencjaProduktow(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.dokumentacjaRozliczeniowa * DZIEN_MS;
  const WARUNEK_REZERWACJI_ABONAMENTU = `(
    (r.wygasa_at IS NOT NULL AND r.wygasa_at <= ?1)
    OR EXISTS (
      SELECT 1 FROM abonamenty a WHERE a.zamowienie_id = r.zamowienie_id
        AND (a.status = 'zakonczony' OR (a.status = 'rezygnacja' AND COALESCE(a.oplacony_do, 0) <= ?2))
    )
  )`;
  const zamowieniaDoScrubowania = await licz(env,
    "SELECT COUNT(*) AS n FROM zamowienia_produktow WHERE created_at < ? AND retencja_at IS NULL", prog);
  const sesjeDoUsuniecia = await licz(env,
    `SELECT COUNT(*) AS n FROM lexarena_sesje s JOIN lexarena_dostepy d ON d.id = s.dostep_id
     JOIN zamowienia_produktow z ON z.id = d.zamowienie_id WHERE z.created_at < ?`, prog);
  const wpisyLexArena = await licz(env,
    "SELECT COUNT(*) AS n FROM lexarena_lista WHERE created_at < ?", prog);
  const rezerwacjeAbonamentow = await licz(env,
    `SELECT COUNT(*) AS n FROM abonament_rezerwacje r WHERE ${WARUNEK_REZERWACJI_ABONAMENTU}`,
    o.teraz, o.teraz);
  const dostepyDoScrubowania = await licz(env,
    `SELECT COUNT(*) AS n FROM lexarena_dostepy
     WHERE zamowienie_id IN (SELECT id FROM zamowienia_produktow WHERE created_at < ?)
       AND (email NOT LIKE '%${DOMENA_USUNIETYCH}' OR user_id IS NOT NULL OR dostep_do > ?)`, prog, o.teraz);
  const abonamentyDoScrubowania = await licz(env,
    `SELECT COUNT(*) AS n FROM abonamenty
     WHERE zamowienie_id IN (SELECT id FROM zamowienia_produktow WHERE created_at < ?)
       AND (status = 'zakonczony' OR (status = 'rezygnacja' AND COALESCE(oplacony_do, 0) <= ?))
       AND (email NOT LIKE '%${DOMENA_USUNIETYCH}' OR user_id IS NOT NULL
            OR stripe_customer_id IS NOT NULL OR stripe_subscription_id IS NOT NULL)`, prog, o.teraz);
  const kluczeDoUniewaznienia = await licz(env,
    `SELECT COUNT(*) AS n FROM abonamenty_klucze k
     JOIN abonamenty a ON a.id = k.abonament_id
     JOIN zamowienia_produktow z ON z.id = a.zamowienie_id
     WHERE z.created_at < ?
       AND (a.status = 'zakonczony' OR (a.status = 'rezygnacja' AND COALESCE(a.oplacony_do, 0) <= ?))
       AND (k.uniewazniono_at IS NULL OR k.nazwa IS NOT NULL)`, prog, o.teraz);
  const kandydaci = zamowieniaDoScrubowania + sesjeDoUsuniecia + dostepyDoScrubowania
    + wpisyLexArena + abonamentyDoScrubowania + kluczeDoUniewaznienia + rezerwacjeAbonamentow;
  if (o.tryb === "proba" || kandydaci === 0) return { kandydaci, zmienione: 0 };

  // Zgody i ich wersja zostają jako dowód; skrót IP usuwamy jako zbędną daną
  // identyfikującą. Stripe payment/session/subscription IDs oraz kwoty pozostają.
  const zamowienia = await zmien(env,
    `UPDATE zamowienia_produktow
     SET email = 'usuniete-' || substr(id, 1, 8) || '${DOMENA_USUNIETYCH}',
         user_id = NULL, dane = NULL, access_token = lower(hex(randomblob(32))), stripe_customer_id = NULL,
         zgody = CASE WHEN json_valid(zgody) THEN json_remove(zgody, '$.ip_skrot') ELSE zgody END,
         retencja_at = ?, updated_at = ?
     WHERE created_at < ? AND retencja_at IS NULL`, o.teraz, o.teraz, prog);

  // Treść sesji LexArena nie jest dokumentacją rozliczeniową. Po upływie okresu
  // zamówienia usuwamy brief, transkrypt i raport, a dostęp do starego pakietu wygaszamy.
  const sesje = await zmien(env,
    `DELETE FROM lexarena_sesje WHERE dostep_id IN (
       SELECT d.id FROM lexarena_dostepy d JOIN zamowienia_produktow z ON z.id = d.zamowienie_id
       WHERE z.created_at < ?
     )`, prog);
  const wpisy = await zmien(env, "DELETE FROM lexarena_lista WHERE created_at < ?", prog);
  // Rezerwacja zawiera adres e-mail. Usuń wygasłe lease oraz wpisy abonamentów,
  // które zakończyły się lub dobiegły do końca, także gdy webhook nie zwolnił rezerwacji.
  const usunieteRezerwacjeAbonamentow = await zmien(env,
    `DELETE FROM abonament_rezerwacje AS r WHERE ${WARUNEK_REZERWACJI_ABONAMENTU}`,
    o.teraz, o.teraz);
  const dostepy = await zmien(env,
    `UPDATE lexarena_dostepy
     SET email = 'usuniete-' || substr(zamowienie_id, 1, 8) || '${DOMENA_USUNIETYCH}',
         user_id = NULL, dostep_do = MIN(dostep_do, ?)
     WHERE zamowienie_id IN (SELECT id FROM zamowienia_produktow WHERE created_at < ?)
       AND (email NOT LIKE '%${DOMENA_USUNIETYCH}' OR user_id IS NOT NULL OR dostep_do > ?)`,
    o.teraz, prog, o.teraz);

  // Dane konta abonamentowego są niezbędne do świadczenia nadal aktywnej umowy.
  // Po jej zakończeniu pozostaje wyłącznie pseudonimizowany rekord rozliczeniowy.
  const abonamenty = await zmien(env,
    `UPDATE abonamenty
     SET email = 'usuniete-' || substr(zamowienie_id, 1, 8) || '${DOMENA_USUNIETYCH}',
         user_id = NULL, stripe_customer_id = NULL, stripe_subscription_id = NULL, updated_at = ?
     WHERE zamowienie_id IN (SELECT id FROM zamowienia_produktow WHERE created_at < ?)
       AND (status = 'zakonczony' OR (status = 'rezygnacja' AND COALESCE(oplacony_do, 0) <= ?))
       AND (email NOT LIKE '%${DOMENA_USUNIETYCH}' OR user_id IS NOT NULL
            OR stripe_customer_id IS NOT NULL OR stripe_subscription_id IS NOT NULL)`,
    o.teraz, prog, o.teraz);
  const klucze = await zmien(env,
    `UPDATE abonamenty_klucze SET uniewazniono_at = COALESCE(uniewazniono_at, ?), nazwa = NULL
     WHERE abonament_id IN (SELECT a.id FROM abonamenty a
       JOIN zamowienia_produktow z ON z.id = a.zamowienie_id
       WHERE z.created_at < ? AND (a.status = 'zakonczony' OR (a.status = 'rezygnacja' AND COALESCE(a.oplacony_do, 0) <= ?)))
       AND (uniewazniono_at IS NULL OR nazwa IS NOT NULL)`,
    o.teraz, prog, o.teraz);

  return { kandydaci, zmienione: zamowienia + sesje + wpisy + usunieteRezerwacjeAbonamentow + dostepy + abonamenty + klucze };
}

async function stareRezerwacjeUploadow(env: Env, o: Required<Opcje>): Promise<WynikKroku> {
  const prog = o.teraz - OKRESY_DNI.rezerwacjaUploadu * DZIEN_MS;
  const kandydaci = await licz(env, "SELECT COUNT(*) AS n FROM case_file_upload_reservations WHERE created_at < ?", prog);
  if (o.tryb === "proba" || kandydaci === 0) return { kandydaci, zmienione: 0 };
  const stare = await env.DB.prepare(
    "SELECT id, case_id, file_key FROM case_file_upload_reservations WHERE created_at < ? ORDER BY created_at LIMIT 100",
  ).bind(prog).all<{ id: string; case_id: string; file_key: string }>();
  let zmienione = 0;
  for (const r of stare.results ?? []) {
    if (r.file_key.startsWith(`${r.case_id}/`)) await env.FILES.delete(r.file_key);
    zmienione += await zmien(env,
      "DELETE FROM case_file_upload_reservations WHERE id = ? AND created_at < ?", r.id, prog);
  }
  return { kandydaci, zmienione, pliki: zmienione };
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
    ["rezerwacje_uploadow", () => stareRezerwacjeUploadow(env, o)],
    ["rezerwacje_przestrzeni_konta", () => rezerwacjePrzestrzeni(env, o)],
    ["tresc_spraw", () => trescSpraw(env, o, raport)],
    ["przestrzen_po_planie", () => przestrzenPoPlanie(env, o)],
    ["wyniki_biegow_engine", () => wynikiBiegow(env, o)],
    ["metadane_biegow_engine", () => usunStare(env, o, "analizy_cli", "created_at", OKRESY_DNI.metadaneBieguEngine)],
    ["zdarzenia_statystyczne", () => usunStare(env, o, "funnel_events", "created_at", OKRESY_DNI.zdarzeniaStatystyczne)],
    ["licznik_lejka", () => licznikLejka(env, o)],
    ["wpisy_naduzyc", () => usunStare(env, o, "demo_uzycia", "created_at", OKRESY_DNI.wpisyNaduzyc)],
    ["zdarzenia_platnosci", () => usunStare(env, o, "stripe_zdarzenia", "created_at", OKRESY_DNI.zdarzeniaPlatnosci)],
    ["konsultacje", () => konsultacje(env, o)],
    ["konta_niepotwierdzone", () => usunStare(
      env, o, "users", "created_at", OKRESY_DNI.kontoNiepotwierdzone,
      // Konto zakładane przy zakupie produktu (abonament, LexArena, VIP) nie ma spraw, a trzyma dostęp przez user_id.
      `email_verified_at IS NULL AND NOT EXISTS (SELECT 1 FROM cases WHERE cases.user_id = users.id)
       AND NOT EXISTS (SELECT 1 FROM zamowienia_produktow z WHERE z.user_id = users.id OR lower(z.email) = lower(users.email))
       AND NOT EXISTS (SELECT 1 FROM abonamenty a WHERE a.user_id = users.id OR lower(a.email) = lower(users.email))
       AND NOT EXISTS (SELECT 1 FROM konto_pliki kp WHERE kp.user_id = users.id)
       AND NOT EXISTS (SELECT 1 FROM kredyty_ruchy kr WHERE kr.user_id = users.id)`,
    )],
    ["zapytania_ai", () => usunStare(env, o, "lex_ai_zapytania", "created_at", OKRESY_DNI.zapytaniaAi)],
    ["odsylacze_logowania", () => usunStare(env, o, "magic_links", "created_at", OKRESY_DNI.odsylaczeLogowania)],
    ["dziennik_poczty", () => usunStare(env, o, "poczta_dziennik", "created_at", OKRESY_DNI.dziennikPoczty)],
    ["porzucone_koszyki", () => usunStare(env, o, "abandonment", "first_seen_at", OKRESY_DNI.porzuconyKoszyk)],
    ["sesje_lexarena_po_dostepie", () => sesjeLexArenaPoDostepie(env, o)],
    ["produkty_po_okresie", () => retencjaProduktow(env, o)],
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

/**
 * Ślad biegu retencji w `dziennik_zdarzen`: jeden wpis `cron.retencja` (kod `dzienny_bieg`) z liczbami i osobny wpis
 * poziomu error z alertem operatora dla każdego kroku, który zgłosił błąd. Bez treści spraw i adresów.
 */
export async function zapiszBiegRetencji(env: Env, raport: RaportRetencji): Promise<void> {
  const tresc = raport.kroki.tresc_spraw;
  const poPlanie = raport.kroki.przestrzen_po_planie;
  const zBledem = Object.entries(raport.kroki).filter(([, k]) => k.blad);
  await zapiszZdarzenie(env, "cron.retencja", {
    kod: "dzienny_bieg",
    tryb: raport.tryb,
    tresc_kandydaci: tresc?.kandydaci ?? 0,
    tresc_zmienione: tresc?.zmienione ?? 0,
    tresc_zachowane: tresc?.zachowane ?? 0,
    pliki_r2: tresc?.pliki ?? 0,
    plan_konta_konta: poPlanie?.zmienione ?? 0,
    plan_konta_elementy: poPlanie?.elementy ?? 0,
    kroki_z_bledem: zBledem.length,
  }, zBledem.length ? "warn" : "info");
  for (const [nazwa, krok] of zBledem) {
    await zapiszZdarzenie(env, "blad.retencja_krok", { kod: nazwa, opis: krok.blad ?? "" }, "error");
    await alertOperatora(env, "Retencja danych: krok zakończył się błędem", {
      krok: nazwa, tryb: raport.tryb, blad: krok.blad ?? "", kandydaci: krok.kandydaci, zmienione: krok.zmienione,
    });
  }
}

/** Tryb zegara dobowego: „wykonaj”, o ile RETENCJA_TRYB nie ustawia „proba”. */
export function trybZegara(env: Env): TrybRetencji {
  return env.RETENCJA_TRYB === "proba" ? "proba" : "wykonaj";
}
