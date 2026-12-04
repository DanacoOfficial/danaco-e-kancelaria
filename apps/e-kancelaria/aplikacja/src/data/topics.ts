// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Legal topic clusters — Tier 1 Faza A (3 topics).
 *
 * Each topic becomes a dynamic route segment: `/[topic]/[miasto]`.
 * Faza A is intentionally narrow — 3 high-intent topics × 5 cities = 15 pages.
 * Rationale: validate indexation and ranking trajectory in GSC BEFORE scaling.
 *
 * Faza D (week 12) expands to 15 topics × 50 cities = 750 pages.
 *
 * Each topic defines:
 * - `slug` — URL segment (ASCII, no diacritics)
 * - `titleTemplate` / `descriptionTemplate` — used by generateMetadata
 * - `h1Template` — the stable H1 rendered SSR on the page
 * - `intro` — opening ~150 words with a `{{city}}` placeholder
 * - `steps` — numbered "how to" list, renders differently per topic
 * - `faqs` — 3 generic Q&A + 2 generic slots that get city-specific text
 *            injected at render time
 * - `courtType` — whether this topic is handled by sąd rejonowy or okręgowy
 * - `keywords` — primary + secondary keyword cluster for metadata
 *
 * The templated copy is intentionally boring prose. Uniqueness per page comes
 * from the DATA injected at render time: local court name, local address,
 * local postal code, nearest cities. That's what keeps Google from treating
 * 750 near-identical pages as a doorway farm.
 */

import { MINUT_ANALIZY, MIN_ANALIZY } from "./czas-realizacji";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM } from "./plans";

export type CourtType = "rejonowy" | "okregowy";

export interface TopicFaq {
  question: string;
  answer: string;
}

export interface Topic {
  slug: string;
  /** Display name in nominative */
  name: string;
  /** Short display name for breadcrumbs */
  shortName: string;
  /**
   * Forma do zwrotu „sprawy ___”. shortName jest w mianowniku, wiec podstawiony
   * wprost dawal „sprawy rozwod”. To pole trzyma poprawna forme przymiotnikowa.
   */
  nazwaSpraw: string;
  /** H1 template — `{{city}}` → city.nameLocative, `{{City}}` → city.name */
  h1Template: string;
  /** Meta title template */
  titleTemplate: string;
  /** Meta description template (≤ 160 chars) */
  descriptionTemplate: string;
  /** Opening paragraph ~150 words */
  intro: string;
  /** Which court has jurisdiction for this topic */
  courtType: CourtType;
  /** Statutory filing fee in PLN (from ustawa o kosztach sądowych w sprawach cywilnych) */
  filingFeePln: number;
  /** Numbered steps — stable text, but at render time the court address is injected */
  steps: string[];
  /** Generic FAQs (city-agnostic). City-specific FAQs are built at render time. */
  faqs: TopicFaq[];
  /** Keyword cluster */
  keywords: string[];
}

