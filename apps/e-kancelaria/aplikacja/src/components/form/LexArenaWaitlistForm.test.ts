// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { zapisPotwierdzony } from "./LexArenaWaitlistForm";

describe("formularz listy LexArena — potwierdzenie tylko po zapisie", () => {
  it("HTTP 200 bez potwierdzenia zapisu nie pokazuje sukcesu ani rabatu", () => {
    expect(zapisPotwierdzony(true, {})).toBe(false);
    expect(zapisPotwierdzony(true, null)).toBe(false);
    expect(zapisPotwierdzony(false, { received: true })).toBe(false);
  });

  it("potwierdzony zapis daje sukces", () => {
    expect(zapisPotwierdzony(true, { received: true })).toBe(true);
  });
});
