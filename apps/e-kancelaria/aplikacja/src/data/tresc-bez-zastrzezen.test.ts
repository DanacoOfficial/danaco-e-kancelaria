// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Decyzje właściciela R51 i R53 (12.10.2026): w treściach dla klienta nie ma odniesień do AI ani
// zastrzeżeń typu „nie jest kancelarią” / „nie stanowi porady prawnej”. Jedyny dopuszczony
// dopisek stoi na dole stron poradników i wzorów (komponent ZastrzezeniePrawne).

const korzen = path.join(__dirname, "..");
const czytaj = (...czesci: string[]) => readFileSync(path.join(korzen, ...czesci), "utf8").replace(/ /g, " ");

const DOKUMENTY = readdirSync(path.join(korzen, "data", "legal", "md"))
  .filter((nazwa) => nazwa.endsWith(".md"))
  .map((nazwa) => [nazwa, czytaj("data", "legal", "md", nazwa)] as const);

const TRESCI_DLA_KLIENTA = [
  ["app", "pomoc", "page.tsx"],
  ["app", "pomoc", "[temat]", "page.tsx"],
  ["app", "wzory", "[pismo]", "page.tsx"],
  ["app", "przepisy", "szukaj", "Zastrzezenie.tsx"],
  ["app", "legal-atlas", "page.tsx"],
  ["app", "dla-firm", "page.tsx"],
  ["app", "dla-kancelarii", "page.tsx"],
  ["components", "form", "LexArenaWaitlistForm.tsx"],
  ["data", "precedensy.ts"],
  ["lib", "przepisy-tresc.ts"],
  ["data", "faq.ts"],
  ["data", "landing-pomoc.ts"],
  ["data", "plany-konta.ts"],
  ["data", "pakiety-b2b.ts"],
  ["data", "security-features.ts"],
  ["app", "zgloszenie", "page.tsx"],
  ["app", "zgloszenie", "Kreator.tsx"],
  ["app", "cennik", "page.tsx"],
  ["app", "o-nas", "page.tsx"],
  ["app", "jak-to-dziala", "page.tsx"],
  ["app", "lexarena", "page.tsx"],
  ["app", "wkrotce", "page.tsx"],
  ["components", "ui", "ChatWidget.tsx"],
  ["components", "landing", "SecuritySection.tsx"],
] as const;

const ZAKAZANE = [
  /sztucznej inteligencji/i,
  /\bAI\b/,
  /nie (jest|jesteśmy|stanowi)[^.]{0,40}(kancelari|porad[ay]? prawn)/i,
  /nie zastępuje[^.]{0,30}(adwokata|radcy|pełnomocnika|porady)/i,
  /modelu językowego|model językowy/i,
  // Zastrzeżenia, które zdjęto 12.10.2026 (§ 13.1 pkt 3): poza dopiskiem poradników i wzorów ich nie ma.
  /nie przewidujemy wyniku sprawy/i,
  /mają? charakter ogólny/i,
  /nie ocenia szans i nie liczy terminów/i,
  /to robi dopiero płatna analiza/i,
  /nie zastępuje lektury/i,
  /materiał pomocniczy/i,
  /nie jest weryfikowana przez prawnika/i,
  /ma charakter technologiczny i organizacyjny/i,
];

// Wzmianki o dostawcy przetwarzania i o modelach nie trafiają do treści marketingowych ani do FAQ.
// Wyjątek: dokumenty prawne, w których RODO wymaga wskazania odbiorcy danych i przekazania poza EOG (decyzja prawnika).
const DOKUMENTY_PRAWNE_Z_ODBIORCA = new Set(["prywatnosc.md", "rodo.md", "serwery.md"]);
const ZAKAZANE_W_TRESCIACH_MARKETINGOWYCH = [
  /Anthropic/i,
  /nie trenujemy własnych modeli/i,
  /ChatGPT|Copilot|chatbot/i,
];

describe("treści dla klienta bez zastrzeżeń kancelaryjnych i odniesień do AI (R51)", () => {
  it.each(DOKUMENTY)("dokument %s", (nazwa, tekst) => {
    for (const wzor of ZAKAZANE) expect(tekst, `${nazwa}: ${wzor}`).not.toMatch(wzor);
  });

  it.each(TRESCI_DLA_KLIENTA.map((czesci) => [czesci.join("/"), czesci] as const))("plik %s", (_nazwa, czesci) => {
    const tekst = czytaj(...czesci);
    for (const wzor of ZAKAZANE) expect(tekst, `${czesci.join("/")}: ${wzor}`).not.toMatch(wzor);
  });
});

describe("treści marketingowe i FAQ bez nazwy dostawcy przetwarzania ani wzmianek o modelach", () => {
  it.each(DOKUMENTY.filter(([nazwa]) => !DOKUMENTY_PRAWNE_Z_ODBIORCA.has(nazwa)))("dokument %s", (nazwa, tekst) => {
    for (const wzor of ZAKAZANE_W_TRESCIACH_MARKETINGOWYCH) expect(tekst, `${nazwa}: ${wzor}`).not.toMatch(wzor);
  });

  it.each(TRESCI_DLA_KLIENTA.map((czesci) => [czesci.join("/"), czesci] as const))("plik %s", (_nazwa, czesci) => {
    const tekst = czytaj(...czesci);
    for (const wzor of ZAKAZANE_W_TRESCIACH_MARKETINGOWYCH) expect(tekst, `${czesci.join("/")}: ${wzor}`).not.toMatch(wzor);
  });
});

describe("jedyne zastrzeżenie w serwisie (R53)", () => {
  it("komponent ZastrzezeniePrawne ma dokładnie ustalone brzmienie", () => {
    const tekst = czytaj("components", "ZastrzezeniePrawne.tsx");
    expect(tekst).toContain("Artykuł ma charakter informacyjny i nie stanowi indywidualnej porady prawnej.");
    expect(tekst).not.toMatch(/kancelari|skonsultuj|prowadzon/i);
  });

  it("komponent jest wpięty na stronach wzorów i w poradnikach, a nie na stronie głównej ani w cenniku", () => {
    expect(czytaj("app", "wzory", "[pismo]", "page.tsx")).toContain("<ZastrzezeniePrawne />");
    expect(czytaj("app", "wzory", "page.tsx")).toContain("<ZastrzezeniePrawne />");
    expect(czytaj("components", "porady", "PoradnikZRejestru.tsx")).toContain("<ZastrzezeniePrawne />");
    expect(czytaj("app", "page.tsx")).not.toContain("ZastrzezeniePrawne");
    expect(czytaj("app", "cennik", "page.tsx")).not.toContain("ZastrzezeniePrawne");
  });
});
