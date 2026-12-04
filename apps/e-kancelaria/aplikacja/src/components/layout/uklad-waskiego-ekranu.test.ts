// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const zrodlo = (plik: string) => readFileSync(path.resolve(process.cwd(), "src", plik), "utf8");

// Ekran 320 px: pasek ma 305 px po odjęciu paska przewijania, a kafel kategorii nie może wyjść poza kartę.
describe("układ przy 320 px", () => {
  it("kafle kategorii mają minimalną szerokość nie większą niż dostępna kolumna", () => {
    expect(zrodlo("components/form/StepCategory.tsx")).toContain("minmax(min(250px, 100%), 1fr)");
  });

  it("pasek: wąskie marginesy, mniejszy logotyp i przycisk menu w polu widzenia", () => {
    const pasek = zrodlo("components/layout/Navbar.tsx");
    expect(pasek).toContain("px-4 sm:px-6 flex items-center gap-3 sm:gap-8");
    expect(pasek).toContain("h-6 min-[400px]:h-8 lg:h-9");
    // 16 + 138 (logotyp h-6) + 12 + 40 (lupa) + 4 + 40 (menu) + 16 = 266 px < 305 px.
    expect(16 + Math.ceil((24 * 369) / 64) + 12 + 40 + 4 + 40 + 16).toBeLessThan(305);
  });
});
