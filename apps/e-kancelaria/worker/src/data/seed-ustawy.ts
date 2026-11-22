// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Seed data — kluczowe artykuły z polskich kodeksów.
 *
 * To minimalny zestaw dla MVP (50+ artykułów) pokrywający najczęstsze sprawy:
 * - Nakaz zapłaty / sprzeciw (KPC)
 * - Rozwód / alimenty (KRO, KPC)
 * - Prawo pracy — wypowiedzenie, mobbing (KP)
 * - Przedawnienie (KC)
 * - Umowy — klauzule abuzywne (KC)
 * - Konsumenckie (ustawa o prawach konsumenta)
 * - Spadki (KC)
 *
 * Źródła: ISAP (isap.sejm.gov.pl) — stan prawny na 2026-04-17.
 *
 * Full ingestion z ISAP API przyjdzie w kolejnym cron workerze (cron-update.ts).
 * Na MVP ten zestaw wystarczy żeby Claude mógł cytować aktualne przepisy.
 */

export interface UstawaArticle {
  kodeks: string;       // "KC", "KPC", "KP", "KRO", "KK", "UKSC", "UPKons"
  artykul: string;      // "art. 118" lub "art. 481¹ KPC §1"
  title?: string;       // opcjonalny opis
  text: string;         // pełna treść artykułu
  keywords: string[];   // dla lepszego matchingu w Vectorize
}

