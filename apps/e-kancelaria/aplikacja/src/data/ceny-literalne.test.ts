// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { ADDONS, BASE_PLANS, PREMIUM_PLAN, ROZBUDOWA_ANALIZY, planPoId } from "./plans";
import { faqItems } from "./faq";
import { CENY_DOKUPIEN } from "../../../worker/src/lib/oferta";

// SALES-01/02: cena wpisana tekstem obok nazwy produktu musi być ceną z katalogu (plans.ts i Worker).
const SRC = join(__dirname, "..");

function pliki(katalog: string): string[] {
  return readdirSync(katalog, { withFileTypes: true }).flatMap((w) => {
    const s = join(katalog, w.name);
    if (w.isDirectory()) return pliki(s);
    return /\.(tsx?|md)$/.test(w.name) && !w.name.includes(".test.") && w.name !== "content.ts" ? [s] : [];
  });
}

function kwotyPrzyNazwie(nazwa: RegExp, okno: number): { plik: string; kwota: number; tekst: string }[] {
  const wynik: { plik: string; kwota: number; tekst: string }[] = [];
  for (const plik of pliki(SRC)) {
    const tresc = readFileSync(plik, "utf8");
    for (const m of tresc.matchAll(nazwa)) {
      const fragment = tresc.slice(m.index, m.index + okno).split(/\n\s*\n|[.!?](?:\s|$)/)[0];
      for (const k of fragment.matchAll(/\+?(\d[\d\s]{0,5})\s?zł/g)) {
        wynik.push({ plik: relative(SRC, plik), kwota: Number(k[1].replace(/\s/g, "")), tekst: k[0] });
      }
    }
  }
  return wynik;
}

describe("ceny wpisane tekstem zgodne z katalogiem", () => {
  it("Rozbudowa analizy: jedna cena w witrynie i Workerze", () => {
    expect(CENY_DOKUPIEN[ROZBUDOWA_ANALIZY.id]).toBe(ROZBUDOWA_ANALIZY.price);
    const obce = kwotyPrzyNazwie(/Rozbudow[a-ząę]*/g, 200).filter((k) => k.kwota !== ROZBUDOWA_ANALIZY.price);
    expect(obce).toEqual([]);
  });

  it("Lex Boost i Lex Boost+: kwota przy nazwie to cena dodatku", () => {
    for (const d of ADDONS) {
      const wzor = new RegExp(`${d.name.replace("+", "\\+")}(?!\\+)`, "g");
      const obce = kwotyPrzyNazwie(wzor, 40).filter((k) => k.kwota !== d.price);
      expect(obce, d.name).toEqual([]);
    }
  });

  it("FAQ opisuje pakiety, limity materiału i dodatki, bez ceny za dokument ani rabatu", () => {
    const faq = faqItems.map((f) => `${f.q} ${f.a}`).join("\n");
    expect(faq).not.toMatch(/rabat|każdy dokument do \d+ stron/i);
    const kwoty = [...faq.matchAll(/(\d[\d\s]*)\s?zł/g)].map((m) => Number(m[1].replace(/\s/g, "")));
    const katalog = new Set([...BASE_PLANS, PREMIUM_PLAN, ...ADDONS, ROZBUDOWA_ANALIZY].map((p) => p.price));
    expect(kwoty.length).toBeGreaterThan(0);
    expect(kwoty.filter((k) => !katalog.has(k))).toEqual([]);
    const opis = faqItems.find((f) => /kilka dokumentów/.test(f.q))!.a;
    expect(opis).not.toMatch(/limit materiału|\d+ stron|\d+ MB/);
    for (const d of ADDONS) expect(opis).toContain(`${d.name} (+${d.price} zł netto)`);
  });

  it("wzory pism i poradniki z rejestru: ceny produktów tylko ze stałych katalogu, z dopiskiem „cena netto” (R2)", () => {
    const plikiWzorow = [
      "components/wzory/PanelUslugi.tsx",
      "components/wzory/PismoWPoradniku.tsx",
      "app/wzory/page.tsx",
      "app/wzory/[pismo]/page.tsx",
      "components/porady/PoradnikZRejestru.tsx",
    ];
    for (const plik of plikiWzorow) {
      const tresc = readFileSync(join(SRC, plik), "utf8");
      expect(tresc, plik).not.toMatch(/\b(149|399)\s?zł/);
    }
    const panel = readFileSync(join(SRC, "components/wzory/PanelUslugi.tsx"), "utf8");
    expect(panel).toContain("{CENA_ANALIZY} zł<DopisekNetto />");
    expect(panel).toContain("{CENA_PISMA} zł<DopisekNetto />");
  });
});

