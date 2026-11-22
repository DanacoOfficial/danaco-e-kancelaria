// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const poczta = vi.hoisted(() => ({ wyslijFormularz: vi.fn() }));
vi.mock("@/lib/poczta", () => poczta);

import { POST as b2b } from "./kontakt-b2b/route";
import { POST as media } from "./kontakt-mediow/route";
import { POST as lista } from "./lexarena-waitlist/route";

const zadanie = (trasa: string, cialo: unknown) =>
  new NextRequest(`https://e-kancelaria.app/api/${trasa}`, {
    method: "POST",
    body: typeof cialo === "string" ? cialo : JSON.stringify(cialo),
    headers: { "Content-Type": "application/json" },
  });

const B2B = {
  name: "Jan Nowak", email: "jan@example.com", company: "Firma sp. z o.o.", type: "firma",
  message: "Prośba o kontakt w sprawie abonamentu.",
};
const MEDIA = {
  name: "Ewa Redaktor", email: "ewa@example.com", redakcja: "Gazeta", stanowisko: "Reporterka",
  phone: "+48 600 100 200", tematyka: "komentarz-ekspercki", temat: "AI w sądach",
  message: "Proszę o komentarz do artykułu o sztucznej inteligencji.", zakres: ["press-kit"], consent: true,
};
const LISTA = {
  name: "Ola Klientka", email: "ola@example.com", role: "osoba-prywatna", interests: ["launch-notify"], consent: true,
};

let wywolania: string[];
let odpowiedzWorkera: number;

beforeEach(() => {
  wywolania = [];
  odpowiedzWorkera = 200;
  poczta.wyslijFormularz.mockResolvedValue({ ok: true });
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("WORKER_SECRET", "sekret-testowy");
  vi.stubGlobal("fetch", vi.fn(async (adres: string) => {
    wywolania.push(String(adres));
    if (String(adres).includes("/internal/lexarena/lista")) return new Response("{}", { status: odpowiedzWorkera });
    return Response.json({ id: "mail_1" });
  }));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("pułapka na boty i złe dane", () => {
  it("wypełnione pole website daje udany wynik bez wysyłki", async () => {
    for (const [trasa, f, dane] of [["kontakt-b2b", b2b, B2B], ["kontakt-mediow", media, MEDIA], ["lexarena-waitlist", lista, LISTA]] as const) {
      const odp = await f(zadanie(trasa, { ...dane, website: "http://spam.example" }));
      expect(odp.status, trasa).toBe(200);
      expect((await odp.json()).received).toBe(true);
    }
    expect(poczta.wyslijFormularz).not.toHaveBeenCalled();
    expect(wywolania).toEqual([]);
  });

  it("nieprawidłowy JSON to 400, nie błąd serwera", async () => {
    expect((await b2b(zadanie("kontakt-b2b", "{"))).status).toBe(400);
    expect((await media(zadanie("kontakt-mediow", "{"))).status).toBe(400);
    expect((await lista(zadanie("lexarena-waitlist", "{"))).status).toBe(400);
  });
});

describe("kontakt dla mediów bez klucza Resend", () => {
  it("przekazuje proxy wszystkie pola formularza", async () => {
    const odp = await media(zadanie("kontakt-mediow", MEDIA));
    expect(odp.status).toBe(200);
    const pola = poczta.wyslijFormularz.mock.calls[0][2] as Record<string, string>;
    expect(pola.Telefon).toBe("+48 600 100 200");
    expect(pola.Stanowisko).toBe("Reporterka");
    expect(pola.Temat).toBe("AI w sądach");
  });
});

describe("lista oczekujących LexArena (UI09)", () => {
  it("nieudany zapis w Workerze nie daje potwierdzenia ani wiadomości", async () => {
    odpowiedzWorkera = 500;
    const odp = await lista(zadanie("lexarena-waitlist", LISTA));
    expect(odp.status).toBe(502);
    expect((await odp.json()).received).toBeUndefined();
    expect(poczta.wyslijFormularz).not.toHaveBeenCalled();
    expect(wywolania.some((a) => a.includes("resend"))).toBe(false);
  });

  it("brak sekretu Workera to błąd konfiguracji", async () => {
    vi.stubEnv("WORKER_SECRET", "");
    const odp = await lista(zadanie("lexarena-waitlist", LISTA));
    expect(odp.status).toBe(500);
    expect(poczta.wyslijFormularz).not.toHaveBeenCalled();
  });

  it("udany zapis potwierdza, a niedoręczone powiadomienie obsługi go nie cofa", async () => {
    poczta.wyslijFormularz.mockResolvedValue({ ok: false, kod: "proxy_niedostepny" });
    const odp = await lista(zadanie("lexarena-waitlist", LISTA));
    expect(odp.status).toBe(200);
    expect((await odp.json()).received).toBe(true);
  });

  it("z kluczem Resend powiadamia tylko obsługę; odsyłacz potwierdzający do zapisanego wysyła Worker", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    const odp = await lista(zadanie("lexarena-waitlist", LISTA));
    expect(odp.status).toBe(200);
    expect(wywolania[0]).toContain("/internal/lexarena/lista");
    // Wcześniej witryna wysyłała pod podany adres „jesteś na liście, 40% rabatu” bez potwierdzenia adresu.
    expect(wywolania.filter((a) => a.includes("api.resend.com"))).toHaveLength(1);
  });
});
