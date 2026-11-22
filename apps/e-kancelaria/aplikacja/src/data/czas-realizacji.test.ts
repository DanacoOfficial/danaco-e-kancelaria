// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { OPIS_CZASU_ANALIZY, CZAS_ANALIZY, MINUT_ANALIZY, MIN_ANALIZY, KONSULTACJA, FORMY_KONSULTACJI } from "./czas-realizacji";
import { faqItems } from "./faq";
import { BASE_PLANS, PREMIUM_PLAN } from "./plans";
import { OPIS_CZASU_ANALIZY as OPIS_WORKERA } from "../../../worker/src/lib/czas-realizacji";
import { templateSignupVerify } from "../../../worker/src/lib/email-templates";

// SALES-03: jeden zapis czasu na cenniku, zgłoszeniu, w FAQ, „Jak to działa”, na stronie głównej i w mailach.
const KORZEN = join(__dirname, "..", "..", "..");
const POWIERZCHNIE = [
  "aplikacja/src/app/cennik/page.tsx",
  "aplikacja/src/app/zgloszenie/page.tsx",
  "aplikacja/src/app/zgloszenie/layout.tsx",
  "aplikacja/src/app/zgloszenie/Kreator.tsx",
  "aplikacja/src/components/form/FreePreview.tsx",
  "aplikacja/src/app/jak-to-dziala/page.tsx",
  "aplikacja/src/app/jak-to-dziala/layout.tsx",
  "aplikacja/src/app/page.tsx",
  "aplikacja/src/app/layout.tsx",
  "aplikacja/src/app/manifest.ts",
  "aplikacja/src/app/konsultacja/page.tsx",
  "aplikacja/src/app/jakie-sprawy/page.tsx",
  "aplikacja/src/components/landing/HeroSection.tsx",
  "aplikacja/src/components/landing/HowItWorks.tsx",
  "aplikacja/src/components/landing/Pricing.tsx",
  "aplikacja/src/components/landing/FinalCTA.tsx",
  "aplikacja/src/components/ui/LaunchBanner.tsx",
  "aplikacja/src/data/hero-headlines.ts",
  "aplikacja/src/data/faq.ts",
  "aplikacja/src/data/plans.ts",
  "aplikacja/src/data/legal/md/faq-analiza.md",
  "aplikacja/src/data/legal/md/faq-usluga.md",
  "aplikacja/src/data/legal/md/faq-prawne.md",
  "aplikacja/src/data/legal/md/faq-b2b-diagnostyka.md",
  "aplikacja/src/data/legal/md/o-nas.md",
  "worker/src/lib/email-templates.ts",
];

// Zapisy spoza hasła „do 15 minut”: 5 i 30 minut, „~15”, „zwykle”, „kilka/kilkanaście minut”, „w ciągu godziny”, „natychmiast”, „średnio”.
const NIEPOTWIERDZONE =
  /\b(?:do |w |~ ?)(?:5|30) ?min|~ ?15 ?min|zwykle do \d|trzydziest|piętnast|kilkunastu minut|kilku minut|kilka minut|kilkanaście minut|w ciągu minut|w ciągu godziny|(?:dostaniesz|otrzymasz|wynik|odpowiedź)[^.]{0,40}natychmiast|średni czas/i;

