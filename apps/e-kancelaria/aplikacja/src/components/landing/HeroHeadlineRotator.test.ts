// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { zaplanujRotacje } from "./HeroHeadlineRotator";

afterEach(() => {
  vi.useRealTimers();
});

describe("zaplanujRotacje", () => {
  it("zatrzymanie po starcie interwału kończy rotację (odmontowanie komponentu)", () => {
    vi.useFakeTimers();
    const nastepny = vi.fn();
    const zatrzymaj = zaplanujRotacje(nastepny);
    vi.advanceTimersByTime(8000);
    expect(nastepny).toHaveBeenCalledTimes(1);
    zatrzymaj();
    vi.advanceTimersByTime(20_000);
    expect(nastepny).toHaveBeenCalledTimes(1);
  });

  it("zatrzymanie przed startem interwału nie uruchamia go wcale", () => {
    vi.useFakeTimers();
    const nastepny = vi.fn();
    zaplanujRotacje(nastepny)();
    vi.advanceTimersByTime(20_000);
    expect(nastepny).not.toHaveBeenCalled();
  });
});
