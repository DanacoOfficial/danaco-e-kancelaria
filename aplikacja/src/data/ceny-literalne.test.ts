import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { ADDONS, BASE_PLANS, PREMIUM_PLAN, ROZBUDOWA_ANALIZY } from "./plans";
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
    for (const p of [BASE_PLANS[0], BASE_PLANS[BASE_PLANS.length - 1]]) expect(opis).toContain(`${p.docLimit.pages} stron`);
    for (const d of ADDONS) expect(opis).toContain(`${d.name} (+${d.price} zł netto)`);
  });
});
