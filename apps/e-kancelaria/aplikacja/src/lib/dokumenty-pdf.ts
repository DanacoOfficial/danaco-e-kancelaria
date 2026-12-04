// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, rmdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DanePisma } from "./dane-pisma";
import type { WynikSprawy } from "./wynik-sprawy";

// PDF pisma i raportu składa generator (services/e-kancelaria/pdf-generator, 127.0.0.1:3500). Gotowy plik leży
// w pamięci na dysku, w katalogu sprawy, pod kluczem ze skrótu treści: <katalog>/<id sprawy>/<rodzaj>-<klucz>.pdf.
export type RodzajDokumentu = "pismo" | "raport";

const PROBY = 3;
const LIMIT_MS = 90_000;
const wToku = new Map<string, Promise<Dokument>>();
const ID_SPRAWY = /^[a-zA-Z0-9_-]{8,128}$/;

export interface Dokument {
  plik: Uint8Array;
  nazwa: string;
}

export class BrakPisma extends Error {}
/** Sprawę usunięto w trakcie składania dokumentu: plik nie trafia ani na dysk, ani do odbiorcy. */
export class SprawaUsunieta extends Error {}

function katalog(): string {
  return process.env.DOKUMENTY_PDF_KATALOG || "/var/lib/ekancelaria/dokumenty-pdf";
}

const katalogSprawy = (idSprawy: string) => path.join(katalog(), idSprawy);
const znacznikUsuniecia = (idSprawy: string) => path.join(katalog(), ".usuniete", idSprawy);

export function maPismo(wynik: WynikSprawy): boolean {
  const p = wynik.pismo;
  return !!p && typeof p === "object" && (typeof p.petitum === "string" || typeof p.uzasadnienie === "string");
}

/** Dane stron dla generatora: PESEL idzie tylko do pisma, raport go nie dostaje. */
export function danePismaDla(rodzaj: RodzajDokumentu, dane: DanePisma | null | undefined): DanePisma | null {
  if (!dane) return null;
  if (rodzaj === "pismo" || !dane.klient?.pesel) return dane;
  return { ...dane, klient: { ...dane.klient, pesel: undefined } };
}

export function kluczDokumentu(rodzaj: RodzajDokumentu, wynik: WynikSprawy, danePisma?: DanePisma | null): string {
  const dane = danePismaDla(rodzaj, danePisma);
  // Wersja generatora w kluczu pozwala unieważnić pliki złożone starszym szablonem.
  const wersja = process.env.GENERATOR_PDF_WERSJA ? `\n${process.env.GENERATOR_PDF_WERSJA}` : "";
  const tresc = JSON.stringify(wynik);
  return createHash("sha256")
    .update(`${rodzaj}\n${tresc}${dane ? `\n${JSON.stringify(dane)}` : ""}${wersja}`)
    .digest("hex")
    .slice(0, 20);
}

export function nazwaPlikuDokumentu(rodzaj: RodzajDokumentu, idSprawy: string): string {
  const trzon = idSprawy.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toLowerCase() || "sprawa";
  return rodzaj === "pismo" ? `pismo_${trzon}.pdf` : `raport_analizy_${trzon}.pdf`;
}

/** Czy bajty to kompletny PDF: nagłówek „%PDF-” na początku i znacznik „%%EOF” przy końcu. */
export function wygladaNaPdf(plik: Uint8Array): boolean {
  if (plik.length < 16) return false;
  const poczatek = Buffer.from(plik.subarray(0, 5)).toString("latin1");
  const koniec = Buffer.from(plik.subarray(Math.max(0, plik.length - 1024))).toString("latin1");
  return poczatek === "%PDF-" && koniec.includes("%%EOF");
}

async function zGeneratora(rodzaj: RodzajDokumentu, idSprawy: string, wynik: WynikSprawy, danePisma?: DanePisma | null): Promise<Uint8Array> {
  const adres = `${process.env.GENERATOR_PDF_URL || "http://127.0.0.1:3500"}/${rodzaj}`;
  const dane = danePismaDla(rodzaj, danePisma);
  const tresc = JSON.stringify({
    sprawa: { id: idSprawy }, wynik, ...(rodzaj === "pismo" ? { pismo: wynik.pismo } : {}), ...(dane ? { dane_pisma: dane } : {}),
  });
  let ostatni: unknown;
  for (let proba = 1; proba <= PROBY; proba++) {
    try {
      const res = await fetch(adres, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Generator-Sekret": process.env.GENERATOR_PDF_SEKRET || "" },
        body: tresc,
        cache: "no-store",
        signal: AbortSignal.timeout(LIMIT_MS),
      });
      if (res.ok) {
        const plik = new Uint8Array(await res.arrayBuffer());
        // HTML proxy albo ucięta odpowiedź z kodem 200 nie może zostać zapisana jako PDF.
        if (wygladaNaPdf(plik)) return plik;
        ostatni = new Error(`generator ${res.status}: odpowiedź nie jest kompletnym PDF (${res.headers.get("content-type") ?? "bez typu"})`);
      } else if (res.status < 500) {
        throw Object.assign(new Error(`generator ${res.status}`), { trwaly: true });
      } else {
        ostatni = new Error(`generator ${res.status}`);
      }
    } catch (err) {
      if ((err as { trwaly?: boolean }).trwaly) throw err;
      ostatni = err;
    }
    if (proba < PROBY) await new Promise((r) => setTimeout(r, 1000 * proba));
  }
  throw ostatni;
}

