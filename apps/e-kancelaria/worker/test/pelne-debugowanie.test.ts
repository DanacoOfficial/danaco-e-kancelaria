// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { afterEach, describe, expect, it, vi } from "vitest";
import { signJwt } from "../src/lib/auth";
import { uruchomRetencje } from "../src/lib/retencja";
import { mockFetch, bazaD1, dodajSprawe, srodowisko, type BazaTestowa } from "./mocks";
import { produkt } from "../src/lib/produkty";
import { sesja, webhook, wiersz, wywolaj, ZGODY } from "./sprzedaz";
import type { Env } from "../src/index";

// Testy regresyjne błędów z pełnego debugowania 08.10.2026 (raport: pelne-debugowanie-postep.md w katalogu sesji).

afterEach(() => vi.unstubAllGlobals());

const DOBA = 24 * 60 * 60 * 1000;

interface Swiat { db: BazaTestowa; env: Env }

function swiat(): Swiat {
  const db = bazaD1();
  mockFetch();
  const r2 = { list: async () => ({ objects: [], truncated: false }), delete: async () => undefined, head: async () => null };
  return { db, env: srodowisko(db, { FILES: r2 as unknown as R2Bucket }) };
}

async function zalozKonto(s: Swiat, email = "jan@example.com"): Promise<{ id: string; cookie: string }> {
  const id = crypto.randomUUID();
  const teraz = Date.now();
  s.db.surowa.prepare("INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, email, teraz, teraz, teraz);
  return { id, cookie: `ek_session=${await signJwt({ sub: id, email }, s.env.JWT_SECRET)}` };
}

const post = (s: Swiat, sciezka: string, cookie: string) =>
  wywolaj(sciezka, { method: "POST", headers: { Cookie: cookie } }, s.db, s.env);

describe("Analiza zwolniona z przestrzeni konta a retencja", () => {
  const zakonczona = (s: Swiat, userId: string, dni: number) => dodajSprawe(s.db, {
    email: "jan@example.com", user_id: userId, status: "completed", result: '{"streszczenie":"wynik"}',
    answers: '{"opis":"dane"}', created_at: Date.now() - (dni + 1) * DOBA, updated_at: Date.now() - dni * DOBA,
  });
  const odczyt = (s: Swiat, id: string) => wiersz<{ result: string | null; konto_zachowane_at: number | null }>(
    s.db, "SELECT result, konto_zachowane_at FROM cases WHERE id = ?", id);

  it("po zwolnieniu treść znika po 30 dniach, a retencja nie przenosi analizy z powrotem do przestrzeni", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const sprawa = zakonczona(s, id, 2);
    expect((await post(s, `/konto/sprawy/${sprawa}/zachowaj`, cookie)).status).toBe(200);
    const zwolnienie = await post(s, `/konto/sprawy/${sprawa}/zwolnij`, cookie);
    const { usunieciePo } = await zwolnienie.json() as { usunieciePo: number };
    const raport = await uruchomRetencje(s.env, { tryb: "wykonaj", teraz: usunieciePo + DOBA });
    expect(raport.kroki.tresc_spraw.zachowane ?? 0).toBe(0);
    expect(odczyt(s, sprawa)).toMatchObject({ result: null, konto_zachowane_at: null });
  });

  it("ponowne „Zachowaj” po zwolnieniu znów chroni analizę przed retencją", async () => {
    const s = swiat();
    const { id, cookie } = await zalozKonto(s);
    const sprawa = zakonczona(s, id, 2);
    await post(s, `/konto/sprawy/${sprawa}/zachowaj`, cookie);
    await post(s, `/konto/sprawy/${sprawa}/zwolnij`, cookie);
    expect((await post(s, `/konto/sprawy/${sprawa}/zachowaj`, cookie)).status).toBe(200);
    await uruchomRetencje(s.env, { tryb: "wykonaj", teraz: Date.now() + 60 * DOBA });
    expect(odczyt(s, sprawa).result).not.toBeNull();
  });
});

async function kupPlan(s: Swiat, cookie: string, produktId = "konto-premium"): Promise<string> {
  const odp = await wywolaj("/produkty/zamow", {
    method: "POST", body: JSON.stringify({ produkt: produktId, zgody: ZGODY }),
    headers: { "Content-Type": "application/json", Cookie: cookie },
  }, s.db, s.env);
  const z = await odp.json() as { zamowienieId: string; kwotaGr: number; waluta: string };
  await webhook(sesja(z.zamowienieId, produktId, {
    amount_total: z.kwotaGr, currency: z.waluta, subscription: `sub_${z.zamowienieId.slice(0, 6)}`,
  }), s.db);
  return z.zamowienieId;
}

const stanKonta = async (s: Swiat, cookie: string) =>
  (await (await wywolaj("/konto/stan", { headers: { Cookie: cookie } }, s.db, s.env)).json()) as { plan: { id: string } };

describe("Plan konta z zaległą płatnością", () => {
  it("zaległość nie daje karencji: dostęp ustaje w terminie płatności, jak w abonamencie analiz", async () => {
    const s = swiat();
    const { cookie } = await zalozKonto(s);
    const zamowienie = await kupPlan(s, cookie);
    expect(produkt("konto-premium")?.konto).toBeTruthy();
    expect((await stanKonta(s, cookie)).plan.id).toBe("konto-premium");
    s.db.surowa.prepare("UPDATE abonamenty SET status = 'zalegly', oplacony_do = ? WHERE zamowienie_id = ?")
      .run(Date.now() + DOBA, zamowienie);
    // Termin płatności jeszcze nie minął (opłacony okres trwa) — plan działa.
    expect((await stanKonta(s, cookie)).plan.id).toBe("konto-premium");
    s.db.surowa.prepare("UPDATE abonamenty SET oplacony_do = ? WHERE zamowienie_id = ?").run(Date.now() - DOBA, zamowienie);
    // Doba po terminie płatności: bez karencji plan jest wstrzymany do czasu zapłaty.
    expect((await stanKonta(s, cookie)).plan.id).toBe("bezplatne");
  });
});

describe("Drugi plan konta po zmianie adresu konta", () => {
  it("aktywny plan przypisany do konta blokuje zakup, choć abonament ma jeszcze poprzedni adres", async () => {
    const s = swiat();
    const { id } = await zalozKonto(s, "stary@example.com");
    const stare = await signJwt({ sub: id, email: "stary@example.com" }, s.env.JWT_SECRET);
    await kupPlan(s, `ek_session=${stare}`);
    s.db.surowa.prepare("UPDATE users SET email = 'nowy@example.com' WHERE id = ?").run(id);
    const nowe = `ek_session=${await signJwt({ sub: id, email: "nowy@example.com" }, s.env.JWT_SECRET)}`;
    const odp = await wywolaj("/produkty/zamow", {
      method: "POST", body: JSON.stringify({ produkt: "konto-kancelaria", zgody: ZGODY }),
      headers: { "Content-Type": "application/json", Cookie: nowe },
    }, s.db, s.env);
    expect(odp.status).toBe(409);
    expect(await odp.json()).toMatchObject({ kod: "ma_abonament" });
  });
});
