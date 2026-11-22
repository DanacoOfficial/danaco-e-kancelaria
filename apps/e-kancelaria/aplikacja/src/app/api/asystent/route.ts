// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { pochodzenieWitryny } from "@/lib/strefa-klienta";
import { ANALIZA, policzWywolanie, zapiszZuzycie, znacznikUslugi, type PomiarWywolania } from "@/lib/uslugi-ai";
import { asystentCliWlaczony, zapytajAsystentaCli, LIMIT_ASYSTENTA_CLI_MS } from "@/lib/asystent-cli";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Pływający czat witryny („Pan Paragraf"), nie płatna analiza sprawy.
 * Od 07.10.2026 idzie przez Claude Code CLI (`@/lib/asystent-cli`); Worker
 * (`/internal/czat`, API Anthropic) zostaje tylko, gdy CLI nie jest ustawione.
 */
// Granice techniczne rozmiaru żądania (nie limity biznesowe). Przekroczenie
// pytania kończy się jawnym komunikatem; kontekst rozmowy (historia) jest
// przycinany do najnowszych wpisów, bo to wyłącznie kontekst, nie dane klienta.
const MAX_PYTANIE = 8000;
const MAX_HISTORIA = 20;
const MAX_ZNAKOW_WPISU_HISTORII = 4000;

function adres(req: NextRequest): string {
  // Caddy wpisuje X-Real-IP z adresu klienta (za Cloudflare: trusted_proxies);
  // pierwszy element X-Forwarded-For podaje sam klient, więc nie jest wiarygodny.
  const rzeczywisty = req.headers.get("x-real-ip");
  if (rzeczywisty) return rzeczywisty.trim();
  const f = req.headers.get("x-forwarded-for") || "";
  const czlony = f.split(",").map((x) => x.trim()).filter(Boolean);
  return czlony.length ? czlony[czlony.length - 1] : "nieznany";
}

export async function POST(req: NextRequest) {
  const start = Date.now();
  const origin = req.headers.get("origin") || "";
  if (origin && !pochodzenieWitryny(origin)) {
    return NextResponse.json({ ok: false, error: "Niedozwolone żądanie" }, { status: 403 });
  }

  const stan = policzWywolanie(ANALIZA, adres(req));
  if (stan.przekroczony === "okno") {
    await zapiszZuzycie(ANALIZA, { trasa: "/api/asystent", kod: "za_duzo_zapytan", stan });
    return NextResponse.json(
      { ok: false, error: "Za dużo pytań w krótkim czasie. Spróbuj za chwilę." },
      { status: 429 },
    );
  }
  let body: { pytanie?: string; historia?: unknown; strona?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Nieprawidłowe żądanie" }, { status: 400 });
  }

  const pytanie = String(body.pytanie || "").trim();
  if (!pytanie) return NextResponse.json({ ok: false, error: "Puste pytanie" }, { status: 400 });
  if (pytanie.length > MAX_PYTANIE) {
    return NextResponse.json(
      { ok: false, error: `Pytanie jest zbyt długie (najwyżej ${MAX_PYTANIE} znaków). Skróć je albo podziel na części.` },
      { status: 413 },
    );
  }

  const historia = Array.isArray(body.historia)
    ? (body.historia as Array<{ rola?: string; tresc?: string }>)
        .slice(-MAX_HISTORIA)
        .map((w) => ({
          rola: w?.rola === "uzytkownik" ? "uzytkownik" : "asystent",
          tresc: String(w?.tresc || "").slice(0, MAX_ZNAKOW_WPISU_HISTORII),
        }))
    : [];

  if (asystentCliWlaczony()) {
    const przerwijCli = new AbortController();
    const zegarCli = setTimeout(() => przerwijCli.abort(), LIMIT_ASYSTENTA_CLI_MS);
    try {
      const wynik = await zapytajAsystentaCli(
        { pytanie, historia, strona: String(body.strona || "").slice(0, 120), tryb: "czat" },
        przerwijCli.signal,
      );
      await zapiszZuzycie(ANALIZA, {
        trasa: "/api/asystent",
        kod: wynik.ok ? "ok" : `cli_${wynik.kod || wynik.status}`,
        czasMs: Date.now() - start,
        znakowWejscia: pytanie.length,
        znakowOdpowiedzi: wynik.odpowiedz?.length,
        stan,
        pomiar: { model: wynik.model },
      });
      if (!wynik.ok || !wynik.odpowiedz) {
        const status = wynik.kod === "przekroczony_czas" ? 504 : 503;
        return NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny", kod: wynik.kod }, { status });
      }
      return NextResponse.json({ ok: true, odpowiedz: wynik.odpowiedz });
    } catch {
      const czas = przerwijCli.signal.aborted;
      await zapiszZuzycie(ANALIZA, { trasa: "/api/asystent", kod: czas ? "przekroczony_czas" : "cli_nieosiagalny", czasMs: Date.now() - start, stan });
      return czas
        ? NextResponse.json({ ok: false, error: "Asystent nie odpowiedział na czas" }, { status: 504 })
        : NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
    } finally {
      clearTimeout(zegarCli);
    }
  }

  if (!ANALIZA.sekret) {
    await zapiszZuzycie(ANALIZA, { trasa: "/api/asystent", kod: "brak_klucza", stan });
    return NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
  }

  const przerwij = new AbortController();
  const zegar = setTimeout(() => przerwij.abort(), 30_000);
  try {
    const res = await fetch(`${ANALIZA.adres}/internal/czat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Secret": ANALIZA.sekret,
        "X-Danaco-Usluga": ANALIZA.nazwa,
      },
      body: JSON.stringify({
        pytanie,
        historia,
        strona: String(body.strona || "").slice(0, 120),
        ...znacznikUslugi(ANALIZA),
      }),
      signal: przerwij.signal,
    });
    const dane = (await res.json().catch(() => ({}))) as { ok?: boolean; odpowiedz?: string; pomiar?: PomiarWywolania };
    if (!res.ok || !dane.ok || !dane.odpowiedz) {
      await zapiszZuzycie(ANALIZA, {
        trasa: "/api/asystent",
        kod: `odmowa_${res.status}`,
        czasMs: Date.now() - start,
        stan,
      });
      return NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
    }
    await zapiszZuzycie(ANALIZA, {
      trasa: "/api/asystent",
      kod: "ok",
      czasMs: Date.now() - start,
      znakowWejscia: pytanie.length,
      znakowOdpowiedzi: dane.odpowiedz.length,
      stan,
      pomiar: dane.pomiar,
    });
    return NextResponse.json({ ok: true, odpowiedz: dane.odpowiedz });
  } catch {
    const czas = przerwij.signal.aborted;
    await zapiszZuzycie(ANALIZA, {
      trasa: "/api/asystent",
      kod: czas ? "przekroczony_czas" : "worker_nieosiagalny",
      czasMs: Date.now() - start,
      stan,
    });
    return czas
      ? NextResponse.json({ ok: false, error: "Asystent nie odpowiedział na czas" }, { status: 504 })
      : NextResponse.json({ ok: false, error: "Asystent chwilowo niedostępny" }, { status: 503 });
  } finally {
    clearTimeout(zegar);
  }
}
