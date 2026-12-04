#!/usr/bin/env node
// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Kontrola scalenia — elementy sterujace nie moga tracic nazwy dla czytnika ekranu.
 *
 * Powstala z konkretnej lekcji: trzykrotnie w ciagu jednego dnia pomiar oparty
 * na wyrazeniu regularnym dal liczbe, ktora wygladala wiarygodnie i byla falszywa.
 * Wyrazenie urywalo znacznik na pierwszym znaku `>`, a w atrybutach JSX siedza
 * funkcje strzalkowe, ktore ten znak zawieraja. Dlatego tutaj znacznik czytany
 * jest w kolejnosci znak po znaku, z liczeniem klamer i cudzyslowow.
 *
 * Kontrola liczy w `src/`:
 *   • pola (input, select, textarea) bez nazwy dla czytnika,
 *   • przyciski bez tresci i bez nazwy,
 *   • obrazy bez atrybutu alt.
 *
 * Pole ma nazwe, gdy ma `aria-label`, `aria-labelledby`, gdy jego `id` wskazuje
 * etykieta przez `htmlFor` (takze w wyrazeniu szablonowym), albo gdy stoi
 * wewnatrz `<label>`. Pulapki na roboty (`aria-hidden`) sa pomijane — celowo
 * nie maja nazwy i nie powinny jej dostac.
 *
 *   node narzedzia/kontrola-dostepnosci.mjs           sprawdza
 *   node narzedzia/kontrola-dostepnosci.mjs --zapisz  zapisuje nowy, nizszy stan
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

// fileURLToPath, nie .pathname: ścieżka ze spacją albo polskim znakiem przychodzi zakodowana (%20, %C5%82).
const KORZEN = fileURLToPath(new URL("..", import.meta.url));
const ZRODLA = join(KORZEN, "src");
const STAN = join(KORZEN, "narzedzia", "stan-dostepnosci.json");
const SZCZEGOLY = process.argv.includes("--szczegoly");

/** Koniec znacznika: pomija `>` wewnatrz klamer i cudzyslowow. */
function koniecZnacznika(t, i) {
  let cudzyslow = null;
  let klamry = 0;
  for (let g = i; g < t.length; g++) {
    const c = t[g];
    if (cudzyslow) {
      if (c === cudzyslow) cudzyslow = null;
    } else if (c === '"' || c === "'" || c === "`") {
      cudzyslow = c;
    } else if (c === "{") klamry++;
    else if (c === "}") klamry--;
    else if (c === ">" && klamry === 0) return g;
  }
  return t.length;
}

function znaczniki(t, nazwy) {
  const wynik = [];
  const wzor = new RegExp(`<(${nazwy.join("|")})\\b`, "g");
  let m;
  while ((m = wzor.exec(t)) !== null) {
    const k = koniecZnacznika(t, m.index + m[0].length);
    wynik.push({ tresc: t.slice(m.index, k + 1), poczatek: m.index, koniec: k });
  }
  return wynik;
}

const POMIJANE_TYPY = /type="(hidden|submit|button|checkbox|radio)"/;

