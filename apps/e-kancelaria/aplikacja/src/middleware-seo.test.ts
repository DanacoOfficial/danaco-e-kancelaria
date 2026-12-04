// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { middleware, zleKodowanie, ROBOTS_STREFY } from "./middleware";
import { HOST_STREFY_KLIENTA } from "@/lib/strefa-klienta";
import { jednostkaZSegmentu } from "@/data/przepisy";

const zadanie = (adres: string, host = "e-kancelaria.app") => new NextRequest(adres, { headers: { host } });

describe("niepoprawne UTF-8 w ścieżce", () => {
  it("rozpoznaje złe kodowanie procentowe", () => {
    expect(zleKodowanie("/porady/%FF")).toBe(true);
    expect(zleKodowanie("/przepisy/kodeks-cywilny/%C0")).toBe(true);
    expect(zleKodowanie("/rozwod/%C5%82odz")).toBe(false);
  });

  it("odpowiada 404 zamiast 500", () => {
    for (const s of ["/przepisy/kodeks-cywilny/%FF", "/porady/%FF", "/cennik/%FF"]) {
      expect(middleware(zadanie(`https://e-kancelaria.app${s}`)).status, s).toBe(404);
    }
  });

  it("segment artykułu ze złym kodowaniem nie rzuca wyjątku", () => {
    expect(jednostkaZSegmentu("%FF")).toBe("");
    expect(jednostkaZSegmentu("art-118")).toBe("118");
  });
});

describe("robots.txt strefy klienta", () => {
  it("login.*: Disallow: / bez Sitemap", async () => {
    const odp = middleware(zadanie(`https://${HOST_STREFY_KLIENTA}/robots.txt`, HOST_STREFY_KLIENTA));
    expect(odp.status).toBe(200);
    const tresc = await odp.text();
    expect(tresc).toBe(ROBOTS_STREFY);
    expect(tresc).not.toMatch(/Sitemap/i);
  });

  it("apex dostaje publiczny robots.txt (middleware go nie podmienia)", () => {
    const odp = middleware(zadanie("https://e-kancelaria.app/robots.txt"));
    expect(odp.headers.get("x-middleware-next")).toBe("1");
  });
});
