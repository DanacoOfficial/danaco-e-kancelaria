import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CIASTKO_ZGODY,
  ZDARZENIE_USTAWIEN_ZGODY,
  ZDARZENIE_ZGODY,
  czyJestZgoda,
  otworzUstawieniaCookies,
  wartoscWyboruZgody,
} from "./zgoda-cookies";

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

    expect(zapisy).toHaveLength(1);
    expect(zapisy[0]).toContain(`${CIASTKO_ZGODY}=;`);
    expect(zapisy[0]).toContain("max-age=0");
    expect(usuniete).toEqual(["data-zgoda"]);
    expect(zdarzenia).toEqual([
      { typ: ZDARZENIE_ZGODY, value: "none" },
      { typ: ZDARZENIE_USTAWIEN_ZGODY, value: undefined },
    ]);
  });
});
