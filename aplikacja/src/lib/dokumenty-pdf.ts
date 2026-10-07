import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DanePisma } from "./dane-pisma";
import type { WynikSprawy } from "./wynik-sprawy";

// PDF pisma i raportu składa generator (infrastruktura/generator-pdf, 127.0.0.1:3500)
// w zatwierdzonym układzie. Gotowy plik trafia do pamięci podręcznej na dysku, kluczowanej
// skrótem treści — zmiana wyniku daje nowy plik, a ponowne pobranie nie liczy go od nowa.
export type RodzajDokumentu = "pismo" | "raport";

const PROBY = 3;
const LIMIT_MS = 90_000;
const wToku = new Map<string, Promise<Dokument>>();

export interface Dokument {
  plik: Uint8Array;
  nazwa: string;
}

export class BrakPisma extends Error {}

function katalog(): string {
  return process.env.DOKUMENTY_PDF_KATALOG || "/var/lib/ekancelaria/dokumenty-pdf";
}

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
  // Pismo też czyta z wyniku nagłówek sprawy (sąd, termin, strony), więc klucz obejmuje cały wynik oraz dane stron:
  // zmiana któregokolwiek daje nowy plik, a dane bez zmian — ten sam klucz.
  const tresc = JSON.stringify(wynik);
  return createHash("sha256").update(`${rodzaj}\n${tresc}${dane ? `\n${JSON.stringify(dane)}` : ""}`).digest("hex").slice(0, 20);
}

export function nazwaPlikuDokumentu(rodzaj: RodzajDokumentu, idSprawy: string): string {
  const trzon = idSprawy.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toLowerCase() || "sprawa";
  return rodzaj === "pismo" ? `pismo_${trzon}.pdf` : `raport_analizy_${trzon}.pdf`;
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
      if (res.ok) return new Uint8Array(await res.arrayBuffer());
      if (res.status < 500) throw Object.assign(new Error(`generator ${res.status}`), { trwaly: true });
      ostatni = new Error(`generator ${res.status}`);
    } catch (err) {
      if ((err as { trwaly?: boolean }).trwaly) throw err;
      ostatni = err;
    }
    if (proba < PROBY) await new Promise((r) => setTimeout(r, 1000 * proba));
  }
  throw ostatni;
}

async function zapiszWPamieci(sciezka: string, plik: Uint8Array): Promise<void> {
  try {
    await mkdir(path.dirname(sciezka), { recursive: true });
    const tymczasowy = `${sciezka}.${process.pid}.tmp`;
    // Pismo może zawierać PESEL i adres klienta: plik tylko dla konta usługi witryny.
    await writeFile(tymczasowy, plik, { mode: 0o600 });
    await rename(tymczasowy, sciezka);
    await usunPoprzedniaWersje(sciezka);
    await usunPrzeterminowane(path.dirname(sciezka));
  } catch (err) {
    console.error("Pamięć dokumentów PDF niedostępna:", (err as Error).message);
  }
}

/** Po zmianie danych stron stary plik (z poprzednim PESEL, adresem) nie zostaje na dysku. */
async function usunPoprzedniaWersje(sciezka: string): Promise<void> {
  const nazwa = path.basename(sciezka);
  const przedrostek = nazwa.slice(0, nazwa.lastIndexOf("-") + 1);
  for (const plik of await readdir(path.dirname(sciezka))) {
    if (plik.startsWith(przedrostek) && plik.endsWith(".pdf") && plik !== nazwa) {
      await rm(path.join(path.dirname(sciezka), plik), { force: true });
    }
  }
}

// Pamięć PDF to pamięć podręczna: plik starszy niż 30 dni znika (przy następnym pobraniu powstaje od nowa),
// więc dane stron nie leżą na dysku dłużej, nawet gdy prośba o usunięcie po usunięciu konta nie dotarła.
export const RETENCJA_PAMIECI_MS = 30 * 24 * 60 * 60 * 1000;

async function usunPrzeterminowane(katalogPamieci: string): Promise<void> {
  const granica = Date.now() - RETENCJA_PAMIECI_MS;
  for (const plik of await readdir(katalogPamieci)) {
    if (!plik.endsWith(".pdf")) continue;
    const sciezka = path.join(katalogPamieci, plik);
    if ((await stat(sciezka)).mtimeMs < granica) await rm(sciezka, { force: true });
  }
}

/** Usuwa z pamięci wszystkie PDF-y sprawy (usunięcie konta). Zwraca liczbę usuniętych plików. */
export async function usunDokumentySprawy(idSprawy: string): Promise<number> {
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(idSprawy)) return 0;
  let usuniete = 0;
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
  const sciezka = path.join(katalog(), `${idSprawy}-${rodzaj}-${kluczDokumentu(rodzaj, wynik, danePisma)}.pdf`);
  const nazwa = nazwaPlikuDokumentu(rodzaj, idSprawy);
  try {
    return { plik: new Uint8Array(await readFile(sciezka)), nazwa };
  } catch { /* brak w pamięci — składamy */ }
  const biezace = wToku.get(sciezka);
  if (biezace) return biezace;
  const zadanie = (async () => {
    const plik = await zGeneratora(rodzaj, idSprawy, wynik, danePisma);
    await zapiszWPamieci(sciezka, plik);
    return { plik, nazwa };
  })().finally(() => wToku.delete(sciezka));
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
