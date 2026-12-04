// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Klient HTTP usługi analiz (engine) danaco-lex.pl (danaco-server, 127.0.0.1:8793).
//
// DLACZEGO TEN ENGINE, A NIE PROXY e-kancelarii — rozstrzygniecie z pomiaru 05.09.2026:
//
//  * `danaco-e-kancelaria-analysis-proxy.service` (danaco-server, 127.0.0.1:3100) przekazuje do `ekancelaria-analysis-service`
//    (danaco-server, 127.0.0.1:8792) z limitem PROXY_LIMIT_CZASU=1900 s i oddzwonieniem na Workera.
//    To potok PLATNEJ analizy sprawy — asynchroniczny, liczony w minutach. Wyszukiwarka
//    ma pierwszy wynik pokazac w 20 s, wiec ten proxy jest narzedziem do innego zadania.
//  * Worker `/internal/lex-omowienie` odpowiada w okolo 3 s, ale jego zrodla NIE MA na
//    zadnym z trzech serwerow (sprawdzone w etapie E3). Petli wielorundowej, walidatora
//    U2 ani maszyny stanow nie da sie wlozyc do czarnej skrzynki, ktorej nie edytujemy.
//  * `danaco-lex-search-service.service` (dawniej `danaco-lex-silnik`, 127.0.0.1:8793) juz przeszukuje baze Danaco LEX przez
//    MCP i oddaje zdania z kotwicami (pomiar z 05.09.2026 przez lacze WireGuard: RTT 25,9 ms,
//    `GET /stan` 200 w 0,111 s; od przeprowadzki 15.09.2026 engine jest na tym samym serwerze). To jedyny engine, ktory robi to, czego wymaga specyfikacja.
//
// LIMIT, KTORY TRZEBA ZNAC: LEX_SILNIK_ROWNOLEGLE=2 i cztery konta modelu, a bieg trwa
// 61,3–97,4 s (pomiar 14:53–14:55 UTC, dwa wywolania). Engine jest wspolny z danaco-lex.pl,
// wiec przepustowosc obu witryn razem to okolo 1,2–2 rozmowy na minute. Dlatego warstwa
// rozmowy NIE czeka na engine z wynikami: repozytoria ida z `szukajWBazie` (2,1 s), a
// omowienie doplywa strumieniem pozniej.

const ADRES = process.env.LEX_ENGINE_URL || "http://127.0.0.1:8793";
const SEKRET = process.env.LEX_ENGINE_SECRET || "";

// Ponad budzet calkowity sesji, bo engine potrafi oddac wynik w 97 s (pomiar 14:53),
// a przy zajetych obu miejscach rownoleglych dochodzi czas w kolejce: bieg z 15:12
// przekroczyl 110 s i wrocil pusty. Wartosc 180 s miesci kolejke i zostaje ponizej
// wlasnego limitu engine (LEX_SILNIK_LIMIT_CZASU=300). Uzytkownik nie czeka na to
// bezczynnie — wyniki repozytoriow stoja na ekranie od 2,6 s.
const LIMIT_MS = Number(process.env.DANACO_LEX_ROZMOWA_ENGINE_LIMIT_MS || 180_000);

export interface ZdanieEngine {
  zdanie: string;
  kotwica: string;
}

export interface WynikEngine {
  odpowiedz: ZdanieEngine[];
  zapytania: Array<{ fraza?: string; zakres?: string; powod?: string }>;
  przepisy: Array<Record<string, unknown>>;
  orzeczenia: Array<Record<string, unknown>>;
  dalej: string[];
  brak_trafien: boolean;
  _meta?: Record<string, unknown>;
}

export interface OdpowiedzEngine {
  ok: boolean;
  kod?: string;
  czas_ms?: number;
  wynik?: WynikEngine;
}

/**
 * Instrukcja granicy U5, doklejana do kazdego wywolania.
 *
 * Regula U5 specyfikacji: model USTALA STAN PRAWNY, nie stosuje prawa do sytuacji
 * uzytkownika. Granicy miedzy bezplatna wyszukiwarka a platna analiza pilnuje ta
 * instrukcja, a nie sam baner na stronie — baner mowi czytelnikowi, instrukcja
 * wiaze model. Jedno bez drugiego nie wystarcza: baner nie powstrzyma modelu przed
 * napisaniem „w Panskiej sprawie nalezy zlozyc pozew do", a instrukcja bez baneru
 * zostawia czytelnika bez ostrzezenia.
 */
