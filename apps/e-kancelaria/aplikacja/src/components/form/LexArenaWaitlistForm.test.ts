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
