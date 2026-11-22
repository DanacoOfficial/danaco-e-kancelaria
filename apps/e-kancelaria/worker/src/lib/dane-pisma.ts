// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";

/**
 * Dane stron do komparycji pisma procesowego podane przez klienta (od 07.10.2026).
 *
 * Wszystko jest opcjonalne. Walidacja jest jedna dla kreatora i dla strony wyniku;
 * zapis w cases.dane_pisma (JSON). Trzy widoki tych samych danych:
 *  - pełny (klient po tokenie sprawy i generator PDF, który sam składa adres) — z PESEL,
 *  - dla engine — bez PESEL, adres w jednej linii (PESEL nie trafia do modelu),
 *  - brak danych = null.
 */

export interface DanePisma {
  klient?: { imie_nazwisko?: string; adres?: string; kod_pocztowy?: string; miejscowosc?: string; pesel?: string };
  strona_przeciwna?: { nazwa?: string; adres?: string };
  sygnatura?: string;
}

export interface DaneDlaEngine {
  klient?: { imie_nazwisko?: string; adres?: string };
  strona_przeciwna?: { nazwa?: string; adres?: string };
  sygnatura?: string;
}

export type WynikWalidacji =
  | { ok: true; dane: DanePisma | null }
  | { ok: false; pole: string; blad: string };

const ZAKAZANE = /[<>{}[\]\\`]/;
const SYGNATURA = /^(?=.*\d)[\p{L}\p{N} ./()-]{3,60}$/u;
const MIEJSCOWOSC = /^[\p{L}][\p{L}\p{N} .'’-]{1,79}$/u;
const WAGI_PESEL = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3];

class BladPola extends Error {
  constructor(readonly pole: string, komunikat: string) {
    super(komunikat);
  }
}

export function peselPoprawny(pesel: string): boolean {
  if (!/^\d{11}$/.test(pesel)) return false;
  const suma = WAGI_PESEL.reduce((s, w, i) => s + w * Number(pesel[i]), 0);
  return (10 - (suma % 10)) % 10 === Number(pesel[10]);
}

/** Jedna linia tekstu: bez znaków sterujących, pojedyncze spacje, limit długości. Pusty zostaje pusty. */
function linia(wartosc: unknown, pole: string, opis: string, maks: number, min = 1): string | undefined {
  if (wartosc === undefined || wartosc === null) return undefined;
  if (typeof wartosc !== "string") throw new BladPola(pole, `${opis}: oczekiwano tekstu.`);
  const t = wartosc.normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u00a0\u2028\u2029\u202f]/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return undefined;
  if (t.length > maks) throw new BladPola(pole, `${opis}: najwyżej ${maks} znaków.`);
  if (t.length < min) throw new BladPola(pole, `${opis}: za krótkie.`);
  if (ZAKAZANE.test(t)) throw new BladPola(pole, `${opis}: niedozwolone znaki (< > { } [ ] \\ \`).`);
  return t;
}

function obiekt(wartosc: unknown, pole: string): Record<string, unknown> | null {
  if (wartosc === undefined || wartosc === null) return null;
  if (typeof wartosc !== "object" || Array.isArray(wartosc)) throw new BladPola(pole, "Nieprawidłowy format danych do pisma.");
  return wartosc as Record<string, unknown>;
}

function bezPustych<T extends object>(o: T): T | undefined {
  const wynik = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ""));
  return Object.keys(wynik).length ? (wynik as T) : undefined;
}

