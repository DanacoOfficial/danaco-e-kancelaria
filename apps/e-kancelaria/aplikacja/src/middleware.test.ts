// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "./middleware";
import { decyzjaHosta, pochodzenieWitryny, sciezkaStrefyKlienta } from "@/lib/strefa-klienta";
import { zrodloDozwolone } from "@/app/api/przepisy/zrodlo";
import { zrodloRozmowyDozwolone } from "@/lib/rozmowa-wejscie";

const STREFA = "https://login.e-kancelaria.app";

function zadanie(adres: string, opcje: { metoda?: string; naglowki?: Record<string, string> } = {}) {
  const url = new URL(adres);
  return new NextRequest(adres, {
    method: opcje.metoda ?? "GET",
    headers: { host: url.host, "x-real-ip": "203.0.113.9", ...opcje.naglowki },
  });
}

describe("trasy strefy klienta", () => {
  it.each(["/panel", "/panel/plan", "/zaloguj", "/rejestracja", "/potwierdz-email"])("%s należy do strefy", (s) => {
    expect(sciezkaStrefyKlienta(s)).toBe(true);
  });
  it.each(["/", "/panelik", "/cennik", "/wynik/1", "/api/konto/zapisz-lex", "/administracja"])("%s nie należy do strefy", (s) => {
    expect(sciezkaStrefyKlienta(s)).toBe(false);
  });
});

describe("rozdział hostów (decyzjaHosta)", () => {
  it("strona główna subdomeny: z sesją panel, bez sesji logowanie", () => {
    // Przekierowanie, nie przepisanie: przepisanie za Caddy dawało 500 (https://login.e-kancelaria.app/ z sesją, 09.10.2026).
    expect(decyzjaHosta("login.e-kancelaria.app", "/", "", true)).toEqual({ typ: "przekieruj", adres: `${STREFA}/panel`, status: 307 });
    expect(decyzjaHosta("login.e-kancelaria.app", "/", "", false)).toEqual({ typ: "przekieruj", adres: `${STREFA}/zaloguj`, status: 307 });
  });

  it("subdomena obsługuje strefę, API i zasoby, a resztę serwisu odsyła na apex z zapytaniem", () => {
    for (const s of ["/panel/pliki", "/zaloguj", "/api/stripe/produkt", "/_next/data/x.json", "/favicon.ico", "/logo-poziomy.svg"]) {
      expect(decyzjaHosta("login.e-kancelaria.app", s, "", false)).toEqual({ typ: "dalej" });
    }
    expect(decyzjaHosta("LOGIN.e-kancelaria.app:443", "/cennik", "?a=1", true))
      .toEqual({ typ: "przekieruj", adres: "https://e-kancelaria.app/cennik?a=1", status: 308 });
  });

  it("stare adresy strefy na apex i www przechodzą stale na subdomenę", () => {
    expect(decyzjaHosta("e-kancelaria.app", "/zaloguj", "?powrot=%2Fpanel", false))
      .toEqual({ typ: "przekieruj", adres: `${STREFA}/zaloguj?powrot=%2Fpanel`, status: 308 });
    expect(decyzjaHosta("www.e-kancelaria.app", "/panel/plan", "", false))
      .toEqual({ typ: "przekieruj", adres: `${STREFA}/panel/plan`, status: 308 });
    expect(decyzjaHosta("e-kancelaria.app", "/cennik", "", false)).toEqual({ typ: "dalej" });
  });

  it("inne hosty (localhost, staging) pozostają bez zmian", () => {
    expect(decyzjaHosta("localhost:3000", "/panel", "", false)).toEqual({ typ: "dalej" });
    expect(decyzjaHosta(null, "/zaloguj", "", false)).toEqual({ typ: "dalej" });
  });
});