const usunieteWProcesie = new Map<string, number>();

/** Czy sprawę usunięto po chwili `od` (znacznik w pamięci procesu albo na dysku, po restarcie i w innym procesie). */
async function usunietoPo(idSprawy: string, od: number): Promise<boolean> {
  const wPamieci = usunieteWProcesie.get(idSprawy);
  if (wPamieci !== undefined && wPamieci >= od) return true;
  try {
    return (await stat(znacznikUsuniecia(idSprawy))).mtimeMs >= od;
  } catch {
    return false;
  }
}

async function zapiszWPamieci(idSprawy: string, sciezka: string, plik: Uint8Array, start: number): Promise<void> {
  const wycofaj = async (plikDoUsuniecia: string) => {
    await rm(plikDoUsuniecia, { force: true });
    await rmdir(path.dirname(plikDoUsuniecia)).catch(() => undefined);
    throw new SprawaUsunieta(idSprawy);
  };
  try {
    if (await usunietoPo(idSprawy, start)) throw new SprawaUsunieta(idSprawy);
    await mkdir(path.dirname(sciezka), { recursive: true });
    const tymczasowy = `${sciezka}.${process.pid}.tmp`;
    // Pismo może zawierać PESEL i adres klienta: plik tylko dla konta usługi witryny.
    await writeFile(tymczasowy, plik, { mode: 0o600 });
    if (await usunietoPo(idSprawy, start)) await wycofaj(tymczasowy);
    await rename(tymczasowy, sciezka);
    // Usunięcie mogło zajść między kontrolą a publikacją pliku.
    if (await usunietoPo(idSprawy, start)) await wycofaj(sciezka);
    await usunPoprzedniaWersje(sciezka);
  } catch (err) {
    if (err instanceof SprawaUsunieta) throw err;
    console.error("Pamięć dokumentów PDF niedostępna:", (err as Error).message);
  }
}

/** Po zmianie danych stron stary plik (z poprzednim PESEL, adresem) nie zostaje na dysku; skan tylko katalogu sprawy. */
async function usunPoprzedniaWersje(sciezka: string): Promise<void> {
  const nazwa = path.basename(sciezka);
  const przedrostek = nazwa.slice(0, nazwa.lastIndexOf("-") + 1);
  for (const plik of await readdir(path.dirname(sciezka))) {
    if (plik.startsWith(przedrostek) && plik.endsWith(".pdf") && plik !== nazwa) {
      await rm(path.join(path.dirname(sciezka), plik), { force: true });
    }
  }
}

// Pamięć PDF to pamięć podręczna: plik starszy niż 30 dni znika (przy następnym pobraniu powstaje od nowa).
export const RETENCJA_PAMIECI_MS = 30 * 24 * 60 * 60 * 1000;
const ODSTEP_SPRZATANIA_MS = 60 * 60 * 1000;
let ostatnieSprzatanie = 0;
let sprzatanie: Promise<number> | null = null;

async function usunStarszeNiz(sciezka: string, granica: number): Promise<number> {
  try {
    const s = await stat(sciezka);
    if (s.mtimeMs >= granica) return 0;
    await rm(sciezka, { force: true, recursive: s.isDirectory() });
    return 1;
  } catch {
    return 0;
  }
}

/**
 * Retencja całej pamięci: katalogi spraw, pliki z dawnego płaskiego układu i znaczniki usunięcia.
 * Jeden przebieg naraz, poza ścieżką odpowiedzi. Zwraca liczbę usuniętych wpisów.
 */
export function sprzatnijPamiec(teraz: number = Date.now()): Promise<number> {
  if (sprzatanie) return sprzatanie;
  ostatnieSprzatanie = teraz;
  const granica = teraz - RETENCJA_PAMIECI_MS;
  const kat = katalog();
  sprzatanie = (async () => {
    let usuniete = 0;
    let wpisy: string[] = [];
    try { wpisy = await readdir(kat); } catch { return 0; }
    for (const wpis of wpisy) {
      const sciezka = path.join(kat, wpis);
      if (wpis.endsWith(".pdf")) {
        usuniete += await usunStarszeNiz(sciezka, granica);
      } else if (ID_SPRAWY.test(wpis)) {
        let pliki: string[] = [];
        try { pliki = await readdir(sciezka); } catch { continue; }
        for (const plik of pliki) if (plik.endsWith(".pdf")) usuniete += await usunStarszeNiz(path.join(sciezka, plik), granica);
        try { if ((await readdir(sciezka)).length === 0) await rm(sciezka, { recursive: true, force: true }); } catch { /* katalog już usunięty */ }
      }
    }
    let znaczniki: string[] = [];
    try { znaczniki = await readdir(path.join(kat, ".usuniete")); } catch { /* brak znaczników */ }
    for (const z of znaczniki) usuniete += await usunStarszeNiz(path.join(kat, ".usuniete", z), granica);
    return usuniete;
  })().finally(() => { sprzatanie = null; });
  return sprzatanie;
}

