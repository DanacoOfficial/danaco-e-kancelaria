// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it, vi } from "vitest";
import { potwierdzZapisListy } from "./potwierdzenie";

const TOKEN = "a".repeat(64);

describe("potwierdzenie zapisu na listę LexArena przyciskiem", () => {
  it("wysyła POST z tokenem w treści (nie w adresie)", async () => {
    const wywolaj = vi.fn(async () => new Response("{}", { status: 200 }));
    expect(await potwierdzZapisListy(TOKEN, wywolaj as unknown as typeof fetch)).toBe("potwierdzona");
    const [adres, opcje] = wywolaj.mock.calls[0] as unknown as [string, RequestInit];
    expect(adres).toMatch(/\/lexarena\/lista\/potwierdz$/);
    expect(opcje.method).toBe("POST");
    expect(JSON.parse(String(opcje.body))).toEqual({ token: TOKEN });
  });

  it("zły token nie idzie do Workera; odmowa i awaria mają osobne komunikaty", async () => {
    const wywolaj = vi.fn(async () => new Response("{}", { status: 404 }));
    expect(await potwierdzZapisListy("zly", wywolaj as unknown as typeof fetch)).toBe("nieprawidlowy");
    expect(wywolaj).not.toHaveBeenCalled();
    expect(await potwierdzZapisListy(TOKEN, wywolaj as unknown as typeof fetch)).toBe("nieprawidlowy");
    const awaria = vi.fn(async () => { throw new Error("siec"); });
    expect(await potwierdzZapisListy(TOKEN, awaria as unknown as typeof fetch)).toBe("blad");
  });
});