describe("middleware: przekierowania i rewrite", () => {
  it("apex /rejestracja?typ=kancelaria → 308 na subdomenę z zachowaniem zapytania", () => {
    const odp = middleware(zadanie("https://e-kancelaria.app/rejestracja?typ=kancelaria"));
    expect(odp.status).toBe(308);
    expect(odp.headers.get("location")).toBe(`${STREFA}/rejestracja?typ=kancelaria`);
  });

  it("subdomena / z ciasteczkiem sesji przekierowuje na /panel (bez przepisania, które za Caddy dawało 500) i nie jest indeksowana", () => {
    const odp = middleware(zadanie(`${STREFA}/`, { naglowki: { cookie: "ek_session=abc" } }));
    expect(odp.headers.get("x-middleware-rewrite")).toBeNull();
    expect(odp.status).toBe(307);
    expect(odp.headers.get("location")).toBe(`${STREFA}/panel`);
    expect(odp.headers.get("x-robots-tag")).toContain("noindex");
  });

  it("subdomena / bez sesji → logowanie; strona serwisu → apex", () => {
    const bezSesji = middleware(zadanie(`${STREFA}/`));
    expect(bezSesji.status).toBe(307);
    expect(bezSesji.headers.get("location")).toBe(`${STREFA}/zaloguj`);
    const cennik = middleware(zadanie(`${STREFA}/cennik`));
    expect(cennik.status).toBe(308);
    expect(cennik.headers.get("location")).toBe("https://e-kancelaria.app/cennik");
  });

  it("pobranie RSC strony serwisu z subdomeny dostaje 204 zamiast przekierowania na apex (CSP blokowało je w konsoli)", () => {
    const fetchStrony = { "sec-fetch-dest": "empty", "sec-fetch-mode": "cors" };
    const rsc = middleware(zadanie(`${STREFA}/cennik`, { naglowki: fetchStrony }));
    expect(rsc.status).toBe(204);
    expect(rsc.headers.get("location")).toBeNull();
    // To samo pobranie w obrębie hosta (/ → /panel) zostaje przekierowaniem.
    const panel = middleware(zadanie(`${STREFA}/`, { naglowki: { ...fetchStrony, cookie: "ek_session=abc" } }));
    expect(panel.status).toBe(307);
    // Zwykła nawigacja dokumentu nadal dostaje 308 na apex.
    expect(middleware(zadanie(`${STREFA}/cennik`, { naglowki: { "sec-fetch-dest": "document", "sec-fetch-mode": "navigate" } })).status).toBe(308);
    expect(middleware(zadanie(`${STREFA}/cennik`)).status).toBe(308);
  });

  it("strona strefy na subdomenie przechodzi dalej z nagłówkiem noindex", () => {
    const odp = middleware(zadanie(`${STREFA}/panel/plan`));
    expect(odp.headers.get("location")).toBeNull();
    expect(odp.headers.get("x-middleware-next")).toBe("1");
    expect(odp.headers.get("x-robots-tag")).toContain("noindex");
  });
});

describe("kontrola Origin dla login.e-kancelaria.app", () => {
  it("POST do /api z subdomeny przechodzi, z obcego pochodzenia i bez Origin nie", () => {
    const zOrigin = (origin?: string) =>
      middleware(zadanie(`${STREFA}/api/stripe/produkt`, { metoda: "POST", naglowki: origin ? { origin } : {} }));
    expect(zOrigin(STREFA).status).toBe(200);
    expect(zOrigin("https://login.e-kancelaria.app.obca.pl").status).toBe(403);
    expect(zOrigin().status).toBe(403);
  });

  it("wspólna lista pochodzeń obejmuje subdomenę w trasach strefy prawa i rozmowy", () => {
    expect(pochodzenieWitryny(STREFA)).toBe(true);
    expect(pochodzenieWitryny("https://e-kancelaria.app")).toBe(true);
    expect(pochodzenieWitryny("https://zly.e-kancelaria.app")).toBe(false);
    expect(zrodloDozwolone(STREFA)).toBe(true);
    expect(zrodloRozmowyDozwolone(STREFA)).toBe(true);
    expect(zrodloRozmowyDozwolone("http://login.e-kancelaria.app")).toBe(false);
  });
});
