#!/usr/bin/env node
// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Odświeżenie danych stałych stron /przepisy z pełnej bazy Danaco LEX (SEO-GOOGLE-3).
//
//   node scripts/odswiez-przepisy-lex.mjs                   wszystkie akty z listy jawnej, zapis plików
//   node scripts/odswiez-przepisy-lex.mjs --sucho           ten sam przebieg bez zapisu (raport różnic)
//   node scripts/odswiez-przepisy-lex.mjs --akt kodeks-pracy [--art 52]   tylko wskazany akt albo artykuł
//   node scripts/odswiez-przepisy-lex.mjs --kandydaci --akt kodeks-pracy   wypisuje kandydatów po filtrach (do ręcznego wyboru
//                                           w scripts/przepisy-lex-wyjatki.json: „wybierz” kończy wybór na wskazanych sygnaturach)
//
// Źródło: przepisy-proxy aplikacji (PRZEPISY_PROXY_URL, domyślnie http://127.0.0.1:3200; czynności pakiet,
// orzeczenie_pelne, cytowane_przez) oraz proxy MCP lex-baza-prawa (LEX_MCP_URL, domyślnie http://127.0.0.1:8013/mcp;
// narzędzie lex_wiernosc_cytatu). Wynik: src/data/przepisy-zrodla/<akt>.ts — dane, z których ISR renderuje strony
// bez zapytań do bazy o orzecznictwo. Wybór orzeczeń: src/lib/przepisy-lex-wybor.ts (testowany).
// Ręczne wyłączenia sygnatur: scripts/przepisy-lex-wyjatki.json. Pomijanie nie zmienia dat zapisanych w plikach,
// jeśli dane artykułu są bez zmian.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { AKTY_PRZEPISOW, wpisPoSlugu } from "../src/data/przepisy.ts";
import { czyscTeze, ocenKandydatow, policzWyrazy, wybierzOrzeczenia } from "../src/lib/przepisy-lex-wybor.ts";

const APP = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PROXY = (process.env.PRZEPISY_PROXY_URL || "http://127.0.0.1:3200").replace(/\/$/, "");
const MCP = process.env.LEX_MCP_URL || "http://127.0.0.1:8013/mcp";
const DZIS = new Date().toISOString().slice(0, 10);
const MIESIACE = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
const RODZAJE = ["uchwała", "wyrok", "postanowienie", "zasada prawna", "uzasadnienie projektu", "druk sejmowy", "opinia"];

const arg = (nazwa) => { const i = process.argv.indexOf(nazwa); return i > 0 ? process.argv[i + 1] : undefined; };
const SUCHO = process.argv.includes("--sucho");
const KANDYDACI = process.argv.includes("--kandydaci");
const TYLKO_AKT = arg("--akt");
const TYLKO_ART = arg("--art");
const WYJATKI = existsSync(path.join(APP, "scripts/przepisy-lex-wyjatki.json"))
  ? JSON.parse(readFileSync(path.join(APP, "scripts/przepisy-lex-wyjatki.json"), "utf8"))
  : {};
const wyjatki = WYJATKI.wylacz ?? {};
const wskazane = WYJATKI.wybierz ?? {};
const uwagi = WYJATKI.uwagi ?? {};

