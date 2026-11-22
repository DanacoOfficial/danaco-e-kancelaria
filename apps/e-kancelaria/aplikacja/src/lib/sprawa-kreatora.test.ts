// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { decyzjaSprawy } from "./sprawa-kreatora";

const SPRAWA = { caseId: "6f1c2a8e-3b4d-4c5e-9f60-718293a4b5c6", accessToken: "a".repeat(64), email: "klient@example.com" };

describe("decyzjaSprawy (N1: zmiana e-maila po zapisaniu sprawy nie blokuje płatności)", () => {
  it("bez zapisanej sprawy kreator zakłada nową", () => {
    expect(decyzjaSprawy({ caseId: null, accessToken: null, email: null }, "klient@example.com")).toBe("nowa");
  });

  it("ten sam e-mail (wielkość liter i spacje bez znaczenia): wznowienie zapisanej sprawy", () => {
    expect(decyzjaSprawy(SPRAWA, " Klient@Example.com ")).toBe("wznow");
  });

  it("e-mail zmieniony po zapisaniu sprawy: nowa sprawa z bieżącym adresem zamiast odmowy kasy", () => {
    expect(decyzjaSprawy(SPRAWA, "inny@example.com")).toBe("nowa");
  });

  it("sprawa bez tokenu nie może przejść do kasy", () => {
    expect(decyzjaSprawy({ ...SPRAWA, accessToken: null }, "klient@example.com")).toBe("brak_tokenu");
  });

  it("wpis sprzed zapamiętywania e-maila jest wznawiany; odmowę kasy obsługuje ponowienie z nową sprawą", () => {
    expect(decyzjaSprawy({ ...SPRAWA, email: null }, "inny@example.com")).toBe("wznow");
  });
});