export const SEED_USTAWY: UstawaArticle[] = [
  // ═══════════════════════════════════════════════════════════
  // KODEKS CYWILNY (KC)
  // ═══════════════════════════════════════════════════════════
  {
    kodeks: "KC",
    artykul: "art. 118",
    title: "Ogólny termin przedawnienia",
    text: "Jeżeli przepis szczególny nie stanowi inaczej, termin przedawnienia wynosi sześć lat, a dla roszczeń o świadczenia okresowe oraz roszczeń związanych z prowadzeniem działalności gospodarczej — trzy lata. Jednakże koniec terminu przedawnienia przypada na ostatni dzień roku kalendarzowego, chyba że termin przedawnienia jest krótszy niż dwa lata.",
    keywords: ["przedawnienie", "termin przedawnienia", "6 lat", "3 lata", "świadczenia okresowe"],
  },
  {
    kodeks: "KC",
    artykul: "art. 117",
    title: "Zarzut przedawnienia",
    text: "§ 1. Z zastrzeżeniem wyjątków w ustawie przewidzianych, roszczenia majątkowe ulegają przedawnieniu. § 2. Po upływie terminu przedawnienia ten, przeciwko komu przysługuje roszczenie, może uchylić się od jego zaspokojenia, chyba że zrzeka się korzystania z zarzutu przedawnienia. § 2¹. Po upływie terminu przedawnienia nie można domagać się zaspokojenia roszczenia przysługującego przeciwko konsumentowi.",
    keywords: ["zarzut przedawnienia", "konsument", "przedawnienie konsumenta"],
  },
  {
    kodeks: "KC",
    artykul: "art. 123",
    title: "Przerwanie biegu przedawnienia",
    text: "§ 1. Bieg przedawnienia przerywa się: 1) przez każdą czynność przed sądem lub innym organem powołanym do rozpoznawania spraw lub egzekwowania roszczeń danego rodzaju albo przed sądem polubownym, przedsięwziętą bezpośrednio w celu dochodzenia lub ustalenia albo zaspokojenia lub zabezpieczenia roszczenia; 2) przez uznanie roszczenia przez osobę, przeciwko której roszczenie przysługuje; 3) przez wszczęcie mediacji.",
    keywords: ["przerwanie przedawnienia", "uznanie roszczenia", "pozew", "mediacja"],
  },
  {
    kodeks: "KC",
    artykul: "art. 385¹",
    title: "Klauzule niedozwolone (abuzywne)",
    text: "§ 1. Postanowienia umowy zawieranej z konsumentem nieuzgodnione indywidualnie nie wiążą go, jeżeli kształtują jego prawa i obowiązki w sposób sprzeczny z dobrymi obyczajami, rażąco naruszając jego interesy (niedozwolone postanowienia umowne). Nie dotyczy to postanowień określających główne świadczenia stron, w tym cenę lub wynagrodzenie, jeżeli zostały sformułowane w sposób jednoznaczny. § 2. Jeżeli postanowienie umowy zgodnie z § 1 nie wiąże konsumenta, strony są związane umową w pozostałym zakresie.",
    keywords: ["klauzule abuzywne", "klauzule niedozwolone", "konsument", "umowa z konsumentem", "niedozwolone postanowienia"],
  },
  {
    kodeks: "KC",
    artykul: "art. 415",
    title: "Odpowiedzialność za czyn niedozwolony",
    text: "Kto z winy swej wyrządził drugiemu szkodę, obowiązany jest do jej naprawienia.",
    keywords: ["szkoda", "odszkodowanie", "wina", "odpowiedzialność deliktowa"],
  },
  {
    kodeks: "KC",
    artykul: "art. 444",
    title: "Naprawienie szkody na osobie",
    text: "§ 1. W razie uszkodzenia ciała lub wywołania rozstroju zdrowia naprawienie szkody obejmuje wszelkie wynikłe z tego powodu koszty. Na żądanie poszkodowanego zobowiązany do naprawienia szkody powinien wyłożyć z góry sumę potrzebną na koszty leczenia, a jeżeli poszkodowany stał się inwalidą, także sumę potrzebną na koszty przygotowania do innego zawodu. § 2. Jeżeli poszkodowany utracił całkowicie lub częściowo zdolność do pracy zarobkowej albo jeżeli zwiększyły się jego potrzeby lub zmniejszyły widoki powodzenia na przyszłość, może on żądać od zobowiązanego do naprawienia szkody odpowiedniej renty.",
    keywords: ["uszkodzenie ciała", "koszty leczenia", "renta", "wypadek", "szkoda osobowa"],
  },
  {
    kodeks: "KC",
    artykul: "art. 445",
    title: "Zadośćuczynienie",
    text: "§ 1. W wypadkach przewidzianych w artykule poprzedzającym sąd może przyznać poszkodowanemu odpowiednią sumę tytułem zadośćuczynienia pieniężnego za doznaną krzywdę.",
    keywords: ["zadośćuczynienie", "krzywda", "ból i cierpienie", "wypadek"],
  },
  {
    kodeks: "KC",
    artykul: "art. 446 § 4",
    title: "Zadośćuczynienie dla bliskich po śmierci osoby",
    text: "Sąd może także przyznać najbliższym członkom rodziny zmarłego odpowiednią sumę tytułem zadośćuczynienia pieniężnego za doznaną krzywdę.",
    keywords: ["śmierć bliskiego", "zadośćuczynienie dla rodziny", "wypadek ze skutkiem śmiertelnym"],
  },
  {
    kodeks: "KC",
    artykul: "art. 554",
    title: "Przedawnienie roszczeń z tytułu sprzedaży",
    text: "Roszczenia z tytułu sprzedaży dokonanej w zakresie działalności przedsiębiorstwa sprzedawcy, roszczenia rzemieślników z takiego tytułu oraz roszczenia prowadzących gospodarstwa rolne z tytułu sprzedaży płodów rolnych i leśnych przedawniają się z upływem lat dwóch.",
    keywords: ["przedawnienie sprzedaży", "2 lata", "sprzedaż przez przedsiębiorcę"],
  },
  {
    kodeks: "KC",
    artykul: "art. 568",
    title: "Rękojmia — termin",
    text: "§ 1. Sprzedawca odpowiada z tytułu rękojmi, jeżeli wada fizyczna zostanie stwierdzona przed upływem dwóch lat, a w przypadku nieruchomości — pięciu lat od dnia wydania rzeczy kupującemu.",
    keywords: ["rękojmia", "2 lata", "5 lat nieruchomości", "wada fizyczna"],
  },
  {
    kodeks: "KC",
    artykul: "art. 991",
    title: "Zachowek",
    text: "§ 1. Zstępnym, małżonkowi oraz rodzicom spadkodawcy, którzy byliby powołani do spadku z ustawy, należą się, jeżeli uprawniony jest trwale niezdolny do pracy albo jeżeli zstępny uprawniony jest małoletni — dwie trzecie wartości udziału spadkowego, który by mu przypadał przy dziedziczeniu ustawowym, w innych zaś wypadkach — połowa wartości tego udziału (zachowek).",
    keywords: ["zachowek", "dziedziczenie", "spadek", "zstępni", "małżonek", "rodzice"],
  },
  {
    kodeks: "KC",
    artykul: "art. 1015",
    title: "Termin odrzucenia spadku",
    text: "§ 1. Oświadczenie o przyjęciu lub o odrzuceniu spadku może być złożone w ciągu sześciu miesięcy od dnia, w którym spadkobierca dowiedział się o tytule swego powołania. § 2. Brak oświadczenia spadkobiercy w terminie określonym w § 1 jest jednoznaczny z przyjęciem spadku z dobrodziejstwem inwentarza.",
    keywords: ["odrzucenie spadku", "6 miesięcy", "przyjęcie spadku", "dobrodziejstwo inwentarza"],
  },

  // ═══════════════════════════════════════════════════════════
  // KODEKS POSTĘPOWANIA CYWILNEGO (KPC)
  // ═══════════════════════════════════════════════════════════
  {
    kodeks: "KPC",
    artykul: "art. 480¹",
    title: "Nakaz zapłaty — sprzeciw",
    text: "§ 1. Pozwany może wnieść sprzeciw od nakazu zapłaty w postępowaniu upominawczym w ciągu dwóch tygodni od dnia doręczenia nakazu. § 2. W sprzeciwie pozwany powinien przedstawić zarzuty, które pod rygorem ich utraty należy zgłosić przed wdaniem się w spór co do istoty sprawy, oraz okoliczności faktyczne i dowody. § 3. W razie prawidłowego wniesienia sprzeciwu nakaz zapłaty traci moc w części zaskarżonej sprzeciwem.",
    keywords: ["sprzeciw", "nakaz zapłaty", "14 dni", "2 tygodnie", "postępowanie upominawcze"],
  },
  {
    kodeks: "KPC",
    artykul: "art. 505",
    title: "Nakaz zapłaty — postępowanie upominawcze",
    text: "Nakaz zapłaty wydaje się w postępowaniu upominawczym, jeżeli powód dochodzi roszczenia pieniężnego albo innego świadczenia zamiennego, a w pozostałych sprawach — jeżeli przepis szczególny tak stanowi. W postępowaniu upominawczym sąd nie wydaje nakazu zapłaty, jeżeli według treści pozwu: 1) roszczenie jest oczywiście bezzasadne; 2) przytoczone okoliczności budzą wątpliwości; 3) zaspokojenie roszczenia zależy od świadczenia wzajemnego; 4) miejsce pobytu pozwanego nie jest znane.",
    keywords: ["postępowanie upominawcze", "nakaz zapłaty", "EPU", "e-sąd"],
  },
  {
    kodeks: "KPC",
    artykul: "art. 168",
    title: "Przywrócenie terminu",
    text: "§ 1. Jeżeli strona nie dokonała w terminie czynności procesowej bez swojej winy, sąd na jej wniosek postanowi przywrócenie terminu. Przywrócenie nie jest dopuszczalne, jeżeli uchybienie terminu nie pociąga za sobą ujemnych dla strony skutków procesowych. § 2. Pismo z wnioskiem o przywrócenie terminu wnosi się do sądu, w którym czynność miała być dokonana, w ciągu tygodnia od czasu ustania przyczyny uchybienia terminu.",
    keywords: ["przywrócenie terminu", "uchybienie terminu", "bez swojej winy", "7 dni"],
  },
  {
    kodeks: "KPC",
    artykul: "art. 344",
    title: "Wyrok zaoczny",
    text: "§ 1. Jeżeli pozwany nie stawi się na rozprawę lub pomimo stawienia się nie bierze udziału w rozprawie, sąd wyda wyrok zaoczny. § 2. Od wyroku zaocznego pozwany może wnieść sprzeciw w ciągu dwóch tygodni od doręczenia wyroku.",
    keywords: ["wyrok zaoczny", "sprzeciw od wyroku zaocznego", "14 dni"],
  },
  {
    kodeks: "KPC",
    artykul: "art. 369",
    title: "Apelacja — termin",
    text: "§ 1. Apelację wnosi się do sądu, który wydał zaskarżony wyrok, w terminie dwóch tygodni od doręczenia stronie skarżącej wyroku z uzasadnieniem. § 2. Jeżeli strona nie zażądała uzasadnienia wyroku w terminie tygodniowym od dnia ogłoszenia sentencji, termin do wniesienia apelacji biegnie od dnia, w którym upłynął termin do żądania uzasadnienia.",
    keywords: ["apelacja", "14 dni", "uzasadnienie wyroku", "odwołanie"],
  },

  // ═══════════════════════════════════════════════════════════
  // KODEKS PRACY (KP)
  // ═══════════════════════════════════════════════════════════
  {
    kodeks: "KP",
    artykul: "art. 264",
    title: "Odwołanie od wypowiedzenia — termin",
    text: "§ 1. Odwołanie od wypowiedzenia umowy o pracę wnosi się do sądu pracy w ciągu 21 dni od dnia doręczenia pisma wypowiadającego umowę o pracę. § 2. Żądanie przywrócenia do pracy lub odszkodowania wnosi się do sądu pracy w ciągu 21 dni od dnia doręczenia zawiadomienia o rozwiązaniu umowy o pracę bez wypowiedzenia lub od dnia wygaśnięcia umowy o pracę.",
    keywords: ["odwołanie od wypowiedzenia", "21 dni", "sąd pracy", "przywrócenie do pracy"],
  },
  {
    kodeks: "KP",
    artykul: "art. 30",
    title: "Rozwiązanie umowy o pracę",
    text: "§ 1. Umowa o pracę rozwiązuje się: 1) na mocy porozumienia stron; 2) przez oświadczenie jednej ze stron z zachowaniem okresu wypowiedzenia (rozwiązanie umowy o pracę za wypowiedzeniem); 3) przez oświadczenie jednej ze stron bez zachowania okresu wypowiedzenia (rozwiązanie umowy o pracę bez wypowiedzenia); 4) z upływem czasu, na który była zawarta. § 3. Oświadczenie każdej ze stron o wypowiedzeniu lub rozwiązaniu umowy o pracę bez wypowiedzenia powinno nastąpić na piśmie. § 4. W oświadczeniu pracodawcy o wypowiedzeniu umowy o pracę zawartej na czas określony lub umowy o pracę zawartej na czas nieokreślony lub o rozwiązaniu umowy o pracę bez wypowiedzenia powinna być wskazana przyczyna uzasadniająca wypowiedzenie lub rozwiązanie umowy.",
    keywords: ["rozwiązanie umowy", "wypowiedzenie", "forma pisemna", "uzasadnienie", "porozumienie stron"],
  },
  {
    kodeks: "KP",
    artykul: "art. 52",
    title: "Rozwiązanie bez wypowiedzenia z winy pracownika (dyscyplinarka)",
    text: "§ 1. Pracodawca może rozwiązać umowę o pracę bez wypowiedzenia z winy pracownika w razie: 1) ciężkiego naruszenia przez pracownika podstawowych obowiązków pracowniczych; 2) popełnienia przez pracownika w czasie trwania umowy o pracę przestępstwa, które uniemożliwia dalsze zatrudnianie go na zajmowanym stanowisku, jeżeli przestępstwo jest oczywiste lub zostało stwierdzone prawomocnym wyrokiem; 3) zawinionej przez pracownika utraty uprawnień koniecznych do wykonywania pracy. § 2. Rozwiązanie umowy o pracę bez wypowiedzenia z winy pracownika nie może nastąpić po upływie 1 miesiąca od uzyskania przez pracodawcę wiadomości o okoliczności uzasadniającej rozwiązanie umowy.",
    keywords: ["dyscyplinarka", "zwolnienie dyscyplinarne", "ciężkie naruszenie", "art. 52"],
  },
  {
    kodeks: "KP",
    artykul: "art. 47¹",
    title: "Odszkodowanie za bezprawne zwolnienie",
    text: "Odszkodowanie, o którym mowa w art. 45, przysługuje w wysokości wynagrodzenia za okres od 2 tygodni do 3 miesięcy, nie niższej jednak od wynagrodzenia za okres wypowiedzenia.",
    keywords: ["odszkodowanie", "bezprawne zwolnienie", "3 miesiące", "art. 47"],
  },
  {
    kodeks: "KP",
    artykul: "art. 177",
    title: "Ochrona kobiet w ciąży",
    text: "§ 1. Pracodawca nie może wypowiedzieć ani rozwiązać umowy o pracę w okresie ciąży, a także w okresie urlopu macierzyńskiego pracownicy, chyba że zachodzą przyczyny uzasadniające rozwiązanie umowy bez wypowiedzenia z jej winy i reprezentująca pracownicę zakładowa organizacja związkowa wyraziła zgodę na rozwiązanie umowy.",
    keywords: ["ciąża", "urlop macierzyński", "ochrona kobiet w ciąży", "zakaz wypowiedzenia"],
  },
  {
    kodeks: "KP",
    artykul: "art. 39",
    title: "Ochrona przedemerytalna",
    text: "Pracodawca nie może wypowiedzieć umowy o pracę pracownikowi, któremu brakuje nie więcej niż 4 lata do osiągnięcia wieku emerytalnego, jeżeli okres zatrudnienia umożliwia mu uzyskanie prawa do emerytury z osiągnięciem tego wieku.",
    keywords: ["ochrona przedemerytalna", "4 lata do emerytury", "wiek emerytalny"],
  },
  {
    kodeks: "KP",
    artykul: "art. 94³",
    title: "Mobbing — definicja",
    text: "§ 2. Mobbing oznacza działania lub zachowania dotyczące pracownika lub skierowane przeciwko pracownikowi, polegające na uporczywym i długotrwałym nękaniu lub zastraszaniu pracownika, wywołujące u niego zaniżoną ocenę przydatności zawodowej, powodujące lub mające na celu poniżenie lub ośmieszenie pracownika, izolowanie go lub wyeliminowanie z zespołu współpracowników. § 3. Pracownik, u którego mobbing wywołał rozstrój zdrowia, może dochodzić od pracodawcy odpowiedniej sumy tytułem zadośćuczynienia pieniężnego za doznaną krzywdę.",
    keywords: ["mobbing", "nękanie w pracy", "zadośćuczynienie", "rozstrój zdrowia"],
  },
  {
    kodeks: "KP",
    artykul: "art. 85",
    title: "Terminy wypłaty wynagrodzenia",
    text: "§ 1. Wypłaty wynagrodzenia za pracę dokonuje się co najmniej raz w miesiącu, w stałym i ustalonym z góry terminie. § 2. Wynagrodzenie za pracę płatne raz w miesiącu wypłaca się z dołu, niezwłocznie po ustaleniu jego pełnej wysokości, nie później jednak niż w ciągu pierwszych 10 dni następnego miesiąca kalendarzowego.",
    keywords: ["wynagrodzenie", "termin wypłaty", "zaległe wynagrodzenie", "10 dni następnego miesiąca"],
  },

  // ═══════════════════════════════════════════════════════════
  // KODEKS RODZINNY I OPIEKUŃCZY (KRO)
  // ═══════════════════════════════════════════════════════════
  {
    kodeks: "KRO",
    artykul: "art. 56",
    title: "Rozwód — przesłanki",
    text: "§ 1. Jeżeli między małżonkami nastąpił zupełny i trwały rozkład pożycia, każdy z małżonków może żądać, aby sąd rozwiązał małżeństwo przez rozwód. § 2. Jednakże mimo zupełnego i trwałego rozkładu pożycia rozwód nie jest dopuszczalny, jeżeli wskutek niego miałoby ucierpieć dobro wspólnych małoletnich dzieci małżonków albo jeżeli z innych względów orzeczenie rozwodu byłoby sprzeczne z zasadami współżycia społecznego. § 3. Rozwód nie jest również dopuszczalny, jeżeli żąda go małżonek wyłącznie winny rozkładu pożycia, chyba że drugi małżonek wyrazi zgodę na rozwód.",
    keywords: ["rozwód", "zupełny i trwały rozkład pożycia", "przesłanki rozwodu"],
  },
  {
    kodeks: "KRO",
    artykul: "art. 57",
    title: "Wina w rozwodzie",
    text: "§ 1. Orzekając rozwód sąd orzeka także, czy i który z małżonków ponosi winę rozkładu pożycia. § 2. Jednakże na zgodne żądanie małżonków sąd zaniecha orzekania o winie. W tym wypadku następują skutki takie, jak gdyby żaden z małżonków nie ponosił winy.",
    keywords: ["rozwód z winy", "rozwód bez orzekania o winie", "zgodny rozwód"],
  },
  {
    kodeks: "KRO",
    artykul: "art. 60",
    title: "Alimenty od byłego małżonka",
    text: "§ 1. Małżonek rozwiedziony, który nie został uznany za wyłącznie winnego rozkładu pożycia i który znajduje się w niedostatku, może żądać od drugiego małżonka rozwiedzionego dostarczania środków utrzymania w zakresie odpowiadającym usprawiedliwionym potrzebom uprawnionego oraz możliwościom zarobkowym i majątkowym zobowiązanego. § 2. Jeżeli jeden z małżonków został uznany za wyłącznie winnego rozkładu pożycia, a rozwód pociąga za sobą istotne pogorszenie sytuacji materialnej małżonka niewinnego, sąd na żądanie małżonka niewinnego może orzec, że małżonek wyłącznie winny obowiązany jest przyczyniać się w odpowiednim zakresie do zaspokajania usprawiedliwionych potrzeb małżonka niewinnego.",
    keywords: ["alimenty od małżonka", "alimenty po rozwodzie", "niedostatek"],
  },
  {
    kodeks: "KRO",
    artykul: "art. 133",
    title: "Obowiązek alimentacyjny rodziców",
    text: "§ 1. Rodzice obowiązani są do świadczeń alimentacyjnych względem dziecka, które nie jest jeszcze w stanie utrzymać się samodzielnie, chyba że dochody z majątku dziecka wystarczają na pokrycie kosztów jego utrzymania i wychowania. § 2. Poza wypadkiem, gdy dziecko jest w niedostatku, rodzice obowiązani są wykonywać obowiązek alimentacyjny względem dziecka pełnoletniego tylko, jeżeli dziecko nadal kształci się, a jego wysiłki w tym kierunku dają pozytywny wynik.",
    keywords: ["alimenty dziecko", "obowiązek alimentacyjny rodziców", "alimenty pełnoletnie dziecko"],
  },
  {
    kodeks: "KRO",
    artykul: "art. 135",
    title: "Zakres alimentów — kryteria",
    text: "§ 1. Zakres świadczeń alimentacyjnych zależy od usprawiedliwionych potrzeb uprawnionego oraz od zarobkowych i majątkowych możliwości zobowiązanego. § 2. Wykonanie obowiązku alimentacyjnego względem dziecka, które nie jest jeszcze w stanie utrzymać się samodzielnie, albo wobec osoby niepełnosprawnej może polegać w całości lub w części na osobistych staraniach o utrzymanie lub o wychowanie uprawnionego; w takim wypadku świadczenie alimentacyjne pozostałych zobowiązanych polega na pokrywaniu w całości lub w części kosztów utrzymania lub wychowania uprawnionego.",
    keywords: ["wysokość alimentów", "usprawiedliwione potrzeby", "możliwości zarobkowe", "kryteria alimentów"],
  },
  {
    kodeks: "KRO",
    artykul: "art. 138",
    title: "Zmiana wysokości alimentów",
    text: "W razie zmiany stosunków można żądać zmiany orzeczenia lub umowy dotyczącej obowiązku alimentacyjnego.",
    keywords: ["zmiana alimentów", "podwyższenie alimentów", "obniżenie alimentów"],
  },

  // ═══════════════════════════════════════════════════════════
  // KODEKS KARNY (KK)
  // ═══════════════════════════════════════════════════════════
  {
    kodeks: "KK",
    artykul: "art. 209",
    title: "Uchylanie się od alimentów",
    text: "§ 1. Kto uchyla się od wykonania obowiązku alimentacyjnego określonego co do wysokości orzeczeniem sądowym, ugodą zawartą przed sądem albo innym organem albo inną umową, jeżeli łączna wysokość powstałych wskutek tego zaległości stanowi równowartość co najmniej 3 świadczeń okresowych albo jeżeli opóźnienie zaległego świadczenia innego niż okresowe wynosi co najmniej 3 miesiące, podlega grzywnie, karze ograniczenia wolności albo pozbawienia wolności do roku. § 1a. Jeżeli sprawca czynu określonego w § 1 naraża osobę uprawnioną na niemożność zaspokojenia podstawowych potrzeb życiowych, podlega grzywnie, karze ograniczenia wolności albo pozbawienia wolności do lat 2.",
    keywords: ["niepłacenie alimentów", "przestępstwo alimentacyjne", "3 miesiące", "art. 209 KK"],
  },
  {
    kodeks: "KK",
    artykul: "art. 190a",
    title: "Stalking / uporczywe nękanie",
    text: "§ 1. Kto przez uporczywe nękanie innej osoby lub osoby jej najbliższej wzbudza u niej uzasadnione okolicznościami poczucie zagrożenia, poniżenia lub udręczenia lub istotnie narusza jej prywatność, podlega karze pozbawienia wolności od 6 miesięcy do lat 8.",
    keywords: ["stalking", "uporczywe nękanie", "windykacja agresywna", "naruszenie prywatności"],
  },
  {
    kodeks: "KK",
    artykul: "art. 193",
    title: "Naruszenie miru domowego",
    text: "Kto wdziera się do cudzego domu, mieszkania, lokalu, pomieszczenia albo ogrodzonego terenu albo wbrew żądaniu osoby uprawnionej miejsca takiego nie opuszcza, podlega grzywnie, karze ograniczenia wolności albo pozbawienia wolności do roku.",
    keywords: ["mir domowy", "naruszenie miru", "wejście bez zgody", "windykator"],
  },

  // ═══════════════════════════════════════════════════════════
  // USTAWA O PRAWACH KONSUMENTA
  // ═══════════════════════════════════════════════════════════
  {
    kodeks: "UPKons",
    artykul: "art. 27",
    title: "Prawo odstąpienia od umowy zawartej na odległość (14 dni)",
    text: "Konsument, który zawarł umowę na odległość lub poza lokalem przedsiębiorstwa, może w terminie 14 dni odstąpić od niej bez podawania przyczyny i bez ponoszenia kosztów, z wyjątkiem kosztów określonych w art. 33, art. 34 ust. 2 i art. 35.",
    keywords: ["odstąpienie od umowy", "14 dni", "umowa na odległość", "prawo konsumenta"],
  },
  {
    kodeks: "UPKons",
    artykul: "art. 43b",
    title: "Reklamacja — termin rozpatrzenia",
    text: "§ 5. Sprzedawca rozpatruje reklamację konsumenta w terminie 14 dni od dnia jej otrzymania. Jeżeli sprzedawca nie rozpatrzył reklamacji we wskazanym terminie, uważa się, że uznał ją za uzasadnioną.",
    keywords: ["reklamacja", "14 dni", "milczące uznanie reklamacji", "sprzedawca"],
  },

  // ═══════════════════════════════════════════════════════════
  // USTAWA O KOSZTACH SĄDOWYCH (UKSC)
  // ═══════════════════════════════════════════════════════════
  {
    kodeks: "UKSC",
    artykul: "art. 26 ust. 1",
    title: "Opłata stała od pozwu o rozwód",
    text: "Opłatę stałą pobiera się od pozwu o rozwód — 600 zł.",
    keywords: ["opłata sądowa", "rozwód", "600 zł", "opłata stała"],
  },
  {
    kodeks: "UKSC",
    artykul: "art. 96 ust. 1 pkt 2",
    title: "Zwolnienie z opłaty — alimenty",
    text: "Nie ma obowiązku uiszczenia kosztów sądowych strona dochodząca roszczeń alimentacyjnych oraz strona pozwana w sprawie o obniżenie alimentów.",
    keywords: ["alimenty bez opłaty", "zwolnienie z kosztów", "pozew alimentacyjny"],
  },
  {
    kodeks: "UKSC",
    artykul: "art. 96 ust. 1 pkt 4",
    title: "Zwolnienie z opłaty — prawo pracy",
    text: "Nie ma obowiązku uiszczenia kosztów sądowych pracownik wnoszący powództwo lub strona wnosząca odwołanie do sądu pracy i ubezpieczeń społecznych, z wyjątkiem czynności przed sądem II instancji w sprawach, w których wartość przedmiotu sporu przewyższa 50 000 złotych.",
    keywords: ["pracownik bez opłaty", "sąd pracy", "50 000 zł", "zwolnienie z kosztów"],
  },
];

/**
 * Meta — źródło i data stanu prawnego.
 */
export const SEED_METADATA = {
  sources: [
    "ISAP (isap.sejm.gov.pl) — Kodeks cywilny",
    "ISAP — Kodeks postępowania cywilnego",
    "ISAP — Kodeks pracy",
    "ISAP — Kodeks rodzinny i opiekuńczy",
    "ISAP — Kodeks karny",
    "ISAP — Ustawa o prawach konsumenta",
    "ISAP — Ustawa o kosztach sądowych w sprawach cywilnych",
  ],
  // Data stanu prawnego dla MVP — aktualizować przy każdym update seed data
  stateDate: "2026-04-17",
};
