// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Biblioteka Precedensów — strukturyzowana baza wiedzy prawnej.
 *
 * Każdy wpis ma sygnaturę akt, konkretny sąd, tezę, kontekst, uzasadnienie
 * i praktyczne wnioski dla czytelnika. To NIE jest blog z poradami —
 * to struktura zbliżona do edytowanej bazy orzecznictwa (Lex, Legalis).
 *
 * MVP: 5 wpisów, wybrane z szeroko znanej linii orzeczniczej SN, SA, ETPC.
 * Treść parafrazowana z publicznie dostępnych orzeczeń (ISAP, orzeczenia.ms.gov.pl,
 * hudoc.echr.coe.int). Przy każdym wpisie link do pełnego oryginału.
 *
 * Faza D: rozszerzenie do 100-500 wpisów, struktura per obszar prawa.
 */

export interface PrecedensCase {
  slug: string;
  signature: string;          // np. "III CZP 45/19"
  court: string;              // "Uchwała Sądu Najwyższego"
  dateISO: string;            // "2019-10-29"
  dateDisplay: string;        // "29 października 2019 r."
  category:
    | "Prawo cywilne"
    | "Prawo karne"
    | "Prawo pracy"
    | "Prawo rodzinne"
    | "Nakaz zapłaty"
    | "Prawa konsumenta"
    | "Prawa człowieka";
  tags: string[];
  title: string;              // krótki tytuł dla nagłówka
  thesis: string;             // 1-3 zdania — kluczowa teza orzeczenia
  factsSummary: string;       // stan faktyczny, zwięźle
  reasoning: string;          // główne argumenty sądu (parafraza)
  practicalImplications: string[];  // co to oznacza dla czytelnika
  relatedRegulations: string[]; // np. "art. 123 § 1 KC"
  sourceUrl?: string;         // link do pełnego orzeczenia
  relatedSlugs?: string[];    // inne precedensy
  /** Tło prawne: przepisy i stan sporu, na który odpowiada orzeczenie. */
  background?: string[];
  /** Dalsze orzecznictwo i zakres zastosowania. */
  development?: string[];
  /** Pytania czytelników z odpowiedziami opartymi na przepisach i powołanych orzeczeniach. */
  questions?: { question: string; answer: string }[];
}