/** Waliduje i normalizuje dane z kreatora albo ze strony wyniku. `dane: null` = nic nie podano. */
export function walidujDanePisma(wejscie: unknown): WynikWalidacji {
  try {
    const korzen = obiekt(wejscie, "danePisma");
    if (!korzen) return { ok: true, dane: null };

    const k = obiekt(korzen.klient, "klient");
    let klient: DanePisma["klient"];
    if (k) {
      const pesel = linia(k.pesel, "pesel", "PESEL", 20)?.replace(/[\s-]/g, "");
      if (pesel && !peselPoprawny(pesel)) throw new BladPola("pesel", "Nieprawidłowy numer PESEL.");
      let kod = linia(k.kod_pocztowy, "kod_pocztowy", "Kod pocztowy", 10);
      if (kod) {
        if (/^\d{5}$/.test(kod)) kod = `${kod.slice(0, 2)}-${kod.slice(2)}`;
        if (!/^\d{2}-\d{3}$/.test(kod)) throw new BladPola("kod_pocztowy", "Kod pocztowy w formacie 00-000.");
      }
      const miejscowosc = linia(k.miejscowosc, "miejscowosc", "Miejscowość", 80, 2);
      if (miejscowosc && !MIEJSCOWOSC.test(miejscowosc)) throw new BladPola("miejscowosc", "Nieprawidłowa nazwa miejscowości.");
      klient = bezPustych({
        imie_nazwisko: linia(k.imie_nazwisko, "imie_nazwisko", "Imię i nazwisko", 120, 2),
        adres: linia(k.adres, "adres", "Adres (ulica i numer)", 120, 3),
        kod_pocztowy: kod,
        miejscowosc,
        pesel,
      });
    }

    const p = obiekt(korzen.strona_przeciwna, "strona_przeciwna");
    const przeciwna = p ? bezPustych({
      nazwa: linia(p.nazwa, "przeciwna_nazwa", "Nazwa strony przeciwnej", 200, 2),
      adres: linia(p.adres, "przeciwna_adres", "Adres strony przeciwnej", 200, 3),
    }) : undefined;

    const sygnatura = linia(korzen.sygnatura, "sygnatura", "Sygnatura akt", 60, 3);
    if (sygnatura && !SYGNATURA.test(sygnatura)) {
      throw new BladPola("sygnatura", "Sygnatura akt, np. VI Nc-e 1234567/26 (litery, cyfry, spacje, / . - ( )).");
    }

    const dane = bezPustych({ klient, strona_przeciwna: przeciwna, sygnatura }) as DanePisma | undefined;
    return { ok: true, dane: dane ?? null };
  } catch (blad) {
    if (blad instanceof BladPola) return { ok: false, pole: blad.pole, blad: blad.message };
    throw blad;
  }
}

/** Dane z kolumny D1. Uszkodzony zapis traktujemy jak brak danych. */
export function odczytajDanePisma(kolumna: unknown): DanePisma | null {
  if (typeof kolumna !== "string" || !kolumna) return null;
  try {
    const w = walidujDanePisma(JSON.parse(kolumna));
    return w.ok ? w.dane : null;
  } catch {
    return null;
  }
}

export function adresPelny(klient: NonNullable<DanePisma["klient"]> | undefined): string {
  if (!klient) return "";
  const miasto = [klient.kod_pocztowy, klient.miejscowosc].filter(Boolean).join(" ");
  return [klient.adres, miasto].filter(Boolean).join(", ");
}

/** Widok dla engine: bez PESEL, adres w jednej linii. */
export function dlaEngine(dane: DanePisma | null): DaneDlaEngine | undefined {
  if (!dane) return undefined;
  const klient = bezPustych({ imie_nazwisko: dane.klient?.imie_nazwisko, adres: adresPelny(dane.klient) });
  const wynik = bezPustych({ klient, strona_przeciwna: dane.strona_przeciwna, sygnatura: dane.sygnatura });
  return wynik as DaneDlaEngine | undefined;
}

/** Dane do pisma sprawy; sprawa dokupiona (rozbudowa, dodatek) dziedziczy je po sprawie macierzystej. */
export async function danePismaSprawy(
  env: Env,
  wiersz: { dane_pisma?: unknown; parent_case_id?: unknown },
): Promise<DanePisma | null> {
  const wlasne = odczytajDanePisma(wiersz.dane_pisma);
  if (wlasne || typeof wiersz.parent_case_id !== "string" || !wiersz.parent_case_id) return wlasne;
  const rodzic = await env.DB.prepare("SELECT dane_pisma FROM cases WHERE id = ?")
    .bind(wiersz.parent_case_id).first<{ dane_pisma: string | null }>();
  return odczytajDanePisma(rodzic?.dane_pisma);
}