describe("czas realizacji: jedna definicja", () => {
  it("hasło usługi to wynik do 15 minut (decyzja właściciela z 09.10.2026)", () => {
    expect(CZAS_ANALIZY.minuty).toBe(15);
    expect(OPIS_CZASU_ANALIZY).toBe("Wynik do 15 minut od zaksięgowania płatności.");
  });

  it("Worker podaje w mailach ten sam zapis co witryna", () => {
    expect(OPIS_WORKERA).toBe(OPIS_CZASU_ANALIZY);
    expect(templateSignupVerify("a@b.pl", "https://x").html).toContain(OPIS_CZASU_ANALIZY);
  });

  it("żadna powierzchnia sprzedaży nie deklaruje czasu spoza definicji", () => {
    const bledy: string[] = [];
    for (const plik of POWIERZCHNIE) {
      readFileSync(join(KORZEN, plik), "utf8").split("\n").forEach((linia, i) => {
        if (NIEPOTWIERDZONE.test(linia) && !/ważny (?:przez )?(?:<strong>)?\d+ minut/.test(linia)) bledy.push(`${plik}:${i + 1}: ${linia.trim().slice(0, 90)}`);
      });
    }
    expect(bledy).toEqual([]);
  });

  it("FAQ i pakiety używają zapisu z definicji, priorytet nie obiecuje minut", () => {
    const faq = faqItems.map((f) => f.a).join(" ");
    expect(faq).toContain(OPIS_CZASU_ANALIZY);
    expect(faq).toContain(CZAS_ANALIZY.opoznienie);
    for (const p of [...BASE_PLANS, PREMIUM_PLAN]) {
      expect(p.features.filter((f) => /\d+ ?minut/.test(f)), p.id).toEqual([]);
    }
  });

  it("poradniki i strony miast biorą liczbę minut z definicji", () => {
    expect([MINUT_ANALIZY, MIN_ANALIZY]).toEqual(["15 minut", "15 min"]);
    const porady = join(KORZEN, "aplikacja/src/app/porady");
    const pliki = [
      "aplikacja/src/app/porady/page.tsx",
      ...readdirSync(porady, { withFileTypes: true }).filter((w) => w.isDirectory()).map((w) => `aplikacja/src/app/porady/${w.name}/page.tsx`),
      "aplikacja/src/app/miasta/page.tsx",
      "aplikacja/src/app/miasta/[miasto]/page.tsx",
      "aplikacja/src/app/[topic]/[miasto]/page.tsx",
      "aplikacja/src/data/topics.ts",
    ];
    const bledy = pliki.flatMap((plik) =>
      readFileSync(join(KORZEN, plik), "utf8").split("\n").flatMap((linia, i) => (new RegExp(`\\b${CZAS_ANALIZY.minuty} ?min`).test(linia) ? [`${plik}:${i + 1}`] : [])),
    );
    expect(bledy).toEqual([]);
  });
});

// KONW-3: jedna definicja okresu pytań do eksperta (7 dni jak w Workerze) i brak obietnicy potwierdzenia w 2 godziny.
describe("konsultacja ekspercka: jedna definicja", () => {
  it("okres pytań to 7 dni, zgodnie z DOSTEP_EKSPERTA_MS w Workerze", () => {
    expect(KONSULTACJA.okresPytanDni).toBe(7);
    const worker = readFileSync(join(KORZEN, "worker/src/routes/zamowienia.ts"), "utf8");
    expect(worker).toMatch(/DOSTEP_EKSPERTA_MS = 7 \* 24 \* 60 \* 60 \* 1000/);
    expect(PREMIUM_PLAN.features.join(" ")).toContain(`przez ${KONSULTACJA.okresPytanDni} dni`);
  });

  it("formy konsultacji są takie same jak w Workerze", () => {
    const worker = readFileSync(join(KORZEN, "worker/src/routes/zamowienia.ts"), "utf8");
    const formy = /const FORMY = \[([^\]]*)\]/.exec(worker)![1].match(/"([a-z]+)"/g)!.map((f) => f.replace(/"/g, ""));
    expect(FORMY_KONSULTACJI.map((f) => f.id)).toEqual(formy);
  });

  it("cennik, strona konsultacji i plans.ts biorą okres z KONSULTACJA, bez literałów „2 godzin” i „bez limitu”", () => {
    for (const plik of ["aplikacja/src/app/cennik/page.tsx", "aplikacja/src/app/konsultacja/page.tsx", "aplikacja/src/data/plans.ts"]) {
      const tresc = readFileSync(join(KORZEN, plik), "utf8");
      expect(tresc, plik).not.toMatch(/2 godzin|bez limitu/);
      expect(tresc, plik).toMatch(/KONSULTACJA|OKRES_PYTAN_KONSULTACJI/);
      expect(tresc, plik).not.toMatch(/przez 7 dni|na 7 dni/);
    }
  });

  it("kroki konsultacji nie opisują telefonu ani wideo jako jedynej formy: formy pochodzą z FORMY_KONSULTACJI", () => {
    const strona = readFileSync(join(KORZEN, "aplikacja/src/app/konsultacja/page.tsx"), "utf8");
    expect(strona).toContain("FORMY_KONSULTACJI");
    expect(strona).not.toMatch(/\(pisemna, telefoniczna albo wideo\)/);
  });
});