// SPRZ-10: ceny pakietów w kodzie witryny pochodzą z data/plans.ts, nie z literałów.
const CENY_PAKIETOW_W_TEKSCIE = ["basic", "pro", "pakiet-sprawy"].map((id) => planPoId(id).price).join("|");
const LITERAL_CENY = new RegExp(`(od )?(${CENY_PAKIETOW_W_TEKSCIE}) zł|price: (${["basic", "pro"].map((id) => planPoId(id).price).join("|")})\\b`, "g");

// Znany dług: strony spoza zakresu naprawy ofert, które nadal mają ceny wpisane tekstem (wartości zgodne z plans.ts).
// Lista może tylko maleć: nowy plik z literałem ceny wywala test. Po zamianie na import z plans.ts usuń wpis.
const DLUG_LITERALOW = new Set([
  "app/dla-mediow/page.tsx",
  "app/jak-to-dziala/page.tsx",
  "app/jakie-sprawy/page.tsx",
  "app/legal-atlas/page.tsx",
  "app/lexarena/page.tsx",
  "app/miasta/[miasto]/page.tsx",
  "app/miasta/page.tsx",
  "app/o-nas/page.tsx",
  "app/przepisy/[akt]/[artykul]/page.tsx",
  "app/przepisy/page.tsx",
  "app/przepisy/szukaj/Wyszukiwarka.tsx",
  "app/przyklad-analizy/page.tsx",
  "app/uslugi/page.tsx",
  "data/cityProfiles.ts",
  "data/media.ts",
]);

function literalyCen(tresc: string): string[] {
  return [...tresc.matchAll(LITERAL_CENY)].map((m) => m[0]);
}

function plikiKodu(katalog: string): string[] {
  return readdirSync(katalog, { withFileTypes: true }).flatMap((w) => {
    const s = join(katalog, w.name);
    if (w.isDirectory()) return w.name === "legal" ? [] : plikiKodu(s);
    const wyjatek = w.name.includes(".test.") || w.name === "content.ts" || s === join(SRC, "data", "plans.ts");
    return /\.tsx?$/.test(w.name) && !wyjatek ? [s] : [];
  });
}

describe("literały cen pakietów w kodzie", () => {
  it("detektor wykrywa literał ceny w zapisie tekstowym i w obiekcie", () => {
    expect(literalyCen("Analiza od 149 zł netto")).toEqual(["od 149 zł"]);
    expect(literalyCen("pismo 399 zł netto")).toEqual(["399 zł"]);
    expect(literalyCen("{ id: 'x', price: 399 }")).toEqual(["price: 399"]);
    expect(literalyCen("Cena ${NAJTANSZY_PAKIET.price} zł netto")).toEqual([]);
  });

  it("w src (poza plans.ts, testami, content.ts i data/legal) nie ma literałów cen pakietów", () => {
    const trafienia = plikiKodu(SRC).flatMap((plik) => {
      const sciezka = relative(SRC, plik);
      if (DLUG_LITERALOW.has(sciezka)) return [];
      const znalezione = literalyCen(readFileSync(plik, "utf8"));
      return znalezione.length ? [`${sciezka}: ${znalezione.join(", ")}`] : [];
    });
    expect(trafienia).toEqual([]);
  });
});
