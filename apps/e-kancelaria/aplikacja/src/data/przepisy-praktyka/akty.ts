// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { PraktykaAktu } from "./typ";

export const PRAKTYKA_AKTOW: Record<string, PraktykaAktu> = {
  "kodeks-cywilny": {
    jakCzytac: [
      "Kodeks cywilny składa się z czterech ksiąg: części ogólnej (osoby, czynności prawne, przedawnienie), przepisów o własności i innych prawach rzeczowych, o zobowiązaniach oraz o spadkach. Przepisy omawiane na tych stronach pochodzą ze wszystkich czterech obszarów i są jednymi z najczęściej powoływanych w sprawach konsumenckich, windykacyjnych i spadkowych.",
      "Przy czytaniu przepisów warto zacząć od tego, w której księdze leży przepis, bo od tego zależy jego rola: część ogólna wyznacza zasady stosowane w całym kodeksie (np. art. 5, 6, 65, 118), a przepisy o zobowiązaniach i o poszczególnych umowach regulują prawa i obowiązki stron. Brzmienie przepisu jest tylko początkiem analizy — o jego znaczeniu przesądzają dalsze przepisy i orzecznictwo, które pokazujemy przy każdym artykule.",
    ],
    pytania: [
      {
        q: "Jakie sprawy reguluje Kodeks cywilny?",
        a: "Stosunki majątkowe i niektóre osobiste między osobami fizycznymi i prawnymi: zawieranie i wykonywanie umów, odpowiedzialność odszkodowawczą, przedawnienie roszczeń, własność i inne prawa rzeczowe oraz dziedziczenie. Dla zwykłej osoby to najczęściej przepisy, na które powołuje się w sprawach o zapłatę, odszkodowanie, reklamację czy spadek.",
      },
      {
        q: "Od czego zacząć lekturę przepisów Kodeksu cywilnego?",
        a: "Od przepisów ogólnych o czynnościach prawnych i przedawnieniu, a następnie od przepisu, który opisuje Twoją sytuację, np. art. 415 o odpowiedzialności za czyn niedozwolony albo art. 471 o niewykonaniu umowy. Przy każdym przepisie zebraliśmy najczęstsze pytania, orzeczenia z bazy i odsyłacze do powiązanych artykułów.",
      },
      {
        q: "Czy brzmienie przepisu z tej strony jest aktualne?",
        a: "Brzmienie pochodzi z bazy Danaco LEX i oznacza stan prawny obowiązujący w chwili odczytu; przy każdym artykule podajemy, od kiedy obowiązuje jego obecna wersja. Przy sprawach sprzed zmiany przepisu trzeba jednak sprawdzić wersję z dnia zdarzenia, bo to ona decyduje o ocenie sprawy.",
      },
    ],
  },
  "kodeks-postepowania-cywilnego": {
    jakCzytac: [
      "Kodeks postępowania cywilnego określa, jak dochodzić roszczeń przed sądem: od wniesienia pozwu, przez zbieranie dowodów i wydanie orzeczenia, po środki zaskarżenia i egzekucję. Przepisy omawiane na tych stronach dotyczą trzech etapów, które najczęściej dotykają zwykłych osób: pierwszego pisma w sprawie (art. 126 i 187), dowodów (art. 232) oraz nakazu zapłaty i egzekucji (art. 480², 499, 505, 758, 777, 840).",
      "Najważniejsza praktyczna zasada brzmi: terminy procesowe są sztywne, a skutki ich przekroczenia surowe. Dlatego po otrzymaniu pisma z sądu należy od razu sprawdzić datę doręczenia, termin odpowiedzi lub zaskarżenia i dołączone pouczenie.",
    ],
    pytania: [
      {
        q: "Co zrobić po otrzymaniu nakazu zapłaty z sądu?",
        a: "Sprawdzić datę doręczenia i termin na zaskarżenie (art. 480²), a następnie wnieść sprzeciw (art. 505) albo zapłacić należność. Nakaz zapłaty, od którego nie wniesiono środka zaskarżenia, ma skutki prawomocnego wyroku, więc zwłoka jest ryzykowna.",
      },
      {
        q: "Gdzie szukać wymogów formalnych pozwu i innych pism?",
        a: "W art. 126 (wymogi każdego pisma procesowego) i art. 187 (dodatkowe wymogi pozwu). Braki formalne powodują wezwanie do ich uzupełnienia, co wydłuża postępowanie, dlatego warto sprawdzić pismo przed wniesieniem.",
      },
      {
        q: "Jak działa egzekucja komornicza i czym jest tytuł egzekucyjny?",
        a: "Egzekucję prowadzi komornik działający przy sądzie rejonowym (art. 758) na podstawie tytułu wykonawczego, czyli tytułu egzekucyjnego opatrzonego klauzulą wykonalności. Katalog tytułów egzekucyjnych zawiera art. 777, a dłużnik, który uważa, że zobowiązanie wygasło po powstaniu tytułu, może wnieść powództwo z art. 840.",
      },
    ],
  },
  "kodeks-karny": {
    jakCzytac: [
      "Kodeks karny składa się z części ogólnej, która określa zasady odpowiedzialności karnej (m.in. art. 1, 9 i 115), oraz części szczególnej, w której opisano poszczególne przestępstwa i zagrożone za nie kary (np. art. 148, 156, 157, 190, 207, 278, 286). Przepisy omawiane na tych stronach to wybór najczęściej wyszukiwanych przez osoby, które chcą zrozumieć, jaki czyn jest przestępstwem i co grozi sprawcy.",
      "Przy lekturze trzeba pamiętać, że o odpowiedzialności decyduje nie tylko przepis części szczególnej, ale także zasady z części ogólnej: umyślność lub nieumyślność, wina, społeczna szkodliwość czynu. Strony mają charakter informacyjny i nie zastępują porady adwokata lub radcy prawnego, zwłaszcza w sprawach, w których grozi kara pozbawienia wolności.",
    ],
    pytania: [
      {
        q: "Gdzie w Kodeksie karnym są definicje pojęć, np. „osoba najbliższa”?",
        a: "W art. 115, który zawiera słownik pojęć używanych w całym kodeksie: stopień społecznej szkodliwości, mienie znacznej wartości, osoba najbliższa, funkcjonariusz publiczny, stan nietrzeźwości i wiele innych. Warto zajrzeć do niego, gdy w przepisie pojawia się termin wymagający wyjaśnienia.",
      },
      {
        q: "Co obejmują strony o przestępstwach w tej witrynie?",
        a: "Strony omawiają brzmienie przepisów oraz wybrane orzeczenia. O odpowiedzialności w konkretnej sprawie decyduje sąd na podstawie dowodów.",
      },
      {
        q: "Czym różni się przestępstwo ścigane z urzędu od ściganego na wniosek?",
        a: "Przy przestępstwach ściganych z urzędu, takich jak znęcanie się z art. 207, organy ścigania wszczynają postępowanie po uzyskaniu informacji o czynie, niezależnie od woli pokrzywdzonego. Przy przestępstwach ściganych na wniosek, np. groźbie karalnej z art. 190, postępowanie toczy się, jeśli pokrzywdzony złoży wniosek o ściganie; w sprawach o lekkie uszkodzenia ciała z art. 157 stosuje się z kolei tryb oskarżenia prywatnego.",
      },
    ],
  },
  "kodeks-pracy": {
    jakCzytac: [
      "Kodeks pracy reguluje stosunek pracy: zawarcie i rozwiązanie umowy, obowiązki stron, czas pracy, wynagrodzenie i ochronę pracownika. Przepisy omawiane na tych stronach dotyczą najczęstszych sporów: rozwiązania umowy (art. 30, 36, 52, 55), odwołania od wypowiedzenia (art. 45 i 264), obowiązków pracodawcy (art. 94), nadgodzin (art. 151) i równego traktowania (art. 18³ᵃ).",
      "W sprawach pracowniczych szczególną wagę mają terminy: odwołanie do sądu pracy trzeba wnieść w krótkim terminie od doręczenia pisma (art. 264). Warto też zachować wszystkie dokumenty związane z zatrudnieniem: umowę, wypowiedzenie, paski płacowe i korespondencję.",
    ],
    pytania: [
      {
        q: "W jakim terminie odwołać się od wypowiedzenia umowy o pracę?",
        a: "W ciągu 21 dni od doręczenia pisma wypowiadającego umowę (art. 264 § 1). Termin liczy się od doręczenia pisma, a jego przekroczenie grozi oddaleniem powództwa, chyba że uchybienie nastąpiło bez winy pracownika i uda się przywrócić termin.",
      },
      {
        q: "Które przepisy Kodeksu pracy dotyczą zwolnienia z pracy?",
        a: "Sposoby rozwiązania umowy wylicza art. 30, okresy wypowiedzenia — art. 36, skutki nieuzasadnionego wypowiedzenia — art. 45, a rozwiązanie bez wypowiedzenia z winy pracownika — art. 52. Rozwiązanie przez pracownika bez wypowiedzenia w razie ciężkiego naruszenia obowiązków przez pracodawcę opisuje art. 55.",
      },
      {
        q: "Jakie dokumenty warto zachować w sporze z pracodawcą?",
        a: "Umowę o pracę i aneksy, pisma o wypowiedzeniu lub rozwiązaniu umowy wraz z datą doręczenia, paski wynagrodzenia i wyciągi z rachunku, korespondencję z pracodawcą oraz dokumenty dotyczące czasu pracy. Przy sporach o nadgodziny (art. 151) i równe traktowanie (art. 18³ᵃ) szczególnie ważne są dowody faktycznego wykonywania pracy i traktowania pracownika.",
      },
    ],
  },
  "kodeks-rodzinny-i-opiekunczy": {
    jakCzytac: [
      "Kodeks rodzinny i opiekuńczy reguluje małżeństwo, stosunki między rodzicami a dziećmi, obowiązek alimentacyjny oraz opiekę i kuratelę. Przepisy omawiane na tych stronach dotyczą dwóch największych obszarów spraw rodzinnych: małżeństwa i rozwodu (art. 23, 27, 56, 58) oraz alimentów (art. 133, 135, 138).",
      "W sprawach rodzinnych sąd bada całokształt okoliczności i kieruje się dobrem dziecka, dlatego brzmienie przepisu jest tylko punktem wyjścia. Zebranie dokumentów — o dochodach, kosztach utrzymania dziecka, sytuacji rodzinnej — ułatwia i przyspiesza postępowanie.",
    ],
    pytania: [
      {
        q: "Od czego zależy wysokość alimentów na dziecko?",
        a: "Od usprawiedliwionych potrzeb dziecka oraz od zarobkowych i majątkowych możliwości zobowiązanego (art. 135 § 1). Gdy zmienią się te okoliczności, można żądać zmiany orzeczenia lub umowy dotyczącej alimentów (art. 138).",
      },
      {
        q: "Kiedy sąd orzeka rozwód?",
        a: "Gdy między małżonkami nastąpił zupełny i trwały rozkład pożycia (art. 56 § 1), z zastrzeżeniem ograniczeń dotyczących dobra wspólnych małoletnich dzieci, zasad współżycia społecznego i żądania rozwodu przez małżonka wyłącznie winnego. W wyroku rozwodowym sąd rozstrzyga m.in. o władzy rodzicielskiej i kosztach utrzymania dziecka (art. 58).",
      },
      {
        q: "Jakie dokumenty przydają się w sprawach rodzinnych?",
        a: "W sprawie o rozwód — odpis aktu małżeństwa i odpisy aktów urodzenia dzieci, w sprawach o alimenty — zaświadczenia o dochodach obu rodziców oraz rachunki i dowody kosztów utrzymania dziecka (art. 135), a przy zmianie alimentów (art. 138) — dokumenty potwierdzające zmianę sytuacji. Im pełniejsza dokumentacja, tym sprawniej sąd ustali stan faktyczny.",
      },
    ],
  },
  "kodeks-postepowania-administracyjnego": {
    jakCzytac: [
      "Kodeks postępowania administracyjnego określa tryb załatwiania spraw przez organy administracji publicznej: od wszczęcia postępowania, przez zbieranie dowodów, po wydanie decyzji i jej zaskarżenie. Przepisy omawiane na tych stronach to zasady ogólne (art. 7 i 10), terminy załatwienia sprawy (art. 35), decyzja (art. 104) oraz odwołanie (art. 127 i 129).",
      "W praktyce najważniejszy jest termin na odwołanie od decyzji, czyli co do zasady czternaście dni od jej doręczenia (art. 129 § 2). Warto go zawsze sprawdzić w pouczeniu dołączonym do decyzji, bo przepisy szczególne mogą przewidywać inny termin.",
    ],
    pytania: [
      {
        q: "Ile mam czasu na odwołanie od decyzji administracyjnej?",
        a: "Co do zasady czternaście dni od dnia doręczenia decyzji stronie (art. 129 § 2). Odwołanie składa się za pośrednictwem organu, który wydał decyzję. Przepisy szczególne mogą przewidywać inny termin, dlatego zawsze sprawdź pouczenie.",
      },
      {
        q: "W jakim terminie urząd powinien załatwić moją sprawę?",
        a: "Bez zbędnej zwłoki; sprawę wymagającą postępowania wyjaśniającego — nie później niż w ciągu miesiąca, a sprawę szczególnie skomplikowaną — nie później niż w ciągu dwóch miesięcy od dnia wszczęcia postępowania (art. 35). Przy bezczynności można wnieść ponaglenie do organu wyższego stopnia.",
      },
      {
        q: "Jakie prawa ma strona w trakcie postępowania administracyjnego?",
        a: "Strona ma prawo do czynnego udziału w każdym stadium postępowania i do wypowiedzenia się co do zebranych dowodów przed wydaniem decyzji (art. 10). Organ ma obowiązek dokładnie wyjaśnić stan faktyczny sprawy (art. 7), a decyzja, od której strona się nie zgadza, podlega odwołaniu do organu wyższego stopnia (art. 127 i 129). Warto zachować wszystkie pisma i dowody doręczenia, bo od nich biegną terminy.",
      },
    ],
  },
};
