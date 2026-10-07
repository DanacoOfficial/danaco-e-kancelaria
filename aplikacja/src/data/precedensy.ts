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
}

export const precedensy: PrecedensCase[] = [
  {
    slug: "iii-czp-45-19-sn-bte-cesja-przedawnienie",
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
    relatedRegulations: ["art. 49 ust. 1 ustawy o kredycie konsumenckim", "art. 49 ust. 2 ustawy o kredycie konsumenckim"],
    sourceUrl: "https://www.sn.pl/orzecznictwo/",
    relatedSlugs: [],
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
      "Adw. Joanna Reczkowicz wniosła skargę do ETPC, kwestionując niezawisłość Izby Dyscyplinarnej Sądu Najwyższego — powołanej z udziałem sędziów rekomendowanych przez KRS po zmianach z 2017 r. Skarga dotyczyła naruszenia art. 6 ust. 1 EKPC (prawo do sądu).",
    reasoning:
      "ETPC stwierdził, że procedura nominacji do Izby Dyscyplinarnej SN miała fundamentalne wady: (1) nieprawidłowości w wyborze członków KRS w 2018 r., (2) polityczny wpływ władzy wykonawczej na proces nominacyjny, (3) brak skutecznej kontroli sądowej nad procesem. Na tej podstawie uznał, że Izba Dyscyplinarna, w której zasiadali sędziowie powołani w tej procedurze, nie może być uznana za „sąd ustanowiony ustawą”. Wyrok powołuje wcześniejszy standard z Guðmundur Andri Ástráðsson p. Islandii.",
    practicalImplications: [
      "W sprawach karnych zarzut nienależytej obsady sądu (art. 439 § 1 pkt 2 KPK) jest brany pod uwagę przez sąd odwoławczy z urzędu — ocena, czy orzeczenie wydano w prawidłowej obsadzie, zależy od okoliczności konkretnej sprawy i wymaga indywidualnej analizy.",
      "Przy zaistnieniu przesłanek z art. 439 § 1 KPK sąd odwoławczy uchyla zaskarżone orzeczenie niezależnie od granic zaskarżenia i podniesionych zarzutów.",
      "W apelacji cywilnej można powołać się na art. 6 ust. 1 EKPC; ratyfikowana umowa międzynarodowa jest bezpośrednio stosowana (art. 91 ust. 1 Konstytucji RP), a umowa ratyfikowana za zgodą wyrażoną w ustawie ma pierwszeństwo przed ustawą (art. 91 ust. 2).",
    ],
    relatedRegulations: ["art. 6 ust. 1 EKPC", "art. 439 § 1 pkt 2 KPK", "art. 91 ust. 1–2 Konstytucji RP"],
    sourceUrl: "https://hudoc.echr.coe.int/",
    relatedSlugs: [],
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
    relatedRegulations: ["art. 57 § 2 KRO", "art. 60 KRO", "art. 58 KRO"],
    sourceUrl: "https://orzeczenia.ms.gov.pl/",
    relatedSlugs: [],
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
    relatedRegulations: ["art. 385¹ § 1 KC", "Dyrektywa 93/13/EWG", "art. 58 § 1 KC", "art. 410 KC"],
    sourceUrl: "https://curia.europa.eu/",
    relatedSlugs: [],
  },
];

export const precedensyBySlug: Record<string, PrecedensCase> = Object.fromEntries(
  precedensy.map((p) => [p.slug, p]),
);

export const precedensyMeta = {
  total: precedensy.length,
  plannedTotal: 500,
  categories: Array.from(new Set(precedensy.map((p) => p.category))),
  dataVersion: "Q2 2026 · rev. 2026-04-22",
  disclaimer:
    "Treść każdego precedensu jest parafrazą publicznego orzeczenia — nie zastępuje lektury oryginału. Przy każdym wpisie podajemy sygnaturę i bazę źródłową.",
};
