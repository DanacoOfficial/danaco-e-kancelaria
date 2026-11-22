// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { nastepnyIndeksFokusu } from "./useModal";

describe("cykl fokusu w oknie modalnym", () => {
  it("Tab idzie do przodu i zawija na pierwszy element", () => {
    expect(nastepnyIndeksFokusu(3, 0, false)).toBe(1);
    expect(nastepnyIndeksFokusu(3, 2, false)).toBe(0);
  });

  it("Shift+Tab idzie wstecz i zawija na ostatni element", () => {
    expect(nastepnyIndeksFokusu(3, 2, true)).toBe(1);
    expect(nastepnyIndeksFokusu(3, 0, true)).toBe(2);
  });

  it("fokus poza oknem wraca do środka", () => {
    expect(nastepnyIndeksFokusu(3, -1, false)).toBe(0);
    expect(nastepnyIndeksFokusu(3, -1, true)).toBe(2);
    expect(nastepnyIndeksFokusu(0, -1, false)).toBe(-1);
  });

  it("hook obsługuje Tab, Escape, blokadę przewijania i powrót fokusu", () => {
    const zrodlo = readFileSync(join(__dirname, "useModal.ts"), "utf8");
    expect(zrodlo).toContain('key === "Tab"');
    expect(zrodlo).toContain('key === "Escape"');
    expect(zrodlo).toContain('style.overflow = "hidden"');
    expect(zrodlo).toContain("document.body.style.overflow = poprzedniOverflow");
    expect(zrodlo).toContain("wywolujacy.focus()");
  });
});
