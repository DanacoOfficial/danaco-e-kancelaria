#!/usr/bin/env node
// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Kontrola scalenia — wartosci wpisane wprost nie moga przybywac.
 *
 * Ksiega marki (rozdz. 8.4, etap 3) nazywa ten krok jedynym, ktory zmienia
 * kierunek, a nie tylko stan: bez tej kontroli kazdy etap porzadkowania odzyskuje
 * mniej, niz w tym czasie przybywa nowego.
 *
 * Kontrola liczy w `src/`:
 *   • literaly barwy (#hex, rgb, rgba) poza plikiem definicji tokenow,
 *   • wartosci `z-index` wpisane wprost.
 *
 * Nie kaze niczego naprawiac od reki — pilnuje, zeby liczba nie rosla ponad
 * stan zapisany w `narzedzia/stan-tokenow.json`. Porzadkowanie idzie etapami,
 * przy okazji dotykania plikow (etap 7 planu migracji).
 *
 *   node narzedzia/kontrola-tokenow.mjs           sprawdza
 *   node narzedzia/kontrola-tokenow.mjs --zapisz  zapisuje nowy, nizszy stan
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

// fileURLToPath, nie .pathname: ścieżka ze spacją albo polskim znakiem przychodzi zakodowana (%20, %C5%82).
const KORZEN = fileURLToPath(new URL("..", import.meta.url));
const ZRODLA = join(KORZEN, "src");
const STAN = join(KORZEN, "narzedzia", "stan-tokenow.json");

// Plik definicji tokenow ma prawo trzymac literaly — po to istnieje.
const WYJATKI = ["src/app/globals.css"];

const BARWA = /#[0-9a-fA-F]{3,8}\b|\brgba?\([^)]*\)/g;
const WARSTWA = /z-index:\s*\d+/g;

async function pliki(kat) {
  const wynik = [];
  for (const w of await readdir(kat, { withFileTypes: true })) {
    const p = join(kat, w.name);
    if (w.isDirectory()) wynik.push(...(await pliki(p)));
    else if ([".css", ".tsx", ".ts"].includes(extname(w.name))) wynik.push(p);
  }
  return wynik;
}

const lista = await pliki(ZRODLA);
let barwy = 0;
let warstwy = 0;
const szczegoly = [];

for (const p of lista) {
  const wzgledna = p.slice(KORZEN.length).replace(/^\/+/, "");
  if (WYJATKI.includes(wzgledna)) continue;
  const tresc = readFileSync(p, "utf8");
  const b = (tresc.match(BARWA) || []).length;
  const w = (tresc.match(WARSTWA) || []).length;
  if (b || w) szczegoly.push({ plik: wzgledna, barwy: b, warstwy: w });
  barwy += b;
  warstwy += w;
}

const teraz = { barwy, warstwy };
const zapisz = process.argv.includes("--zapisz");

if (zapisz || !existsSync(STAN)) {
  writeFileSync(STAN, JSON.stringify({ ...teraz, zapisano: new Date().toISOString().slice(0, 10) }, null, 2) + "\n");
  console.log(`Stan zapisany: ${barwy} literałów barwy, ${warstwy} wartości warstw.`);
  process.exit(0);
}

const punkt = JSON.parse(readFileSync(STAN, "utf8"));
const rosnie = [];
if (barwy > punkt.barwy) rosnie.push(`literały barwy: ${punkt.barwy} → ${barwy}`);
if (warstwy > punkt.warstwy) rosnie.push(`wartości warstw: ${punkt.warstwy} → ${warstwy}`);

if (rosnie.length) {
  console.error("KONTROLA ZATRZYMUJE — wartości wpisanych wprost przybyło:");
  for (const r of rosnie) console.error(`  ${r}`);
  console.error("\nUżyj tokenów z src/app/globals.css. Jeśli przybycie jest uzasadnione,");
  console.error("zapisz nowy stan: node narzedzia/kontrola-tokenow.mjs --zapisz");
  const naj = szczegoly.sort((a, b) => b.barwy + b.warstwy - (a.barwy + a.warstwy)).slice(0, 8);
  console.error("\nNajwięcej w plikach:");
  for (const s of naj) console.error(`  ${s.barwy + s.warstwy}  ${s.plik}`);
  process.exit(1);
}

const spadek = punkt.barwy - barwy + (punkt.warstwy - warstwy);
console.log(
  spadek > 0
    ? `Kontrola przepuszcza. Ubyło ${spadek} — zapisz nowy stan poleceniem --zapisz.`
    : `Kontrola przepuszcza. Bez zmian: ${barwy} literałów barwy, ${warstwy} wartości warstw.`,
);
