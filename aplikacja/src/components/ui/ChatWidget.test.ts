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