export const topics: Topic[] = [
  {
    slug: "rozwod",
    name: "Rozwód",
    shortName: "Rozwód",
    nazwaSpraw: "rozwodowe",
    h1Template: `Rozwód {{city}} — pozew, koszty, gotowe pismo w ${MINUT_ANALIZY}`,
    titleTemplate: "Pozew o rozwód {{city}}",
    descriptionTemplate:
      `Pozew o rozwód {{city}}: opłata sądowa 600 zł, sąd okręgowy dla {{cityGenitive}}. Z orzekaniem o winie lub bez. Gotowe pismo online w ${MIN_ANALIZY}, od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto.`,
    intro:
      `Rozwód {{city}} — sprawy rozwodowe z orzekaniem lub bez orzekania o winie trafiają do sądu okręgowego. Przygotowanie profesjonalnego pozwu o rozwód wymaga znajomości procedury, wskazania podstawy prawnej oraz prawidłowego sformułowania żądania. Platforma e-kancelaria.app analizuje sytuację faktyczną i generuje gotowe pismo procesowe zawierające petitum, komparycję, uzasadnienie oraz wykaz dowodów — w ~${MINUT_ANALIZY}, bez konieczności wizyty u prawnika. Koszt: od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto za gotowy pozew. Sąd właściwy miejscowo dla mieszkańców {{City}} ustala się według ostatniego wspólnego miejsca zamieszkania małżonków, jeżeli choć jedno z nich nadal mieszka w okręgu tego sądu (art. 41 KPC) — co dla osób z {{cityGenitive}} w praktyce oznacza wskazanie właściwego sądu okręgowego.`,
    courtType: "okregowy",
    filingFeePln: 600,
    steps: [
      "Wypełnij krótki formularz — opisz swoją sytuację, podaj dane małżonków i ewentualne wspólne dzieci.",
      "System wygeneruje analizę prawną z rekomendacją: rozwód z orzekaniem czy bez orzekania o winie.",
      "Otrzymasz kompletny pozew: petitum, komparycję, uzasadnienie, wykaz dowodów i wniosek o zwolnienie od kosztów (jeśli dotyczy).",
      "Opłać pozew w sądzie — opłata stała wynosi 600 zł (art. 26 ust. 1 pkt 1 UKSC).",
      "Złóż pozew w biurze podawczym właściwego sądu okręgowego albo wyślij listem poleconym na adres podany poniżej.",
      "Czekaj na pierwszy termin rozprawy — w sprawach bez orzekania o winie postępowanie potrafi zakończyć się na jednej rozprawie.",
    ],
    faqs: [
      {
        question: "Ile kosztuje pozew o rozwód?",
        answer:
          "Stała opłata sądowa od pozwu o rozwód wynosi 600 zł (art. 26 ust. 1 pkt 1 ustawy o kosztach sądowych w sprawach cywilnych). W razie ubóstwa można wnieść o zwolnienie od kosztów.",
      },
      {
        question: "Rozwód z orzekaniem o winie czy bez?",
        answer:
          "Bez orzekania o winie — postępowanie szybsze i tańsze, zakończenie często na jednej rozprawie. Z orzekaniem o winie — postępowanie dłuższe, ale przy uznaniu drugiego małżonka za wyłącznie winnego i istotnym pogorszeniu sytuacji materialnej możliwość żądania alimentów niezależnie od niedostatku (art. 60 § 2 KRO).",
      },
      {
        question: "Jak długo trwa sprawa rozwodowa?",
        answer:
          "Sprawy bez orzekania o winie i bez sporu o dzieci — średnio 3–6 miesięcy. Sprawy z orzekaniem o winie lub sporem o dzieci — od kilku miesięcy do kilku lat.",
      },
    ],
    keywords: [
      "rozwód",
      "pozew rozwodowy",
      "rozwód z orzekaniem o winie",
      "rozwód bez orzekania o winie",
      "ile kosztuje rozwód",
      "jak napisać pozew o rozwód",
    ],
  },
  {
    slug: "nakaz-zaplaty",
    name: "Sprzeciw od nakazu zapłaty",
    shortName: "Nakaz zapłaty",
    nazwaSpraw: "o zapłatę",
    h1Template: `Sprzeciw od nakazu zapłaty {{city}} — gotowe pismo w ${MINUT_ANALIZY}`,
    titleTemplate: "Sprzeciw od nakazu zapłaty {{city}}",
    descriptionTemplate:
      `Nakaz zapłaty {{city}}? Masz 14 dni na sprzeciw. Analiza zarzutów (przedawnienie, brak umowy), gotowe pismo procesowe online w ${MIN_ANALIZY} od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto.`,
    intro:
      "Sprzeciw od nakazu zapłaty {{city}} — nakaz zapłaty w postępowaniu upominawczym (lub elektronicznym z EPU w Lublinie) to orzeczenie sądowe, które — jeśli nie zostanie zaskarżone w terminie — ma skutki prawomocnego wyroku (art. 480² § 4 KPC) i podlega egzekucji komorniczej. Jeśli mieszkasz {{city}} i masz doręczony nakaz wydany w postępowaniu upominawczym, masz 14 dni (dwa tygodnie) od doręczenia na złożenie sprzeciwu (art. 480² § 2 pkt 1 KPC). Uchybiony termin można przywrócić tylko na wniosek, jeżeli uchybienie nastąpiło bez Twojej winy (art. 168–169 KPC) — nie warto więc z nim zwlekać. Platforma e-kancelaria.app przeanalizuje nakaz, zweryfikuje roszczenie pod kątem zarzutów (przedawnienie, brak umowy, nienależne świadczenie) i wygeneruje kompletny sprzeciw z petitum, uzasadnieniem i wnioskami dowodowymi — gotowy do złożenia w sądzie, który wydał nakaz (art. 480³ § 1 KPC), albo do wysłania listem poleconym.",
    courtType: "rejonowy",
    filingFeePln: 0,
    steps: [
      "Wgraj nakaz zapłaty (PDF lub zdjęcie telefonem) — system odczyta strony i wysokość roszczenia.",
      "Odpowiedz na 4 pytania: z jakiego tytułu jest roszczenie, czy znasz wierzyciela, czy była podpisana umowa, czy przychodziły wezwania.",
      "System przeanalizuje zasadność zarzutów (przedawnienie, brak umowy, nienależne świadczenie) i wygeneruje sprzeciw.",
      "Otrzymasz komplet: sprzeciw z petitum i uzasadnieniem, wnioski dowodowe, instrukcję złożenia w sądzie, który wydał nakaz.",
      "Sprzeciw od nakazu zapłaty w postępowaniu upominawczym NIE wymaga opłaty sądowej — wystarczy go złożyć lub wysłać listem poleconym do sądu, który wydał nakaz.",
      "Masz 14 dni od doręczenia nakazu na podjęcie działania — po bezskutecznym upływie terminu nakaz ma skutki prawomocnego wyroku i podlega egzekucji (uchybiony termin można przywrócić tylko na wniosek, jeżeli stało się to bez Twojej winy).",
    ],
    faqs: [
      {
        question: "Ile mam dni na sprzeciw od nakazu zapłaty?",
        answer:
          "14 dni (dwa tygodnie) od dnia doręczenia nakazu wydanego w postępowaniu upominawczym (art. 480² § 2 pkt 1 KPC); w postępowaniu nakazowym termin na zarzuty wynosi miesiąc (art. 480² § 2 pkt 3 KPC). Po bezskutecznym upływie terminu nakaz ma skutki prawomocnego wyroku i można wszcząć egzekucję komorniczą; uchybiony termin można przywrócić tylko na wniosek, jeżeli uchybienie nastąpiło bez winy strony (art. 168–169 KPC).",
      },
      {
        question: "Czy sprzeciw od nakazu zapłaty jest płatny?",
        answer:
          "Nie. Sprzeciw od nakazu zapłaty w postępowaniu upominawczym nie podlega opłacie sądowej — wystarczy go prawidłowo sporządzić i złożyć.",
      },
      {
        question: "Co się stanie, jeśli nie złożę sprzeciwu?",
        answer:
          "Po upływie 14 dni nakaz ma skutki prawomocnego wyroku (art. 480² § 4 KPC). Wierzyciel może wystąpić do komornika o wszczęcie egzekucji — zajęcie rachunku bankowego, wynagrodzenia i majątku.",
      },
    ],
    keywords: [
      "sprzeciw od nakazu zapłaty",
      "nakaz zapłaty 14 dni",
      "nakaz zapłaty co robić",
      "jak napisać sprzeciw",
      "sprzeciw wzór",
      "nakaz zapłaty EPU",
    ],
  },
  {
    slug: "alimenty",
    name: "Alimenty",
    shortName: "Alimenty",
    nazwaSpraw: "alimentacyjne",
    h1Template: "Alimenty {{city}} — pozew o alimenty, zmiana, egzekucja",
    titleTemplate: "Pozew o alimenty {{city}}",
    descriptionTemplate:
      `Alimenty na dziecko {{city}}: pozew zwolniony z opłaty sądowej. Wyliczamy kwotę i przygotowujemy pismo w ${MIN_ANALIZY}. Sąd rodzinny dla {{cityGenitive}}. Od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto.`,
    intro:
      "Alimenty {{city}} — pozew o alimenty na dziecko składa się do sądu rejonowego, wydziału rodzinnego, właściwego dla miejsca zamieszkania osoby uprawnionej (czyli dziecka). Dla mieszkańców {{cityGenitive}} oznacza to sąd rejonowy wskazany poniżej. Sprawy alimentacyjne dotyczące dzieci są zwolnione od opłaty sądowej (art. 96 ust. 1 pkt 2 UKSC) — wystarczy prawidłowo napisany pozew. Platforma e-kancelaria.app przygotuje kompletny pozew uwzględniający usprawiedliwione potrzeby dziecka (mieszkanie, wyżywienie, odzież, edukacja, opieka medyczna, rozrywka) oraz zarobkowe i majątkowe możliwości rodzica zobowiązanego. W uzasadnieniu zostaną zawarte argumenty dotyczące zmian sytuacji (urodzenie kolejnego dziecka, utrata pracy, choroba) — jeśli chodzi o zmianę wysokości już zasądzonych alimentów.",
    courtType: "rejonowy",
    filingFeePln: 0,
    steps: [
      "Podaj dane dziecka i obu rodziców, wiek dziecka, miesięczne koszty utrzymania.",
      "Opisz sytuację majątkową i zawodową rodzica zobowiązanego — to kluczowe dla wyliczenia możliwej kwoty.",
      "System wyliczy usprawiedliwione potrzeby i możliwości zarobkowe, wyznaczając rekomendowaną kwotę alimentów.",
      "Otrzymasz kompletny pozew: petitum z żądaną kwotą, uzasadnienie z wyliczeniem, wnioski dowodowe.",
      "Pozew o alimenty na dziecko jest ZWOLNIONY od opłaty sądowej — po prostu złóż go w sądzie rejonowym.",
      "Sąd właściwy to sąd rejonowy (wydział rodzinny) miejsca zamieszkania dziecka — dla osób z {{cityGenitive}} patrz adres poniżej.",
    ],
    faqs: [
      {
        question: "Czy pozew o alimenty jest płatny?",
        answer:
          "Nie. Powództwo o alimenty dla dziecka jest w całości zwolnione od opłaty sądowej (art. 96 ust. 1 pkt 2 ustawy o kosztach sądowych w sprawach cywilnych).",
      },
      {
        question: "Gdzie złożyć pozew o alimenty?",
        answer:
          "W sądzie rejonowym (wydział rodzinny) właściwym dla miejsca zamieszkania uprawnionego — czyli dziecka. Właściwość miejscową ustala się według aktualnego adresu dziecka.",
      },
      {
        question: "Jaka kwota alimentów może zostać zasądzona?",
        answer:
          "Sąd ustala kwotę na podstawie dwóch czynników: usprawiedliwionych potrzeb dziecka (mieszkanie, wyżywienie, edukacja, zdrowie) oraz zarobkowych i majątkowych możliwości rodzica zobowiązanego. Nie ma sztywnej tabeli.",
      },
    ],
    keywords: [
      "alimenty",
      "pozew o alimenty",
      "alimenty na dziecko",
      "ile alimentów",
      "zmiana alimentów",
      "pozew alimentacyjny wzór",
    ],
  },
  {
    slug: "windykacja",
    name: "Windykacja",
    shortName: "Windykacja",
    nazwaSpraw: "windykacyjne",
    h1Template: "Windykacja {{city}} — jak się bronić, przedawnienie, komornik",
    titleTemplate: "Windykacja {{city}}: jak się bronić",
    descriptionTemplate:
      `Windykator straszy {{city}}? Sprawdź przedawnienie (6 lat / 3 lata) i swoje prawa. Gotowa odpowiedź na wezwanie lub sprzeciw — pomoc online od ${NAJTANSZY_PAKIET.price} zł netto.`,
    intro:
      "Windykacja {{city}} — wezwania do zapłaty od firm windykacyjnych dotyczą często roszczeń przedawnionych (6 lat ogólny, 3 lata dla świadczeń okresowych) lub cesji wierzytelności, w których firma nie dysponuje pełną dokumentacją. Platforma e-kancelaria.app analizuje podstawę prawną roszczenia, sprawdza ewentualne przedawnienie (art. 118 KC) oraz wykrywa naruszenia — nękanie, groźby, wejście do mieszkania bez zgody. Generuje profesjonalną odpowiedź na wezwanie, sprzeciw od nakazu zapłaty, a w razie egzekucji komorniczej — wniosek o umorzenie postępowania lub skargę na czynności komornika. Sprawy windykacyjne dla mieszkańców {{cityGenitive}} trafiają do sądu rejonowego wskazanego poniżej.",
    courtType: "rejonowy",
    filingFeePln: 0,
    steps: [
      "Wgraj wezwanie do zapłaty lub nakaz zapłaty — system rozpozna typ roszczenia.",
      "Odpowiedz na pytania o okoliczności zadłużenia: tytuł prawny, data powstania, ostatnie płatności.",
      "System sprawdzi przedawnienie (6 lat ogólny, 3 lata dla czynszów, rat) i wykryje wadliwości roszczenia.",
      "Otrzymasz gotowe pismo — sprzeciw od nakazu, odpowiedź na wezwanie lub wniosek o umorzenie egzekucji.",
      "Sprzeciw od nakazu zapłaty w postępowaniu upominawczym jest BEZPŁATNY — wystarczy go złożyć w 14 dni od doręczenia.",
      "Sąd rejonowy dla {{cityGenitive}} rozpatruje sprawę — adres sądu znajdziesz poniżej.",
    ],
    faqs: [
      {
        question: "Czy firma windykacyjna może zająć moje konto bankowe?",
        answer:
          "Nie. Zajęcie konta bankowego może wykonać wyłącznie komornik na podstawie tytułu wykonawczego. Firma windykacyjna nie ma takich uprawnień — jeśli grozi zajęciem, to nadużycie.",
      },
      {
        question: "Ile wynosi termin przedawnienia długu?",
        answer:
          "Ogólny termin przedawnienia wynosi 6 lat (art. 118 KC). Dla świadczeń okresowych (czynsz, raty kredytu, abonament) oraz roszczeń związanych z prowadzeniem działalności gospodarczej — 3 lata. Koniec terminu przypada na ostatni dzień roku kalendarzowego (art. 118 KC).",
      },
      {
        question: "Czy muszę wpuścić windykatora do mieszkania?",
        answer:
          "Nie. Windykator nie jest funkcjonariuszem publicznym i nie ma prawa wejść do mieszkania bez zgody. Wejście bez zgody to naruszenie miru domowego (art. 193 KK).",
      },
    ],
    keywords: [
      "windykacja",
      "windykator",
      "przedawnienie długu",
      "wezwanie do zapłaty",
      "egzekucja komornicza",
      "jak się bronić przed windykacją",
    ],
  },
  {
    slug: "prawo-pracy",
    name: "Prawo pracy",
    shortName: "Prawo pracy",
    nazwaSpraw: "z zakresu prawa pracy",
    h1Template: "Prawo pracy {{city}} — zwolnienie, mobbing, zaległe wynagrodzenie",
    titleTemplate: "Odwołanie od wypowiedzenia {{city}}",
    descriptionTemplate:
      `Zwolniono Cię z pracy {{city}}? Masz 21 dni na odwołanie do sądu pracy. Pozew bez opłaty. Mobbing, zaległe wynagrodzenie. Gotowe pismo od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto.`,
    intro:
      "Prawo pracy {{city}} — sprawy pracownicze (odwołanie od wypowiedzenia, mobbing, zaległe wynagrodzenie, wypadek przy pracy) trafiają do sądu rejonowego, wydziału pracy, właściwego dla miejsca siedziby pracodawcy LUB wykonywania pracy. Termin na odwołanie od wypowiedzenia wynosi 21 dni od doręczenia pisma wypowiadającego (art. 264 § 1 KP); uchybiony bez winy pracownika można przywrócić tylko na jego wniosek złożony w ciągu 7 dni od ustania przyczyny (art. 265 KP). Pracownik wnoszący powództwo jest ZWOLNIONY z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC). Platforma e-kancelaria.app analizuje dokumentację: umowę o pracę, wypowiedzenie, korespondencję z pracodawcą, zaświadczenia lekarskie. Generuje kompletny pozew z powołaniem się na przepisy Kodeksu pracy i aktualnego orzecznictwa SN. Dla mieszkańców {{cityGenitive}} właściwy sąd pracy wskazany jest poniżej.",
    courtType: "rejonowy",
    filingFeePln: 0,
    steps: [
      "Wgraj umowę o pracę, wypowiedzenie, korespondencję z pracodawcą, ewentualne zaświadczenia lekarskie.",
      "Odpowiedz na pytania: typ umowy, staż, powód wypowiedzenia, okoliczności zwolnienia.",
      "System sprawdzi zgodność wypowiedzenia z KP — forma pisemna, uzasadnienie, ochrona (urlop, L4, ciąża, wiek przedemerytalny).",
      "Otrzymasz pozew do sądu pracy: odwołanie od wypowiedzenia, żądanie przywrócenia do pracy albo odszkodowanie.",
      "Jako pracownik jesteś ZWOLNIONY z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC) — po prostu złóż pozew; przy wartości sporu ponad 50 000 zł opłata od apelacji liczona jest od nadwyżki ponad tę kwotę (art. 35 ust. 1 UKSC).",
      "Złóż pozew w sądzie rejonowym (wydziale pracy) wskazanym poniżej — termin 21 dni od doręczenia wypowiedzenia.",
    ],
    faqs: [
      {
        question: "Ile mam czasu na odwołanie od wypowiedzenia?",
        answer:
          "21 dni od dnia doręczenia pisma wypowiadającego umowę o pracę (art. 264 § 1 KP). Uchybienie terminu oznacza utratę prawa do odwołania, chyba że sąd pracy przywróci termin na wniosek pracownika złożony w ciągu 7 dni od ustania przyczyny uchybienia, jeżeli pracownik uchybił mu bez swojej winy (art. 265 KP).",
      },
      {
        question: "Czy muszę płacić za pozew pracowniczy?",
        answer:
          "Nie. Pracownik wnoszący powództwo jest zwolniony z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC); przy wartości sporu powyżej 50 000 zł opłata od apelacji liczona jest od nadwyżki ponad tę kwotę (art. 35 ust. 1 UKSC).",
      },
      {
        question: "Jakie odszkodowanie za bezprawne zwolnienie?",
        answer:
          "Przy wadliwym wypowiedzeniu sąd może orzec przywrócenie do pracy albo odszkodowanie (art. 45 KP) w wysokości wynagrodzenia za okres od 2 tygodni do 3 miesięcy, nie niższej jednak od wynagrodzenia za okres wypowiedzenia (art. 47¹ KP).",
      },
    ],
    keywords: [
      "prawo pracy",
      "odwołanie od wypowiedzenia",
      "zwolnienie z pracy",
      "mobbing",
      "sąd pracy",
      "zaległe wynagrodzenie",
    ],
  },
  {
    slug: "spadki",
    name: "Spadek",
    shortName: "Spadek",
    nazwaSpraw: "spadkowe",
    h1Template: "Sprawa spadkowa {{city}} — stwierdzenie nabycia spadku, dział, zachowek",
    titleTemplate: "Sprawa spadkowa {{city}}",
    descriptionTemplate:
      `Ile kosztuje sprawa spadkowa {{city}}? Stwierdzenie nabycia spadku 100 zł + analiza online ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto. Zachowek, dział spadku. Sąd dla {{cityGenitive}}.`,
    intro:
      "Sprawa spadkowa {{city}} — sprawy spadkowe (stwierdzenie nabycia spadku, dział spadku, zachowek, odrzucenie spadku) co do zasady trafiają do sądu rejonowego; w postępowaniu spadkowym wyłącznie właściwy jest sąd ostatniego miejsca zwykłego pobytu spadkodawcy (art. 628 KPC). Termin na odrzucenie spadku wynosi 6 miesięcy od dnia, w którym spadkobierca dowiedział się o powołaniu (art. 1015 KC) — przekroczenie oznacza przyjęcie z dobrodziejstwem inwentarza. Platforma e-kancelaria.app analizuje sytuację spadkową: dziedziczenie ustawowe lub testamentowe, zachowek dla pominiętych bliskich (art. 991 KC), podział majątku między spadkobiercami. Generuje wniosek o stwierdzenie nabycia spadku, pozew o zachowek lub wniosek o dział spadku — z kompletną argumentacją prawną. Dla {{city}} właściwy sąd rejonowy wskazany jest poniżej.",
    courtType: "rejonowy",
    filingFeePln: 100,
    steps: [
      "Wgraj dokumenty: akt zgonu, ewentualny testament, akty stanu cywilnego, dokumenty majątku.",
      "Opisz sytuację: dziedziczenie ustawowe czy testamentowe, liczba spadkobierców, co wchodzi w skład spadku.",
      "System sprawdzi właściwy sąd, kolejność dziedziczenia (art. 931-940 KC), terminy (6 mies. na odrzucenie).",
      "Otrzymasz komplet: wniosek o stwierdzenie nabycia spadku, pozew o zachowek lub wniosek o dział spadku.",
      "Opłata sądowa: 100 zł za stwierdzenie nabycia spadku (art. 49 ust. 1 pkt 1 UKSC), 500 zł za dział spadku — 300 zł przy zgodnym projekcie (art. 51 ust. 1 UKSC); od pozwu o zachowek opłata zależy od wartości żądania (art. 13 UKSC).",
      "Złóż wniosek w sądzie rejonowym właściwym dla ostatniego miejsca zwykłego pobytu zmarłego — dla {{cityGenitive}} patrz adres poniżej.",
    ],
    faqs: [
      {
        question: "Ile mam czasu na odrzucenie spadku?",
        answer:
          "6 miesięcy od dnia, w którym spadkobierca dowiedział się o powołaniu do spadku (art. 1015 KC). Przekroczenie terminu oznacza przyjęcie spadku z dobrodziejstwem inwentarza.",
      },
      {
        question: "Kto ma prawo do zachowku?",
        answer:
          "Zachowek przysługuje zstępnym, małżonkowi i rodzicom spadkodawcy, którzy byliby powołani do dziedziczenia z ustawy (art. 991 KC). Wysokość: 1/2 udziału spadkowego (2/3 dla niezdolnych do pracy i małoletnich).",
      },
      {
        question: "Ile kosztuje sprawa spadkowa?",
        answer:
          "Stwierdzenie nabycia spadku: 100 zł (art. 49 ust. 1 pkt 1 ustawy o kosztach sądowych w sprawach cywilnych). Dział spadku: 500 zł, a przy zgodnym projekcie działu 300 zł; połączony ze zniesieniem współwłasności: 1000 zł albo 600 zł przy zgodnym projekcie (art. 51). Pozew o zachowek: opłata według wartości żądania — do 20 000 zł stała z art. 13 ust. 1, powyżej 5% tej wartości (art. 13 ust. 2).",
      },
    ],
    keywords: [
      "sprawa spadkowa",
      "stwierdzenie nabycia spadku",
      "dział spadku",
      "zachowek",
      "odrzucenie spadku",
      "prawo spadkowe",
    ],
  },
  {
    slug: "pisma-procesowe",
    name: "Pisma procesowe",
    shortName: "Pisma procesowe",
    nazwaSpraw: "cywilne",
    h1Template: `Pisma procesowe {{city}} — gotowy dokument online w ${MINUT_ANALIZY}`,
    titleTemplate: "Pisma procesowe {{city}}",
    descriptionTemplate:
      `Pisma procesowe {{city}}: pozew, sprzeciw od nakazu, apelacja, zażalenie, wniosek. Gotowy dokument online w ${MIN_ANALIZY}, od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto. Sąd dla {{cityGenitive}}.`,
    intro:
      `Pisma procesowe {{city}} — każda sprawa sądowa zaczyna się od pisma. Pozew, sprzeciw od nakazu zapłaty, apelacja, zażalenie, wniosek o stwierdzenie nabycia spadku, wniosek o zwolnienie od kosztów — wszystkie podlegają rygorom formalnym z art. 126 KPC. Pismo wadliwe formalnie — jeżeli braków nie usuniesz w terminie tygodniowym wyznaczonym przez sąd — zostanie zwrócone i nie wywoła skutków prawnych (art. 130 KPC), a Ty stracisz czas (a często i termin). Platforma e-kancelaria.app generuje kompletne, zgodne z procedurą pisma procesowe dla mieszkańców {{cityGenitive}} w ~${MINUT_ANALIZY}. Petitum, komparycja, uzasadnienie, wykaz dowodów, wnioski formalne — wszystko gotowe do złożenia w sądzie wskazanym poniżej. Bez wizyty u prawnika, bez kosztu kancelarii liczonego za godzinę, bez czekania tygodniami na termin. Cena stała: ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto za standardowy dokument.`,
    courtType: "rejonowy",
    filingFeePln: 0,
    steps: [
      "Wybierz typ pisma: pozew, sprzeciw od nakazu zapłaty, apelacja, zażalenie, wniosek procesowy.",
      "Wgraj dokumenty sprawy (PDF/zdjęcia): umowy, korespondencję, doręczone pisma sądowe.",
      "Odpowiedz na pytania o stan sprawy — system zidentyfikuje właściwy sąd, podstawę prawną, terminy.",
      "Otrzymasz kompletne pismo z petitum, uzasadnieniem, wnioskami dowodowymi i instrukcją złożenia.",
      "Każde pismo spełnia wymogi formalne art. 126 KPC — co eliminuje ryzyko zwrotu z powodu braków.",
      "Złóż pismo w biurze podawczym właściwego sądu albo wyślij listem poleconym — adres sądu dla {{cityGenitive}} poniżej.",
    ],
    faqs: [
      {
        question: "Jakie pisma procesowe mogę otrzymać z e-kancelaria.app?",
        answer:
          "Pozew (cywilny, rozwodowy, alimentacyjny), sprzeciw od nakazu zapłaty (upominawczego i EPU), apelacja, zażalenie, wniosek o stwierdzenie nabycia spadku, wniosek o zwolnienie od kosztów, wniosek o przywrócenie terminu — większość pism cywilnych i rodzinnych.",
      },
      {
        question: "Czy pismo będzie zgodne z wymogami formalnymi?",
        answer:
          "Tak. Każde generowane pismo zawiera obligatoryjne elementy z art. 126 § 1 KPC: oznaczenie sądu, dane stron, oznaczenie rodzaju pisma, osnowę wniosku, wykaz załączników, podpis. To eliminuje ryzyko zwrotu z powodu braków formalnych.",
      },
      {
        question: "Ile kosztuje przygotowanie pisma procesowego?",
        answer:
          `Standardowe pismo procesowe: od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto. Cena obejmuje analizę dokumentów, dobór podstawy prawnej, redakcję pisma, instrukcję złożenia. Koszt opłat sądowych jest niezależny i zależy od rodzaju sprawy.`,
      },
    ],
    keywords: [
      "pisma procesowe",
      "pozew wzór",
      "sprzeciw od nakazu zapłaty",
      "apelacja wzór",
      "wniosek do sądu",
      "pismo procesowe online",
    ],
  },
];

export const topicsBySlug: Record<string, Topic> = Object.fromEntries(
  topics.map((t) => [t.slug, t]),
);

/** Fill `{{city}}` / `{{City}}` placeholders with city-specific forms. */
export function fillTemplate(
  template: string,
  ctx: { city: string; City: string; cityGenitive?: string },
): string {
  return template
    .replaceAll("{{cityGenitive}}", ctx.cityGenitive ?? ctx.City)
    .replaceAll("{{city}}", ctx.city)
    .replaceAll("{{City}}", ctx.City);
}
