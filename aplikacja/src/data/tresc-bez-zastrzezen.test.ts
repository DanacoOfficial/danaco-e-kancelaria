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
