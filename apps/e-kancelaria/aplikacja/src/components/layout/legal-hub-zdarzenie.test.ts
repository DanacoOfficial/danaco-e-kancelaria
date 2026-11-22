// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { legalPanels } from "@/data/legal-hub-panels";
import { legalContent } from "@/data/legal/content";
import { ZDARZENIE_LEGAL_HUB, otworzDokumentPrawny, panelZeZdarzenia } from "./legal-hub-zdarzenie";

const SRC = path.resolve(process.cwd(), "src");
const zrodlo = (plik: string) => readFileSync(path.join(SRC, plik), "utf8");

function plikiTsx(katalog: string): string[] {
  return readdirSync(katalog).flatMap((nazwa) => {
    const pelna = path.join(katalog, nazwa);
    if (statSync(pelna).isDirectory()) return nazwa === "api" ? [] : plikiTsx(pelna);
    return /\.tsx?$/.test(nazwa) && !/\.test\.tsx?$/.test(nazwa) ? [pelna] : [];
  });
}

describe("panelZeZdarzenia", () => {
  it("przyjmuje { panel } i tekstowy detail", () => {
    expect(panelZeZdarzenia({ panel: "regulamin" })).toBe("regulamin");
    expect(panelZeZdarzenia("owu")).toBe("owu");
  });

  it("odrzuca panel spoza Legal Hub, np. dawny identyfikator z banera cookies", () => {
    expect(panelZeZdarzenia({ panel: "polityka-prywatnosci" })).toBeNull();
    expect(panelZeZdarzenia({ panel: "faq-b2b-usluga" })).toBeNull();
    expect(panelZeZdarzenia(null)).toBeNull();
  });
});

describe("otworzDokumentPrawny", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("wysyła zdarzenie z detail { panel }, które odbiorca rozpoznaje", () => {
    const wyslane: Event[] = [];
    vi.stubGlobal("window", { dispatchEvent: (e: Event) => wyslane.push(e) });
    otworzDokumentPrawny("rodo");
    expect(wyslane).toHaveLength(1);
    expect(wyslane[0].type).toBe(ZDARZENIE_LEGAL_HUB);
    expect(panelZeZdarzenia((wyslane[0] as CustomEvent).detail)).toBe("rodo");
  });
});

describe("kontrakt Legal Hub w całej witrynie", () => {
  const pliki = plikiTsx(SRC);

  it("nazwy zdarzenia nie wpisuje się ręcznie poza modułem kontraktu", () => {
    const zNazwa = pliki.filter((p) => readFileSync(p, "utf8").includes('"legal-hub:open"'));
    expect(zNazwa.map((p) => path.relative(SRC, p))).toEqual(["components/layout/legal-hub-zdarzenie.ts"]);
  });

  it("każdy panel wskazany w kodzie istnieje w Legal Hub i ma treść", () => {
    const wskazane = new Set<string>();
    for (const p of pliki) {
      for (const m of readFileSync(p, "utf8").matchAll(/otworzDokumentPrawny\("([^"]+)"\)/g)) wskazane.add(m[1]);
    }
    // Listy paneli nadawców przekazujących identyfikator zmienną.
    for (const plik of ["components/layout/Footer.tsx", "components/layout/Navbar.tsx", "components/landing/FAQSection.tsx"]) {
      for (const m of zrodlo(plik).matchAll(/\bpanel: "([^"]+)"/g)) wskazane.add(m[1]);
    }
    for (const m of zrodlo("components/form/CheckoutDetails.tsx").matchAll(/\bslug: "([^"]+)"/g)) wskazane.add(m[1]);
    wskazane.delete("ustawienia-cookies");
    expect(wskazane.size).toBeGreaterThan(20);
    const brakujace = [...wskazane].filter((id) => !legalPanels.some((p) => p.id === id) || !legalContent[id]);
    expect(brakujace).toEqual([]);
  });

  it("odbiorca jest zamontowany globalnie (ClientProviders), nie tylko na stronie głównej", () => {
    expect(zrodlo("components/layout/ClientProviders.tsx")).toContain("<HomeLegalHubController />");
    expect(zrodlo("app/layout.tsx")).toContain("<ClientProviders>");
    expect(zrodlo("app/page.tsx")).not.toContain("HomeLegalHubController");
  });

  it("baner cookies, zgody formularza, stopka, nawigacja i FAQ korzystają z otworzDokumentPrawny", () => {
    for (const plik of [
      "components/ui/CookieConsent.tsx",
      "components/form/CheckoutDetails.tsx",
      "components/layout/Footer.tsx",
      "components/layout/Navbar.tsx",
      "components/landing/FAQSection.tsx",
    ]) {
      expect(zrodlo(plik), plik).toContain("otworzDokumentPrawny(");
    }
    expect(zrodlo("components/ui/CookieConsent.tsx")).toContain('otworzDokumentPrawny("prywatnosc")');
  });
});