export const precedensy: PrecedensCase[] = [
  {
    slug: "iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu",
    signature: "III CZP 45/19",
    court: "Uchwała Sądu Najwyższego",
    dateISO: "2019-12-12",
    dateDisplay: "12 grudnia 2019 r.",
    category: "Prawa konsumenta",
    tags: ["kredyt konsumencki", "wcześniejsza spłata", "prowizja", "całkowity koszt kredytu", "konsument"],
    title: "Wcześniejsza spłata kredytu konsumenckiego a prowizja za udzielenie kredytu",
    thesis:
      "Przewidziane w art. 49 ust. 1 ustawy z dnia 12 maja 2011 r. o kredycie konsumenckim uprawnienie konsumenta do obniżenia całkowitego kosztu kredytu w przypadku jego spłaty w całości przed terminem określonym w umowie obejmuje także prowizję za udzielenie kredytu.",
    factsSummary:
      "Uchwała dotyczy zakresu uprawnienia konsumenta, który spłacił kredyt konsumencki w całości przed terminem określonym w umowie, do obniżenia całkowitego kosztu kredytu — w szczególności tego, czy obniżenie obejmuje także prowizję za udzielenie kredytu.",
    reasoning:
      "Sąd Najwyższy przyjął, że uprawnienie z art. 49 ust. 1 ustawy o kredycie konsumenckim obejmuje także prowizję za udzielenie kredytu. Zgodnie z brzmieniem tego przepisu, w razie spłaty całości kredytu przed terminem określonym w umowie całkowity koszt kredytu ulega obniżeniu o te koszty, które dotyczą okresu, o który skrócono czas obowiązywania umowy, chociażby konsument poniósł je przed tą spłatą.",
    practicalImplications: [
      "Przy spłacie całości kredytu konsumenckiego przed terminem całkowity koszt kredytu ulega obniżeniu o koszty dotyczące okresu, o który skrócono umowę — także wtedy, gdy konsument poniósł je przed spłatą (art. 49 ust. 1 ustawy o kredycie konsumenckim).",
      "Zgodnie z uchwałą Sądu Najwyższego obniżenie obejmuje także prowizję za udzielenie kredytu — przy wcześniejszej spłacie warto wystąpić do kredytodawcy o jej odpowiednie obniżenie.",
      "Przepis stosuje się odpowiednio do spłaty części kredytu przed terminem określonym w umowie (art. 49 ust. 2 ustawy o kredycie konsumenckim).",
    ],
    relatedRegulations: ["art. 49 ust. 1 ustawy o kredycie konsumenckim", "art. 49 ust. 2 ustawy o kredycie konsumenckim", "art. 16 ust. 1 dyrektywy 2008/48/WE"],
    sourceUrl: "https://www.sn.pl/orzecznictwo/",
    relatedSlugs: ["klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn"],
    background: [
      "Art. 49 ust. 1 ustawy z dnia 12 maja 2011 r. o kredycie konsumenckim stanowi, że w przypadku spłaty całości kredytu przed terminem określonym w umowie całkowity koszt kredytu ulega obniżeniu o te koszty, które dotyczą okresu, o który skrócono czas obowiązywania umowy, chociażby konsument poniósł je przed tą spłatą. Przepis wdraża art. 16 ust. 1 dyrektywy 2008/48/WE w sprawie umów o kredyt konsumencki.",
      "W praktyce kredytodawców przez lata przeważało odczytanie, zgodnie z którym obniżeniu podlegają wyłącznie koszty zależne od czasu trwania umowy, przede wszystkim odsetki, a koszty jednorazowe — prowizja czy opłata przygotowawcza — pozostają po stronie konsumenta. Odczytanie to podważył wyrok Trybunału Sprawiedliwości Unii Europejskiej z 11 września 2019 r. w sprawie C-383/18 (Lexitor), w którym Trybunał przyjął, że prawo konsumenta do obniżki całkowitego kosztu kredytu w razie wcześniejszej spłaty obejmuje wszystkie koszty nałożone na konsumenta.",
      "Sąd Najwyższy w uchwale III CZP 45/19 odczytał art. 49 ust. 1 ustawy o kredycie konsumenckim w zgodzie z tym wyrokiem i objął obniżką także prowizję za udzielenie kredytu.",
    ],
    development: [
      "Uchwała dotyczy umów o kredyt konsumencki w rozumieniu ustawy z 12 maja 2011 r., do których ustawa zalicza także umowy pożyczki zawierane z konsumentem. Kredyt hipoteczny podlega odrębnej ustawie z 23 marca 2017 r. o kredycie hipotecznym oraz o nadzorze nad pośrednikami kredytu hipotecznego i agentami. Trybunał Sprawiedliwości w wyroku z 9 lutego 2023 r. w sprawie C-555/21 (UniCredit Bank Austria) przyjął, że dyrektywa 2014/17/UE o kredytach związanych z nieruchomościami mieszkalnymi nie sprzeciwia się przepisom krajowym, według których obniżka przy wcześniejszej spłacie obejmuje tylko odsetki i koszty zależne od czasu trwania umowy. Wniosków z uchwały III CZP 45/19 nie przenosi się więc wprost na kredyty hipoteczne.",
      "Uchwała nie przesądza metody wyliczenia obniżki. W orzecznictwie sądów powszechnych często stosowana jest metoda proporcjonalna do czasu: koszt dzieli się według liczby miesięcy umowy, a zwrotowi podlega część przypadająca na okres po spłacie. Wyliczenie trzeba jednak odnieść do treści konkretnej umowy i do rodzaju kosztu.",
      "Roszczenie o zwrot części kosztów jest roszczeniem majątkowym i przedawnia się na zasadach ogólnych kodeksu cywilnego (art. 117 i art. 118 KC).",
    ],
    questions: [
      {
        question: "Czy uchwała dotyczy pożyczek z firm pożyczkowych?",
        answer: "Tak, jeżeli umowa jest umową o kredyt konsumencki w rozumieniu ustawy o kredycie konsumenckim, która obejmuje także pożyczki udzielane konsumentom przez instytucje pozabankowe. Rozstrzyga treść umowy i to, że pożyczkobiorca zawarł ją jako konsument.",
      },
      {
        question: "Od kogo żądać zwrotu części prowizji?",
        answer: "Od kredytodawcy, z którym zawarto umowę. Roszczenie poprzedza zwykle pisemne wezwanie z wyliczeniem kwoty i wskazaniem art. 49 ust. 1 ustawy o kredycie konsumenckim; przy odmowie pozostają reklamacja, wniosek do Rzecznika Finansowego albo powództwo.",
      },
      {
        question: "Czy inne sądy są związane tą uchwałą?",
        answer: "Uchwała rozstrzygająca zagadnienie prawne wiąże sąd w sprawie, w której przedstawiono pytanie (art. 390 § 2 KPC). Pozostałe sądy nie są nią formalnie związane, ale w orzecznictwie jest ona szeroko uwzględniana, a jej kierunek wynika z wiążącej wykładni prawa Unii dokonanej przez TSUE w sprawie C-383/18.",
      },
    ],
  },
  {
    slug: "reczkowicz-polska-etpc-neo-krs",
    signature: "Skarga nr 43447/19",
    court: "Europejski Trybunał Praw Człowieka, Reczkowicz przeciwko Polsce",
    dateISO: "2021-07-22",
    dateDisplay: "22 lipca 2021 r.",
    category: "Prawa człowieka",
    tags: ["ETPC", "neo-KRS", "standard sądu ustanowionego ustawą", "art. 6 EKPC", "niezawisłość"],
    title: "Izba Dyscyplinarna SN a standard „sądu ustanowionego ustawą” (Reczkowicz przeciwko Polsce)",
    thesis:
      "Izba Dyscyplinarna Sądu Najwyższego, w której zasiadali sędziowie powołani w procedurze z udziałem Krajowej Rady Sądownictwa w kształcie obowiązującym po nowelizacji z 2017 r., nie spełniała standardu „sądu ustanowionego ustawą” z art. 6 ust. 1 Europejskiej Konwencji Praw Człowieka.",
    factsSummary:
      "Skarżąca, wobec której toczyło się postępowanie dyscyplinarne zakończone orzeczeniem Izby Dyscyplinarnej Sądu Najwyższego, zarzuciła, że Izba ta — obsadzona sędziami powołanymi na wniosek Krajowej Rady Sądownictwa ukształtowanej po zmianach z 2017 r. — nie była niezawisłym i bezstronnym sądem ustanowionym ustawą. Skarga dotyczyła naruszenia art. 6 ust. 1 EKPC (prawo do sądu).",
    reasoning:
      "ETPC stwierdził, że procedura nominacji do Izby Dyscyplinarnej SN miała fundamentalne wady: (1) nieprawidłowości w wyborze członków KRS w 2018 r., (2) polityczny wpływ władzy wykonawczej na proces nominacyjny, (3) brak skutecznej kontroli sądowej nad procesem. Na tej podstawie uznał, że Izba Dyscyplinarna, w której zasiadali sędziowie powołani w tej procedurze, nie może być uznana za „sąd ustanowiony ustawą”. Wyrok powołuje wcześniejszy standard z Guðmundur Andri Ástráðsson p. Islandii.",
    practicalImplications: [
      "W sprawach karnych zarzut nienależytej obsady sądu (art. 439 § 1 pkt 2 KPK) jest brany pod uwagę przez sąd odwoławczy z urzędu — ocena, czy orzeczenie wydano w prawidłowej obsadzie, zależy od okoliczności konkretnej sprawy i wymaga indywidualnej analizy.",
      "Przy zaistnieniu przesłanek z art. 439 § 1 KPK sąd odwoławczy uchyla zaskarżone orzeczenie niezależnie od granic zaskarżenia i podniesionych zarzutów.",
      "W apelacji cywilnej można powołać się na art. 6 ust. 1 EKPC; ratyfikowana umowa międzynarodowa jest bezpośrednio stosowana (art. 91 ust. 1 Konstytucji RP), a umowa ratyfikowana za zgodą wyrażoną w ustawie ma pierwszeństwo przed ustawą (art. 91 ust. 2).",
    ],
    relatedRegulations: ["art. 6 ust. 1 EKPC", "art. 46 ust. 1 EKPC", "art. 439 § 1 pkt 2 KPK", "art. 540 § 3 KPK", "art. 91 ust. 1–2 Konstytucji RP"],
    sourceUrl: "https://hudoc.echr.coe.int/",
    relatedSlugs: [],
    background: [
      "Izba Dyscyplinarna powstała na podstawie ustawy z dnia 8 grudnia 2017 r. o Sądzie Najwyższym. Jej członków powołano na wniosek Krajowej Rady Sądownictwa ukształtowanej według ustawy z dnia 8 grudnia 2017 r. o zmianie ustawy o Krajowej Radzie Sądownictwa, na mocy której sędziowskich członków Rady wybiera Sejm.",
      "Trybunał ocenił sprawę według trzystopniowego testu z wyroku Wielkiej Izby z 1 grudnia 2020 r. w sprawie Guðmundur Andri Ástráðsson przeciwko Islandii: czy doszło do oczywistego naruszenia prawa krajowego, czy naruszenie dotyczyło podstawowej reguły procedury powoływania sędziów i czy sądy krajowe skutecznie zbadały zarzut oraz naprawiły naruszenie.",
    ],
    development: [
      "Trybunał kontynuował tę linię w wyrokach Dolińska-Ficek i Ozimek przeciwko Polsce z 8 listopada 2021 r. (Izba Kontroli Nadzwyczajnej i Spraw Publicznych SN), Advance Pharma sp. z o.o. przeciwko Polsce z 3 lutego 2022 r. (Izba Cywilna SN) oraz Wałęsa przeciwko Polsce z 23 listopada 2023 r., w którym zastosował procedurę wyroku pilotażowego.",
      "W prawie krajowym zbliżone zagadnienie rozstrzygała uchwała połączonych Izb Cywilnej, Karnej oraz Pracy i Ubezpieczeń Społecznych Sądu Najwyższego z 23 stycznia 2020 r. (BSA I-4110-1/20).",
      "Wyrok Trybunału wiąże państwo w sprawie, w której zapadł (art. 46 ust. 1 Konwencji), a jego wykonanie nadzoruje Komitet Ministrów Rady Europy. Wyrok nie uchyla orzeczeń sądów krajowych; skutki w innych postępowaniach zależą od środków przewidzianych w prawie polskim.",
    ],
    questions: [
      {
        question: "Czy wyrok w sprawie Reczkowicz uchyla orzeczenia wydane z udziałem sędziów powołanych po 2017 r.?",
        answer: "Nie. Wyrok stwierdza naruszenie Konwencji w konkretnej sprawie. W postępowaniu karnym prawomocne orzeczenie może zostać wzruszone przez wznowienie postępowania na korzyść oskarżonego, gdy potrzeba taka wynika z rozstrzygnięcia organu międzynarodowego (art. 540 § 3 KPK). W innych sprawach ocena zależy od rodzaju postępowania i wymaga analizy.",
      },
      {
        question: "Czy na wyrok można powołać się we własnej sprawie?",
        answer: "Tak, jako na standard wykładni art. 6 ust. 1 Konwencji — w środku odwoławczym albo we wniosku dotyczącym składu sądu. Konwencja jako ratyfikowana umowa międzynarodowa jest stosowana bezpośrednio (art. 91 ust. 1 Konstytucji RP).",
      },
      {
        question: "W jakim terminie można złożyć skargę do Trybunału?",
        answer: "W terminie czterech miesięcy od ostatecznej decyzji krajowej, po wyczerpaniu środków odwoławczych przewidzianych w prawie krajowym (art. 35 ust. 1 Konwencji).",
      },
    ],
  },
  {
    slug: "rozwod-bez-orzekania-o-winie-linia-orzecznicza",
    signature: "linia orzecznicza SO i SA · 2022-2026",
    court: "Sądy okręgowe i apelacyjne — linia orzecznicza",
    dateISO: "2025-01-01",
    dateDisplay: "2022-2026",
    category: "Prawo rodzinne",
    tags: ["rozwód", "orzekanie o winie", "zgodne oświadczenie", "art. 57 § 2 KRO"],
    title: "Rozwód bez orzekania o winie — zgodne żądanie małżonków",
    thesis:
      "Jeśli oboje małżonkowie złożą zgodne oświadczenie o żądaniu rozwodu bez orzekania o winie (art. 57 § 2 KRO), sąd związany jest tym wnioskiem — nie może z urzędu orzec o winie.",
    factsSummary:
      "W sprawach rozwodowych małżonkowie mogą wybrać tryb bez orzekania o winie. Taki wybór wymaga zgody OBU stron. Jeśli jedno z małżonków żąda orzeczenia winy, sąd musi przeprowadzić postępowanie dowodowe w tym zakresie.",
    reasoning:
      "Art. 57 § 2 KRO przewiduje, że na zgodne żądanie małżonków sąd zaniecha orzekania o winie. Skutki takiego rozstrzygnięcia — przyjmuje się fikcję, że żaden z małżonków nie ponosi winy. Wpływa to m.in. na obowiązek alimentacyjny między byłymi małżonkami (art. 60 KRO).",
    practicalImplications: [
      "Rozwód bez orzekania o winie bywa krótszy i tańszy — przy rozwodzie orzeczonym na zgodny wniosek stron bez orzekania o winie sąd zwraca połowę opłaty od pozwu po uprawomocnieniu wyroku (art. 79 ust. 1 pkt 3 lit. b UKSC). Rekomendowany przy braku realnego konfliktu.",
      "Skutki finansowe: małżonek rozwiedziony, który nie został uznany za wyłącznie winnego, może żądać alimentów od drugiego tylko „w razie niedostatku” (art. 60 § 1 KRO), podczas gdy przy wyłącznej winie jednego z małżonków drugi może żądać zaspokojenia „usprawiedliwionych potrzeb” także bez niedostatku, jeżeli rozwód pociąga za sobą istotne pogorszenie jego sytuacji materialnej (art. 60 § 2 KRO).",
      "Jeśli partner nalega na orzekanie o winie — sąd nie zaniecha orzekania o winie bez zgodnego żądania obojga małżonków (art. 57 § 2 KRO), więc proces toczy się wtedy z orzekaniem o winie.",
    ],
    relatedRegulations: ["art. 56 KRO", "art. 57 § 2 KRO", "art. 58 KRO", "art. 60 KRO", "art. 41 KPC", "art. 436 § 1 KPC"],
    sourceUrl: "https://orzeczenia.ms.gov.pl/",
    relatedSlugs: [],
    background: [
      "Podstawą rozwodu jest zupełny i trwały rozkład pożycia małżeńskiego (art. 56 § 1 KRO). Nawet wtedy rozwód nie jest dopuszczalny, jeżeli miałoby wskutek niego ucierpieć dobro wspólnych małoletnich dzieci albo gdy byłby sprzeczny z zasadami współżycia społecznego (art. 56 § 2 KRO). Rozwodu nie może też żądać małżonek wyłącznie winny rozkładu pożycia, chyba że drugi małżonek wyrazi zgodę albo odmowa jego zgody jest sprzeczna z zasadami współżycia społecznego (art. 56 § 3 KRO).",
      "Regułą jest orzekanie o winie: sąd ustala, czy i który z małżonków ponosi winę rozkładu pożycia (art. 57 § 1 KRO). Wyjątek z art. 57 § 2 KRO działa tylko na zgodne żądanie obojga małżonków; wtedy następują skutki takie, jak gdyby żaden z nich nie ponosił winy.",
      "Niezależnie od rozstrzygnięcia o winie sąd w wyroku rozwodowym rozstrzyga o władzy rodzicielskiej nad wspólnym małoletnim dzieckiem, o kontaktach rodziców z dzieckiem i o tym, w jakiej wysokości każdy z małżonków ma ponosić koszty utrzymania i wychowania dziecka; uwzględnia pisemne porozumienie małżonków, jeżeli jest zgodne z dobrem dziecka (art. 58 § 1 KRO).",
    ],
    development: [
      "Pozew o rozwód wnosi się do sądu okręgowego. Wyłącznie właściwy jest sąd, w którego okręgu małżonkowie mieli ostatnie miejsce zamieszkania, jeżeli choć jedno z nich nadal ma tam miejsce zamieszkania lub zwykłego pobytu; w braku tej podstawy — sąd miejsca zamieszkania strony pozwanej, a dalej sąd miejsca zamieszkania powoda (art. 41 KPC).",
      "Jeżeli istnieją widoki na utrzymanie małżeństwa, sąd może skierować strony do mediacji, także wtedy, gdy postępowanie zostało zawieszone (art. 436 § 1 KPC). Przedmiotem mediacji może być pojednanie albo ustalenie spraw rodzinnych po rozwodzie.",
      "Wybór trybu ma skutki finansowe na lata. Gdy zobowiązanym do alimentów jest małżonek, który nie został uznany za winnego rozkładu pożycia, obowiązek dostarczania środków utrzymania byłemu małżonkowi wygasa z upływem pięciu lat od orzeczenia rozwodu, chyba że ze względu na wyjątkowe okoliczności sąd, na żądanie uprawnionego, przedłuży ten termin (art. 60 § 3 KRO). Obowiązek wygasa także w razie zawarcia przez uprawnionego nowego małżeństwa.",
    ],
    questions: [
      {
        question: "Czy sąd może odmówić rozwodu, gdy oboje małżonkowie go chcą?",
        answer: "Tak. Zgodne żądanie zwalnia sąd z orzekania o winie, ale nie z badania przesłanek rozwodu. Sąd musi ustalić zupełny i trwały rozkład pożycia i sprawdzić, czy rozwód nie naruszy dobra wspólnych małoletnich dzieci ani zasad współżycia społecznego (art. 56 KRO).",
      },
      {
        question: "Czy przy rozwodzie bez orzekania o winie można żądać alimentów od byłego małżonka?",
        answer: "Tak, jeżeli małżonek żądający alimentów znajduje się w niedostatku (art. 60 § 1 KRO). Obowiązek takiego małżonka wygasa co do zasady po pięciu latach od orzeczenia rozwodu (art. 60 § 3 KRO). Szerszy obowiązek z art. 60 § 2 KRO dotyczy wyłącznie sytuacji, w której jeden z małżonków został uznany za wyłącznie winnego.",
      },
      {
        question: "Gdzie złożyć pozew o rozwód?",
        answer: "W sądzie okręgowym właściwym według art. 41 KPC — najczęściej w okręgu ostatniego wspólnego miejsca zamieszkania małżonków, jeżeli jedno z nich nadal tam mieszka. Listę sądów okręgowych i ich wydziałów rodzinnych w największych miastach znajdziesz na stronach „Rozwód” dla poszczególnych miast.",
      },
    ],
  },
  {
    slug: "klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn",
    signature: "linia orzecznicza TSUE · SN · 2019-2026",
    court: "TSUE + Sąd Najwyższy — linia orzecznicza",
    dateISO: "2024-06-01",
    dateDisplay: "2019-2026 (kumulatywna)",
    category: "Prawa konsumenta",
    tags: ["klauzule abuzywne", "kredyt frankowy", "TSUE", "nieważność umowy", "konsument"],
    title: "Kredyty frankowe — klauzule abuzywne i skutki ich eliminacji",
    thesis:
      "Klauzule indeksacyjne i waloryzacyjne odsyłające do tabel kursowych banku mogą być oceniane jako niedozwolone postanowienia umowne (art. 385¹ § 1 KC). Skutki ich wyeliminowania — w tym ewentualna nieważność całej umowy kredytowej — są oceniane w orzecznictwie Sądu Najwyższego i TSUE na tle okoliczności konkretnej sprawy.",
    factsSummary:
      "Wielu konsumentów zaciągnęło kredyty indeksowane lub denominowane we frankach szwajcarskich (CHF). Umowy zawierały klauzule odsyłające do tabel kursowych banku, bez obiektywnego mechanizmu ustalania kursu. Kredytobiorcy kwestionują te klauzule jako niedozwolone.",
    reasoning:
      "Podstawą oceny jest art. 385¹ § 1 KC: postanowienia umowy zawieranej z konsumentem, nieuzgodnione indywidualnie, nie wiążą go, jeżeli kształtują jego prawa i obowiązki w sposób sprzeczny z dobrymi obyczajami, rażąco naruszając jego interesy; w pozostałym zakresie strony są związane umową (art. 385¹ § 2 KC). W orzecznictwie sądów krajowych i TSUE oceniano, czy po wyeliminowaniu klauzul odsyłających do tabel kursowych banku umowa może być dalej wykonywana; jeżeli nie, może zachodzić jej nieważność (art. 58 § 1 KC), a wzajemne świadczenia podlegają zwrotowi jako świadczenia nienależne (art. 410 KC).",
    practicalImplications: [
      "Masz kredyt indeksowany lub denominowany do waluty obcej? Warto sprawdzić, czy umowa zawiera postanowienia odsyłające do tabel kursowych banku, które mogą być ocenione jako niedozwolone (art. 385¹ § 1 KC).",
      "W razie nieważności umowy strony mogą żądać zwrotu świadczeń nienależnych (art. 410 KC) — zakres rozliczeń zależy od okoliczności sprawy.",
      "Przy ocenie roszczeń trzeba sprawdzić termin przedawnienia (art. 118 KC); początek jego biegu w sprawach kredytowych bywa przedmiotem orzecznictwa SN i TSUE, więc wymaga indywidualnej analizy.",
    ],
    relatedRegulations: ["art. 385¹ § 1 KC", "art. 385² KC", "Dyrektywa 93/13/EWG", "art. 58 § 1 KC", "art. 405 KC", "art. 410 KC", "art. 118 KC"],
    sourceUrl: "https://curia.europa.eu/",
    relatedSlugs: ["iii-czp-45-19-prowizja-wczesniejsza-splata-kredytu"],
    background: [
      "Postanowienie umowy z konsumentem nie wiąże go, jeżeli nie zostało uzgodnione indywidualnie i kształtuje jego prawa i obowiązki w sposób sprzeczny z dobrymi obyczajami, rażąco naruszając jego interesy (art. 385¹ § 1 KC). Za nieuzgodnione indywidualnie uważa się postanowienia, na których treść konsument nie miał rzeczywistego wpływu, w szczególności przejęte z wzorca umowy (art. 385¹ § 3 KC). Zgodność z dobrymi obyczajami ocenia się według stanu z chwili zawarcia umowy (art. 385² KC).",
      "Przepisy te wdrażają dyrektywę 93/13/EWG w sprawie nieuczciwych warunków w umowach konsumenckich. W wyroku z 3 października 2019 r. w sprawie C-260/18 (Dziubak) Trybunał Sprawiedliwości przyjął, że sąd krajowy nie może uzupełniać luk w umowie, powstałych po wyeliminowaniu nieuczciwych warunków, przepisami prawa krajowego o charakterze ogólnym, a jeżeli umowa nie może dalej obowiązywać bez tych warunków, może zostać unieważniona — z uwzględnieniem woli konsumenta.",
    ],
    development: [
      "Sąd Najwyższy w uchwale składu siedmiu sędziów z 7 maja 2021 r. (III CZP 6/21) przyjął, że niedozwolone postanowienie umowne jest od początku i z mocy prawa bezskuteczne na korzyść konsumenta, który może następczo udzielić świadomej i swobodnej zgody na to postanowienie. Jeżeli bez bezskutecznego postanowienia umowa kredytu nie może wiązać, konsumentowi i kredytodawcy przysługują odrębne roszczenia o zwrot świadczeń spełnionych w wykonaniu umowy (art. 410 § 1 w związku z art. 405 KC).",
      "W uchwale pełnego składu Izby Cywilnej z 25 kwietnia 2024 r. (III CZP 25/22) Sąd Najwyższy wskazał, że w miejsce niedozwolonego postanowienia o kursie waluty nie wchodzi inny sposób określenia kursu wynikający z przepisów lub zwyczajów, a w razie niemożności ustalenia wiążącego kursu umowa nie wiąże także w pozostałym zakresie. Bieg przedawnienia roszczenia banku o zwrot wypłaconego kapitału rozpoczyna się co do zasady od dnia następującego po dniu, w którym kredytobiorca zakwestionował wobec banku związanie postanowieniami umowy, a żadna ze stron nie może żądać wynagrodzenia za korzystanie ze środków drugiej strony.",
      "Trybunał Sprawiedliwości w wyroku z 15 czerwca 2023 r. w sprawie C-520/21 przyjął, że bank nie może domagać się od konsumenta rekompensaty wykraczającej poza zwrot wypłaconego kapitału oraz zapłatę odsetek ustawowych za opóźnienie od chwili wezwania do zapłaty.",
    ],
    questions: [
      {
        question: "Kiedy przedawniają się roszczenia kredytobiorcy wobec banku?",
        answer: "Termin przedawnienia wynosi sześć lat, a jego koniec przypada na ostatni dzień roku kalendarzowego (art. 118 KC). W uchwale III CZP 6/21 Sąd Najwyższy wskazał, że bieg przedawnienia roszczeń konsumenta nie może rozpocząć się, zanim konsument dowiedział się lub przy zachowaniu rozsądnej staranności powinien był dowiedzieć się o niedozwolonym charakterze postanowienia.",
      },
      {
        question: "Czy bank może żądać wynagrodzenia za korzystanie z kapitału?",
        answer: "Według uchwały III CZP 25/22 i wyroku TSUE w sprawie C-520/21 — nie. Bank może żądać zwrotu wypłaconego kapitału, a odsetek ustawowych za opóźnienie dopiero od chwili, w której kredytobiorca popadł w opóźnienie ze zwrotem.",
      },
      {
        question: "Czy w czasie procesu można wstrzymać spłatę rat?",
        answer: "Kredytobiorca może wnieść o udzielenie zabezpieczenia, na przykład przez wstrzymanie obowiązku spłaty rat do prawomocnego zakończenia sprawy. Sąd udziela zabezpieczenia, jeżeli uprawdopodobniono roszczenie i interes prawny w jego udzieleniu (art. 730¹ § 1 KPC).",
      },
    ],
  },
];

export const precedensyBySlug: Record<string, PrecedensCase> = Object.fromEntries(
  precedensy.map((p) => [p.slug, p]),
);

export const precedensyMeta = {
  total: precedensy.length,
  categories: Array.from(new Set(precedensy.map((p) => p.category))),
  dataVersion: "Q2 2026 · rev. 2026-04-22",
  disclaimer:
    "Treść każdego precedensu jest parafrazą publicznego orzeczenia. Przy każdym wpisie podajemy sygnaturę i bazę źródłową.",
};
