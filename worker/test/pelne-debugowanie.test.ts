import { afterEach, describe, expect, it, vi } from "vitest";
import { signJwt } from "../src/lib/auth";
import { uruchomRetencje } from "../src/lib/retencja";
import { atrapaFetch, bazaD1, dodajSprawe, srodowisko, type BazaTestowa } from "./atrapy";
import { wiersz, wywolaj } from "./sprzedaz";
import type { Env } from "../src/index";

// Testy regresyjne błędów z pełnego debugowania 08.10.2026 (raport: pelne-debugowanie-postep.md w katalogu sesji).

afterEach(() => vi.unstubAllGlobals());

const DOBA = 24 * 60 * 60 * 1000;

interface Swiat { db: BazaTestowa; env: Env }

function swiat(): Swiat {
  const db = bazaD1();
  atrapaFetch();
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
