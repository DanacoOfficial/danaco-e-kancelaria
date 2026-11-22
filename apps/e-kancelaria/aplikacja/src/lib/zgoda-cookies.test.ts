// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CIASTKO_ZGODY,
  ZDARZENIE_USTAWIEN_ZGODY,
  ZDARZENIE_ZGODY,
  czyJestZgoda,
  otworzUstawieniaCookies,
  wartoscWyboruZgody,
  zapisZgody,
} from "./zgoda-cookies";

describe("zapisZgody — zgoda wspólna dla serwisu i strefy klienta", () => {
  it("na e-kancelaria.app i login.e-kancelaria.app ciasteczko obejmuje całą domenę (baner nie wraca po zalogowaniu)", () => {
    expect(zapisZgody("all", "e-kancelaria.app")).toBe(`${CIASTKO_ZGODY}=all; path=/; max-age=31536000; SameSite=Lax; domain=.e-kancelaria.app`);
    expect(zapisZgody("essential", "login.e-kancelaria.app")).toContain("; domain=.e-kancelaria.app");
  });

  it("na innym hoście (podgląd, testy) ciasteczko zostaje przy hoście", () => {
    expect(zapisZgody("all", "localhost")).not.toContain("domain=");
    expect(zapisZgody("all", "e-kancelaria.app.obca.pl")).not.toContain("domain=");
  });
});

describe("wartoscWyboruZgody — przyciski paska zgody (UI01)", () => {
  it("„Tylko niezbędne” i zamknięcie zapisują essential także przy włączonym przełączniku", () => {
    expect(wartoscWyboruZgody("niezbedne", true)).toBe("essential");
    expect(wartoscWyboruZgody("niezbedne", false)).toBe("essential");
  });

  it("„Zapisz wybrane” zapisuje stan przełącznika, „Akceptuję wszystkie” — all", () => {
    expect(wartoscWyboruZgody("wybrane", true)).toBe("analytics");
    expect(wartoscWyboruZgody("wybrane", false)).toBe("essential");
    expect(wartoscWyboruZgody("wszystkie", false)).toBe("all");
  });
});

describe("zmiana i wycofanie zgody na cookies", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("czyJestZgoda widzi zapisany wybór", () => {
    expect(czyJestZgoda(`a=1; ${CIASTKO_ZGODY}=essential`)).toBe(true);
    expect(czyJestZgoda("a=1; b=2")).toBe(false);
  });

  it("link „Ustawienia cookies” usuwa wybór, zawiadamia analitykę i otwiera pasek", () => {
    const zapisy: string[] = [];
    const zdarzenia: Array<{ typ: string; value?: string }> = [];
    const usuniete: string[] = [];
    vi.stubGlobal("document", {
      get cookie() {
        return "";
      },
      set cookie(v: string) {
        zapisy.push(v);
      },
      documentElement: { removeAttribute: (n: string) => usuniete.push(n) },
    });
    vi.stubGlobal("window", {
      dispatchEvent: (e: CustomEvent) => {
        zdarzenia.push({ typ: e.type, value: (e.detail as { value?: string } | null)?.value });
        return true;
      },
    });

    otworzUstawieniaCookies();

    // Usunięcie ciasteczka hosta (zapis sprzed 09.10.2026) i ciasteczka domeny.
    expect(zapisy).toHaveLength(2);
    for (const z of zapisy) {
      expect(z).toContain(`${CIASTKO_ZGODY}=;`);
      expect(z).toContain("max-age=0");
    }
    expect(usuniete).toEqual(["data-zgoda"]);
    expect(zdarzenia).toEqual([
      { typ: ZDARZENIE_ZGODY, value: "none" },
      { typ: ZDARZENIE_USTAWIEN_ZGODY, value: undefined },
    ]);
  });
});
