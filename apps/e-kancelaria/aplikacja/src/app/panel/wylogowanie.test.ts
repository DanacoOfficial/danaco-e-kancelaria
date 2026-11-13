import { afterEach, describe, expect, it, vi } from "vitest";
import { wylogujWWorkerze } from "./wylogowanie";

afterEach(() => vi.unstubAllGlobals());

describe("wylogowanie (UI08)", () => {
  it("2xx potwierdza wylogowanie", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: true })));
    expect(await wylogujWWorkerze()).toBeNull();
  });

  it("500 i brak sieci nie są traktowane jak sukces", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: false, error: "Nie unieważniono sesji." }, { status: 503 })));
    expect(await wylogujWWorkerze()).toBe("Nie unieważniono sesji.");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
    expect(await wylogujWWorkerze()).toMatch(/Nie udało się wylogować/);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    expect(await wylogujWWorkerze()).toMatch(/nie wylogowano/);
  });
});