export const GRANICA_U5 = [
  "GRANICA ODPOWIEDZI (obowiazuje bezwzglednie):",
  "1. Ustalasz STAN PRAWNY: co stanowia przepisy i jak orzekaja sady w tej kwestii.",
  "2. NIE stosujesz prawa do sytuacji pytajacego. Nie oceniasz jego szans, nie zalecasz",
  "   czynnosci, nie liczysz terminow dla jego sprawy, nie piszesz pism ani wezwan.",
  "3. Nie zwracasz sie do pytajacego w drugiej osobie i nie uzywasz formy „w Panskiej sprawie”.",
  "4. Piszesz w trzeciej osobie o stanie prawnym: „roszczenie przedawnia sie z uplywem lat dwoch”,",
  "   nie „Panskie roszczenie przedawnilo sie”.",
  "5. Kazde zdanie ma kotwice — cytat przepisu w pelnej formie albo sygnature ze zbioru",
  "   zwroconego z bazy. Zdanie bez kotwiki nie trafia na ekran.",
  "6. Terminy, kwoty i daty podajesz LICZBOWO. Rozbieznosc orzecznictwa nazywasz wprost,",
  "   nigdy jej nie usredniasz.",
].join("\n");

export interface WywolanieEngine {
  pytanie: string;
  zakres?: string;
  kontekst?: string;
  /** Przerwanie po rozłączeniu klienta zwalnia jedno z dwóch miejsc engine. */
  sygnal?: AbortSignal;
}

export async function wywolajEngine(dane: WywolanieEngine): Promise<OdpowiedzEngine> {
  if (!SEKRET) return { ok: false, kod: "brak_konfiguracji" };
  const przerwij = new AbortController();
  const zegar = setTimeout(() => przerwij.abort(), LIMIT_MS);
  const sygnal = dane.sygnal ? AbortSignal.any([przerwij.signal, dane.sygnal]) : przerwij.signal;
  if (dane.sygnal?.aborted) {
    clearTimeout(zegar);
    return { ok: false, kod: "przerwane" };
  }
  try {
    const res = await fetch(`${ADRES}/szukaj`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Lex-Sekret": SEKRET },
      body: JSON.stringify({
        pytanie: dane.pytanie,
        zakres: dane.zakres || "wszystko",
        kontekst: [GRANICA_U5, dane.kontekst || ""].filter(Boolean).join("\n\n").slice(0, 2000),
        agent: "e-kancelaria",
      }),
      signal: sygnal,
      cache: "no-store",
    });
    const koperta = (await res.json().catch(() => ({}))) as OdpowiedzEngine;
    if (!res.ok || !koperta.ok || !koperta.wynik) {
      return { ok: false, kod: koperta.kod || `http_${res.status}` };
    }
    return koperta;
  } catch {
    return { ok: false, kod: dane.sygnal?.aborted ? "przerwane" : "przekroczony_czas" };
  } finally {
    clearTimeout(zegar);
  }
}

/** `GET /stan` engine — do sprawdzenia, czy w ogole warto zaczynac rozmowe. */
export async function stanEngine(): Promise<{ w_toku: number; profile: number; proxy: string } | null> {
  try {
    const res = await fetch(`${ADRES}/stan`, { signal: AbortSignal.timeout(3000), cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as { w_toku: number; profile: number; proxy: string };
  } catch {
    return null;
  }
}

/**
 * Instrukcja rundy poprawki. Kontrakt (`walidator_u2.rekomendacja`) przewiduje
 * DOKLADNIE JEDNA runde poprawki przed twardym odrzuceniem calego omowienia.
 * Do 15:30 warstwa rozmowy deklarowala `poprawek: 1`, a poprawki NIE ROBILA —
 * pole klamalo. Teraz runda jest wykonywana naprawde, a licznik podaje jej wynik.
 *
 * Poprawka nie podpowiada tresci. Mowi, KTORYCH sekcji brakuje i z jakiego zbioru
 * wolno brac oparcie — zbior jest wyliczony z rejestru serwerowego, wiec model nie
 * moze go rozszerzyc wlasna pamiecia.
 */
export function instrukcjaPoprawki(
  braki: string[],
  sygnatury: string[],
  artykuly: string[],
): string {
  return [
    "POPRAWKA POPRZEDNIEJ ODPOWIEDZI. Kontrola zrodel ja odrzucila.",
    "Powod: " + braki.join("; ") + ".",
    "",
    "Odpowiedz ma zawierac po jednym zdaniu na kazda z czterech pozycji:",
    "1. USTALENIE - co wynika ze zrodel.",
    "2. PODSTAWA - na jakim przepisie to stoi (kotwica = cytat przepisu).",
    "3. WARUNEK - od czego to zalezy (jezeli / o ile / chyba ze).",
    "4. ORZECZNICTWO - jak orzekaja sady (kotwica = SYGNATURA, nie przepis).",
    "",
    "Kazde zdanie ma kotwice. Zdanie 4 MUSI miec kotwice bedaca sygnatura.",
    sygnatury.length
      ? "Sygnatury, ktorych wolno uzyc (innych nie ma w materiale): " + sygnatury.join("; ") + "."
      : "W materiale nie ma ani jednej sygnatury - napisz to wprost w zdaniu 4 i nie podawaj zadnej.",
    artykuly.length ? "Przepisy z materialu: " + artykuly.join("; ") + "." : "",
    "Terminy, kwoty i daty podajesz liczbowo.",
  ]
    .filter(Boolean)
    .join("\n");
}
