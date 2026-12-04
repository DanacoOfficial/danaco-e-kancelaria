// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it, vi } from "vitest";
import { ID_DRUKU, STYL_DRUKU, drukujWezel } from "./druk-dokumentu";

interface Wezel { id?: string; textContent?: string; dzieci: Wezel[]; usuniety: boolean; appendChild(w: Wezel): void; remove(): void; cloneNode(): Wezel }

function wezel(): Wezel {
  const w: Wezel = {
    dzieci: [], usuniety: false,
    appendChild(d) { this.dzieci.push(d); },
    remove() { this.usuniety = true; },
    cloneNode() { return { ...wezel(), textContent: this.textContent }; },
  };
  return w;
}

describe("druk dokumentu z okna Legal Hub", () => {
  it("styl druku pokazuje wyłącznie kontener z dokumentem i zdejmuje limit wysokości", () => {
    expect(STYL_DRUKU).toContain(`body > *:not(#${ID_DRUKU}) { display: none !important; }`);
    expect(STYL_DRUKU).toContain("max-height: none !important");
    expect(STYL_DRUKU).not.toMatch(/role="dialog"\][^}]*block/);
  });

  it("kopiuje treść do kontenera w body, drukuje i sprząta po afterprint", () => {
    const head = wezel();
    const body = wezel();
    const sluchacze = new Map<string, () => void>();
    const dokument = { head, body, getElementById: () => null, createElement: () => wezel() } as unknown as Document;
    const okno = {
      print: vi.fn(),
      addEventListener: (n: string, f: () => void) => sluchacze.set(n, f),
      removeEventListener: (n: string) => sluchacze.delete(n),
    } as unknown as Window;
    const tresc = { ...wezel(), textContent: "Regulamin — § 1 … ostatni akapit" };

    drukujWezel(tresc as unknown as HTMLElement, dokument, okno);

    const kontener = body.dzieci[0];
    expect(kontener.id).toBe(ID_DRUKU);
    expect(kontener.dzieci[0].textContent).toBe("Regulamin — § 1 … ostatni akapit");
    expect(head.dzieci[0].textContent).toBe(STYL_DRUKU);
    expect(okno.print).toHaveBeenCalledTimes(1);
    sluchacze.get("afterprint")?.();
    expect(kontener.usuniety).toBe(true);
    expect(head.dzieci[0].usuniety).toBe(true);
    expect(sluchacze.has("afterprint")).toBe(false);
  });
});
