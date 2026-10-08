import { NextRequest, NextResponse } from "next/server";
import { uzytkownikSesji } from "@/lib/sesja";
import { zuzyjZapytanieAi } from "@/lib/limit-lex-ai";
import { BUDZET } from "@/lib/rozmowa-kontrakt";
import { pobierzSesje } from "@/lib/rozmowa-sesja";
import { zbudujStrumien } from "@/lib/rozmowa-strumien";
import { blad, granicaZapytan, sprawdzZrodlo, NAGLOWKI_SSE } from "@/lib/rozmowa-brama";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Odpowiedź na pytanie doprecyzowujące ORAZ pole kontynuacji — kontrakt.json
 * -> transport.trasy.odpowiedz_na_pytanie i .doprecyzowanie.
 *
 * Bramka sesji stoi tu tak samo jak na trasie otwierającej: sam identyfikator
 * sesji nie jest przepustką, bo trafiłby do niego każdy, kto go podejrzy.
 *
 * Reguła kontraktu: dokładnie jedno z `wybrana_opcja` / `tekst` / `pominieto=true`.
 * `pominieto` uruchamia wyszukiwanie WARIANTOWE — bez zawężenia, oznaczone
 * w odpowiedzi polem `wariantowe`. To jest „szukaj mimo to”: przycisk nigdy nie
 * znika, więc pytanie nie może zablokować użytkownikowi drogi do wyników.
 */
export async function POST(req: NextRequest) {
  const obce = sprawdzZrodlo(req);
  if (obce) return obce;

  // Rozmowa należy do konta, które ją otworzyło (SEC-06): potrzebny identyfikator, nie sam fakt zalogowania.
  const uzytkownik = await uzytkownikSesji();
  if (!uzytkownik) {
    return blad("wymagane_konto", "Rozmowa z bazą wymaga konta", 401);
  }

  const limit = granicaZapytan(req, "rozmowa-odpowiedz");
  if (limit) return limit;

  let cialo: {
    id_sesji?: string;
    id_pytania?: string;
    wybrana_opcja?: string | null;
    tekst?: string | null;
    pominieto?: boolean;
    /** Pole kontynuacji: nowa fraza w tej samej sesji (stan `doprecyzowanie`). */
    doprecyzowanie?: string | null;
  };
  try {
    cialo = (await req.json()) as typeof cialo;
  } catch {
    return blad("zle_zadanie", "Nieprawidłowe żądanie", 400);
  }

  const sesja = pobierzSesje(String(cialo.id_sesji || ""), uzytkownik);
  if (!sesja) {
    // Kontrakt: sesja nieznana, wygasla albo cudza -> 410, zeby klient odroznil ja od
    // bledu skladni i mogl zaczac rozmowe od nowa; cudza nie zdradza swojego istnienia.
    return blad("sesja_wygasla", "Ta rozmowa wygasła. Zacznij ją od nowa.", 410);
  }

  const doprecyzowanie = String(cialo.doprecyzowanie || "").trim().slice(0, 500);

  // Ścieżka 1 — pole kontynuacji. Nowa fraza w tej samej sesji: rejestr trafień
  // zostaje, więc przypisy z poprzednich tur nadal się rozwiązują. Nowa fraza to nowe
  // zapytanie AI (limit planu, zapytania jednorazowe albo kredyty); odpowiedź na pytanie
  // doprecyzowujące należy do zapytania już rozliczonego.
  if (doprecyzowanie) {
    const zuzycie = await zuzyjZapytanieAi("rozmowa-doprecyzowanie");
    if (!zuzycie.ok) return blad(zuzycie.kod, zuzycie.komunikat, zuzycie.status);
    sesja.stan = "doprecyzowanie";
    sesja.rund = 0;
    sesja.pytanie_otwarte = null;
    return new Response(zbudujStrumien(sesja, { kontynuacja: true, dopisek: doprecyzowanie, poNiepowodzeniu: zuzycie.zwroc }), {
      headers: { ...NAGLOWKI_SSE, "X-Id-Sesji": sesja.id },
    });
  }

  // Ścieżka 2 — odpowiedź na pytanie doprecyzowujące.
  const pytanie = sesja.pytanie_otwarte;
  if (!pytanie || pytanie.id_pytania !== String(cialo.id_pytania || "")) {
    return blad("nieznane_pytanie", "To pytanie nie jest już otwarte.", 400);
  }

  const wybrana = cialo.wybrana_opcja ? String(cialo.wybrana_opcja).slice(0, 120) : "";
  const tekst = cialo.tekst ? String(cialo.tekst).trim().slice(0, 500) : "";
  const pominieto = cialo.pominieto === true;
  const podanych = [wybrana, tekst, pominieto ? "x" : ""].filter(Boolean).length;
  if (podanych !== 1) {
    return blad(
      "zle_zadanie",
      "Podaj dokładnie jedno: wybraną opcję, własny tekst albo pominięcie.",
      400,
    );
  }

  // Przeterminowane pytanie nie blokuje sesji — kontrakt każe wtedy przejść do
  // wyszukiwania wariantowego, a nie odesłać użytkownika z błędem.
  const przeterminowane = Date.now() - pytanie.wystawione_ms > BUDZET.pytanie_ttl_s * 1000;

  sesja.pytanie_otwarte = null;
  sesja.rund = 0;
  sesja.stan = "odpowiedz_uzytkownika";

  if (pominieto || przeterminowane) {
    sesja.wariantowe = true;
    return new Response(zbudujStrumien(sesja, { kontynuacja: true, pominieto: true }), {
      headers: { ...NAGLOWKI_SSE, "X-Id-Sesji": sesja.id },
    });
  }

  if (wybrana) {
    // Wybór zawęża ZBIÓR, nie tylko opis — dokładnie to obiecywało pole `skutek`.
    if (pytanie.wymiar === "sad_typ") {
      sesja.filtry = { ...sesja.filtry, sad_typ: [wybrana] };
    } else {
      // Zawężenie po akcie prawnym: API filtruje wyłącznie orzecznictwo, więc
      // akt wchodzi do frazy, a nie do pola filtra. Nazwane wprost, żeby nikt
      // nie czytał tego jako filtra bazy — patrz braki API w kontrakcie.
      sesja.fraza = `${sesja.fraza} ${wybrana}`.trim().slice(0, 2000);
    }
  }

  return new Response(
    zbudujStrumien(sesja, { kontynuacja: true, dopisek: tekst || undefined }),
    { headers: { ...NAGLOWKI_SSE, "X-Id-Sesji": sesja.id } },
  );
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: "Odpowiedź przyjmuje POST", kod: "zla_metoda" },
    { status: 405, headers: { Allow: "POST" } },
  );
}
