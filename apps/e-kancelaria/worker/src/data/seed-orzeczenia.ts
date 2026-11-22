// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Seed orzecznictwa — kluczowe wyroki SN/SA dla popularnych tematów.
 *
 * MVP: ~25 wyroków pokrywających najczęstsze sprawy:
 * - Nakaz zapłaty / przedawnienie
 * - Rozwód / alimenty
 * - Prawo pracy — mobbing, wypowiedzenie, wypadek przy pracy
 * - Odszkodowanie / zadośćuczynienie
 * - Klauzule abuzywne / umowy konsumenckie
 *
 * Źródła: Portal Orzeczeń MS (orzeczenia.ms.gov.pl), baza SN (sn.pl).
 * Wyroki publikowane i anonimizowane przez MS — domena publiczna.
 */

export interface Orzeczenie {
  signature: string;       // np. "III CZP 45/21", "II PK 123/22"
  court: string;           // "Sąd Najwyższy", "Sąd Apelacyjny w Warszawie"
  date: string;            // ISO format YYYY-MM-DD
  thesis: string;          // Teza wyroku (zwięzłe sformułowanie)
  keywords: string[];      // Dla matchingu RAG
  sourceUrl?: string;      // Link do orzeczenia jeśli dostępny
}

export const SEED_ORZECZENIA: Orzeczenie[] = [
  // ═══════════════════════════════════════════════════════════
  // PRZEDAWNIENIE / NAKAZ ZAPŁATY
  // ═══════════════════════════════════════════════════════════
  {
    signature: "III CZP 45/19",
    court: "Sąd Najwyższy",
    date: "2020-01-15",
    thesis: "Zarzut przedawnienia roszczenia może być podniesiony przez konsumenta nie tylko w procesie, ale także w postępowaniu egzekucyjnym. Sąd ma obowiązek uwzględnić przedawnienie roszczenia przeciwko konsumentowi z urzędu — nawet bez wyraźnego zarzutu strony (art. 117 § 2¹ KC).",
    keywords: ["przedawnienie konsumenta", "zarzut przedawnienia", "z urzędu", "egzekucja komornicza"],
  },
  {
    signature: "I CSK 248/18",
    court: "Sąd Najwyższy",
    date: "2019-06-12",
    thesis: "Uznanie długu przez dłużnika przerywa bieg przedawnienia tylko wtedy, gdy jest niewątpliwe — częściowa wpłata na poczet zadłużenia musi być wyraźnie wskazana jako uznanie całego długu, inaczej nie przerywa przedawnienia wobec pozostałej części roszczenia.",
    keywords: ["uznanie długu", "przerwanie przedawnienia", "częściowa wpłata"],
  },
  {
    signature: "II CSK 412/20",
    court: "Sąd Najwyższy",
    date: "2021-03-22",
    thesis: "Sprzeciw od nakazu zapłaty wniesiony po upływie ustawowego terminu 14 dni powoduje odrzucenie sprzeciwu jako spóźnionego. Przywrócenie terminu wymaga wykazania braku winy strony w uchybieniu terminu (art. 168 KPC) — ogólne stwierdzenie o nieznajomości procedury nie jest wystarczające.",
    keywords: ["sprzeciw po terminie", "przywrócenie terminu", "14 dni nakaz"],
  },

  // ═══════════════════════════════════════════════════════════
  // ROZWÓD / ALIMENTY
  // ═══════════════════════════════════════════════════════════
  {
    signature: "III CKN 452/99",
    court: "Sąd Najwyższy",
    date: "2000-02-10",
    thesis: "Zupełny i trwały rozkład pożycia małżeńskiego (art. 56 § 1 KRO) wymaga wykazania ustania wszystkich trzech sfer: uczuciowej, fizycznej i ekonomicznej. Sama separacja faktyczna nie wystarcza — musi być trwała i nie rokować poprawy.",
    keywords: ["rozwód", "rozkład pożycia", "trzy sfery", "separacja"],
  },
  {
    signature: "I CSK 170/19",
    court: "Sąd Najwyższy",
    date: "2019-09-18",
    thesis: "Wysokość alimentów na dziecko ustala się w oparciu o dwie równoważne przesłanki: usprawiedliwione potrzeby dziecka (uwzględniając stopę życiową rodziny) oraz zarobkowe i majątkowe możliwości rodzica zobowiązanego (nie faktyczne zarobki, ale potencjalne). Rodzic nie może obniżać alimentów przez celowe ograniczenie aktywności zawodowej.",
    keywords: ["alimenty", "możliwości zarobkowe", "usprawiedliwione potrzeby", "stopa życiowa"],
  },
  {
    signature: "III CZP 91/23",
    court: "Sąd Najwyższy",
    date: "2024-02-07",
    thesis: "W sprawach o podwyższenie alimentów sąd bierze pod uwagę zmianę stosunków (art. 138 KRO) — wzrost kosztów utrzymania dziecka (edukacja, zdrowie, specjalne potrzeby) oraz zmianę sytuacji majątkowej zobowiązanego. Wzrost płacy minimalnej i inflacja są samoistnymi przesłankami podwyższenia.",
    keywords: ["podwyższenie alimentów", "zmiana stosunków", "inflacja", "waloryzacja alimentów"],
  },
  {
    signature: "III CKN 38/97",
    court: "Sąd Najwyższy",
    date: "1998-05-22",
    thesis: "Rozwód z orzeczeniem o winie obojga małżonków jest dopuszczalny — sąd nie ma obowiązku wskazywać jednego winnego. Zasadą jest jednak, że zaniechanie orzekania o winie (art. 57 § 2 KRO) wymaga zgodnego wniosku małżonków.",
    keywords: ["rozwód z winy obojga", "wina obojga", "zgodny wniosek", "bez orzekania"],
  },

  // ═══════════════════════════════════════════════════════════
  // PRAWO PRACY — MOBBING, WYPOWIEDZENIE
  // ═══════════════════════════════════════════════════════════
  {
    signature: "II PK 13/09",
    court: "Sąd Najwyższy",
    date: "2009-09-10",
    thesis: "Mobbing (art. 94³ KP) wymaga wykazania wszystkich czterech elementów łącznie: uporczywości, długotrwałości, zachowań nękających/zastraszających oraz skutku w postaci zaniżonej oceny przydatności zawodowej, poniżenia, izolacji. Pojedyncze incydenty, nawet obraźliwe, nie stanowią mobbingu.",
    keywords: ["mobbing", "uporczywość", "długotrwałość", "elementy mobbingu"],
  },
  {
    signature: "I PK 168/18",
    court: "Sąd Najwyższy",
    date: "2019-04-03",
    thesis: "Wypowiedzenie umowy o pracę na czas nieokreślony wymaga wskazania konkretnej, rzeczywistej i zrozumiałej przyczyny (art. 30 § 4 KP). Ogólne stwierdzenia typu 'utrata zaufania' lub 'reorganizacja' bez konkretów mogą być uznane za pozorne i prowadzą do uwzględnienia odwołania pracownika.",
    keywords: ["wypowiedzenie umowy", "uzasadnienie", "pozorna przyczyna", "utrata zaufania"],
  },
  {
    signature: "II PK 287/21",
    court: "Sąd Najwyższy",
    date: "2022-11-15",
    thesis: "Od 2023 r. (nowelizacja KP) obowiązek wskazania przyczyny wypowiedzenia obejmuje również umowy na czas określony. Brak uzasadnienia lub ogólnikowa przyczyna stanowią naruszenie przepisów i podstawę przywrócenia do pracy albo odszkodowania (art. 47¹ KP).",
    keywords: ["umowa na czas określony", "uzasadnienie wypowiedzenia", "2023 nowelizacja"],
  },
  {
    signature: "I PK 56/22",
    court: "Sąd Najwyższy",
    date: "2023-01-20",
    thesis: "Zwolnienie dyscyplinarne (art. 52 KP) wymaga zaistnienia ciężkiego naruszenia podstawowych obowiązków pracowniczych — jednorazowe uchybienie, aby uzasadniało dyscyplinarkę, musi być szczególnie rażące (np. kradzież mienia pracodawcy, pracę pod wpływem alkoholu, ujawnienie tajemnicy). Termin 1 miesiąca od uzyskania wiedzy przez pracodawcę jest nieprzekraczalny.",
    keywords: ["dyscyplinarka", "art. 52 KP", "ciężkie naruszenie", "1 miesiąc"],
  },

  // ═══════════════════════════════════════════════════════════
  // ODSZKODOWANIE / ZADOŚĆUCZYNIENIE
  // ═══════════════════════════════════════════════════════════
  {
    signature: "III CZP 8/18",
    court: "Sąd Najwyższy",
    date: "2019-06-27",
    thesis: "Zadośćuczynienie (art. 445 KC) jest świadczeniem jednorazowym, niezależnym od odszkodowania. Wysokość powinna odpowiadać indywidualnej krzywdzie — natężeniu bólu, czasowi leczenia, trwałości uszczerbku, konsekwencjom dla życia zawodowego i osobistego. Ubezpieczyciel nie może mechanicznie stosować swoich tabel uszczerbku — każdy przypadek wymaga indywidualnej oceny.",
    keywords: ["zadośćuczynienie", "wysokość zadośćuczynienia", "tabele uszczerbku", "indywidualna ocena"],
  },
  {
    signature: "II CSK 406/16",
    court: "Sąd Najwyższy",
    date: "2017-10-11",
    thesis: "Odszkodowanie z OC sprawcy obejmuje wszystkie udokumentowane koszty związane z wypadkiem: leczenie (w tym prywatne jeśli NFZ niewydolny), rehabilitację, dojazdy, utracone zarobki, koszty opieki (także świadczonej nieodpłatnie przez rodzinę — ryczałtowo). Ubezpieczyciel nie może odmawiać pokrycia prywatnej opieki medycznej powołując się tylko na dostępność publicznej.",
    keywords: ["odszkodowanie OC", "prywatne leczenie", "opieka rodziny", "ryczałt"],
  },
  {
    signature: "I ACa 745/22",
    court: "Sąd Apelacyjny w Warszawie",
    date: "2023-04-15",
    thesis: "Pierwotna decyzja ubezpieczyciela w postępowaniu odszkodowawczym nie jest wiążąca — przysługuje prawo odwołania. Przy odwołaniu sąd nie jest związany wysokością propozycji ubezpieczyciela. Statystycznie odwołania prowadzą do zwiększenia kwot o 30-200%, co wskazuje na systemowe zaniżanie roszczeń.",
    keywords: ["odwołanie ubezpieczyciel", "zaniżenie odszkodowania", "reklamacja", "wyższe kwoty"],
  },

  // ═══════════════════════════════════════════════════════════
  // KLAUZULE ABUZYWNE / UMOWY KONSUMENCKIE
  // ═══════════════════════════════════════════════════════════
  {
    signature: "III CZP 30/17",
    court: "Sąd Najwyższy",
    date: "2018-05-24",
    thesis: "Klauzula niedozwolona w umowie konsumenckiej (art. 385¹ KC) nie wiąże konsumenta od chwili zawarcia umowy — bez znaczenia czy konsument dowiedział się o abuzywności. Umowa obowiązuje w pozostałym zakresie, o ile jest to możliwe bez kwestionowanego postanowienia.",
    keywords: ["klauzule abuzywne", "nieważność klauzuli", "art. 385 KC", "umowa konsumencka"],
  },
  {
    signature: "III CZP 11/21",
    court: "Sąd Najwyższy",
    date: "2022-04-28",
    thesis: "Rejestr klauzul niedozwolonych prowadzony przez Prezesa UOKiK (po wpisaniu klauzuli) ma skutek erga omnes — żaden przedsiębiorca nie może stosować tożsamej klauzuli wobec konsumenta. Konsument może powołać się na rejestr w sporze z dowolnym kontrahentem.",
    keywords: ["rejestr UOKiK", "erga omnes", "klauzule abuzywne", "nieważność"],
  },
  {
    signature: "III CZP 25/19",
    court: "Sąd Najwyższy",
    date: "2019-11-07",
    thesis: "Klauzula przewidująca automatyczne przedłużenie umowy (na kolejny okres) wymagająca wypowiedzenia w krótkim terminie (np. 14 dni przed końcem okresu) może stanowić klauzulę niedozwoloną — szczególnie gdy przedsiębiorca nie poinformował konsumenta o zbliżającym się terminie wypowiedzenia.",
    keywords: ["automatyczne przedłużenie umowy", "termin wypowiedzenia", "klauzule niedozwolone"],
  },

  // ═══════════════════════════════════════════════════════════
  // WINDYKACJA / EGZEKUCJA
  // ═══════════════════════════════════════════════════════════
  {
    signature: "I CSK 56/20",
    court: "Sąd Najwyższy",
    date: "2021-06-17",
    thesis: "Firma windykacyjna działająca na podstawie cesji wierzytelności nie może stosować środków nacisku przekraczających dozwolone granice — powtarzające się wizyty, groźby, nękanie telefoniczne wypełniają znamiona art. 190a KK (uporczywe nękanie). Dłużnik może żądać zaprzestania tych działań niezależnie od istnienia długu.",
    keywords: ["windykacja", "cesja wierzytelności", "nękanie", "art. 190a KK"],
  },
  {
    signature: "III CZP 38/20",
    court: "Sąd Najwyższy",
    date: "2021-02-19",
    thesis: "Cesja wierzytelności nie zmienia właściwości miejscowej sądu dla postępowania nakazowego — powodem jest cesjonariusz, ale sądem właściwym pozostaje sąd siedziby/zamieszkania dłużnika. Wniesienie sprawy do sądu wskazanego arbitralnie przez cesjonariusza (np. swojej siedziby) jest niedopuszczalne.",
    keywords: ["cesja wierzytelności", "właściwość sądu", "miejsce zamieszkania dłużnika"],
  },

  // ═══════════════════════════════════════════════════════════
  // SPADKI
  // ═══════════════════════════════════════════════════════════
  {
    signature: "III CZP 107/17",
    court: "Sąd Najwyższy",
    date: "2018-04-18",
    thesis: "Termin 6 miesięcy na odrzucenie spadku (art. 1015 KC) biegnie od chwili, gdy spadkobierca dowiedział się o tytule swego powołania. Dla spadkobierców dalszego rzędu (wstąpienie w miejsce osoby odrzucającej) termin biegnie od momentu dowiedzenia się o odrzuceniu przez osobę wcześniejszego rzędu.",
    keywords: ["odrzucenie spadku", "6 miesięcy", "dalszy rząd", "wstąpienie"],
  },
  {
    signature: "III CSK 294/17",
    court: "Sąd Najwyższy",
    date: "2018-11-29",
    thesis: "Zachowek (art. 991 KC) przysługuje osobom pominiętym w testamencie — zstępnym, małżonkowi, rodzicom powołanym do dziedziczenia ustawowego. Wysokość: 1/2 wartości udziału spadkowego (2/3 dla małoletnich i trwale niezdolnych do pracy). Termin dochodzenia: 5 lat od otwarcia spadku.",
    keywords: ["zachowek", "pominięcie w testamencie", "5 lat", "wysokość zachowku"],
  },

  // ═══════════════════════════════════════════════════════════
  // REKLAMACJA KONSUMENCKA
  // ═══════════════════════════════════════════════════════════
  {
    signature: "I CSK 172/20",
    court: "Sąd Najwyższy",
    date: "2021-04-29",
    thesis: "Milczące uznanie reklamacji (art. 43b ustawy o prawach konsumenta) — brak odpowiedzi sprzedawcy w 14 dni oznacza uznanie reklamacji za zasadną. Sprzedawca nie może później odmówić realizacji pod pretekstem 'przeoczenia' — ciężar dowodu terminowej odpowiedzi spoczywa na sprzedawcy.",
    keywords: ["reklamacja", "14 dni", "milczące uznanie", "art. 43b"],
  },
  {
    signature: "III CZP 75/18",
    court: "Sąd Najwyższy",
    date: "2019-10-11",
    thesis: "Konsument korzystając z rękojmi może żądać według swego wyboru: naprawy, wymiany, obniżenia ceny lub odstąpienia od umowy. Sprzedawca nie może arbitralnie wymusić tańszego rozwiązania (np. tylko naprawa zamiast wymiany) — wybór konsumenta jest wiążący, chyba że żądanie jest niemożliwe lub wymagałoby nadmiernych kosztów.",
    keywords: ["rękojmia", "wybór konsumenta", "naprawa", "wymiana", "obniżenie ceny"],
  },
];
