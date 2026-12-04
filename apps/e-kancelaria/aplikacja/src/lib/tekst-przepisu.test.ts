// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { oczyscTekstPrzepisu } from "./tekst-przepisu";

describe("oczyscTekstPrzepisu", () => {
  it("usuwa numery przypisów po oznaczeniu paragrafu i artykułu", () => {
    expect(oczyscTekstPrzepisu("Art. 148. § 1.101) Kto zabija człowieka,")).toBe("Art. 148. § 1. Kto zabija człowieka,");
    expect(oczyscTekstPrzepisu("Art. 232.224) Strony są obowiązane")).toBe("Art. 232. Strony są obowiązane");
    expect(oczyscTekstPrzepisu("§ 1a.2) Strona może")).toBe("§ 1a. Strona może");
  });

  it("usuwa nagłówki stron Dziennika Ustaw i treść przypisów, zostawia wyliczenia", () => {
    const wejscie = [
      "Art. 126. § 1. Każde pismo procesowe powinno zawierać:",
      "1)     oznaczenie sądu, do którego jest skierowane;",
      "",
      "19)   Wejdzie w życie z dniem 1 marca 2027 r.",
      "\fDziennik Ustaw                    – 25 –                 Poz. 468",
      "",
      "3)      oznaczenie rodzaju pisma;",
    ].join("\n");
    expect(oczyscTekstPrzepisu(wejscie)).toBe(
      "Art. 126. § 1. Każde pismo procesowe powinno zawierać:\n1) oznaczenie sądu, do którego jest skierowane;\n3) oznaczenie rodzaju pisma;",
    );
  });

  it("ucina nagłówek następnej jednostki redakcyjnej", () => {
    expect(oczyscTekstPrzepisu("Art. 505. § 1. Od nakazu zapłaty pozwany może wnieść sprzeciw.\n\nDZIAŁ VI\nPostępowanie uproszczone"))
      .toBe("Art. 505. § 1. Od nakazu zapłaty pozwany może wnieść sprzeciw.");
  });

  it("scala twarde łamania wierszy i zamienia indeksy w nawiasach na górne", () => {
    expect(oczyscTekstPrzepisu("Art. 480[2]. § 1. W nakazie zapłaty sąd nakazuje\npozwanemu zapłatę.\n§ 2[1]. Jeżeli"))
      .toBe("Art. 480². § 1. W nakazie zapłaty sąd nakazuje pozwanemu zapłatę.\n§ 2¹. Jeżeli");
  });

  it("nie zmienia czystego tekstu i znosi brak tekstu", () => {
    expect(oczyscTekstPrzepisu("Art. 6. Ciężar udowodnienia faktu spoczywa na osobie, która z faktu tego wywodzi skutki prawne."))
      .toBe("Art. 6. Ciężar udowodnienia faktu spoczywa na osobie, która z faktu tego wywodzi skutki prawne.");
    expect(oczyscTekstPrzepisu(undefined)).toBe("");
  });
});

describe("oczyscTekstPrzepisu — wyliczenia", () => {
  it("nie dokleja wspólnej końcówki wyliczenia do ostatniego punktu", () => {
    expect(oczyscTekstPrzepisu("§ 2. Kto zabija człowieka:\n1)   ze szczególnym okrucieństwem,\n4)   z użyciem materiałów wybuchowych,\npodlega karze pozbawienia wolności."))
      .toBe("§ 2. Kto zabija człowieka:\n1) ze szczególnym okrucieństwem,\n4) z użyciem materiałów wybuchowych,\npodlega karze pozbawienia wolności.");
  });

  it("rozpoznaje punkt z indeksem górnym", () => {
    expect(oczyscTekstPrzepisu("1) adres do doręczeń;\n1[1]) oznaczenie miejsca zamieszkania"))
      .toBe("1) adres do doręczeń;\n1¹) oznaczenie miejsca zamieszkania");
  });
});
