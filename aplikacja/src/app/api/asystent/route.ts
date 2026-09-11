import { NextRequest, NextResponse } from "next/server";
import { ANALIZA, policzWywolanie, zapiszZuzycie, znacznikUslugi, type PomiarWywolania } from "@/lib/uslugi-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Trasa pływającego czatu w oknie witryny („Pan Paragraf"), nie płatnej
 * analizy sprawy — ta idzie mostem na 3100 do silnika CLI.
 *
 * Czat wychodzi do Workera na `/internal/czat`, a Worker woła model wprost
 * przez Anthropic API. Silnik CLI startuje Claude Code na każde pytanie i
 * odpowiadał w około 16 sekund, co w rozmowie jest wiecznością.
 *
 * ROZJAZD DEKLARACJI I PRZEBIEGU (ustalone pomiarem 11.09.2026): trasa liczy
 * zużycie na usłudze `ANALIZA`, która deklaruje Opus 5 w trybie low i brak
 * limitu odpowiedzi, a Worker obsługuje to wywołanie modelem Haiku 4.5 z
 * limitem 400 tokenów — pól `model`, `tryb` i `max_tokens` z ładunku nie
 * czyta. Do rozstrzygnięcia przez Operatora: albo Worker ma honorować
 * deklarację, albo deklaracja ma opisywać Haiku. Dziennik zużycia zapisuje
 * od 11.09.2026 obie wartości osobno, więc nie wprowadza już w błąd.
 */
const MAX_PYTANIE = 1500;
const MAX_HISTORIA = 6;

function adres(req: NextRequest): string {
  // nginx wpisuje X-Real-IP z adresu polaczenia; pierwszy element X-Forwarded-For
  // podaje sam klient, wiec limit dalo sie obejsc dowolna wartoscia naglowka.
  const rzeczywisty = req.headers.get("x-real-ip");
  if (rzeczywisty) return rzeczywisty.trim();
  const f = req.headers.get("x-forwarded-for") || "";
  const czlony = f.split(",").map((x) => x.trim()).filter(Boolean);
  return czlony.length ? czlony[czlony.length - 1] : "nieznany";
}

export async function POST(req: NextRequest) {
  const start = Date.now();
  const origin = req.headers.get("origin") || "";
  const wlasny = process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app";
  if (origin && !origin.startsWith(wlasny)) {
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
  if (stan.przekroczony === "doba") {
    await zapiszZuzycie(ANALIZA, { trasa: "/api/asystent", kod: "limit_dzienny", stan });
    return NextResponse.json(
      {
        ok: false,
        error: "Wyczerpany dzienny limit rozmowy z asystentem. Napisz przez formularz kontaktowy.",
      },
      { status: 429 },
    );
  }

  let body: { pytanie?: string; historia?: unknown; strona?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Nieprawidłowe żądanie" }, { status: 400 });
  }

  const pytanie = String(body.pytanie || "").trim().slice(0, MAX_PYTANIE);
  if (!pytanie) return NextResponse.json({ ok: false, error: "Puste pytanie" }, { status: 400 });

  const historia = Array.isArray(body.historia)
    ? (body.historia as Array<{ rola?: string; tresc?: string }>)
        .slice(-MAX_HISTORIA)
        .map((w) => ({
          rola: w?.rola === "uzytkownik" ? "uzytkownik" : "asystent",
          tresc: String(w?.tresc || "").slice(0, 500),
        }))
    : [];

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
    await zapiszZuzycie(ANALIZA, {
      trasa: "/api/asystent",
      kod: "przekroczony_czas",
      czasMs: Date.now() - start,
      stan,
    });
    return NextResponse.json({ ok: false, error: "Asystent nie odpowiedział na czas" }, { status: 504 });
  } finally {
    clearTimeout(zegar);
  }
}
