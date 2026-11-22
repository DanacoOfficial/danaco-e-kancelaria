// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { getResponse } from "./ChatWidget";

// Odpowiedzi z listy nie zastępują już odpowiedzi modelu; reguła cennika nie może
// jednak reagować na „ile” jako podciąg ani na pytania o terminy (UX-WYDAJNOSC-2).
describe("getResponse — reguła cennika", () => {
  it("pytanie o termin na sprzeciw nie dostaje cennika", () => {
    const { text } = getResponse("Ile mam dni na sprzeciw od nakazu zapłaty?");
    expect(text).not.toContain("Pakiety od 149 zł");
  });

  it("słowo zawierające „ile” nie uruchamia cennika", () => {
    expect(getResponse("Czy mogę wnieść pozew w Bielsku?").text).not.toContain("Pakiety od 149 zł");
  });

  it("pytanie o koszt nadal dostaje ceny", () => {
    expect(getResponse("Ile kosztuje analiza?").text).toContain("149 zł");
    expect(getResponse("Ile trzeba zapłacić za pakiet?").text).toContain("149 zł");
  });
});

// Przegląd 10.10.2026: sugerowane pytania trafiały w ogólne reguły „czas”, „termin” i „bezpiecz”.
describe("getResponse — sugerowane pytania dostają właściwą odpowiedź", () => {
  it("„Ile mam czasu na sprzeciw?” dostaje terminy, nie czas analizy", () => {
    const { text } = getResponse("Ile mam czasu na sprzeciw?");
    expect(text).toContain("Sprzeciw od nakazu zapłaty");
    expect(text).not.toContain("Wynik analizy otrzymasz");
  });

  it("„Co jeśli termin minął?” dostaje środki po upływie terminu", () => {
    expect(getResponse("Co jeśli termin minął?").text).toContain("przywrócenie terminu");
  });

  it("„Czy termin biegnie od doręczenia?” dostaje zasadę liczenia terminu", () => {
    expect(getResponse("Czy termin biegnie od doręczenia?").text).toContain("biegną od dnia doręczenia");
  });

  it("„Czy płatność jest bezpieczna?” dostaje odpowiedź o płatności", () => {
    expect(getResponse("Czy płatność jest bezpieczna?").text).toContain("Stripe");
  });
});

describe("wskazowkaKrokuKreatora — zgodność z krokami kreatora (wizard:step-change)", () => {
  it("ma wskazówkę dla każdego z trzech kroków i żadnej dla kroków starego kreatora", async () => {
    const { wskazowkaKrokuKreatora } = await import("./ChatWidget");
    const { readFileSync } = await import("node:fs");
    const kreator = readFileSync(`${process.cwd()}/src/app/zgloszenie/Kreator.tsx`, "utf8");
    const etykiety = JSON.parse(/const STEP_LABELS = (\[[^\]]*\]);/.exec(kreator)![1]) as string[];
    expect(etykiety).toEqual(["Sprawa", "Dodatkowe informacje", "Płatność"]);
    etykiety.forEach((etykieta, krok) => expect(wskazowkaKrokuKreatora(krok)?.text, etykieta).toContain(`„${etykieta}”`));
    expect(wskazowkaKrokuKreatora(3)).toBeUndefined();
    expect(wskazowkaKrokuKreatora("1")).toBeUndefined();
  });
});

// Decyzja właściciela z 09.10.2026: czat nie otwiera się sam w kreatorze i nie zasłania jego przycisków.
describe("czat w kreatorze", () => {
  const p = (left: number, top: number, width: number, height: number) =>
    ({ left, top, width, height, right: left + width, bottom: top + height });

  it("bąbelek ustępuje, gdy nachodzi na przycisk kreatora, i wraca, gdy go nie zasłania", async () => {
    const { czyNachodzi } = await import("@/lib/omijanie-przyciskow");
    const babel = [p(314, 708, 56, 56)];
    expect(czyNachodzi(babel, [p(198, 715, 160, 42)])).toBe(true);
    expect(czyNachodzi(babel, [p(24, 715, 120, 42)])).toBe(false);
    expect(czyNachodzi(babel, [p(198, 400, 160, 42)])).toBe(false);
    expect(czyNachodzi(babel, [p(320, 715, 0, 0)])).toBe(false);
  });

  it("zmiana kroku kreatora nie otwiera panelu, a kreator jest obszarem chronionym", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const czat = readFileSync(join(__dirname, "ChatWidget.tsx"), "utf8");
    const obsluga = czat.slice(czat.indexOf("const onWizardStep"), czat.indexOf("useEffect(", czat.indexOf("const onWizardStep")));
    expect(obsluga).not.toContain("setIsOpen");
    const kreator = readFileSync(join(__dirname, "..", "..", "app", "zgloszenie", "Kreator.tsx"), "utf8");
    expect(kreator).toContain("data-czat-omija");
  });
});