function zaplanujSprzatanie(): void {
  if (Date.now() - ostatnieSprzatanie < ODSTEP_SPRZATANIA_MS) return;
  sprzatnijPamiec().catch((err) => console.error("Retencja pamięci PDF nieudana:", (err as Error).message));
}

/**
 * Usuwa z pamięci wszystkie PDF-y sprawy (usunięcie konta) i zostawia znacznik usunięcia, dzięki któremu
 * składanie rozpoczęte wcześniej nie zapisze ani nie wyda pliku po zakończeniu. Zwraca liczbę plików.
 */
export async function usunDokumentySprawy(idSprawy: string): Promise<number> {
  if (!ID_SPRAWY.test(idSprawy)) return 0;
  const teraz = Date.now();
  usunieteWProcesie.set(idSprawy, teraz);
  for (const klucz of wToku.keys()) if (klucz.startsWith(`${katalogSprawy(idSprawy)}${path.sep}`)) wToku.delete(klucz);
  try {
    await mkdir(path.dirname(znacznikUsuniecia(idSprawy)), { recursive: true });
    await writeFile(znacznikUsuniecia(idSprawy), String(teraz), { mode: 0o600 });
  } catch (err) {
    console.error("Znacznik usunięcia sprawy niezapisany:", (err as Error).message);
  }
  let usuniete = 0;
  try {
    for (const plik of await readdir(katalogSprawy(idSprawy))) if (plik.endsWith(".pdf")) usuniete++;
    await rm(katalogSprawy(idSprawy), { recursive: true, force: true });
  } catch { /* brak katalogu sprawy = brak plików */ }
  try {
    for (const plik of await readdir(katalog())) {
      if (plik.startsWith(`${idSprawy}-`) && plik.endsWith(".pdf")) {
        await rm(path.join(katalog(), plik), { force: true });
        usuniete++;
      }
    }
  } catch { /* brak katalogu = brak plików */ }
  return usuniete;
}

/** PDF pisma albo raportu: z pamięci, a gdy go brak — z generatora (z ponowieniami). */
export async function dokumentPdf(
  rodzaj: RodzajDokumentu, idSprawy: string, wynik: WynikSprawy, danePisma: DanePisma | null = null,
): Promise<Dokument> {
  if (rodzaj === "pismo" && !maPismo(wynik)) throw new BrakPisma("wynik nie zawiera pisma");
  if (!ID_SPRAWY.test(idSprawy)) throw new Error("nieprawidłowy identyfikator sprawy");
  const sciezka = path.join(katalogSprawy(idSprawy), `${rodzaj}-${kluczDokumentu(rodzaj, wynik, danePisma)}.pdf`);
  const nazwa = nazwaPlikuDokumentu(rodzaj, idSprawy);
  try {
    const plik = new Uint8Array(await readFile(sciezka));
    if (wygladaNaPdf(plik)) return { plik, nazwa };
    await rm(sciezka, { force: true });
  } catch { /* brak w pamięci — składamy */ }
  const biezace = wToku.get(sciezka);
  if (biezace) return biezace;
  const start = Date.now();
  const zadanie = (async () => {
    const plik = await zGeneratora(rodzaj, idSprawy, wynik, danePisma);
    await zapiszWPamieci(idSprawy, sciezka, plik, start);
    if (await usunietoPo(idSprawy, start)) throw new SprawaUsunieta(idSprawy);
    zaplanujSprzatanie();
    return { plik, nazwa };
  })().finally(() => { if (wToku.get(sciezka) === zadanie) wToku.delete(sciezka); });
  wToku.set(sciezka, zadanie);
  return zadanie;
}

export type StanDokumentu = "gotowy" | "brak" | "blad";

/** Przygotowuje oba dokumenty po zakończeniu analizy; błąd jednego nie blokuje drugiego. */
export async function przygotujDokumenty(
  idSprawy: string, wynik: WynikSprawy, danePisma: DanePisma | null = null,
): Promise<Record<RodzajDokumentu, StanDokumentu>> {
  const [raport, pismo] = await Promise.allSettled([
    dokumentPdf("raport", idSprawy, wynik, danePisma),
    maPismo(wynik) ? dokumentPdf("pismo", idSprawy, wynik, danePisma) : Promise.reject(new BrakPisma()),
  ]);
  const stan = (w: PromiseSettledResult<Dokument>): StanDokumentu =>
    w.status === "fulfilled" ? "gotowy" : w.reason instanceof BrakPisma ? "brak" : "blad";
  if (raport.status === "rejected") console.error("Raport PDF nieprzygotowany:", raport.reason);
  if (pismo.status === "rejected" && !(pismo.reason instanceof BrakPisma)) console.error("Pismo PDF nieprzygotowane:", pismo.reason);
  return { raport: stan(raport), pismo: stan(pismo) };
}

export function odpowiedzPdf(dokument: Dokument): Response {
  return new Response(Buffer.from(dokument.plik), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${dokument.nazwa}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