function policz(t) {
  const etykietyLit = new Set([...t.matchAll(/htmlFor="([^"]+)"/g)].map((m) => m[1]));
  const etykietySzab = new Set([...t.matchAll(/htmlFor=\{`([^`]+)`\}/g)].map((m) => m[1]));
  const etykietyZmiennych = new Set([...t.matchAll(/htmlFor=\{([A-Za-z_$][\w$]*)\}/g)].map((m) => m[1]));
  const braki = { pola: [], przyciski: [], obrazy: [] };

  // `title` tez jest nazwa dostepna wedle specyfikacji nazw dostepnych, choc slabsza
  // od `aria-label` — liczymy ja, zeby kontrola nie zawyzala liczby brakow.
  const maNazwe = (g) =>
    g.includes("aria-label") || g.includes("aria-labelledby") || /\btitle=/.test(g);
  const ukryty = (g) => g.includes('aria-hidden="true"') || g.includes("aria-hidden={true}");
  const wLabel = (poz) => {
    const przed = t.slice(Math.max(0, poz - 400), poz);
    return przed.lastIndexOf("<label") > przed.lastIndexOf("</label>");
  };

  for (const z of znaczniki(t, ["input", "select", "textarea"])) {
    const g = z.tresc;
    if (POMIJANE_TYPY.test(g) || maNazwe(g) || ukryty(g) || wLabel(z.poczatek)) continue;
    const idLit = g.match(/\bid="([^"]+)"/);
    const idSzab = g.match(/\bid=\{`([^`]+)`\}/);
    const idZmienna = g.match(/\bid=\{([A-Za-z_$][\w$]*)\}/);
    if (idLit && etykietyLit.has(idLit[1])) continue;
    if (idSzab && etykietySzab.has(idSzab[1])) continue;
    if (idZmienna && etykietyZmiennych.has(idZmienna[1])) continue;
    braki.pola.push(g.replace(/\s+/g, " ").slice(0, 60));
  }

  for (const z of znaczniki(t, ["button"])) {
    if (maNazwe(z.tresc) || ukryty(z.tresc)) continue;
    // tresc miedzy znacznikami: jesli jest tam tekst albo {zmienna}, przycisk ma nazwe
    const domkniecie = t.indexOf("</button>", z.koniec);
    const wnetrze = domkniecie === -1 ? "" : t.slice(z.koniec + 1, domkniecie);
    const bezZnacznikow = wnetrze.replace(/<[^>]*>/g, "").trim();
    if (bezZnacznikow.length > 0) continue;
    braki.przyciski.push(z.tresc.replace(/\s+/g, " ").slice(0, 60));
  }

  for (const z of znaczniki(t, ["img"])) {
    if (/\balt=/.test(z.tresc) || ukryty(z.tresc)) continue;
    braki.obrazy.push(z.tresc.replace(/\s+/g, " ").slice(0, 60));
  }
  return braki;
}

async function pliki(katalog) {
  const wynik = [];
  for (const wpis of await readdir(katalog, { withFileTypes: true })) {
    const s = join(katalog, wpis.name);
    if (wpis.isDirectory()) wynik.push(...(await pliki(s)));
    else if (extname(wpis.name) === ".tsx") wynik.push(s);
  }
  return wynik;
}

const suma = { pola: 0, przyciski: 0, obrazy: 0 };
const szczegoly = [];
for (const s of await pliki(ZRODLA)) {
  const b = policz(readFileSync(s, "utf8"));
  for (const k of Object.keys(suma)) suma[k] += b[k].length;
  const razem = b.pola.length + b.przyciski.length + b.obrazy.length;
  if (razem > 0) szczegoly.push([s.replace(KORZEN, ""), b]);
}

const zapisz = process.argv.includes("--zapisz");
const poprzedni = existsSync(STAN) ? JSON.parse(readFileSync(STAN, "utf8")) : null;

if (zapisz || !poprzedni) {
  writeFileSync(STAN, JSON.stringify({ ...suma, zapisano: new Date().toISOString().slice(0, 10) }, null, 2) + "\n");
  console.log(`Stan zapisany: ${suma.pola} pol, ${suma.przyciski} przyciskow, ${suma.obrazy} obrazow bez nazwy.`);
  process.exit(0);
}

const gorzej = Object.keys(suma).filter((k) => suma[k] > poprzedni[k]);
if (gorzej.length > 0) {
  console.error("Kontrola zatrzymuje scalenie — ubylo nazw dla czytnika ekranu:");
  for (const k of gorzej) console.error(`  ${k}: ${poprzedni[k]} → ${suma[k]}`);
  for (const [s, b] of szczegoly) {
    for (const k of gorzej) for (const w of b[k]) console.error(`    ${s}  ${w}`);
  }
  process.exit(1);
}

const ubylo = Object.keys(suma).reduce((s, k) => s + (poprzedni[k] - suma[k]), 0);
console.log(
  ubylo > 0
    ? `Kontrola przepuszcza. Ubylo ${ubylo} — zapisz nowy stan poleceniem --zapisz.`
    : `Kontrola przepuszcza. Bez zmian: ${suma.pola} pol, ${suma.przyciski} przyciskow, ${suma.obrazy} obrazow bez nazwy.`,
);

if (SZCZEGOLY) {
  for (const [s, b] of szczegoly) {
    for (const k of ["pola", "przyciski", "obrazy"]) {
      for (const w of b[k]) console.log(`${k.padEnd(10)} ${s}  ${w}`);
    }
  }
}
