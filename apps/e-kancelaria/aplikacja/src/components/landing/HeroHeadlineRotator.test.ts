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
