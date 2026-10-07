import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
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

export function kluczDokumentu(rodzaj: RodzajDokumentu, wynik: WynikSprawy): string {
  const tresc = JSON.stringify(rodzaj === "pismo" ? { pismo: wynik.pismo, meta: wynik._meta } : wynik);
  return createHash("sha256").update(`${rodzaj}\n${tresc}`).digest("hex").slice(0, 20);
}

export function nazwaPlikuDokumentu(rodzaj: RodzajDokumentu, idSprawy: string): string {
  const trzon = idSprawy.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toLowerCase() || "sprawa";
  return rodzaj === "pismo" ? `pismo_${trzon}.pdf` : `raport_analizy_${trzon}.pdf`;
}

async function zGeneratora(rodzaj: RodzajDokumentu, idSprawy: string, wynik: WynikSprawy): Promise<Uint8Array> {
  const adres = `${process.env.GENERATOR_PDF_URL || "http://127.0.0.1:3500"}/${rodzaj}`;
  const tresc = JSON.stringify({ sprawa: { id: idSprawy }, wynik, ...(rodzaj === "pismo" ? { pismo: wynik.pismo } : {}) });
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
    await writeFile(tymczasowy, plik);
    await rename(tymczasowy, sciezka);
  } catch (err) {
    console.error("Pamięć dokumentów PDF niedostępna:", (err as Error).message);
  }
}

/** PDF pisma albo raportu: z pamięci, a gdy go brak — z generatora (z ponowieniami). */
export async function dokumentPdf(rodzaj: RodzajDokumentu, idSprawy: string, wynik: WynikSprawy): Promise<Dokument> {
  if (rodzaj === "pismo" && !maPismo(wynik)) throw new BrakPisma("wynik nie zawiera pisma");
  const sciezka = path.join(katalog(), `${idSprawy}-${rodzaj}-${kluczDokumentu(rodzaj, wynik)}.pdf`);
  const nazwa = nazwaPlikuDokumentu(rodzaj, idSprawy);
  try {
    return { plik: new Uint8Array(await readFile(sciezka)), nazwa };
  } catch { /* brak w pamięci — składamy */ }
  const biezace = wToku.get(sciezka);
  if (biezace) return biezace;
  const zadanie = (async () => {
    const plik = await zGeneratora(rodzaj, idSprawy, wynik);
    await zapiszWPamieci(sciezka, plik);
    return { plik, nazwa };
  })().finally(() => wToku.delete(sciezka));
  wToku.set(sciezka, zadanie);
  return zadanie;
}

export type StanDokumentu = "gotowy" | "brak" | "blad";

/** Przygotowuje oba dokumenty po zakończeniu analizy; błąd jednego nie blokuje drugiego. */
export async function przygotujDokumenty(idSprawy: string, wynik: WynikSprawy): Promise<Record<RodzajDokumentu, StanDokumentu>> {
  const [raport, pismo] = await Promise.allSettled([
    dokumentPdf("raport", idSprawy, wynik),
    maPismo(wynik) ? dokumentPdf("pismo", idSprawy, wynik) : Promise.reject(new BrakPisma()),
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