async function proxy(czynnosc, ladunek, proby = 4) {
  let blad;
  for (let i = 0; i < proby; i++) {
    try {
      const res = await fetch(`${PROXY}/${czynnosc}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ladunek), signal: AbortSignal.timeout(40000),
      });
      if (!res.ok) throw new Error(`przepisy-proxy ${czynnosc}: HTTP ${res.status}`);
      const k = await res.json();
      if (!k.ok) throw new Error(`przepisy-proxy ${czynnosc}: ${k.kod ?? "brak danych"}`);
      return k.dane;
    } catch (e) { blad = e; }
  }
  throw blad;
}

let sesjaMcp = null;
async function mcp(cialo) {
  const res = await fetch(MCP, {
    method: "POST", signal: AbortSignal.timeout(60000),
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(sesjaMcp ? { "mcp-session-id": sesjaMcp } : {}) },
    body: JSON.stringify(cialo),
  });
  sesjaMcp = res.headers.get("mcp-session-id") || sesjaMcp;
  const tekst = await res.text();
  const wiersz = tekst.split("\n").filter((l) => l.startsWith("data:")).pop();
  return wiersz ? JSON.parse(wiersz.slice(5)) : null;
}

async function wiernosc(teza, sygnatura) {
  if (!sesjaMcp) {
    await mcp({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "odswiez-przepisy-lex", version: "1" } } });
    await mcp({ jsonrpc: "2.0", method: "notifications/initialized" });
  }
  const o = await mcp({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "lex_wiernosc_cytatu", arguments: { teza_pisma: teza, sygnatura } } });
  return o?.result?.structuredContent?.status ?? null;
}

const liczbaZNr = (s) => Number(String(s ?? "").replace(/\D/g, "")) || null;
const bool = (v) => v === true || v === "True" || v === "true";

function kandydat(o, linia) {
  return {
    id: Number(o.id ?? o._id), sygnatura: String(o.sygnatura ?? "").trim(), sad: o.sad ?? null, sadTyp: o.sad_typ ?? null,
    rodzaj: o.rodzaj ?? null, data: o.data_wyroku ?? null, dataPewna: bool(o.data_pewna), stanTezy: o.stan_tezy ?? null,
    tezy: Array.isArray(o.tezy) && o.tezy.length ? o.tezy : o.teza ? [o.teza] : [],
    ...(linia ? { liniaOrzeczen: Number(linia.orzeczen) || null, liniaUgruntowana: bool(linia.ugruntowana) } : {}),
  };
}

function dataZTekstu(fragment) {
  const m = new RegExp(`(\\d{1,2})\\s+(${MIESIACE.join("|")})\\s+(\\d{4})`, "i").exec(fragment);
  if (!m) return null;
  return `${m[3]}-${String(MIESIACE.indexOf(m[2].toLowerCase()) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

const normTekst = (s) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

async function potwierdz(w) {
  const k = w.kandydat;
  const d = await proxy("orzeczenie_pelne", { id: k.id, od: 0, dlugosc: 6000 });
  if (!d?.znaleziono) return { blad: "brak w bazie" };
  const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim().toUpperCase();
  if (norm(d.sygnatura) !== norm(k.sygnatura)) return { blad: `sygnatura w bazie ${d.sygnatura}` };
  // Baza bywa zdublowana (ta sama sygnatura w kilku rekordach, część bez tezy), więc cytat sprawdzamy po identyfikatorze,
  // a narzędzie lex_wiernosc_cytatu (szuka po sygnaturze) jest sprawdzeniem dodatkowym.
  const zrodlo = normTekst([...(d.tezy ?? []), d.teza].join(" "));
  if (!zrodlo.includes(normTekst(w.fragment))) return { blad: "fragment spoza tezy rekordu" };
  const status = await wiernosc(w.fragment, k.sygnatura).catch(() => null);
  const dataTekst = dataZTekstu(String(d.fragment ?? ""));
  const dataPotwierdzona = k.dataPewna || dataTekst === k.data;
  const powolania = await proxy("cytowane_przez", { id: k.id, limit: 1 });
  return {
    sad: d.sad || k.sad, rodzaj: d.rodzaj || k.rodzaj, dataPotwierdzona,
    sygnaturaWTekscie: norm(d.fragment).includes(norm(k.sygnatura)),
    wiernosc: status === "WIERNY" ? "WIERNY" : "WIERNY_PO_ID",
    powolan: powolania?.liczba_wszystkich ?? null,
  };
}

function wartosciBezDat(obiekt) {
  return JSON.stringify(obiekt, (klucz, v) => (klucz === "pobrano" || klucz === "dnia" ? undefined : v));
}

async function pobierz(akt, numer) {
  const w = wpisPoSlugu(akt.slug);
  const kanon = numer.includes("(") ? numer.replace(/\((\w+)\)/g, "^$1") : numer;
  const pakiet = await proxy("pakiet", { zagadnienie: `${w.nazwa} art. ${kanon}` });
  const p = pakiet?.przepis;
  if (!pakiet?.znaleziono || !p) throw new Error("baza nie zna przepisu");
  const splaszcz = (n) => String(n ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const dokladny = String(p.numer ?? "").toLowerCase() === kanon.toLowerCase();
  // Art. 18³ᵃ KP baza trzyma jako „18^3a”, a adres i lista jawna jako „183a”; zgodność po spłaszczeniu wystarcza tylko bez indeksu w liście.
  if (!dokladny && (kanon.includes("^") || splaszcz(p.numer) !== splaszcz(kanon))) throw new Error(`baza zwróciła inny przepis: ${p.numer}`);
  if (p.uchylony) throw new Error("przepis uchylony w bazie");

  const pula = new Map();
  for (const o of pakiet.orzecznictwo ?? []) { const k = kandydat(o); if (k.id) pula.set(k.id, k); }
  for (const l of pakiet.linie ?? []) {
    const id = liczbaZNr(l.orzeczenie_wiodace);
    if (!id) continue;
    const juz = pula.get(id);
    if (juz) { juz.liniaOrzeczen = Number(l.orzeczen) || null; juz.liniaUgruntowana = bool(l.ugruntowana); continue; }
    const o = await proxy("orzeczenie_pelne", { id, od: 0, dlugosc: 0 });
    if (o?.znaleziono) pula.set(id, kandydat(o, l));
  }
  const jednostka = await proxy("artykul", { akt: w.kluczBazy, jednostka: kanon });
  return { pakiet, p, kanon, pula, jednostka };
}

async function artykul(akt, numer, stary, zebrane, czestosc) {
  const { pakiet, p, kanon, pula, jednostka } = zebrane;
  const wylacz = [...(wyjatki[`${akt.slug}/${numer}`] ?? [])];
  if (KANDYDACI) {
    const ocena = ocenKandydatow([...pula.values()], { slugAktu: akt.slug, numerKanon: kanon, wylacz, tekstPrzepisu: String(p.tekst ?? ""), czestosc });
    console.log(`\n## ${akt.slug}/${numer} — ${p.tekst.replace(/\s+/g, " ").slice(0, 220)}`);
    for (const o of ocena.slice(0, 14)) {
      const k = o.kandydat;
      console.log(` - ${k.sygnatura} | ${k.sadTyp} ${k.data}${k.dataPewna ? "" : "(?)"} | ${o.rodzajTezy}${o.wiodace ? ` wiodące ${k.liniaOrzeczen}` : ""}${o.wzmiankaWTezie ? " WZMIANKA" : ""}\n     «${o.fragment}»`);
    }
    return { dane: stary ?? { orzecznictwo: [], prawodawca: [], historiaZmian: [] }, odrzucone: [], zmiana: false };
  }
  const wybrane = [];
  const odrzucone = [];
  for (let przebieg = 0; przebieg < 4; przebieg++) {
    const propozycja = wybierzOrzeczenia([...pula.values()], {
      slugAktu: akt.slug, numerKanon: kanon, maks: 4, wylacz, wybierz: wskazane[`${akt.slug}/${numer}`],
      tekstPrzepisu: String(p.tekst ?? ""), czestosc,
    });
    let zmiana = false;
    wybrane.length = 0;
    for (const o of propozycja) {
      // Błąd proxy (przekroczony czas, 5xx) przerywa artykuł z zachowaniem starych danych; odrzucenie kandydata
      // następuje wyłącznie z powodu rozbieżności danych (sygnatura, fragment spoza tezy).
      const potw = await potwierdz(o);
      if (potw.blad) { odrzucone.push(`${o.kandydat.sygnatura}: ${potw.blad}`); wylacz.push(o.kandydat.sygnatura); zmiana = true; continue; }
      wybrane.push({ o, potw });
    }
    if (!zmiana) break;
  }

  const orzecznictwo = wybrane.map(({ o, potw }) => {
    const k = o.kandydat;
    const rodzaj = RODZAJE.includes(String(potw.rodzaj).toLowerCase()) ? String(potw.rodzaj).toLowerCase() : "inny dokument urzędowy";
    return {
      tekst: o.fragment,
      zrodlo: {
        organ: potw.sad || k.sad || "", rodzaj, sygnatura: k.sygnatura, data: k.data,
        url: `/orzeczenia/${k.id}`, idLex: String(k.id).padStart(10, "0"),
      },
      sadTyp: k.sadTyp,
      tezaRodzaj: o.rodzajTezy,
      ...(uwagi[`${akt.slug}/${numer}`]?.[k.sygnatura] ? { uwaga: uwagi[`${akt.slug}/${numer}`][k.sygnatura] } : {}),
      dataPotwierdzona: potw.dataPotwierdzona,
      ...(o.wiodace ? { wiodace: { orzeczenWLinii: k.liniaOrzeczen, ugruntowana: Boolean(k.liniaUgruntowana) } } : {}),
      ...(potw.powolan ? { powolan: potw.powolan } : {}),
      sprawdzono: { dnia: DZIS, wiernosc: potw.wiernosc, sygnaturaWTekscie: potw.sygnaturaWTekscie },
    };
  });

  const komentarze = [];
  const widziane = new Set();
  for (const k of pakiet.komentarze ?? []) {
    const wpis = { autor: String(k.autor ?? "").trim(), publikacja: String(k.publikacja ?? "").trim(), wydawnictwo: String(k.wydawnictwo ?? "").trim(), rok: String(k.rok ?? "").trim(), stanPrawny: String(k.stan_prawny ?? "").trim() };
    const klucz = `${wpis.autor}|${wpis.publikacja}`;
    if (!wpis.autor || widziane.has(klucz)) continue;
    widziane.add(klucz);
    komentarze.push(wpis);
  }
  const linie = (pakiet.linie ?? [])
    .map((l) => ({ tytul: String(l.tytul ?? ""), orzeczen: Number(l.orzeczen) || 0, ugruntowana: bool(l.ugruntowana) }))
    .sort((a, b) => b.orzeczen - a.orzeczen).slice(0, 3);
  const od = /^[[(](\d{4}-\d{2}-\d{2})/.exec(String(p.obowiazuje ?? ""));

  const baza = {
    pobrano: DZIS,
    idDanacoLex: String(p.identyfikator_stabilny ?? "").replace(/\D/g, ""),
    tekst: String(p.tekst ?? ""),
    obowiazujeOd: od ? od[1] : null,
    publikator: p.publikator ?? null,
    brzmienHistorycznych: Number.isFinite(Number(jednostka?.brzmien_historycznych)) ? Number(jednostka.brzmien_historycznych) : null,
    liczbaOrzeczen: Number(pakiet.liczba_orzeczen) || 0,
    liczbaLinii: (pakiet.linie ?? []).length,
    komentarze,
    linie,
  };
  const nowy = { orzecznictwo, prawodawca: [], historiaZmian: [], baza };
  if (stary && wartosciBezDat(stary) === wartosciBezDat(nowy)) return { dane: stary, odrzucone, zmiana: false };
  return { dane: nowy, odrzucone, zmiana: true };
}

function zapiszAkt(slug, dane) {
  const naglowek = `// PLIK GENEROWANY przez scripts/odswiez-przepisy-lex.mjs z bazy Danaco LEX — nie edytować ręcznie.\n`
    + `// Wybór orzeczeń: src/lib/przepisy-lex-wybor.ts; wyłączenia sygnatur: scripts/przepisy-lex-wyjatki.json.\n`
    + `import type { ZrodlaKodeksu } from "./typ";\n\nexport const ZRODLA: ZrodlaKodeksu = `;
  writeFileSync(path.join(APP, `src/data/przepisy-zrodla/${slug}.ts`), `${naglowek}${JSON.stringify(dane, null, 2)};\n`);
}

async function main() {
  const wyniki = { akty: 0, artykuly: 0, zmienione: 0, bledy: [], odrzucone: [] };
  const rozmiary = [];
  const cele = [];
  for (const akt of AKTY_PRZEPISOW) for (const numer of akt.artykuly) cele.push([akt, numer]);
  // Etap 1: pobranie pakietów wszystkich artykułów (także przy --akt: słownik częstości musi być pełny).
  // Etap 2: częstość wyrazów w całym zbiorze tez (wykrywanie sklejeń i rozcięć wyrazów w źródle).
  const zebrane = new Map();
  const czestosc = new Map();
  for (const [akt, numer] of cele) {
    try {
      const z = await pobierz(akt, numer);
      zebrane.set(`${akt.slug}/${numer}`, z);
      policzWyrazy([...z.pula.values()].flatMap((k) => k.tezy.map(czyscTeze)).concat(String(z.p.tekst ?? "")), czestosc);
    } catch (e) {
      wyniki.bledy.push(`${akt.slug}/${numer}: ${e.message ?? e}`);
      console.log(`${akt.skrot} ${numer}: BŁĄD ${e.message ?? e}`);
    }
  }
  for (const akt of AKTY_PRZEPISOW) {
    if (TYLKO_AKT && akt.slug !== TYLKO_AKT) continue;
    const plik = path.join(APP, `src/data/przepisy-zrodla/${akt.slug}.ts`);
    const poprzednie = existsSync(plik) ? (await import(`${pathToFileURL(plik).href}?t=${Date.now()}`)).ZRODLA : {};
    const dane = { ...poprzednie };
    for (const numer of akt.artykuly) {
      if (TYLKO_ART && numer !== TYLKO_ART) continue;
      const z = zebrane.get(`${akt.slug}/${numer}`);
      if (!z) continue;
      wyniki.artykuly++;
      try {
        const r = await artykul(akt, numer, poprzednie[numer], z, czestosc);
        dane[numer] = r.dane;
        if (r.zmiana) wyniki.zmienione++;
        for (const o of r.odrzucone) wyniki.odrzucone.push(`${akt.slug}/${numer}: ${o}`);
        const ile = r.dane.orzecznictwo.length;
        rozmiary.push(ile);
        console.log(`${akt.skrot} ${numer.padEnd(7)} orzeczeń w bazie ${String(r.dane.baza.liczbaOrzeczen).padStart(5)}  pokazane ${ile}  ${r.zmiana ? "zmiana" : "bez zmian"}`);
        for (const c of r.dane.orzecznictwo) console.log(`      ${c.zrodlo.sygnatura} ${c.zrodlo.data} ${c.sadTyp}${c.wiodace ? " wiodące(" + c.wiodace.orzeczenWLinii + ")" : ""}${c.dataPotwierdzona ? "" : " [data niepotwierdzona]"}`);
      } catch (e) {
        wyniki.bledy.push(`${akt.slug}/${numer}: ${e.message ?? e}`);
        console.log(`${akt.skrot} ${numer}: BŁĄD ${e.message ?? e}`);
      }
    }
    const uporzadkowane = Object.fromEntries(akt.artykuly.filter((n) => dane[n]).map((n) => [n, dane[n]]));
    if (!SUCHO) zapiszAkt(akt.slug, uporzadkowane);
    wyniki.akty++;
  }
  const min = Math.min(...rozmiary);
  console.log(`\nakty ${wyniki.akty}, artykuły ${wyniki.artykuly}, zmienione ${wyniki.zmienione}, błędy ${wyniki.bledy.length}, `
    + `orzeczeń pokazanych: min ${Number.isFinite(min) ? min : 0}${SUCHO ? " (tryb sucho — bez zapisu)" : ""}`);
  for (const o of wyniki.odrzucone) console.log(`odrzucone przy potwierdzeniu: ${o}`);
  for (const b of wyniki.bledy) console.error(`BŁĄD ${b}`);
  if (wyniki.bledy.length) process.exitCode = 1;
}

await main();
