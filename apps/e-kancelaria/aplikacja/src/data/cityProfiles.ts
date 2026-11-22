// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Unikalne dane lokalne miast dla /miasta/[miasto] i /[topic]/[miasto]: sądy, typowe sprawy, koszty, FAQ.
 * Ton: „kancelaria pomocy prawnej online”, bez wzmianek o AI, danych osobowych i numerów telefonów.
 */

export interface CityProfileFaq {
  question: string;
  answer: string;
}

export interface CityProfileCourt {
  name: string;
  address: string;
}

export interface CityProfileCrossLink {
  url: string;
  label: string;
}

export interface CityProfile {
  /** Matches city.slug in src/data/cities.ts */
  slug: string;
  /** City name (nominative) */
  name: string;
  /** Voivodeship */
  voivodeship: string;
  /** Population (approximate) */
  population: number;
  /** Optional metropolitan area context */
  metroArea?: string;

  /** Meta title — max ~60 chars (used by /miasta/[miasto] override) */
  metaTitle: string;
  /** Meta description — max ~160 chars */
  metaDescription: string;
  /** H1 for /miasta/[miasto] */
  h1: string;

  /** Main narrative — ~150-200 words about local court specifics */
  introNarrative: string;

  /** 6 bullet points — typical cases handled in this city */
  typicalCases: string[];

  /** Narrative about local costs / fees / specifics — ~100-150 words */
  localCostsNarrative: string;

  /** 3 unique FAQ entries (city-specific) */
  faqs: CityProfileFaq[];

  /** Recommended courts (already in cities.ts, but listed here for narrative context) */
  recommendedCourts: CityProfileCourt[];

  /** Internal cross-links to related city / topic / advice pages */
  crossLinks: CityProfileCrossLink[];

  /** schema.org LegalService → serviceType array */
  schemaServiceTypes: string[];

  /** Related city slugs for internal linking (Phase 3) — geographic/thematic neighbours */
  relatedCities: string[];
}

export const cityProfiles: Record<string, CityProfile> = {
  warszawa: {
    slug: "warszawa",
    name: "Warszawa",
    voivodeship: "mazowieckie",
    population: 1_860_000,
    metaTitle: "Pomoc prawna online Warszawa",
    metaDescription:
      "Pomoc prawna online w Warszawie. Sąd Okręgowy w Warszawie i Warszawa-Praga. Sprawy korporacyjne, IP (XXII Wydział), spadkowe. Gotowe pisma od 149 zł netto.",
    h1: "Pomoc prawna online w Warszawie — sprawy, sądy i koszty",
    introNarrative:
      "Warszawa to największy ośrodek sądowy w Polsce. Sąd Okręgowy w Warszawie obsługuje sprawy o najwyższych wartościach przedmiotu sporu w kraju — gospodarcze, korporacyjne, spory akcjonariuszy spółek notowanych na GPW oraz sprawy własności intelektualnej — w części z nich (m.in. wynalazki, wzory użytkowe, programy komputerowe) jako sąd wyłącznie właściwy w skali kraju (art. 479⁹⁰ § 2 KPC), w XXII Wydziale Własności Intelektualnej. Sąd Okręgowy Warszawa-Praga przejmuje znaczną część spraw spadkowych i rodzinnych z prawobrzeżnej Warszawy. Z uwagi na koncentrację dużych kancelarii i wysoką wartość sporów, koszty zastępstwa procesowego ustalane przez sąd warszawski są często wyższe niż w innych miastach. Mieszkańcy Warszawy korzystający z e-kancelaria.app otrzymują analizę sprawy i gotowe pismo procesowe z uwzględnieniem specyfiki lokalnego forum — w tym wskazania właściwego sądu rejonowego po dzielnicy oraz właściwego wydziału w sądzie okręgowym.",
    typicalCases: [
      "spory korporacyjne i akcjonariuszy spółek notowanych na GPW",
      "sprawy z zakresu nieruchomości komercyjnych i deweloperskich",
      "rozwody w kategorii wysokiej wartości majątkowej",
      "sprawy z zakresu własności intelektualnej (znaki towarowe, patenty) — sądy okręgowe, w tym XXII Wydział SO w Warszawie",
      "spory gospodarcze B2B o wysokie wartości przedmiotu sporu",
      "windykacja należności korporacyjnych",
      "nakazy wydane w elektronicznym postępowaniu upominawczym wobec mieszkańców Warszawy",
      "alimenty na dziecko przy dochodach zobowiązanego znacznie powyżej średniej krajowej",
      "stwierdzenie nabycia spadku obejmującego mieszkanie lub grunt w granicach Warszawy",
      "apelacje i zażalenia w procesie cywilnym kierowane do Sądu Apelacyjnego w Warszawie",
      "pozew o alimenty na dziecko składany w sądzie rejonowym właściwym dla dzielnicy zamieszkania dziecka, gdy rodzice mieszkają po obu stronach Wisły",
      "zmiana alimentów po wzroście kosztów utrzymania dziecka w Warszawie — przedszkole, opieka, dojazdy i zajęcia dodatkowe",
      "odwołanie od wypowiedzenia umowy o pracę w warszawskich centralach spółek i korporacjach, w tym przy zwolnieniach grupowych",
      "pozew o zaległe wynagrodzenie, premię lub ekwiwalent za urlop przeciwko pracodawcy z siedzibą w Warszawie",
      "rozwód bez orzekania o winie z porozumieniem rodzicielskim, gdy rodzice mieszkają w różnych dzielnicach Warszawy i dzielą opiekę naprzemiennie",
      "sprzeciw od nakazu zapłaty wydanego przez warszawski sąd rejonowy z pozwu operatora telekomunikacyjnego lub firmy leasingowej",
      "wezwania do zapłaty za przedawnione długi ze sprzedanych portfeli wierzytelności kierowane do mieszkańców Warszawy przez fundusze sekurytyzacyjne",
      "dział spadku obejmującego mieszkanie w Warszawie, gdy jeden ze spadkobierców w nim mieszka, a pozostali żądają spłaty",
      "apelacja od wyroku warszawskiego sądu rejonowego w sprawie o zapłatę, wnoszona do Sądu Okręgowego w Warszawie",
    ],
    localCostsNarrative:
      "W sprawach gospodarczych prowadzonych przed SO w Warszawie wartość przedmiotu sporu zazwyczaj uzasadnia maksymalną stawkę opłaty (5% WPS, w granicach ustawowego limitu opłaty — art. 13 ust. 2 UKSC). Stawka minimalna zastępstwa procesowego dla sprawy o WPS 200 000–2 000 000 zł wynosi 10 800 zł. W praktyce warszawskiej sąd często zasądza koszty wg stawki podwyższonej (do 6-krotności stawki minimalnej) przy sprawach precedensowych. Koszt pełnej analizy w e-kancelaria.app pozostaje stały dla całej Polski — od 149 zł netto za analizę, od 399 zł netto za gotowe pismo procesowe.",
    faqs: [
      {
        question: "Który sąd jest właściwy dla mojej sprawy w Warszawie?",
        answer:
          "Właściwość zależy od dzielnicy pozwanego i wartości przedmiotu sporu. Lewobrzeżna Warszawa kierowana jest do Sądu Okręgowego w Warszawie (al. Solidarności 127), prawobrzeżna — do Sądu Okręgowego Warszawa-Praga (ul. Poligonowa 3). Sprawy do 100 000 zł trafiają do sądu rejonowego właściwego dla dzielnicy.",
      },
      {
        question: "Jaki sąd rozpoznaje sprawy z zakresu własności intelektualnej?",
        answer:
          "Sprawy własności intelektualnej (m.in. znaki towarowe, patenty, wzory przemysłowe, prawa autorskie) należą do właściwości sądów okręgowych (art. 479⁹⁰ § 1 KPC). Sąd Okręgowy w Warszawie jest wyłącznie właściwy w sprawach dotyczących programów komputerowych, wynalazków, wzorów użytkowych, topografii układów scalonych, odmian roślin oraz tajemnic przedsiębiorstwa o charakterze technicznym (art. 479⁹⁰ § 2 KPC) — w Warszawie takie sprawy rozpoznaje XXII Wydział Własności Intelektualnej.",
      },
      {
        question: "Ile trwa rozwód w Warszawie?",
        answer:
          "Średni czas rozpoznania sprawy o rozwód w Sądzie Okręgowym w Warszawie wynosi 12–18 miesięcy w pierwszej instancji, ze względu na obłożenie sądu jednym z najwyższych w kraju. Sprawy bez orzekania o winie i bez sporu majątkowego mogą zakończyć się na jednej rozprawie w 4–6 miesięcy.",
      },
      {
        question: "Co zrobić z nakazem doręczonym mieszkańcowi Warszawy?",
        answer:
          "To zależy od tego, kto nakaz wydał. Jeśli w nagłówku widnieje Sąd Rejonowy Lublin-Zachód w Lublinie i sygnatura z oznaczeniem Nc-e, sprzeciw wnosi się do tego sądu (art. 480³ § 1 KPC); po skutecznym sprzeciwie e-Sąd umarza postępowanie (art. 505³⁶ KPC), a powód może w ciągu trzech miesięcy wnieść pozew w zwykłym trybie (art. 505³⁷ § 2 KPC) — wtedy sprawę rozpozna sąd właściwy według zasad ogólnych. Jeśli nakaz wydał sąd warszawski, sprzeciw idzie do tego samego sądu i tego samego wydziału. Dwa tygodnie na wniesienie liczy się od doręczenia, a nie od daty widniejącej na dokumencie.",
      },
      {
        question: "Który sąd w Warszawie rozpozna sprawę o alimenty na dziecko?",
        answer:
          "Sąd rejonowy właściwy dla miejsca zamieszkania dziecka, czyli w Warszawie jeden z sądów rejonowych obsługujących daną dzielnicę — dla Śródmieścia SR dla Warszawy-Śródmieścia, dla Mokotowa, Ursynowa i Wilanowa SR dla Warszawy-Mokotowa, dla prawobrzeżnej części miasta SR dla Warszawy-Pragi Południe albo Pragi Północ. Wydziałem właściwym jest wydział rodzinny i nieletnich. Strona dochodząca alimentów jest zwolniona z opłaty sądowej z mocy ustawy.",
      },
      {
        question: "Gdzie złożyć wniosek o stwierdzenie nabycia spadku po osobie zmarłej w Warszawie?",
        answer:
          "Do sądu rejonowego ostatniego miejsca zwykłego pobytu zmarłego, a więc w Warszawie do sądu rejonowego właściwego dla jego dzielnicy. Wydziałem właściwym jest wydział cywilny. Jeżeli ostatniego miejsca pobytu nie da się ustalić, właściwy jest sąd miejsca położenia majątku. Przy masie spadkowej obejmującej warszawskie nieruchomości częstym drugim krokiem jest odrębne postępowanie o dział spadku, a przy pominięciu najbliższych — odrębne powództwo o zachowek.",
      },
      {
        question: "Do którego sądu wnosi się apelację w Warszawie?",
        answer:
          "Apelację wnosi się do sądu, który wydał zaskarżone orzeczenie (art. 369 § 1 KPC); termin uważa się za zachowany także wtedy, gdy apelację wniesiono wprost do sądu drugiej instancji (art. 369 § 3 KPC). Od wyroków warszawskich sądów rejonowych rozpoznaje ją Sąd Okręgowy w Warszawie albo Sąd Okręgowy Warszawa-Praga, od wyroków sądu okręgowego jako pierwszej instancji — Sąd Apelacyjny w Warszawie przy placu Krasińskich 2/4/6. Bieg dwutygodniowy liczy się od doręczenia wyroku z uzasadnieniem, o które trzeba wystąpić osobno w ciągu tygodnia od ogłoszenia.",
      },
      {
        question: "Ile kosztuje pozew o alimenty na dziecko w Warszawie i kto go rozpoznaje?",
        answer:
          "Strona dochodząca alimentów nie płaci opłaty sądowej od pozwu (art. 96 ust. 1 pkt 2 ustawy o kosztach sądowych w sprawach cywilnych). Sprawę rozpoznaje wydział rodzinny sądu rejonowego — w Warszawie właściwość zależy od dzielnicy zamieszkania dziecka albo pozwanego (art. 27 i art. 32 KPC), dlatego przed wysłaniem pozwu trzeba ustalić, który z warszawskich sądów rejonowych obejmuje daną dzielnicę. Do pozwu dołącza się zestawienie miesięcznych kosztów utrzymania dziecka z dowodami: rachunki, umowy, potwierdzenia przelewów.",
      },
      {
        question: "Ile mam czasu na odwołanie od wypowiedzenia w Warszawie i do którego sądu je złożyć?",
        answer:
          "Odwołanie od wypowiedzenia wnosi się w terminie 21 dni od doręczenia pisma pracodawcy (art. 264 § 1 Kodeksu pracy). Pracownik może wybrać sąd: właściwy dla siedziby pracodawcy albo dla miejsca, w którym praca była wykonywana (art. 461 § 1 KPC). W Warszawie sprawy pracownicze rozpoznają wydziały pracy sądów rejonowych; sprawy o uznanie wypowiedzenia za bezskuteczne i o przywrócenie do pracy należą do sądów rejonowych bez względu na wartość przedmiotu sporu (art. 461 § 1¹ KPC). Pracownik wnoszący powództwo jest zwolniony z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC).",
      },
      {
        question: "Który sąd w Warszawie rozpoznaje rozwód — Okręgowy czy Warszawa-Praga?",
        answer:
          "Zależy od ostatniego wspólnego miejsca zamieszkania małżonków (art. 41 KPC): dzielnice prawobrzeżne i część powiatów podwarszawskich należą do Sądu Okręgowego Warszawa-Praga, pozostałe do Sądu Okręgowego w Warszawie. Pozew złożony do niewłaściwego sądu zostanie przekazany, ale kosztuje to tygodnie. Opłata od pozwu wynosi 600 zł; przy rozwodzie orzeczonym na zgodny wniosek stron bez orzekania o winie sąd zwraca połowę opłaty po uprawomocnieniu wyroku (art. 79 ust. 1 pkt 3 lit. b UKSC). Do pozwu dołącza się odpis aktu małżeństwa i akty urodzenia dzieci.",
      },
      {
        question: "Nakaz zapłaty przyszedł na stary adres w Warszawie — czy termin na sprzeciw już minął?",
        answer:
          "Termin dwóch tygodni (art. 480² § 2 KPC) biegnie od skutecznego doręczenia. Jeśli pismo poszło na adres, pod którym pozwany już nie mieszkał, można wnieść o przywrócenie terminu w ciągu tygodnia od dowiedzenia się o nakazie (art. 169 KPC), dołączając sprzeciw i dowód, że adres był nieaktualny — np. potwierdzenie zameldowania lub umowę najmu. Nakaz, którego pozwany nie odebrał mimo dwukrotnego awizowania, uznaje się za doręczony (art. 139 § 1 KPC), dlatego o przywróceniu terminu decyduje to, czy uchybienie nastąpiło bez winy pozwanego (art. 168 § 1 KPC).",
      },
      {
        question: "Windykator straszy wpisem do BIK i wizytą w domu — co wolno mu w Warszawie?",
        answer:
          "Firma windykacyjna nie ma uprawnień komornika: nie może wejść do mieszkania, zająć majątku ani rozmawiać o długu z sąsiadami czy pracodawcą. Wpis do rejestru dłużników wymaga wcześniejszego wezwania z ostrzeżeniem o zamiarze wpisu i upływu co najmniej miesiąca od jego wysłania, a ponadto zobowiązanie musi być wymagalne od co najmniej 30 dni, a od jego wymagalności nie mogło upłynąć 6 lat (art. 14 ust. 1 ustawy o udostępnianiu informacji gospodarczych i wymianie danych gospodarczych). Nękanie telefonami i wizytami może wypełniać znamiona przestępstwa z art. 190a Kodeksu karnego. Na piśmie warto zażądać dokumentów potwierdzających nabycie wierzytelności i podnieść przedawnienie (art. 118 KC).",
      },
      {
        question: "Mieszkanie po rodzicach w Warszawie — jak podzielić spadek, gdy rodzeństwo się nie zgadza?",
        answer:
          "Najpierw potrzebne jest stwierdzenie nabycia spadku (sąd rejonowy ostatniego miejsca zwykłego pobytu zmarłego, opłata 100 zł) albo notarialny akt poświadczenia dziedziczenia. Potem dział spadku: zgodny u notariusza, sporny — wniosek do sądu rejonowego (opłata 500 zł, przy zgodnym projekcie 300 zł). Sąd może przyznać mieszkanie jednemu ze spadkobierców z obowiązkiem spłaty pozostałych według wyceny biegłego albo zarządzić sprzedaż. Spadkobierca, który ponosił koszty utrzymania lokalu, może żądać ich rozliczenia.",
      },
      {
        question: "Ile kosztuje apelacja w Warszawie i czy potrzebny jest pełnomocnik?",
        answer:
          "Przed sądem okręgowym i apelacyjnym można występować samodzielnie — przymus adwokacki obowiązuje dopiero przed Sądem Najwyższym. Opłata od apelacji jest taka sama jak od pozwu (przy wartości sporu do 20 000 zł stała, od 30 do 1000 zł; powyżej — 5 proc. wartości sporu w granicach ustawowego limitu; art. 13 UKSC). Najpierw w tydzień od ogłoszenia wyroku składa się wniosek o uzasadnienie (100 zł), a apelację w dwa tygodnie od jego doręczenia (art. 369 KPC), za pośrednictwem sądu, który wydał wyrok. Osoba w trudnej sytuacji może wnieść o zwolnienie od kosztów i pełnomocnika z urzędu.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Warszawie", address: "al. Solidarności 127, 00-898 Warszawa" },
      { name: "Sąd Okręgowy Warszawa-Praga w Warszawie", address: "ul. Poligonowa 3, 04-051 Warszawa" },
    ],
    crossLinks: [
      { url: "/spadki/warszawa", label: "Sprawy spadkowe w Warszawie" },
      { url: "/rozwod/warszawa", label: "Rozwód w Warszawie" },
      { url: "/nakaz-zaplaty/warszawa", label: "Sprzeciw od nakazu zapłaty w Warszawie" },
      { url: "/miasta/krakow", label: "Pomoc prawna w Krakowie" },
    ],
    schemaServiceTypes: [
      "spory korporacyjne",
      "sprawy z zakresu nieruchomości komercyjnych",
      "rozwody",
      "sprawy z zakresu własności intelektualnej",
      "spory gospodarcze B2B",
    ],
    relatedCities: ["krakow", "lodz"],
  },

  krakow: {
    slug: "krakow",
    name: "Kraków",
    voivodeship: "małopolskie",
    population: 800_000,
    metaTitle: "Pomoc prawna online Kraków",
    metaDescription:
      "Pomoc prawna online w Krakowie. Sąd Okręgowy przy ul. Przy Rondzie 7. Spory deweloperskie, najem krótkoterminowy, ochrona zabytków. Gotowe pisma od 149 zł netto.",
    h1: "Pomoc prawna online w Krakowie — sprawy, sądy i koszty",
    introNarrative:
      "Wszystkie sądy krakowskie mieszczą się w jednym kompleksie przy ul. Przy Rondzie 7 — to istotne dla logistyki klienta i pełnomocnika. Sąd Okręgowy w Krakowie obsługuje szeroki katalog spraw deweloperskich (wynikających z intensywnej zabudowy), spory dotyczące najmu krótkoterminowego (Stare Miasto, Kazimierz), sprawy z zakresu ochrony dziedzictwa kulturowego oraz znaczną liczbę spraw IT związanych z krakowskim ekosystemem startupowym i centrami usług. Mieszkańcy Krakowa kierujący się do e-kancelaria.app otrzymują pełne pismo procesowe uwzględniające specyfikę lokalnego forum, w tym właściwy wydział i sąd rejonowy dla dzielnicy zamieszkania pozwanego.",
    typicalCases: [
      "spory deweloperskie i odbiorowe (umowy z deweloperami, wady lokali)",
      "spory dotyczące najmu krótkoterminowego (Airbnb, Booking) w Starym Mieście",
      "sprawy z zakresu ochrony zabytków i dziedzictwa kulturowego (UNESCO)",
      "spory pracownicze w sektorze IT i centrach usług wspólnych (Capgemini, IBM, Motorola)",
      "sprawy spadkowe dotyczące nieruchomości w obszarze chronionym konserwatorsko",
      "spory wspólnot mieszkaniowych w obiektach historycznych",
      "rozwód bez orzekania o winie oraz z orzekaniem o winie przy majątku obejmującym lokal w Krakowie",
      "nakazy uzyskiwane przez nabywców wierzytelności konsumenckich w Małopolsce",
      "alimenty na dziecko przy zatrudnieniu jednego z rodziców w krakowskich centrach usług wspólnych",
      "obrona przed egzekucją komorniczą z rachunku bankowego prowadzoną przez kancelarie komornicze w Krakowie",
      "apelacje w procesie cywilnym kierowane do Sądu Apelacyjnego w Krakowie",
      "pozew o alimenty na dziecko przeciwko rodzicowi pracującemu w Krakowie na umowie B2B lub w branży turystycznej z nieregularnym dochodem",
      "podwyższenie alimentów po rozpoczęciu przez dziecko nauki w krakowskiej szkole ponadpodstawowej lub na studiach",
      "obrona przed windykacją przedawnionego długu za pożyczkę pozabankową lub abonament, odsprzedanego funduszowi sekurytyzacyjnemu",
      "wezwania do zapłaty za najem krótkoterminowy i kary umowne po zakończonym pobycie w Krakowie",
      "rozwód mieszkańców Krakowa z ustaleniem kontaktów z dzieckiem, gdy drugi rodzic wyjechał do pracy za granicę",
      "sprzeciw od nakazu zapłaty za kredyt konsumencki po sprzedaży wierzytelności przez bank do funduszu z siedzibą poza Krakowem",
      "odwołanie od wypowiedzenia umowy o pracę w krakowskim centrum usług wspólnych, w tym przy zwolnieniu z przyczyn niedotyczących pracownika",
      "odrzucenie spadku z długami po krewnym z Krakowa w imieniu małoletnich dzieci, ze zgodą sądu opiekuńczego",
      "zażalenie na postanowienie o kosztach i apelacja od wyroku sądu rejonowego w Krakowie w sprawie z umowy deweloperskiej",
    ],
    localCostsNarrative:
      "W Krakowie typowy spór deweloperski o wady lokalu (WPS 30 000–80 000 zł) generuje opłatę sądową w wysokości 1 500–4 000 zł oraz koszty zastępstwa w I instancji rzędu 3 600–5 400 zł. Sąd Okręgowy w Krakowie często wymaga opinii biegłego z zakresu budownictwa — koszt opinii rzędu 4 000–10 000 zł, płatny zaliczkowo przez stronę, która wniosła dowód. Koszty pomocy prawnej online w e-kancelaria.app są stałe dla całej Polski.",
    faqs: [
      {
        question: "Czy wszystkie sądy w Krakowie znajdują się pod jednym adresem?",
        answer:
          "Tak. Wszystkie cztery sądy rejonowe oraz Sąd Okręgowy w Krakowie mieszczą się w kompleksie przy ul. Przy Rondzie 7. Każdy sąd ma jednak osobne sekretariaty i sale rozpraw, więc na zawiadomieniu należy sprawdzić piętro i numer sali.",
      },
      {
        question: "Który sąd rozpoznaje spory dotyczące najmu krótkoterminowego?",
        answer:
          "Spory o opłaty czynszowe między najemcą a wynajmującym przy najmie krótkoterminowym rozpoznaje sąd rejonowy właściwy dla miejsca położenia lokalu — w praktyce SR dla Krakowa-Śródmieścia (Stare Miasto, Kazimierz) lub Krakowa-Krowodrzy. W sprawach związanych z opłatą miejscową (uchwały gminne) właściwym może być sąd administracyjny.",
      },
      {
        question: "Co z opinią konserwatora przy sprawie spadkowej dotyczącej zabytku?",
        answer:
          "Dziedziczenie nieruchomości wpisanej do rejestru zabytków lub Listy Światowego Dziedzictwa UNESCO nie zmienia zasad ochrony konserwatorskiej: prace przy zabytku wpisanym do rejestru oraz zmiana sposobu korzystania z niego wymagają pozwolenia wojewódzkiego konserwatora zabytków (art. 36 ust. 1 pkt 1 i 9 ustawy o ochronie zabytków i opiece nad zabytkami). Warto o tym pamiętać przy podziale spadku, gdy planowane są przekształcenia nieruchomości (Małopolski Wojewódzki Konserwator Zabytków, ul. Kanonicza 24, Kraków).",
      },
      {
        question: "Który sąd orzeka rozwód w Krakowie i ile to trwa?",
        answer:
          "Rozwód orzeka wyłącznie Sąd Okręgowy w Krakowie, wydział cywilny-rodzinny, w kompleksie przy ul. Przy Rondzie 7. Właściwość ustala się według ostatniego wspólnego miejsca zamieszkania małżonków, o ile jedno z nich nadal tam mieszka. Sprawa zgodna, bez orzekania o winie i bez sporu o dzieci, kończy się zwykle na jednej rozprawie. Spór o winę wydłuża rzecz o kolejne rozprawy i postępowanie dowodowe ze świadków.",
      },
      {
        question: "Mam nakaz z sądu w Krakowie — co zrobić najpierw?",
        answer:
          "Najpierw sprawdzić datę doręczenia i sygnaturę. Oznaczenie Nc-e oznacza elektroniczne postępowanie upominawcze prowadzone przez Sąd Rejonowy Lublin-Zachód, a nie sąd krakowski — wtedy sprzeciw idzie do Lublina. Oznaczenie Nc bez litery e oznacza sąd krakowski przy ul. Przy Rondzie 7 i tam trafia sprzeciw. Sprzeciw w postępowaniu upominawczym nie podlega opłacie, ale musi wskazywać, czy nakaz jest zaskarżany w całości czy w części, i przedstawiać zarzuty, które pod rygorem ich utraty należy zgłosić przed wdaniem się w spór co do istoty sprawy (art. 480³ § 2 KPC).",
      },
      {
        question: "Do którego sądu w Krakowie kieruje się sprawę o alimenty na dziecko?",
        answer:
          "Do wydziału rodzinnego sądu rejonowego właściwego dla miejsca zamieszkania dziecka: SR dla Krakowa-Śródmieścia, Krakowa-Krowodrzy, Krakowa-Podgórza albo Krakowa-Nowej Huty. Wszystkie mieszczą się w tym samym kompleksie przy ul. Przy Rondzie 7, ale mają odrębne sekretariaty, więc na piśmie trzeba wskazać właściwy sąd, nie sam adres. Dochodzenie alimentów na rzecz dziecka jest wolne od opłaty sądowej.",
      },
      {
        question: "Komornik w Krakowie zajął mi konto — dokąd z tym pójść?",
        answer:
          "Skargę na czynność komornika rozpoznaje sąd rejonowy, przy którym działa dana kancelaria komornicza, a wnosi się ją do samego komornika w ciągu tygodnia od czynności. Jeżeli podstawą egzekucji jest orzeczenie, o którym dłużnik nigdy się nie dowiedział, właściwszą drogą bywa powództwo przeciwegzekucyjne. Osobno warto sprawdzić przedawnienie roszczenia — dla należności okresowych i związanych z prowadzeniem firmy jest to trzy lata.",
      },
      {
        question: "Gdzie w Krakowie składa się apelację od wyroku?",
        answer:
          "Za pośrednictwem sądu, który wydał wyrok — fizycznie w biurze podawczym kompleksu przy ul. Przy Rondzie 7 albo listem poleconym na jego adres. Sądem drugiej instancji dla wyroków krakowskich sądów rejonowych jest Sąd Okręgowy w Krakowie, a dla wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Krakowie przy ul. Przy Rondzie 3. Warunkiem jest wcześniejszy wniosek o uzasadnienie, złożony w ciągu tygodnia od ogłoszenia.",
      },
      {
        question: "Jak sąd w Krakowie ustala alimenty, gdy rodzic ma nieregularne dochody?",
        answer:
          "Sąd bada usprawiedliwione potrzeby dziecka oraz możliwości zarobkowe i majątkowe zobowiązanego (art. 135 § 1 KRO) — liczą się nie tylko wykazane dochody, ale to, co rodzic mógłby zarabiać przy swoich kwalifikacjach. Przy pracy sezonowej lub na kontraktach warto przedstawić wyciągi z kilkunastu miesięcy, żeby pokazać realną średnią. Sprawę rozpoznaje wydział rodzinny sądu rejonowego w Krakowie właściwego dla miejsca zamieszkania dziecka; strona dochodząca alimentów jest zwolniona z opłaty od pozwu.",
      },
      {
        question: "Firma windykacyjna żąda ode mnie starego długu — czy w Krakowie sąd sam sprawdzi przedawnienie?",
        answer:
          "Tak. Po upływie terminu przedawnienia nie można domagać się zaspokojenia roszczenia przysługującego przeciwko konsumentowi (art. 117 § 2¹ KC), a sąd bierze to pod uwagę z urzędu — nie trzeba podnosić zarzutu, choć warto to zrobić w sprzeciwie. Roszczenia z działalności gospodarczej i o świadczenia okresowe przedawniają się po trzech latach, licząc do końca roku kalendarzowego (art. 118 KC). Samo wezwanie od windykatora nie przerywa biegu przedawnienia; przerywa go pozew albo wniosek do komornika. Wezwania na przedawniony dług nie należy ignorować w sądzie, ale poza sądem nie trzeba na nie odpowiadać.",
      },
      {
        question: "Ile trwa rozwód w Krakowie i od czego zależy?",
        answer:
          "Sąd Okręgowy w Krakowie wyznacza pierwszą rozprawę zwykle po kilku miesiącach od wpływu pozwu. Rozwód zgodny, bez orzekania o winie i bez sporu o dzieci, kończy się często na jednej rozprawie. Spór o winę wymaga świadków, a spór o władzę rodzicielską — opinii Opiniodawczego Zespołu Sądowych Specjalistów, na którą czeka się kilka miesięcy. Przy jednym z małżonków za granicą sąd może przesłuchać go zdalnie. Opłata od pozwu wynosi 600 zł.",
      },
      {
        question: "Mam nakaz zapłaty z sądu w Krakowie od funduszu, którego nie znam — co robić?",
        answer:
          "W sprzeciwie, wnoszonym w dwa tygodnie od doręczenia (art. 480² § 2 KPC), warto zażądać dowodu nabycia wierzytelności — umowy cesji z wykazem, w którym jest ta konkretna umowa — oraz podnieść przedawnienie: dla kredytu konsumenckiego trzy lata od wymagalności każdej raty, do końca roku kalendarzowego (art. 118 KC). Fundusze często dysponują tylko wyciągiem z ksiąg bankowych, który w postępowaniu cywilnym nie ma mocy dokumentu urzędowego (art. 95 ust. 1a Prawa bankowego). Sprzeciw w postępowaniu upominawczym jest wolny od opłaty.",
      },
      {
        question: "Pracodawca z Krakowa wręczył wypowiedzenie z ogólną przyczyną — czy można je podważyć?",
        answer:
          "Tak. Przyczyna wypowiedzenia umowy na czas nieokreślony musi być prawdziwa i konkretna — „utrata zaufania” lub „reorganizacja” bez wyjaśnienia nie wystarczą. Odwołanie wnosi się w 21 dni (art. 264 § 1 Kodeksu pracy) do wydziału pracy sądu rejonowego w Krakowie właściwego dla siedziby pracodawcy albo miejsca pracy. Pracownik może żądać przywrócenia albo odszkodowania do wysokości trzymiesięcznego wynagrodzenia; przy likwidacji stanowiska z przyczyn ekonomicznych należy się też odprawa z ustawy o zwolnieniach grupowych, jeśli pracodawca zatrudnia co najmniej 20 osób.",
      },
      {
        question: "Zmarły z Krakowa zostawił długi — jak odrzucić spadek w imieniu dzieci?",
        answer:
          "Dorosły spadkobierca odrzuca spadek w sześć miesięcy od dowiedzenia się o powołaniu (art. 1015 KC) u notariusza albo przed sądem rejonowym. Po jego odrzuceniu spadek przechodzi na jego dzieci — za małoletnie oświadczenie składa rodzic, co do zasady za zezwoleniem sądu opiekuńczego (art. 101 § 3 KRO); zezwolenia nie potrzeba, gdy dziecko jest powołane do spadku wskutek odrzucenia go przez rodzica, a rodzic odrzuca spadek w imieniu dziecka za zgodą drugiego rodzica albo wspólnie z nim (art. 101 § 4 KRO). Termin dla dziecka liczy się od chwili, gdy rodzic odrzucił spadek za siebie. Brak oświadczenia oznacza przyjęcie z dobrodziejstwem inwentarza.",
      },
      {
        question: "Wyrok sądu w Krakowie jest niekorzystny — jak wnieść apelację?",
        answer:
          "Od wyroku sądu pierwszej instancji przysługuje apelacja: wniosek o uzasadnienie w tydzień (opłata 100 zł), apelacja w dwa tygodnie od doręczenia uzasadnienia (art. 369 KPC). Od wyroku sądu rejonowego rozpoznaje ją Sąd Okręgowy w Krakowie, od wyroku sądu okręgowego — Sąd Apelacyjny w Krakowie. Samo rozstrzygnięcie o kosztach można zaskarżyć zażaleniem w tygodniu. Wniesienie apelacji wstrzymuje uprawomocnienie się wyroku (art. 363 § 1 KPC); jeśli wyrok ma rygor natychmiastowej wykonalności, trzeba osobno wnieść o wstrzymanie jego wykonania.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Krakowie", address: "ul. Przy Rondzie 7, 31-547 Kraków" },
    ],
    crossLinks: [
      { url: "/spadki/krakow", label: "Sprawy spadkowe w Krakowie" },
      { url: "/rozwod/krakow", label: "Rozwód w Krakowie" },
      { url: "/nakaz-zaplaty/krakow", label: "Sprzeciw od nakazu zapłaty w Krakowie" },
      { url: "/miasta/wroclaw", label: "Pomoc prawna we Wrocławiu" },
    ],
    schemaServiceTypes: [
      "spory deweloperskie",
      "spory dotyczące najmu krótkoterminowego",
      "sprawy z zakresu ochrony zabytków",
      "spory pracownicze w sektorze IT",
      "sprawy spadkowe nieruchomości chronionych",
    ],
    relatedCities: ["warszawa", "wroclaw"],
  },

  wroclaw: {
    slug: "wroclaw",
    name: "Wrocław",
    voivodeship: "dolnośląskie",
    population: 670_000,
    metaTitle: "Pomoc prawna online Wrocław",
    metaDescription:
      "Pomoc prawna online we Wrocławiu. Centrum spraw frankowych (CHF) — prokonsumencka linia SO Wrocław. Spory IT (Nokia, Capgemini). Gotowe pisma od 149 zł netto.",
    h1: "Pomoc prawna online we Wrocławiu — sprawy frankowe, IT i spory deweloperskie",
    introNarrative:
      "Wrocław jest jednym z trzech polskich liderów spraw frankowych (CHF) — Sąd Okręgowy we Wrocławiu wykształcił bogate, w większości prokonsumenckie orzecznictwo w sprawach o nieważność umów kredytów indeksowanych i denominowanych. Drugą specyfiką miasta są spory pracownicze w sektorze IT (Nokia, Capgemini, IBM, Credit Suisse) oraz spory deweloperskie — Wrocław ma jedną z najwyższych dynamik zabudowy w kraju. Sprawy mieszkańców Wrocławia korzystających z e-kancelaria.app prowadzimy z uwzględnieniem specyfiki tutejszej linii orzeczniczej, w tym standardów dowodowych w sporach z bankami.",
    typicalCases: [
      "sprawy frankowe (CHF) — Wrocław jest jednym z trzech głównych ośrodków orzecznictwa w Polsce",
      "spory pracownicze w sektorze IT i SSC (Service Shared Centers)",
      "spory deweloperskie i z zakresu prawa budowlanego",
      "sprawy wspólnot mieszkaniowych w nowych osiedlach",
      "spory korporacyjne w branży tech (B2B, kontrakty IT)",
      "sprawy z zakresu RODO i prawa autorskiego w branży kreatywnej",
      "rozwód z orzekaniem o winie i bez orzekania o winie przy majątku obejmującym lokal we Wrocławiu",
      "nakazy wydawane wobec kredytobiorców i konsumentów z Dolnego Śląska",
      "alimenty na dziecko przy zatrudnieniu rodzica we wrocławskich centrach usług i firmach informatycznych",
      "obrona dłużnika w egzekucji komorniczej prowadzonej przez kancelarie komornicze we Wrocławiu",
      "stwierdzenie nabycia spadku i zachowek przy nieruchomościach położonych we Wrocławiu",
      "apelacje i zażalenia w procesie cywilnym kierowane do Sądu Apelacyjnego we Wrocławiu",
      "alimenty na dziecko, gdy rodzic zobowiązany wyjechał do pracy w Niemczech lub Czechach, a dziecko mieszka we Wrocławiu",
      "obniżenie alimentów po utracie pracy w sektorze usług wspólnych lub po urodzeniu kolejnego dziecka",
      "sprzeciw wobec windykacji rat kredytu konsumenckiego po sprzedaży wierzytelności przez bank do funduszu",
      "wniosek o umorzenie egzekucji komorniczej prowadzonej we Wrocławiu na podstawie przedawnionego bankowego tytułu egzekucyjnego",
      "rozwód mieszkańców Wrocławia z jednoczesnym wnioskiem o podział majątku, gdy jedynym składnikiem jest mieszkanie z kredytem",
      "sprzeciw od nakazu zapłaty wydanego wobec mieszkańca Dolnego Śląska z pozwu o zaległy czynsz i opłaty za media po wyprowadzce",
      "stwierdzenie nabycia spadku po osobie zmarłej we Wrocławiu, gdy testament jest własnoręczny i część rodziny podważa jego ważność",
      "apelacja od wyroku sądu rejonowego we Wrocławiu w sprawie konsumenckiej, w tym o nieważność umowy pożyczki",
    ],
    localCostsNarrative:
      "W sprawie frankowej (WPS = wysokość kredytu) opłata sądowa od konsumenta w sprawie o roszczenia z czynności bankowych przy wartości sporu ponad 20 000 zł wynosi 1 000 zł (art. 13a UKSC). Koszty zastępstwa procesowego przy WPS 300 000–500 000 zł — stawka minimalna 10 800 zł, w praktyce wrocławskiej sąd zasądza pełną stawkę po wygranej. Opinie biegłych z zakresu finansów (rachunkowe) — koszt 3 000–8 000 zł. Pomoc prawna online w e-kancelaria.app pozostaje w cenie od 149 zł netto niezależnie od wartości sporu.",
    faqs: [
      {
        question: "Czy Sąd Okręgowy we Wrocławiu jest właściwy dla wszystkich spraw frankowych z regionu?",
        answer:
          "Nie zawsze. Powództwo przeciwko bankowi wytacza się co do zasady według siedziby pozwanego (art. 27 i art. 30 KPC), a kodeks przewiduje także inne podstawy właściwości, np. oddział przedsiębiorcy (art. 33 KPC) czy miejsce wykonania umowy (art. 34 KPC). Sąd okręgowy jest właściwy rzeczowo, jeśli wartość przedmiotu sporu przekracza 100 000 zł (art. 17 pkt 4 KPC) — dla wielu spraw frankowych z Dolnego Śląska właściwy bywa więc SO we Wrocławiu, ale nie w każdym przypadku.",
      },
      {
        question: "Ile trwa sprawa frankowa we Wrocławiu?",
        answer:
          "Średni czas rozpoznania sprawy frankowej w SO we Wrocławiu wynosi obecnie 18–30 miesięcy w pierwszej instancji. W II instancji (Sąd Apelacyjny we Wrocławiu) kolejne 10–18 miesięcy. Wstrzymanie spłaty kredytu (zabezpieczenie powództwa) jest często udzielane na początkowym etapie procesu.",
      },
      {
        question: "Jak właściwie sformułować roszczenie w sprawie CHF?",
        answer:
          "Standardem orzeczniczym SA we Wrocławiu jest powództwo o ustalenie nieważności umowy + o zapłatę (zwrot świadczeń uiszczonych w wykonaniu nieważnej umowy). W orzecznictwie TSUE przyjmuje się, że banki nie mają prawa do wynagrodzenia za korzystanie z kapitału, co potwierdza linia orzecznicza wrocławska.",
      },
      {
        question: "Który sąd orzeka rozwód we Wrocławiu?",
        answer:
          "Wyłącznie Sąd Okręgowy we Wrocławiu przy ul. Sądowej 1, wydział cywilny-rodzinny. Sądy rejonowe nie orzekają rozwodów w ogóle — trafia do nich dopiero późniejszy podział majątku albo sprawy o władzę rodzicielską. Właściwość ustala się według ostatniego wspólnego miejsca zamieszkania małżonków, jeżeli jedno z nich nadal we Wrocławiu mieszka; w przeciwnym razie decyduje miejsce zamieszkania strony pozwanej.",
      },
      {
        question: "Mam nakaz z sądu we Wrocławiu — od czego zacząć?",
        answer:
          "Od sprawdzenia sygnatury i daty doręczenia. Sygnatura z oznaczeniem Nc-e oznacza elektroniczne postępowanie upominawcze prowadzone przez Sąd Rejonowy Lublin-Zachód w Lublinie, choćby dłużnik mieszkał we Wrocławiu — pismo idzie wtedy do Lublina. Sygnatura Nc bez litery e oznacza sąd wrocławski i tam trafia odpowiedź. Dwa tygodnie liczą się od doręczenia; po ich upływie orzeczenie staje się prawomocne i trafia do komornika.",
      },
      {
        question: "Gdzie we Wrocławiu składa się sprawę o alimenty na dziecko?",
        answer:
          "W wydziale rodzinnym sądu rejonowego właściwego dla miejsca zamieszkania dziecka — dla centrum miasta jest to Sąd Rejonowy dla Wrocławia-Śródmieścia, dla pozostałych części miasta odpowiednio Wrocław-Fabryczna, Wrocław-Krzyki albo Wrocław-Psie Pole. Sprawa jest wolna od opłaty sądowej po stronie dochodzącej świadczenia. Wysokość ustala się z dwóch wielkości naraz: usprawiedliwionych potrzeb dziecka oraz zarobkowych i majątkowych możliwości rodzica.",
      },
      {
        question: "Komornik we Wrocławiu zajął rachunek — co można z tym zrobić?",
        answer:
          "Skargę na czynność komornika wnosi się do tego komornika w ciągu tygodnia od czynności, a rozpoznaje ją sąd rejonowy, przy którym kancelaria działa. Kwota wolna od zajęcia rachunku odpowiada 75 procent minimalnego wynagrodzenia i odnawia się w każdym miesiącu. Jeżeli podstawą jest orzeczenie, o którym dłużnik nigdy się nie dowiedział, właściwsze bywa powództwo przeciwegzekucyjne niż sama skarga.",
      },
      {
        question: "Do którego sądu we Wrocławiu kieruje się wniosek o stwierdzenie nabycia spadku?",
        answer:
          "Do wydziału cywilnego sądu rejonowego ostatniego miejsca zwykłego pobytu zmarłego. Dla mieszkańców centrum Wrocławia jest to Sąd Rejonowy dla Wrocławia-Śródmieścia, dla pozostałych dzielnic Wrocław-Fabryczna, Wrocław-Krzyki albo Wrocław-Psie Pole. Sam wniosek nie kończy podziału majątku — na rozdzielenie udziałów potrzebne jest odrębne postępowanie o dział spadku, a pominięty najbliższy dochodzi zachowku osobnym powództwem.",
      },
      {
        question: "Gdzie we Wrocławiu wnosi się apelację od wyroku?",
        answer:
          "Do sądu, który wydał zaskarżone orzeczenie (art. 369 § 1 KPC); termin zachowuje także wniesienie apelacji wprost do sądu wyższej instancji (art. 369 § 3 KPC). Od wyroków wrocławskich sądów rejonowych apelację rozpoznaje Sąd Okręgowy we Wrocławiu, a od wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny we Wrocławiu. Warunkiem jest wcześniejszy wniosek o uzasadnienie wyroku, składany w ciągu tygodnia od ogłoszenia i podlegający opłacie zaliczanej później na poczet apelacji.",
      },
      {
        question: "Rodzic dziecka pracuje za granicą — czy pozew o alimenty składam we Wrocławiu?",
        answer:
          "Tak. Pozew o alimenty można wnieść przed sąd miejsca zamieszkania uprawnionego dziecka (art. 32 KPC), czyli do wydziału rodzinnego sądu rejonowego we Wrocławiu, nawet gdy pozwany mieszka w innym państwie Unii. O wykonaniu wyroku w innym państwie Unii decydują przepisy rozporządzenia Rady (WE) nr 4/2009 w sprawie jurysdykcji, prawa właściwego, uznawania i wykonywania orzeczeń oraz współpracy w zobowiązaniach alimentacyjnych; w uzyskaniu alimentów za granicą pomagają organy centralne państw członkowskich. Jeżeli dochód zobowiązanego jest trudny do ustalenia, sąd ocenia jego możliwości zarobkowe według stawek w kraju pracy.",
      },
      {
        question: "Komornik we Wrocławiu prowadzi egzekucję ze starego bankowego tytułu — co można zrobić?",
        answer:
          "Jeśli tytuł wykonawczy pochodzi sprzed lat, a roszczenie się przedawniło, można wnieść powództwo o pozbawienie tytułu wykonalności (art. 840 § 1 pkt 2 KPC) do sądu, w którego okręgu prowadzona jest egzekucja. Na czynności samego komornika przysługuje skarga do sądu rejonowego, przy którym działa, w terminie tygodnia (art. 767 KPC). Przepisy o bankowym tytule egzekucyjnym (art. 96–97 Prawa bankowego) zostały uchylone, dlatego przy egzekucji ze starego bankowego tytułu warto sprawdzić, czy opatrzono go klauzulą wykonalności i czy mógł być podstawą egzekucji.",
      },
      {
        question: "Czy sąd we Wrocławiu podzieli majątek w tej samej sprawie co rozwód?",
        answer:
          "Sąd Okręgowy we Wrocławiu może na wniosek dokonać podziału majątku wspólnego w wyroku rozwodowym, ale tylko jeśli nie spowoduje to nadmiernej zwłoki (art. 58 § 3 KRO) — w praktyce wtedy, gdy małżonkowie przedstawią zgodny projekt. Przy sporze o wartość mieszkania albo o kredyt podział trafia do osobnej sprawy przed sądem rejonowym (opłata 1000 zł, przy zgodnym projekcie 300 zł — art. 38 UKSC). Kredyt hipoteczny nie podlega podziałowi — wobec banku oboje odpowiadają dalej solidarnie, a sąd może uwzględnić obciążenie przy wycenie.",
      },
      {
        question: "Sprzeciw od nakazu zapłaty we Wrocławiu — co musi zawierać, żeby sąd go nie odrzucił?",
        answer:
          "Oznaczenie sądu i sygnatury, wskazanie, czy nakaz zaskarża się w całości czy w części, zarzuty i dowody oraz podpis. W postępowaniu upominawczym sprzeciw nie podlega opłacie, ale wymaga przedstawienia zarzutów pod rygorem ich utraty (art. 480³ § 2 KPC), a braki formalne (np. brak podpisu) sąd każe uzupełnić w terminie tygodniowym pod rygorem zwrotu lub odrzucenia pisma (art. 130 § 1 i art. 480³ § 3 KPC). Termin: dwa tygodnie od doręczenia (art. 480² § 2 KPC). Po skutecznym sprzeciwie nakaz traci moc, a sąd rejonowy we Wrocławiu rozpoznaje sprawę na rozprawie.",
      },
      {
        question: "Rodzina kwestionuje testament własnoręczny — jak przebiega sprawa spadkowa we Wrocławiu?",
        answer:
          "Testament własnoręczny jest ważny, jeśli spadkodawca napisał go w całości pismem ręcznym, podpisał i opatrzył datą (art. 949 KC). W postępowaniu o stwierdzenie nabycia spadku przed sądem rejonowym we Wrocławiu sąd otwiera i ogłasza testament, a przy zarzucie nieważności — np. podrobienia lub braku świadomości — dopuszcza opinię biegłego grafologa lub psychiatry. Nieważność testamentu można podnieść w ciągu trzech lat od dowiedzenia się o przyczynie, nie później niż dziesięć lat od otwarcia spadku (art. 945 KC).",
      },
      {
        question: "Gdzie we Wrocławiu składa się apelację i ile mam czasu?",
        answer:
          "Apelację składa się w sądzie, który wydał wyrok — on przekazuje ją wyżej: od wyroku sądu rejonowego do Sądu Okręgowego we Wrocławiu, od wyroku sądu okręgowego do Sądu Apelacyjnego we Wrocławiu. Najpierw w tydzień od ogłoszenia wyroku wniosek o uzasadnienie (100 zł), potem dwa tygodnie na apelację od jego doręczenia (art. 369 § 1 KPC). Apelacja musi zawierać zarzuty i wniosek o zmianę albo uchylenie wyroku; nowych dowodów sąd drugiej instancji może nie dopuścić, jeśli dało się je powołać wcześniej.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy we Wrocławiu", address: "ul. Sądowa 1, 50-046 Wrocław" },
    ],
    crossLinks: [
      { url: "/spadki/wroclaw", label: "Sprawy spadkowe we Wrocławiu" },
      { url: "/rozwod/wroclaw", label: "Rozwód we Wrocławiu" },
      { url: "/nakaz-zaplaty/wroclaw", label: "Sprzeciw od nakazu zapłaty we Wrocławiu" },
      { url: "/miasta/poznan", label: "Pomoc prawna w Poznaniu" },
    ],
    schemaServiceTypes: [
      "sprawy frankowe (CHF)",
      "spory pracownicze w sektorze IT",
      "spory deweloperskie",
      "sprawy wspólnot mieszkaniowych",
      "sprawy z zakresu RODO i prawa autorskiego",
    ],
    relatedCities: ["poznan", "krakow"],
  },

  lodz: {
    slug: "lodz",
    name: "Łódź",
    voivodeship: "łódzkie",
    population: 660_000,
    metaTitle: "Pomoc prawna online Łódź",
    metaDescription:
      "Pomoc prawna online w Łodzi. Krajowe centrum windykacji (KRUK, EOS, ULTIMO) i upadłości konsumenckiej. Sprzeciw od nakazu zapłaty 14 dni. Od 149 zł netto.",
    h1: "Pomoc prawna online w Łodzi — windykacja, upadłość, sprzeciw od nakazu zapłaty",
    introNarrative:
      "Łódź jest krajowym epicentrum spraw windykacyjnych i upadłości konsumenckiej — z uwagi na koncentrację central wierzycieli masowych (PKO BP, KRUK, ULTIMO, EOS, Vivus, Provident) oraz wysoki udział kredytów konsumenckich wśród mieszkańców regionu. Sąd Okręgowy w Łodzi należy do najbardziej obciążonych sądów w Polsce pod względem liczby spraw o zapłatę z weksli, EPU oraz spraw upadłościowych. Wykształciło się tu charakterystyczne orzecznictwo w zakresie skutecznego sprzeciwu od nakazu zapłaty z weksla in blanco oraz oceny abuzywności klauzul w umowach pożyczkowych. Sprawy mieszkańców Łodzi w e-kancelaria.app prowadzimy w oparciu o aktualną linię SO Łódź i orzecznictwo SA w Łodzi w sporach konsumenckich.",
    typicalCases: [
      "sprzeciwy od nakazów zapłaty w postępowaniu nakazowym z weksla (KRUK, EOS, ULTIMO)",
      "upadłość konsumencka — Łódź wśród liderów liczby ogłoszonych upadłości w kraju",
      "spory o nieważność umów pożyczek pozabankowych (Vivus, Provident, Wonga)",
      "restrukturyzacja zobowiązań (postępowania o zatwierdzenie układu)",
      "sprawy z zakresu ochrony konsumenta — abuzywność klauzul w wzorcach umownych",
      "spory pracownicze w sektorze przemysłowym i logistycznym (Centrum Łódź)",
      "alimenty na dziecko oraz ich podwyższenie po zmianie sytuacji rodziców mieszkających w Łodzi",
      "stwierdzenie nabycia spadku obejmującego kamienice i lokale w łódzkich zasobach poremontowych",
      "pozew o alimenty na dziecko przeciwko rodzicowi zatrudnionemu w łódzkiej logistyce lub produkcji na umowach tymczasowych",
      "egzekucja zaległych alimentów przez komornika w Łodzi i zgłoszenie do Funduszu Alimentacyjnego",
      "rozwód bez orzekania o winie mieszkańców Łodzi z ustaleniem sposobu wykonywania władzy rodzicielskiej i kontaktów",
      "rozwód z orzekaniem o winie, gdy jedno z małżonków porzuciło rodzinę i wyjechało z Łodzi za pracą",
      "apelacje i zażalenia w procesie cywilnym kierowane do Sądu Apelacyjnego w Łodzi",
      "sprzeciw od nakazu zapłaty w postępowaniu upominawczym wydanego przez łódzki sąd rejonowy z pozwu nabywcy długu za pożyczkę pozabankową",
      "obrona przed egzekucją prowadzoną przez komornika w Łodzi na podstawie nakazu doręczonego na nieaktualny adres",
      "pozew o zaległe wynagrodzenie i ekwiwalent za urlop przeciwko agencji pracy tymczasowej lub magazynowi z okolic Łodzi",
      "stwierdzenie nabycia spadku po właścicielu udziału w łódzkiej kamienicy, gdy współwłaściciele są nieznani lub zmarli przed laty",
      "apelacja od wyroku sądu rejonowego w Łodzi w sprawie o zapłatę z weksla lub z umowy pożyczki",
    ],
    localCostsNarrative:
      "Od sprzeciwu od nakazu zapłaty w postępowaniu upominawczym nie pobiera się opłaty (opłacie podlegają tylko pisma wskazane w ustawie — art. 3 UKSC); od zarzutów od nakazu wydanego w postępowaniu nakazowym pobiera się 3/4 opłaty od pozwu, a od konsumenta nie więcej niż 750 zł (art. 19 ust. 4 UKSC). Wniosek o ogłoszenie upadłości osoby fizycznej nieprowadzącej działalności gospodarczej podlega opłacie podstawowej w wysokości 30 zł (art. 76a pkt 1 i art. 14 ust. 3 UKSC); gdy majątek dłużnika nie wystarcza na koszty postępowania, pokrywa je tymczasowo Skarb Państwa (art. 491⁷ ust. 1 Prawa upadłościowego). Stawka minimalna pełnomocnika w sprawach z zakresu postępowania upadłościowego — 3 600 zł (§ 8 ust. 1 pkt 5 rozporządzenia w sprawie opłat za czynności radców prawnych). Pomoc prawna online w e-kancelaria.app: analiza od 149 zł netto, gotowy sprzeciw od 399 zł netto.",
    faqs: [
      {
        question: "Mam nakaz zapłaty z KRUK/EOS/ULTIMO — co robić?",
        answer:
          "Termin na wniesienie sprzeciwu od nakazu zapłaty wynosi 2 tygodnie od doręczenia w postępowaniu upominawczym (art. 480² § 2 pkt 1 KPC); zarzuty od nakazu wydanego w postępowaniu nakazowym wnosi się w ciągu miesiąca (art. 480² § 2 pkt 3 KPC). To termin ustawowy: uchybiony bez winy pozwanego można przywrócić na wniosek złożony w ciągu tygodnia od ustania przeszkody (art. 168 i 169 KPC). W sprzeciwie należy podnieść wszystkie zarzuty (przedawnienie, nieistnienie wierzytelności, nieskuteczność cesji, brak legitymacji procesowej cesjonariusza). W Łodzi linia orzecznicza jest korzystna dla dłużników, gdy wierzytelność pochodzi z umowy pożyczki pozabankowej zawartej przed 2020 r. — wiele klauzul uznaje się za abuzywne.",
      },
      {
        question: "Czy mogę ogłosić upadłość konsumencką w Łodzi?",
        answer:
          "Wniosek o ogłoszenie upadłości konsumenckiej składa się w sądzie rejonowym — sądzie gospodarczym (art. 18 Prawa upadłościowego), właściwym dla miejsca zwykłego pobytu dłużnika będącego osobą fizyczną nieprowadzącą działalności (art. 19 ust. 1 i 1c Prawa upadłościowego) — dla mieszkańców Łodzi jest to Sąd Rejonowy dla Łodzi-Śródmieścia, XIV Wydział Gospodarczy ds. upadłościowych i restrukturyzacyjnych. Warunkiem ogłoszenia upadłości jest niewypłacalność dłużnika (art. 10 Prawa upadłościowego).",
      },
      {
        question: "Ile kosztuje sprawa o nieważność pożyczki pozabankowej w Łodzi?",
        answer:
          "Przy WPS powyżej 5 000 zł do 15 000 zł opłata sądowa od pozwu wynosi od 400 do 750 zł (art. 13 ust. 1 pkt 4–6 UKSC). Stawka minimalna pełnomocnika 1 800–3 600 zł. W razie wygranej koszty pokrywa pożyczkodawca. Sąd w Łodzi w sprawach o nieważność umów pożyczek z lat 2017–2020 często orzeka na korzyść konsumenta z uwagi na klauzule abuzywne dotyczące opłat dodatkowych przekraczających koszt prowizji.",
      },
      {
        question: "Gdzie w Łodzi składa się sprawę o alimenty na dziecko?",
        answer:
          "W wydziale rodzinnym i nieletnich sądu rejonowego właściwego dla miejsca zamieszkania dziecka — dla centrum jest to Sąd Rejonowy dla Łodzi-Śródmieścia przy ul. Kopcińskiego 56, dla dzielnic zachodnich Łódź-Widzew albo Łódź-Śródmieście według rejonizacji, a dla powiatu odrębne sądy podłódzkie. Dochodzący świadczenia nie wnosi opłaty sądowej, a wyrokowi zasądzającemu alimenty sąd z urzędu nadaje rygor natychmiastowej wykonalności (art. 333 § 1 pkt 1 KPC).",
      },
      {
        question: "Gdzie w Łodzi złożyć wniosek o stwierdzenie nabycia spadku?",
        answer:
          "W wydziale cywilnym sądu rejonowego ostatniego miejsca zwykłego pobytu zmarłego — dla centrum Sąd Rejonowy dla Łodzi-Śródmieścia. Przy łódzkich kamienicach o nieuregulowanym stanie prawnym częstym powikłaniem jest brak wcześniejszych orzeczeń po dziadkach i pradziadkach: sąd musi wtedy ustalić kolejno kilka spadków, zanim rozstrzygnie o obecnym. Rozdzielenie udziałów wymaga odrębnego postępowania o dział spadku.",
      },
      {
        question: "Zobowiązany nie płaci alimentów w Łodzi — jak je wyegzekwować?",
        answer:
          "Wyrokowi zasądzającemu alimenty sąd z urzędu nadaje rygor natychmiastowej wykonalności (art. 333 § 1 pkt 1 KPC), więc wniosek do komornika można złożyć od razu po jego wydaniu. Komornik zajmuje wynagrodzenie do 3/5 jego wysokości (art. 87 § 3 Kodeksu pracy) i rachunki bankowe. Gdy egzekucja jest bezskuteczna przez co najmniej dwa miesiące, rodzic może wystąpić do ośrodka pomocy społecznej o świadczenie z Funduszu Alimentacyjnego — przy spełnieniu kryterium dochodowego. Uchylanie się od alimentów, gdy zaległości stanowią równowartość co najmniej trzech świadczeń okresowych, jest też przestępstwem (art. 209 § 1 Kodeksu karnego).",
      },
      {
        question: "Który sąd orzeka rozwód w Łodzi i ile to kosztuje?",
        answer:
          "Sprawy o rozwód rozpoznaje Sąd Okręgowy w Łodzi — właściwy, jeśli małżonkowie mieli tu ostatnie wspólne miejsce zamieszkania i choć jedno z nich nadal tu mieszka (art. 41 KPC). Opłata od pozwu wynosi 600 zł; przy rozwodzie orzeczonym na zgodny wniosek stron bez orzekania o winie sąd zwraca połowę opłaty po uprawomocnieniu wyroku (art. 79 ust. 1 pkt 3 lit. b UKSC). Rozwód zgodny, bez sporu o dzieci i majątek, kończy się zwykle na pierwszej lub drugiej rozprawie; spór o winę albo o władzę rodzicielską wydłuża postępowanie o opinie biegłych.",
      },
      {
        question: "Kto rozpoznaje apelację w procesie cywilnym w Łodzi?",
        answer:
          "Dla wyroków łódzkich sądów rejonowych — Sąd Okręgowy w Łodzi przy placu Dąbrowskiego 5. Dla wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Łodzi przy tym samym placu, w odrębnym budynku. Apelację wnosi się do sądu, który orzekał (art. 369 § 1 KPC), a warunkiem jest wcześniejszy wniosek o doręczenie wyroku z uzasadnieniem, składany w ciągu tygodnia od ogłoszenia (art. 328 § 1 KPC).",
      },
      {
        question: "Nakaz zapłaty z Łodzi za chwilówkę sprzed lat — czy warto wnosić sprzeciw?",
        answer:
          "Tak, bo bez sprzeciwu nakaz uprawomocni się i trafi do komornika. W dwa tygodnie od doręczenia (art. 480² § 2 KPC) można podnieść przedawnienie (trzy lata do końca roku, art. 118 KC — sąd bada je z urzędu wobec konsumenta), zakwestionować pozaodsetkowe koszty ponad limit z ustawy o kredycie konsumenckim oraz zażądać dowodu nabycia wierzytelności. Sprzeciw w postępowaniu upominawczym jest wolny od opłaty. Po nim sprawa toczy się na zwykłych zasadach przed sądem rejonowym w Łodzi.",
      },
      {
        question: "Komornik z Łodzi zajął konto, a ja nic nie wiem o żadnej sprawie — co teraz?",
        answer:
          "Najpierw trzeba ustalić sygnaturę sprawy i sąd, który wydał tytuł — komornik ma obowiązek je podać. Jeśli nakaz doręczono na adres, pod którym dłużnik nie mieszkał, można wnieść o przywrócenie terminu do sprzeciwu (art. 169 KPC) i o wstrzymanie egzekucji. Osobno przysługuje skarga na czynności komornika do sądu rejonowego w Łodzi, przy którym działa, w terminie tygodnia (art. 767 KPC). Z rachunku bankowego wolna od zajęcia jest co miesiąc kwota 75 proc. minimalnego wynagrodzenia (art. 54 Prawa bankowego).",
      },
      {
        question: "Agencja pracy nie wypłaciła wynagrodzenia za pracę w łódzkim magazynie — kogo pozwać?",
        answer:
          "Pracownika tymczasowego zatrudnia agencja pracy tymczasowej i to ona jest pracodawcą, więc pozew o wynagrodzenie kieruje się przeciwko agencji; pracodawca użytkownik odpowiada za bezpieczeństwo i czas pracy. Pozew składa się do wydziału pracy sądu rejonowego — do wyboru: siedziby agencji albo miejsca wykonywania pracy (art. 461 KPC), czyli w Łodzi. Roszczenia o wynagrodzenie przedawniają się po trzech latach (art. 291 Kodeksu pracy). Pracownik nie płaci opłaty od pozwu (art. 96 ust. 1 pkt 4 UKSC), a wyrokowi zasądzającemu należność pracownika sąd z urzędu nadaje rygor natychmiastowej wykonalności w części nieprzekraczającej jednomiesięcznego wynagrodzenia (art. 477² § 1 KPC).",
      },
      {
        question: "Odziedziczyłem udział w kamienicy w Łodzi — jak przeprowadzić sprawę spadkową?",
        answer:
          "Od stwierdzenia nabycia spadku przed sądem rejonowym w Łodzi (ostatnie miejsce zwykłego pobytu zmarłego, art. 628 KPC; opłata 100 zł) albo aktu poświadczenia dziedziczenia u notariusza. Następnie wpis do księgi wieczystej. Jeśli po drodze byli spadkobiercy, którzy sami nie przeprowadzili spraw spadkowych, każdą trzeba przeprowadzić — sąd może rozpoznać je łącznie. Przy współwłaścicielach nieznanych z miejsca pobytu sąd ustanawia kuratora. Podatek od spadku w najbliższej rodzinie jest zwolniony, jeśli nabycie zgłosi się do urzędu skarbowego w sześć miesięcy od uprawomocnienia postanowienia.",
      },
      {
        question: "Sąd w Łodzi oddalił mój sprzeciw i zasądził dług — czy apelacja ma sens?",
        answer:
          "Apelacja ma sens, gdy sąd błędnie ocenił dowody lub zastosował prawo — na przykład nie zbadał przedawnienia albo kosztów pożyczki ponad limit. Wniosek o uzasadnienie składa się w tydzień od ogłoszenia (100 zł), apelację w dwa tygodnie od doręczenia uzasadnienia (art. 369 KPC), do Sądu Okręgowego w Łodzi, wnosząc ją w sądzie rejonowym, który wydał wyrok. Opłata od apelacji równa jest opłacie od pozwu; można wnieść o zwolnienie od kosztów. Wniesienie apelacji wstrzymuje uprawomocnienie wyroku, więc komornik nie może jeszcze działać.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Łodzi", address: "pl. Dąbrowskiego 5, 90-921 Łódź" },
    ],
    crossLinks: [
      { url: "/nakaz-zaplaty/lodz", label: "Sprzeciw od nakazu zapłaty w Łodzi" },
      { url: "/windykacja/lodz", label: "Windykacja w Łodzi — jak się bronić" },
      { url: "/spadki/lodz", label: "Sprawy spadkowe w Łodzi" },
      { url: "/miasta/lublin", label: "Pomoc prawna w Lublinie (EPU)" },
    ],
    schemaServiceTypes: [
      "sprzeciwy od nakazów zapłaty",
      "upadłość konsumencka",
      "spory o nieważność umów pożyczek pozabankowych",
      "restrukturyzacja zobowiązań",
      "sprawy z zakresu ochrony konsumenta",
    ],
    relatedCities: ["lublin", "warszawa"],
  },

  poznan: {
    slug: "poznan",
    name: "Poznań",
    voivodeship: "wielkopolskie",
    population: 530_000,
    metaTitle: "Pomoc prawna online Poznań",
    metaDescription:
      "Pomoc prawna online w Poznaniu. Spory B2B o zapłatę z faktur, weksle handlowe, CMR. Sąd Okręgowy w Poznaniu. Postępowanie nakazowe i EPU. Od 149 zł netto.",
    h1: "Pomoc prawna online w Poznaniu — sprawy B2B, transport, postępowanie nakazowe",
    introNarrative:
      "Poznań tradycyjnie pełni rolę zaplecza handlowego i logistycznego Polski Zachodniej — co przekłada się na bardzo wysoki udział spraw gospodarczych B2B w obciążeniu Sądu Okręgowego w Poznaniu (X Wydział Gospodarczy). Charakterystyczne jest orzecznictwo w sprawach o zapłatę z faktur, kontraktów handlowych, spraw wekslowych B2B oraz spraw transportowych (CMR). Region wielkopolski jest również znaczącym ośrodkiem e-commerce (Allegro, InPost, Modivo). e-kancelaria świadczy pomoc prawną online dla przedsiębiorców z Wielkopolski, generując pisma z uwzględnieniem standardów postępowania nakazowego i upominawczego stosowanych w SO Poznań.",
    typicalCases: [
      "spory B2B o zapłatę z faktur w trybie nakazowym",
      "sprawy wekslowe między przedsiębiorcami (weksel in blanco)",
      "spory transportowe (CMR, ubezpieczenia OCP)",
      "spory e-commerce (reklamacje, zwroty, kary umowne dystrybutorów)",
      "sprawy frankowe (CHF) — duża aktywność tutejszego SA",
      "spory z zakresu prawa pracy w branży logistycznej i magazynowej",
      "rozwody mieszkańców Poznania, w tym przy majątku obejmującym udziały w spółce rodzinnej",
      "alimenty na dziecko przy dochodach rodzica prowadzącego firmę w Poznaniu",
      "stwierdzenie nabycia spadku i zachowek przy majątku obejmującym udziały w poznańskich spółkach rodzinnych",
      "alimenty na dziecko od rodzica prowadzącego w Poznaniu jednoosobową działalność gospodarczą z niskim dochodem wykazywanym w PIT",
      "alimenty na rzecz małżonka po rozwodzie, gdy rozwód orzeczono z wyłącznej winy drugiej strony",
      "stwierdzenie nabycia spadku po rodzicu z Poznania, gdy część spadkobierców mieszka za granicą",
      "dział spadku obejmującego mieszkanie w Poznaniu i oszczędności, przy sporze o rozliczenie nakładów jednego ze spadkobierców",
      "rozwód przedsiębiorców z Poznania z rozliczeniem nakładów z majątku wspólnego na firmę jednego z małżonków",
      "sprzeciw od nakazu zapłaty wydanego przeciwko konsumentowi z Poznania z pozwu sklepu internetowego lub firmy kurierskiej",
      "windykacja należności z faktur między poznańskimi firmami, w tym z rekompensatą za koszty odzyskiwania i odsetkami ustawowymi za opóźnienie w transakcjach handlowych",
      "odwołanie od wypowiedzenia lub pozew o nadgodziny pracownika centrum logistycznego pod Poznaniem zatrudnionego w równoważnym czasie pracy",
      "apelacja od wyroku sądu rejonowego w Poznaniu w sprawie gospodarczej o zapłatę z umowy przewozu lub sprzedaży",
    ],
    localCostsNarrative:
      "Postępowanie nakazowe — opłata 1,25% WPS, nie mniej niż 30 zł (z weksla, czeku lub udokumentowanej wierzytelności). Przy WPS 100 000 zł — opłata 1 250 zł. Pozwany ma miesiąc na wniesienie zarzutów (art. 480² § 2 pkt 3 KPC). Koszt elektronicznego postępowania upominawczego (EPU w Lublinie) — 1,25% WPS, min. 30 zł. Po skutecznym sprzeciwie w EPU e-Sąd umarza postępowanie, a powód może w ciągu trzech miesięcy wnieść pozew w zwykłym trybie (art. 505³⁶ i art. 505³⁷ § 2 KPC) — opłatę uiszczoną w EPU zalicza się na poczet opłaty od nowego pozwu (art. 19 ust. 2 pkt 2 UKSC). Pomoc prawna online w e-kancelaria.app: analiza od 149 zł netto.",
    faqs: [
      {
        question: "Jak wyegzekwować zapłatę za fakturę B2B w Poznaniu?",
        answer:
          "Optymalna ścieżka: 1) wezwanie do zapłaty z wyznaczonym terminem (odsetki za opóźnienie w transakcjach handlowych i rekompensata za koszty odzyskiwania należności przysługują bez wezwania — art. 7 ust. 1 i art. 10 ust. 1 ustawy z 8 marca 2013 r.); 2) pozew w postępowaniu nakazowym, jeśli wierzytelność jest udokumentowana rachunkiem zaakceptowanym przez dłużnika, jego pisemnym uznaniem długu albo — w transakcji handlowej — umową z dowodem spełnienia świadczenia i doręczenia faktury (art. 485 § 1 i § 2¹ KPC); 3) jeśli brak takich dowodów — pozew w postępowaniu zwykłym albo EPU; 4) po prawomocnym nakazie — wniosek o klauzulę wykonalności i wniosek do komornika.",
      },
      {
        question: "Który sąd jest właściwy dla spraw transportowych CMR?",
        answer:
          "W sprawach z umowy międzynarodowego przewozu drogowego (CMR) o właściwości sądów decydują przede wszystkim postanowienia Konwencji CMR, a w zakresie nią nieuregulowanym — przepisy KPC; przed wniesieniem pozwu warto sprawdzić, jakie sądy Konwencja wskazuje jako właściwe. SO w Poznaniu często rozpoznaje sprawy CMR z uwagi na koncentrację firm transportowych w Wielkopolsce.",
      },
      {
        question: "Co zrobić, gdy dłużnik wniósł sprzeciw w EPU?",
        answer:
          "Po skutecznym sprzeciwie e-Sąd umarza postępowanie (art. 505³⁶ KPC). Powód może w ciągu trzech miesięcy od wydania postanowienia o umorzeniu wnieść pozew o to samo roszczenie w zwykłym trybie — skutki wytoczenia powództwa następują wtedy z dniem wniesienia pozwu w EPU (art. 505³⁷ § 2 KPC), a opłatę uiszczoną w EPU zalicza się na poczet opłaty od nowego pozwu (art. 19 ust. 2 pkt 2 UKSC). Sąd właściwy ustala się według zasad ogólnych.",
      },
      {
        question: "Który sąd orzeka rozwód w Poznaniu?",
        answer:
          "Sąd Okręgowy w Poznaniu przy ul. Stanisława Hejmowskiego 2, wydział cywilny-rodzinny. Wyrok rozwodowy co do zasady nie dzieli majątku (podział w wyroku rozwodowym jest możliwy na wniosek jednego z małżonków, jeżeli nie spowoduje nadmiernej zwłoki — art. 58 § 3 KRO) — rozstrzyga o rozkładzie pożycia, o winie, o władzy rodzicielskiej i o świadczeniach na dzieci. Podział wspólności, także udziałów w spółce, idzie osobnym postępowaniem w sądzie rejonowym albo umową u notariusza, jeżeli strony są zgodne co do wartości i sposobu wyjścia ze wspólności.",
      },
      {
        question: "Jak sąd w Poznaniu ustala alimenty, gdy rodzic prowadzi firmę?",
        answer:
          "Nie po samym dochodzie wykazanym w zeznaniu podatkowym, lecz po możliwościach zarobkowych i majątkowych — sąd bada obroty, stan majątku, standard życia i to, czy dochód nie jest zaniżany kosztami niesłużącymi firmie. Formą ryczałtową ani kartą podatkową nie da się więc zamknąć sprawy. Rozpoznaje ją wydział rodzinny sądu rejonowego właściwego dla miejsca zamieszkania dziecka, w centrum Poznania Sąd Rejonowy Poznań — Stare Miasto.",
      },
      {
        question: "Jak liczy się zachowek po przedsiębiorcy z Poznania?",
        answer:
          "Od wartości udziału, który przypadłby uprawnionemu przy dziedziczeniu ustawowym: połowa tego udziału, a dla małoletniego i trwale niezdolnego do pracy dwie trzecie. Do podstawy dolicza się darowizny uczynione przez spadkodawcę, w tym przekazane wcześniej udziały w spółce — właśnie to bywa w sprawach poznańskich firm rodzinnych osią sporu. Powództwo wnosi się według zasad ogólnych — przed sąd miejsca zamieszkania pozwanego (art. 27 KPC) — w ciągu pięciu lat od ogłoszenia testamentu, a wobec obdarowanego, od którego darowiznę trzeba doliczyć — od otwarcia spadku (art. 1007 KC).",
      },
      {
        question: "Rodzic prowadzi firmę i wykazuje niski dochód — jak sąd w Poznaniu policzy alimenty?",
        answer:
          "Sąd ocenia możliwości zarobkowe, nie tylko dochód z zeznania podatkowego (art. 135 § 1 KRO). Może uwzględnić obroty firmy, poziom życia, posiadany majątek i wydatki widoczne na rachunkach. Warto wnieść o zobowiązanie pozwanego do przedstawienia księgi przychodów lub wyciągów z konta firmowego. Pozew składa się do wydziału rodzinnego sądu rejonowego w Poznaniu właściwego dla miejsca zamieszkania dziecka; strona dochodząca alimentów nie płaci opłaty od pozwu.",
      },
      {
        question: "Ile czasu ma spadkobierca z Poznania na odrzucenie spadku z długami?",
        answer:
          "Oświadczenie o odrzuceniu spadku składa się w ciągu sześciu miesięcy od dnia, w którym spadkobierca dowiedział się o tytule swojego powołania (art. 1015 § 1 KC) — przed sądem rejonowym albo u notariusza. Brak oświadczenia oznacza przyjęcie spadku z dobrodziejstwem inwentarza, czyli odpowiedzialność za długi do wartości stanu czynnego spadku ustalonego w wykazie lub spisie inwentarza. W imieniu małoletniego dziecka odrzucenie co do zasady wymaga zezwolenia sądu opiekuńczego (art. 101 § 3 KRO), z wyjątkiem przypadku opisanego w art. 101 § 4 KRO. Wniosek o stwierdzenie nabycia spadku kieruje się do sądu ostatniego miejsca zwykłego pobytu zmarłego (art. 628 KPC); opłata wynosi 100 zł.",
      },
      {
        question: "Mąż prowadzi firmę w Poznaniu — czy po rozwodzie mam prawo do jej części?",
        answer:
          "Przedsiębiorstwo założone w trakcie małżeństwa ze środków wspólnych wchodzi do majątku wspólnego, nawet jeśli zarejestrowane jest na jedno z małżonków. Udziały w spółce nabyte za wspólne pieniądze też są wspólne, choć wspólnikiem pozostaje ten, kto je objął. Po rozwodzie orzeczonym przez Sąd Okręgowy w Poznaniu podział majątku przeprowadza sąd rejonowy — wycenę firmy robi biegły. Małżonek, który wnosił nakłady z majątku osobistego, może żądać ich zwrotu (art. 45 KRO).",
      },
      {
        question: "Mam nakaz zapłaty z Poznania za zamówienie, które zwróciłem — jak się bronić?",
        answer:
          "W sprzeciwie (dwa tygodnie od doręczenia, art. 480² § 2 KPC, bez opłaty w postępowaniu upominawczym) trzeba wykazać odstąpienie od umowy zawartej na odległość — konsument ma na nie 14 dni, a sprzedawca zwraca zapłatę w 14 dni od otrzymania oświadczenia (ustawa o prawach konsumenta). Dowodem jest potwierdzenie wysłania oświadczenia i nadania przesyłki zwrotnej. Sprawa po sprzeciwie toczy się przed sądem rejonowym w Poznaniu; sąd z urzędu bada też, czy roszczenie wobec konsumenta nie jest przedawnione.",
      },
      {
        question: "Kontrahent z Poznania nie płaci faktury — ile mogę doliczyć i kiedy dług się przedawni?",
        answer:
          "W transakcjach między przedsiębiorcami wierzycielowi przysługują odsetki ustawowe za opóźnienie w transakcjach handlowych oraz rekompensata za koszty odzyskiwania należności: 40, 70 lub 100 euro zależnie od kwoty faktury (ustawa o przeciwdziałaniu nadmiernym opóźnieniom). Roszczenia z działalności gospodarczej przedawniają się po trzech latach, licząc do końca roku (art. 118 KC); między przedsiębiorcami sąd nie bada przedawnienia z urzędu — trzeba podnieść zarzut. Pozew o zapłatę z faktury nadaje się do postępowania upominawczego, a przy rachunku zaakceptowanym przez dłużnika albo jego pisemnym uznaniu długu — nakazowego (art. 485 § 1 KPC).",
      },
      {
        question: "Pracodawca w Poznaniu nie płaci za nadgodziny, bo „mam równoważny czas pracy” — czy to zgodne z prawem?",
        answer:
          "Równoważny czas pracy pozwala wydłużyć dobę roboczą do 12 godzin, ale w okresie rozliczeniowym średnia musi mieścić się w 40 godzinach tygodniowo (art. 129 § 1 i art. 135 § 1 KP); praca ponad harmonogram i ponad normę to nadgodziny z dodatkiem 50 lub 100 proc. (art. 151¹ Kodeksu pracy). Pozew składa się do wydziału pracy sądu rejonowego w Poznaniu — siedziby pracodawcy lub miejsca pracy (art. 461 KPC); roszczenie przedawnia się po trzech latach. Pracodawca prowadzi ewidencję czasu pracy i na żądanie udostępnia ją pracownikowi (art. 149 § 1 KP).",
      },
      {
        question: "Przegrałem sprawę gospodarczą w Poznaniu — jakie są wymogi apelacji?",
        answer:
          "W postępowaniu gospodarczym obowiązują surowsze reguły dowodowe: dowody trzeba było powołać w pozwie lub odpowiedzi na pozew, więc apelacja opiera się głównie na błędach w ocenie dowodów i w prawie. Wniosek o uzasadnienie składa się w tydzień od ogłoszenia (100 zł), apelację w dwa tygodnie od doręczenia (art. 369 KPC) do Sądu Okręgowego w Poznaniu, wnosząc ją w sądzie rejonowym, który wydał wyrok. Opłata od apelacji równa jest opłacie od pozwu (5 proc. wartości sporu powyżej 20 000 zł). Warto od razu wnieść o wstrzymanie rygoru natychmiastowej wykonalności, jeśli został nadany.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Poznaniu", address: "ul. Hejmowskiego 2, 61-736 Poznań" },
    ],
    crossLinks: [
      { url: "/nakaz-zaplaty/poznan", label: "Sprzeciw od nakazu zapłaty w Poznaniu" },
      { url: "/windykacja/poznan", label: "Windykacja w Poznaniu" },
      { url: "/rozwod/poznan", label: "Rozwód w Poznaniu" },
      { url: "/miasta/wroclaw", label: "Pomoc prawna we Wrocławiu" },
    ],
    schemaServiceTypes: [
      "spory B2B o zapłatę",
      "sprawy wekslowe między przedsiębiorcami",
      "spory transportowe",
      "spory e-commerce",
      "sprawy frankowe (CHF)",
    ],
    relatedCities: ["wroclaw", "bydgoszcz"],
  },

  gdansk: {
    slug: "gdansk",
    name: "Gdańsk",
    voivodeship: "pomorskie",
    population: 480_000,
    metroArea: "Trójmiasto: 750 tys.",
    metaTitle: "Pomoc prawna online Gdańsk",
    metaDescription:
      "Pomoc prawna online w Gdańsku. Prawo morskie i Izba Morska. Spory transportowe, demurrage, sprawy załogowe. Gotowe pisma od 149 zł netto.",
    h1: "Pomoc prawna online w Gdańsku — prawo morskie, port, transport",
    introNarrative:
      "Gdańsk jest ważnym ośrodkiem prawa morskiego — przy Sądzie Okręgowym w Gdańsku działają izby morskie (Izba Morska w Gdańsku i Odwoławcza Izba Morska, z siedzibą w Gdyni), które orzekają w sprawach z wypadków morskich (art. 1 i art. 3 ustawy o izbach morskich); sprawy cywilne związane z żeglugą morską, kolizjami statków, awariami, salvage czy sporami załogowymi rozpoznają sądy powszechne. Drugą specyfiką jest koncentracja największych terminali kontenerowych Bałtyku (BCT, DCT Gdańsk) — co generuje sprawy z zakresu prawa transportowego morskiego, ubezpieczeń ładunków, demurrage. Trójmiasto jest również ośrodkiem turystyki morskiej i jachtingu. Pomoc prawna online w e-kancelaria.app dla mieszkańców Trójmiasta uwzględnia specyfikę lokalnych regulacji morskich i pomocniczych instytucji portowych.",
    typicalCases: [
      "sprawy morskie (kolizje, salvage, spory załogowe; wypadki morskie rozpoznaje Izba Morska)",
      "spory transportowe morskie (umowa przewozu morskiego, konosamenty)",
      "ubezpieczenia ładunków i statków (Reguły York-Antwerpia)",
      "sprawy demurrage i detention (przestoje kontenerów w portach)",
      "spory turystyczne i jachtingowe (najem jachtów, awarie)",
      "sprawy z zakresu prawa pracy w branży portowej i stoczniowej",
      "rozwody w rodzinach marynarzy i osób pracujących w systemie kontraktowym poza Gdańskiem",
      "nakazy uzyskiwane przez firmy transportowe i spedycyjne wobec kontrahentów z Pomorza",
      "alimenty na dziecko przy dochodach rodzica z kontraktów morskich i zatrudnienia u armatorów zagranicznych",
      "stwierdzenie nabycia spadku obejmującego nieruchomości i udziały w spółkach z siedzibą w Gdańsku",
      "apelacje w procesie cywilnym kierowane do Sądu Apelacyjnego w Gdańsku, w tym w sprawach rozpoznanych wcześniej przez Izbę Morską",
      "pozew o alimenty, gdy rodzic pracuje na kontraktach u zagranicznego armatora i dochód nie jest widoczny w polskim PIT",
      "podwyższenie alimentów na dziecko po rozpoczęciu leczenia lub terapii finansowanej prywatnie w Gdańsku",
      "windykacja przedawnionych opłat za media i czynsz w gdańskich spółdzielniach oraz wspólnotach mieszkaniowych",
      "obrona przed egzekucją komorniczą w Gdańsku z rachunku, na który wpływa wynagrodzenie z kontraktu morskiego",
      "sprzeciw od nakazu zapłaty wydanego w postępowaniu upominawczym przeciwko mieszkańcowi Gdańska za nieopłaconą fakturę telekomunikacyjną",
      "zarzuty od nakazu zapłaty w postępowaniu nakazowym z weksla wystawionego przy pożyczce zaciągniętej w Trójmieście",
      "rozwód z orzekaniem o winie po długim rozstaniu, gdy małżonek pracuje na kontraktach poza Gdańskiem i unika odbioru pism",
      "pozew marynarza lub pracownika portu w Gdańsku o zaległe wynagrodzenie, ekwiwalent i odszkodowanie za wypadek przy pracy",
      "dział spadku obejmującego dom w Gdańsku i jacht, gdy spadkobiercy nie mogą uzgodnić wyceny i sposobu podziału",
      "apelacja od wyroku sądu rejonowego w Gdańsku w sprawie z umowy najmu lub o odszkodowanie z ubezpieczenia",
    ],
    localCostsNarrative:
      "Sprawa o demurrage (przestój kontenera w porcie) — typowe WPS 10 000–80 000 zł, opłata sądowa 500–4 000 zł (do 20 000 zł opłata stała, powyżej 20 000 zł — 5% wartości sporu, art. 13 UKSC). W sporach z umowy bunkrowej (paliwo dla statków) zwyczajowo zasądza się odsetki ustawowe za opóźnienie w transakcjach handlowych. Stawka pełnomocnika w sprawach morskich — często negocjowana ryczałtowo, z uwagi na specyfikę i międzynarodowy charakter sprawy. e-kancelaria.app oferuje analizę online od 149 zł netto.",
    faqs: [
      {
        question: "Czym jest Izba Morska i kiedy się przed nią pojawić?",
        answer:
          "Izba Morska w Gdańsku (siedziba w Gdyni) działa przy Sądzie Okręgowym w Gdańsku i orzeka w pierwszej instancji w sprawach z wypadków morskich (art. 1 i art. 3 pkt 1 ustawy o izbach morskich); w drugiej instancji sprawy rozpoznaje Odwoławcza Izba Morska (art. 3 pkt 2). Spory cywilne, np. o salvage, odszkodowanie czy wynagrodzenie, rozpoznają sądy powszechne.",
      },
      {
        question: "Jak wyegzekwować demurrage od odbiorcy ładunku?",
        answer:
          "Termin przedawnienia roszczenia o demurrage zależy od rodzaju umowy (przewóz ładunku, czarter) i wynika z Kodeksu morskiego — bywa krótszy od ogólnego terminu z KC, np. dwa lata dla roszczeń z umowy czarteru na czas (art. 199 KM), dlatego należy go ustalić na podstawie konkretnej umowy. Pozew kieruje się do sądu właściwego według przepisów KPC (np. według siedziby pozwanego — art. 27 i art. 30 KPC, albo miejsca wykonania umowy — art. 34 KPC); sąd okręgowy jest właściwy rzeczowo przy wartości sporu powyżej 100 000 zł (art. 17 pkt 4 KPC). Konieczne jest udokumentowanie: faktu wydania kontenera, terminu wolnego od opłat (free time wg taryfy armatora), faktu przekroczenia tego terminu, stawki demurrage.",
      },
      {
        question: "Jakie roszczenia ma marynarz w razie wypadku przy pracy na morzu?",
        answer:
          "Marynarze podlegają szczególnemu reżimowi prawa pracy morskiej (ustawa z 5 sierpnia 2015 r. o pracy na morzu). W razie wypadku przy pracy na statku przysługuje świadczenie z ZUS oraz roszczenia uzupełniające od armatora — odszkodowanie, zadośćuczynienie, renta. Roszczenia uzupełniające od armatora rozpoznaje sąd właściwy według wartości przedmiotu sporu — sąd rejonowy albo, przy wartości powyżej 100 000 zł, sąd okręgowy (art. 17 pkt 4 KPC). Przedawnienie roszczeń — 3 lata od dnia uzyskania świadomości szkody i osoby zobowiązanej.",
      },
      {
        question: "Czy można orzec rozwód w Gdańsku, gdy jeden z małżonków pływa w kontraktach?",
        answer:
          "Tak. Sprawę rozpoznaje Sąd Okręgowy w Gdańsku przy ul. Nowe Ogrody 30/34, a długa nieobecność jednej ze stron nie wstrzymuje postępowania — sąd może przesłuchać ją w drodze pomocy prawnej albo na odległość. Nieobecność bywa natomiast istotna przy ocenie winie rozkładu pożycia, jeżeli druga strona wywodzi z niej porzucenie rodziny. Przy zgodnym stanowisku i braku sporu o dzieci sprawa kończy się zwykle na jednej rozprawie.",
      },
      {
        question: "Co zrobić z nakazem doręczonym firmie z Gdańska?",
        answer:
          "Sprawdzić sygnaturę i datę doręczenia, a potem, czy roszczenie nie jest wcześniejsze niż okres, w którym można je jeszcze dochodzić. W obrocie gospodarczym roszczenia związane z prowadzeniem firmy dochodzi się w ciągu trzech lat, a w sprawach z niektórych umów morskich mogą obowiązywać okresy z Kodeksu morskiego, które bywają krótsze (np. art. 199 KM). Zarzut ten trzeba jednak podnieść samodzielnie — sąd nie uwzględnia go z urzędu wobec przedsiębiorcy.",
      },
      {
        question: "Jak ustala się alimenty na dziecko, gdy rodzic zarabia w kontraktach morskich?",
        answer:
          "Podstawą są rzeczywiste dochody z kontraktu, także wypłacane w walucie obcej i za granicą — sąd przelicza je na złote według kursu z okresu wypłaty. Zaświadczenie od agencji crewingowej albo umowa zaokrętowania są tu dowodem równorzędnym z zaświadczeniem o zarobkach. Sprawę rozpoznaje wydział rodzinny sądu rejonowego właściwego dla miejsca zamieszkania dziecka, w Gdańsku wydziały rodzinne Sądu Rejonowego Gdańsk-Południe.",
      },
      {
        question: "Gdzie w Gdańsku złożyć wniosek o stwierdzenie nabycia spadku?",
        answer:
          "W wydziale cywilnym sądu rejonowego ostatniego miejsca zwykłego pobytu zmarłego — w Gdańsku jest to Sąd Rejonowy Gdańsk-Południe albo Gdańsk-Północ — zależnie od dzielnicy, a dla Sopotu odrębny sąd sopocki. Termin na odrzucenie spadku wynosi sześć miesięcy od dnia, w którym spadkobierca dowiedział się o swoim powołaniu; jego przekroczenie oznacza nabycie z dobrodziejstwem inwentarza, a więc odpowiedzialność do wysokości masy.",
      },
      {
        question: "Do którego sądu w Gdańsku kieruje się apelację?",
        answer:
          "Do sądu, który wydał orzeczenie (art. 369 § 1 KPC). Dla wyroków gdańskich sądów rejonowych instancją odwoławczą jest Sąd Okręgowy w Gdańsku, dla wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Gdańsku przy ul. Nowe Ogrody 28/29. Odrębną ścieżkę mają orzeczenia Izby Morskiej: w drugiej instancji rozpoznaje je Odwoławcza Izba Morska (art. 3 pkt 2 ustawy o izbach morskich), a nie zwykły wydział cywilny.",
      },
      {
        question: "Ile trwa sprawa o alimenty w Gdańsku i czy dziecko dostanie pieniądze przed wyrokiem?",
        answer:
          "Na czas procesu można wnieść o zabezpieczenie alimentów (art. 753 KPC) — sąd rozpoznaje taki wniosek zwykle w kilka tygodni, a postanowienie jest wykonalne od razu. Pozew składa się do wydziału rodzinnego sądu rejonowego w Gdańsku właściwego dla miejsca zamieszkania dziecka. Gdy dochody z kontraktów morskich są trudne do udokumentowania, sąd może uwzględnić stawki rynkowe dla danego stanowiska i standard życia zobowiązanego. Strona dochodząca alimentów nie płaci opłaty od pozwu.",
      },
      {
        question: "Windykator z Gdańska dzwoni w sprawie długu sprzed lat — czy muszę płacić?",
        answer:
          "Dług przedawniony istnieje, ale nie można go skutecznie dochodzić przed sądem wobec konsumenta — sąd bada przedawnienie z urzędu (art. 117 § 2¹ KC). Termin dla roszczeń z działalności gospodarczej wynosi trzy lata i upływa z końcem roku kalendarzowego (art. 118 KC). Ostrożnie z uznaniem długu: podpisanie ugody, częściowa wpłata albo prośba o rozłożenie na raty mogą zostać uznane za uznanie roszczenia, które przerywa bieg przedawnienia (art. 123 § 1 pkt 2 KC). Windykator nie ma uprawnień komornika — nie może zajmować konta ani wchodzić do mieszkania.",
      },
      {
        question: "Mam nakaz zapłaty z sądu w Gdańsku — ile mam czasu na sprzeciw?",
        answer:
          "W postępowaniu upominawczym — dwa tygodnie od doręczenia nakazu (art. 480² § 2 pkt 1 KPC); w postępowaniu nakazowym zarzuty wnosi się w ciągu miesiąca (art. 480² § 2 pkt 3 KPC). Sprzeciw w postępowaniu upominawczym jest wolny od opłaty; od zarzutów od nakazu w postępowaniu nakazowym pobiera się 3/4 opłaty od pozwu (art. 19 ust. 4 UKSC). Pismo składa się do sądu, który wydał nakaz (art. 480³ § 1 KPC) — jeśli był to e-Sąd w Lublinie, po sprzeciwie postępowanie jest umarzane, a powód może w ciągu trzech miesięcy wnieść pozew w zwykłym trybie (art. 505³⁶ i art. 505³⁷ KPC). W sprzeciwie trzeba podnieść wszystkie zarzuty: przedawnienie, brak umowy, zawyżone odsetki. Nakaz, od którego nie wniesiono sprzeciwu, staje się prawomocny i trafia do komornika.",
      },
      {
        question: "Małżonek nie odbiera pozwu o rozwód — czy sąd w Gdańsku może orzec rozwód bez niego?",
        answer:
          "Tak. Jeśli pozwany nie odbierze pisma pod znanym adresem, pismo może zostać uznane za doręczone (art. 139 § 1 KPC), a gdy adres jest nieznany — sąd ustanawia kuratora dla nieznanego z miejsca pobytu, który reprezentuje pozwanego w procesie. Sąd Okręgowy w Gdańsku może orzec rozwód pod nieobecność pozwanego, ale w każdej sprawie o rozwód zarządza przeprowadzenie dowodu z przesłuchania stron (art. 432 KPC) i ustala, czy nastąpił trwały i zupełny rozkład pożycia (art. 56 KRO). Przy orzekaniu o winie potrzebne są dowody: świadkowie, korespondencja, dokumenty. Opłata od pozwu wynosi 600 zł.",
      },
      {
        question: "Pracowałem w gdańskim porcie na umowie zlecenia jak na etacie — czy mogę żądać ustalenia stosunku pracy?",
        answer:
          "Tak, jeśli praca była wykonywana pod kierownictwem, w miejscu i czasie wyznaczonym przez zleceniodawcę — takie zatrudnienie jest stosunkiem pracy bez względu na nazwę umowy (art. 22 § 1¹ Kodeksu pracy). Pozew o ustalenie istnienia stosunku pracy składa się do wydziału pracy sądu rejonowego w Gdańsku; można z nim połączyć żądanie wynagrodzenia za nadgodziny i ekwiwalentu za urlop. Roszczenia pracownicze przedawniają się po trzech latach (art. 291 KP). Pracownik wnoszący powództwo nie płaci opłaty od pozwu (art. 96 ust. 1 pkt 4 UKSC).",
      },
      {
        question: "Jak sąd w Gdańsku dzieli spadek, gdy rodzeństwo nie może się dogadać?",
        answer:
          "Wniosek o dział spadku składa się do sądu rejonowego w Gdańsku (opłata 500 zł; 300 zł przy zgodnym projekcie; z jednoczesnym zniesieniem współwłasności 1000 zł). Sąd ustala skład i wartość spadku — przy sporze przez biegłego rzeczoznawcę — i dzieli go fizycznie, przyznaje składniki jednemu ze spadkobierców ze spłatą pozostałych albo zarządza sprzedaż. Uwzględnia darowizny otrzymane od spadkodawcy za życia (zaliczenie na schedę, art. 1039 KC) oraz nakłady poniesione na majątek spadkowy po śmierci spadkodawcy.",
      },
      {
        question: "Ile trwa rozpoznanie apelacji w Gdańsku i czy odbywa się rozprawa?",
        answer:
          "Apelację od wyroku sądu rejonowego rozpoznaje Sąd Okręgowy w Gdańsku, od wyroku sądu okręgowego — Sąd Apelacyjny w Gdańsku. Sąd drugiej instancji może rozpoznać sprawę na posiedzeniu niejawnym, jeżeli przeprowadzenie rozprawy nie jest konieczne; jest to niedopuszczalne, jeśli strona w apelacji lub odpowiedzi na apelację złożyła wniosek o przeprowadzenie rozprawy (art. 374 KPC). Czas oczekiwania to zwykle od kilku miesięcy do roku. Terminy: wniosek o uzasadnienie w tydzień od ogłoszenia (100 zł), apelacja w dwa tygodnie od doręczenia uzasadnienia (art. 369 KPC). Wyrok sądu drugiej instancji jest prawomocny z chwilą wydania.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Gdańsku", address: "ul. Nowe Ogrody 30/34, 80-803 Gdańsk" },
    ],
    crossLinks: [
      { url: "/spadki/gdansk", label: "Sprawy spadkowe w Gdańsku" },
      { url: "/rozwod/gdansk", label: "Rozwód w Gdańsku" },
      { url: "/prawo-pracy/gdansk", label: "Prawo pracy w Gdańsku" },
      { url: "/miasta/gdynia", label: "Pomoc prawna w Gdyni" },
      { url: "/miasta/szczecin", label: "Pomoc prawna w Szczecinie" },
    ],
    schemaServiceTypes: [
      "sprawy morskie",
      "spory transportowe morskie",
      "ubezpieczenia ładunków i statków",
      "sprawy demurrage",
      "prawo pracy morskiej",
    ],
    relatedCities: ["gdynia", "szczecin"],
  },

  szczecin: {
    slug: "szczecin",
    name: "Szczecin",
    voivodeship: "zachodniopomorskie",
    population: 395_000,
    metaTitle: "Pomoc prawna online Szczecin",
    metaDescription:
      "Pomoc prawna online w Szczecinie. Sprawy spadkowe polsko-niemieckie (EPS), pracownicze DE, alimenty transgraniczne. Sąd Okręgowy w Szczecinie. Od 149 zł netto.",
    h1: "Pomoc prawna online w Szczecinie — sprawy spadkowe, pracownicze i transgraniczne polsko-niemieckie",
    introNarrative:
      "Szczecin pełni rolę wrót do Polski od zachodu — bliskość Berlina (130 km) i intensywna współpraca transgraniczna polsko-niemiecka generują charakterystyczne dla tego ośrodka sprawy: spadkowe polsko-niemieckie, pracownicze z umów o pracę zawartych w Niemczech, sprawy alimentacyjne z elementem międzynarodowym, spory gospodarcze B2B z partnerami niemieckimi (CISG, Rzym I). SO w Szczecinie wykształcił bogate orzecznictwo w stosowaniu rozporządzeń UE w sprawach spadkowych (rozporządzenie nr 650/2012), jurysdykcji w sprawach cywilnych i handlowych oraz prawa właściwego dla zobowiązań umownych. Drugą specyfiką są sprawy morskie i portowe (port w Świnoujściu). e-kancelaria wspiera mieszkańców Pomorza Zachodniego w sprawach wymagających znajomości prawa unijnego i prawa niemieckiego.",
    typicalCases: [
      "sprawy spadkowe polsko-niemieckie (Europejskie Poświadczenie Spadkowe)",
      "spory pracownicze dotyczące pracy w Niemczech (delegowanie, A1, Mindestlohn)",
      "alimenty na dziecko mieszkające w Niemczech (Konwencja Haska, Maintenance Regulation)",
      "spory B2B z kontrahentami niemieckimi (CISG, klauzule prorogacyjne)",
      "sprawy morskie i portowe (terminal LNG w Świnoujściu)",
      "spory z zakresu prawa imigracyjnego (mieszane małżeństwa, pobyt)",
      "obrona dłużnika w egzekucji komorniczej prowadzonej przez kancelarie komornicze w Szczecinie",
      "apelacje i zażalenia w procesie cywilnym kierowane do Sądu Apelacyjnego w Szczecinie",
      "windykacja prowadzona przez niemieckie inkaso wobec mieszkańca Szczecina za zakupy i usługi po stronie niemieckiej",
      "obrona przed egzekucją w Szczecinie z rachunku, na który wpływa wynagrodzenie z pracy w Niemczech",
      "sprzeciw od nakazu zapłaty w EPU wydanego przeciwko mieszkańcowi Szczecina z pozwu nabywcy wierzytelności telekomunikacyjnych",
      "nakaz zapłaty za zaległości w opłatach za ogrzewanie i wodę w szczecińskich spółdzielniach mieszkaniowych",
      "rozwód mieszkańców Szczecina, gdy jedno z małżonków mieszka lub pracuje po niemieckiej stronie granicy",
      "rozwód bez orzekania o winie mieszkańców Szczecina z porozumieniem o opiece i kontaktach z dzieckiem",
      "alimenty na dziecko od rodzica pracującego w Niemczech, dochodzone przed sądem w Szczecinie i egzekwowane przez niemieckie organy",
      "stwierdzenie nabycia spadku po osobie zmarłej w Szczecinie, gdy część majątku i spadkobierców znajduje się w Niemczech",
    ],
    localCostsNarrative:
      "Wniosek o stwierdzenie nabycia spadku — opłata stała 100 zł od wniosku, niezależnie od liczby spadkobierców (art. 49 ust. 1 pkt 1 ustawy o kosztach sądowych w sprawach cywilnych). Europejskie poświadczenie spadkowe (EPS) wydaje sąd albo notariusz, więc koszt wniosku zależy od tego, do kogo się go składa. Sprawa o alimenty z elementem zagranicznym — strona dochodząca alimentów nie płaci opłaty od pozwu (art. 96 ust. 1 pkt 2 tej ustawy). Wynagrodzenie tłumacza przysięgłego za tłumaczenie z/na niemiecki zlecone prywatnie ustala umowa ze zleceniodawcą (art. 16 ust. 1 ustawy o zawodzie tłumacza przysięgłego). Analiza w e-kancelaria.app od 149 zł netto, gotowe pismo od 399 zł netto.",
    faqs: [
      {
        question: "Zmarł rodzic mieszkający w Niemczech, ale miał majątek w Szczecinie — co robić?",
        answer:
          "Rozporządzenie UE nr 650/2012 ustala jednolite zasady jurysdykcji w sprawach spadkowych: co do zasady właściwy jest sąd państwa ostatniego miejsca zwykłego pobytu zmarłego. Jeśli zmarły miał miejsce zwykłego pobytu w Niemczech, postępowanie spadkowe prowadzi co do zasady sąd niemiecki (Amtsgericht). Polski Sąd Rejonowy w Szczecinie może być właściwy m.in. wtedy, gdy zmarły wybrał polskie prawo albo w zakresie majątku położonego w Polsce, jeżeli rozporządzenie na to pozwala. Europejskie poświadczenie spadkowe służy wykazaniu statusu spadkobiercy w innych państwach Unii, także w Polsce.",
      },
      {
        question: "Pracowałem w Niemczech bez umowy — gdzie iść do sądu?",
        answer:
          "Pracownik delegowany lub pracujący w Niemczech może — na podstawie unijnych przepisów o jurysdykcji w sprawach z umów o pracę — wybrać sąd miejsca zwykłego wykonywania pracy (Niemcy) albo sąd miejsca zamieszkania (siedziby) pracodawcy. Dla obywateli polskich mieszkających w Szczecinie i pracujących w Berlinie/Brandenburgii — możliwe wytoczenie powództwa przed sądem w Szczecinie, jeśli pracodawca ma siedzibę lub oddział w Polsce. Stosujemy prawo niemieckie (Mindestlohngesetz, BGB) — wymaga współpracy z polskim biegłym z zakresu prawa niemieckiego.",
      },
      {
        question: "Ile kosztuje sprawa spadkowa transgraniczna w Szczecinie?",
        answer:
          "Wniosek o stwierdzenie nabycia spadku w Polsce — 100 zł od wniosku, bez dopłat za kolejnych spadkobierców. Koszt europejskiego poświadczenia spadkowego (EPS) zależy od tego, czy wniosek składa się do sądu, czy do notariusza. Dodatkowe koszty: tłumaczenia dokumentów (akty zgonu, umowy małżeńskie z DE) — wynagrodzenie tłumacza przysięgłego ustala umowa z tłumaczem; uzyskanie odpisu aktu zgonu z Niemiec — ok. 12 EUR; kwerendy w niemieckich urzędach skarbowych i bankach (legalizacja Apostille) — koszt zmienny.",
      },
      {
        question: "Komornik w Szczecinie zajął rachunek — dokąd z tym pójść?",
        answer:
          "Skargę na czynność komornika wnosi się do niego samego w ciągu tygodnia od czynności, a rozpoznaje ją Sąd Rejonowy Szczecin-Centrum jako sąd nadzorujący daną kancelarię. Kwota wolna od zajęcia rachunku odpowiada 75 procent minimalnego wynagrodzenia i odnawia się co miesiąc. Gdy roszczenie uległo już przedawnieniu, a orzeczenie zapadło zaocznie na nieaktualny adres, samą skargą sprawy się nie zamknie — potrzebne jest powództwo przeciwegzekucyjne.",
      },
      {
        question: "Gdzie w Szczecinie wnosi się apelację od wyroku?",
        answer:
          "Do sądu, który wydał orzeczenie (art. 369 § 1 KPC). Dla wyroków Sądu Rejonowego Szczecin-Centrum i Szczecin-Prawobrzeże instancją odwoławczą jest Sąd Okręgowy w Szczecinie, a dla wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Szczecinie przy ul. Mickiewicza 163. Wniosek o doręczenie wyroku z uzasadnieniem trzeba złożyć w ciągu tygodnia od ogłoszenia (art. 328 § 1 KPC) — termin na apelację biegnie od doręczenia wyroku z uzasadnieniem (art. 369 § 1 KPC).",
      },
      {
        question: "Niemiecka firma windykacyjna żąda zapłaty od mieszkańca Szczecina — co jest ważne?",
        answer:
          "Samo pismo z inkasa nie jest tytułem wykonawczym — egzekucja w Polsce wymaga orzeczenia sądu albo innego tytułu wykonawczego. Warto sprawdzić, według jakiego prawa liczy się przedawnienie; według prawa polskiego roszczenia związane z prowadzeniem działalności gospodarczej i o świadczenia okresowe przedawniają się po trzech latach, z końcem roku kalendarzowego (art. 118 KC). Komornik w Szczecinie prowadzi egzekucję na podstawie tytułu wykonawczego; skargę na jego czynności wnosi się w terminie tygodnia (art. 767 KPC).",
      },
      {
        question: "Mam nakaz zapłaty z e-Sądu, a mieszkam w Szczecinie — gdzie składam sprzeciw?",
        answer:
          "Sprzeciw wnosi się do sądu, który wydał nakaz — w elektronicznym postępowaniu upominawczym jest to Sąd Rejonowy Lublin-Zachód w Lublinie. Termin wynosi dwa tygodnie od doręczenia (art. 480² § 2 pkt 1 KPC). Po skutecznym sprzeciwie nakaz traci moc, e-Sąd umarza postępowanie (art. 505³⁶ KPC), a powód może w ciągu trzech miesięcy wnieść pozew do sądu właściwości ogólnej pozwanego, czyli do sądu rejonowego w Szczecinie (art. 505³⁷ § 2 KPC). Do sprzeciwu w EPU nie dołącza się dowodów (art. 505³⁵ KPC), a sprzeciw nie podlega opłacie, ale w dalszym postępowaniu warto od razu podnieść przedawnienie i zakwestionować wysokość roszczenia.",
      },
      {
        question: "Mieszkam w Szczecinie, mąż w Niemczech — który sąd orzeknie rozwód?",
        answer:
          "Jeśli ostatnie wspólne miejsce zamieszkania było w Szczecinie i jedno z małżonków nadal tu mieszka, pozew o rozwód składa się do Sądu Okręgowego w Szczecinie (art. 41 KPC); o jurysdykcji sądów w sprawach małżeńskich z elementem zagranicznym decydują przepisy unijne. Pozew doręcza się do Niemiec przez sąd, co wydłuża sprawę o kilka miesięcy; małżonek za granicą może być przesłuchany zdalnie. Opłata od pozwu wynosi 600 zł. O uznaniu polskiego wyroku w Niemczech decydują przepisy unijne i prawo niemieckie.",
      },
      {
        question: "Ojciec dziecka pracuje w Niemczech — jak uzyskać i wyegzekwować alimenty ze Szczecina?",
        answer:
          "Pozew składa się do wydziału rodzinnego sądu rejonowego w Szczecinie właściwego dla miejsca zamieszkania dziecka (art. 32 KPC); strona dochodząca alimentów nie płaci opłaty. Sąd ocenia możliwości zarobkowe według realnych zarobków w Niemczech. Wykonanie wyroku w Niemczech reguluje rozporządzenie Rady (WE) nr 4/2009; w uzyskaniu alimentów za granicą pomagają organy centralne państw członkowskich.",
      },
      {
        question: "Spadek po rodzicu ze Szczecina z majątkiem w Polsce i Niemczech — gdzie prowadzić sprawę?",
        answer:
          "Właściwy jest sąd państwa ostatniego zwykłego pobytu zmarłego (rozporządzenie 650/2012). Jeśli był nim Szczecin, wniosek o stwierdzenie nabycia spadku składa się do sądu rejonowego w Szczecinie (opłata 100 zł), a do majątku w Niemczech służy europejskie poświadczenie spadkowe wydawane przez ten sam sąd. Oświadczenie o przyjęciu lub odrzuceniu spadku można złożyć w ciągu sześciu miesięcy od dowiedzenia się o tytule powołania (art. 1015 § 1 KC), przed sądem lub notariuszem albo pisemnie z podpisem urzędowo poświadczonym (art. 1018 § 3 KC) — także spadkobiercy mieszkający w Niemczech muszą zachować ten termin.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Szczecinie", address: "ul. Kaszubska 42, 70-227 Szczecin" },
    ],
    crossLinks: [
      { url: "/spadki/szczecin", label: "Sprawy spadkowe w Szczecinie" },
      { url: "/rozwod/szczecin", label: "Rozwód w Szczecinie" },
      { url: "/alimenty/szczecin", label: "Alimenty w Szczecinie" },
      { url: "/miasta/gdansk", label: "Pomoc prawna w Gdańsku (prawo morskie)" },
    ],
    schemaServiceTypes: [
      "sprawy spadkowe polsko-niemieckie",
      "spory pracownicze dotyczące pracy w Niemczech",
      "alimenty z elementem międzynarodowym",
      "spory B2B z kontrahentami niemieckimi",
      "sprawy morskie i portowe",
    ],
    relatedCities: ["gdansk", "poznan"],
  },

  katowice: {
    slug: "katowice",
    name: "Katowice",
    voivodeship: "śląskie",
    population: 290_000,
    metroArea: "Górnośląsko-Zagłębiowska Metropolia: 2,3 mln",
    metaTitle: "Pomoc prawna online Katowice",
    metaDescription:
      "Pomoc prawna online w Katowicach. Emerytury górnicze i pomostowe, choroby zawodowe (pylica), szkody górnicze. Sąd Okręgowy w Katowicach. Od 149 zł netto.",
    h1: "Pomoc prawna online w Katowicach — górnictwo, emerytury, choroby zawodowe",
    introNarrative:
      "Katowice i cała Metropolia Górnośląsko-Zagłębiowska to centrum polskiego przemysłu ciężkiego — co generuje specyficzne dla tego ośrodka sprawy: spory wynikające z pracy w warunkach szczególnych (emerytury górnicze, hutnicze), wypadki przy pracy w branży górniczej, sprawy z zakresu bezpieczeństwa i higieny pracy, zbiorowe spory pracy, sprawy o ustalenie stażu pracy w warunkach szkodliwych. Sąd Okręgowy w Katowicach wykształcił specyficzne orzecznictwo w sprawach o świadczenia z tytułu chorób zawodowych górników (pylica, zwyrodnienia) oraz w sprawach o uznanie wypadku w drodze do/z pracy w branży górniczej. e-kancelaria świadczy pomoc prawną online dla mieszkańców Śląska w sprawach pracowniczych i emerytalnych zwolnionych z opłat sądowych.",
    typicalCases: [
      "emerytury górnicze i pomostowe (praca w warunkach szczególnych)",
      "wypadki przy pracy w górnictwie i hutnictwie",
      "sprawy o choroby zawodowe (pylica, ubytek słuchu, zwyrodnienia)",
      "spory zbiorowe (układy zbiorowe pracy, strajki — Tauron, JSW, PGG)",
      "restrukturyzacja przemysłu (postępowania sanacyjne, układowe)",
      "sprawy odszkodowawcze za szkody górnicze (wstrząsy, zalewanie)",
      "rozwody w rodzinach zatrudnionych w systemie czterobrygadowym na Górnym Śląsku",
      "nakazy kierowane do mieszkańców aglomeracji górnośląskiej przez nabywców wierzytelności konsumenckich",
      "alimenty na dziecko przy dochodach rodzica z górnictwa, hutnictwa i pracodawców przemysłowych regionu",
      "obrona dłużnika w egzekucji komorniczej prowadzonej przez kancelarie komornicze w Katowicach",
      "stwierdzenie nabycia spadku obejmującego mieszkania w zasobie pogórniczym i grunty w rejonie szkód eksploatacyjnych",
      "apelacje i zażalenia w procesie cywilnym kierowane do Sądu Apelacyjnego w Katowicach",
      "alimenty na dziecko przy dochodach rodzica obejmujących deputat, „czternastkę” i nagrody roczne wypłacane w górnictwie",
      "obniżenie alimentów po przejściu zobowiązanego na emeryturę górniczą lub świadczenie rehabilitacyjne",
      "windykacja przedawnionych rat za sprzęt i abonament przez nabywców wierzytelności wobec mieszkańców aglomeracji górnośląskiej",
      "zajęcie przez komornika w Katowicach części emerytury górniczej i wniosek o ograniczenie egzekucji",
      "apelacja od wyroku sądu rejonowego w Katowicach w sprawie o zapłatę, wnoszona do Sądu Okręgowego w Katowicach",
      "wniosek o przywrócenie terminu i sprzeciw od wyroku zaocznego wydanego pod nieobecność pozwanego z aglomeracji śląskiej",
      "rozwód w rodzinie górniczej z Katowic z ustaleniem alimentów na dzieci przy dochodach obejmujących nagrody i deputat",
      "stwierdzenie nabycia spadku obejmującego mieszkanie z zasobu pogórniczego w Katowicach i roszczenia o odszkodowanie za szkody górnicze",
    ],
    localCostsNarrative:
      "Sprawy z zakresu prawa pracy i ubezpieczeń społecznych są wolne od opłat sądowych dla pracownika (art. 96 ust. 1 pkt 4 u.k.s.c.). Sprawa o emeryturę pomostową — bez opłat. Stawki minimalne pełnomocnika w sprawach z zakresu prawa pracy: o uznanie wypowiedzenia za bezskuteczne lub przywrócenie do pracy — 360 zł; o wynagrodzenie lub odszkodowanie — 75% stawki obliczonej od wartości sporu; o świadczenie odszkodowawcze z tytułu wypadku przy pracy lub choroby zawodowej — 50% tej stawki (§ 9 ust. 1 rozporządzenia w sprawie opłat za czynności radców prawnych). Wydatki na opinie biegłych z zakresu medycyny pracy nie obciążają z góry pracownika zwolnionego od kosztów sądowych (art. 2 ust. 1 i art. 96 ust. 1 pkt 4 UKSC). Pomoc online w e-kancelaria.app od 149 zł netto.",
    faqs: [
      {
        question: "Czy mam prawo do emerytury górniczej, jeśli pracowałem 25 lat pod ziemią?",
        answer:
          "Warunki prawa do górniczej emerytury (wiek, okres pracy górniczej, w tym pod ziemią) określa ustawa o emeryturach i rentach z FUS (art. 50c–50e); m.in. prawo do górniczej emerytury, bez względu na wiek i zajmowane stanowisko, przysługuje pracownikom, którzy pracę górniczą wykonywali pod ziemią stale i w pełnym wymiarze czasu pracy przez co najmniej 25 lat (art. 50e ust. 1). Decyzję wydaje ZUS, od decyzji odmownej — odwołanie wnosi się za pośrednictwem organu rentowego w terminie miesiąca od doręczenia decyzji (art. 477⁹ § 1 KPC) do Sądu Okręgowego w Katowicach, Wydział Pracy i Ubezpieczeń Społecznych. Strona odwołująca się do sądu pracy i ubezpieczeń społecznych jest zwolniona od kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC).",
      },
      {
        question: "Co zrobić, gdy mieszkanie zostało uszkodzone wskutek wstrząsów górniczych?",
        answer:
          "Za szkody spowodowane ruchem zakładu górniczego odpowiada przedsiębiorca prowadzący ruch zakładu (art. 146 Prawa geologicznego i górniczego), dlatego roszczenia o naprawienie szkody kieruje się najpierw do zakładu górniczego (PGG, JSW, Tauron Wydobycie). Jeżeli nie dojdzie do ugody, można wystąpić do sądu — rejonowego albo, przy wartości sporu powyżej 100 000 zł, okręgowego (art. 17 pkt 4 KPC); strona dochodząca naprawienia szkód spowodowanych ruchem zakładu górniczego jest zwolniona z kosztów sądowych (art. 96 ust. 1 pkt 12 UKSC). Do naprawiania szkód stosuje się przepisy Kodeksu cywilnego (art. 145 Prawa geologicznego i górniczego), w tym co do zasady trzyletni termin przedawnienia od dowiedzenia się o szkodzie i osobie zobowiązanej, nie dłuższy niż dziesięć lat od zdarzenia (art. 442¹ § 1 KC).",
      },
      {
        question: "Czy mogę domagać się odszkodowania za pylicę górniczą?",
        answer:
          "Pylica jest chorobą zawodową górników. Po stwierdzeniu choroby zawodowej przysługują: 1) jednorazowe odszkodowanie z ZUS; 2) renta z tytułu niezdolności do pracy; 3) ewentualne roszczenia uzupełniające od pracodawcy — odszkodowanie i zadośćuczynienie. Sprawy uzupełniające rozpoznaje sąd właściwy według wartości przedmiotu sporu (sąd okręgowy przy wartości powyżej 100 000 zł — art. 17 pkt 4 KPC). Przedawnienie — 3 lata od dnia, w którym poszkodowany dowiedział się o szkodzie i osobie zobowiązanej.",
      },
      {
        question: "Który sąd orzeka rozwód w Katowicach?",
        answer:
          "Sąd Okręgowy w Katowicach przy ul. Francuskiej 38, wydział cywilny-rodzinny. Katowickie sądy rejonowe rozwodów nie orzekają — trafiają do nich dopiero późniejsze sprawy o podział majątku i o władzę rodzicielską. Praca zmianowa jednej ze stron nie wstrzymuje postępowania: sąd wyznacza terminy rozpraw z uwzględnieniem harmonogramu, jeżeli strona przedstawi go zawczasu wraz z odpowiedzią na pierwsze pismo.",
      },
      {
        question: "Który sąd w Katowicach rozpozna sprawę po nakazie?",
        answer:
          "Sąd Rejonowy Katowice-Wschód albo Katowice-Zachód, zależnie od miejsca zamieszkania strony pozwanej, jeżeli wartość roszczenia nie przekracza stu tysięcy złotych. Powyżej tej wartości właściwy jest Sąd Okręgowy w Katowicach. Jeśli orzeczenie wydał Sąd Rejonowy Lublin-Zachód w postępowaniu elektronicznym, sprzeciw idzie do Lublina; po skutecznym sprzeciwie e-Sąd umarza postępowanie, a powód może w ciągu trzech miesięcy wnieść pozew w zwykłym trybie (art. 505³⁶ i art. 505³⁷ § 2 KPC) — wtedy właściwy jest sąd według zasad ogólnych.",
      },
      {
        question: "Jak liczy się alimenty na dziecko przy zmiennych dochodach górniczych?",
        answer:
          "Sąd bierze pod uwagę całość rzeczywistych dochodów z ostatnich miesięcy, a nie samą płacę zasadniczą — wliczają się w to premie, deputat, czternasta pensja i dodatki zmianowe. Dlatego zaświadczenie z zakładu powinno obejmować co najmniej dwanaście miesięcy, żeby uśrednić wahania. Sprawę rozpoznaje wydział rodzinny sądu rejonowego właściwego dla miejsca zamieszkania dziecka, w Katowicach Katowice-Wschód albo Katowice-Zachód.",
      },
      {
        question: "Komornik w Katowicach zajął wypłatę — co dalej?",
        answer:
          "Przy zatrudnieniu na etat wolna od zajęcia pozostaje kwota odpowiadająca minimalnemu wynagrodzeniu netto, a potrącić można co najwyżej połowę pensji; przy świadczeniach alimentacyjnych granice są ostrzejsze. Skargę na czynność komornika wnosi się do niego samego w ciągu tygodnia, a rozpoznaje ją sąd rejonowy nadzorujący kancelarię. Osobno warto sprawdzić, czy roszczenie nie uległo już przedawnieniu — dla należności okresowych okres wynosi trzy lata.",
      },
      {
        question: "Gdzie w Katowicach złożyć wniosek o stwierdzenie nabycia spadku?",
        answer:
          "W wydziale cywilnym Sądu Rejonowego Katowice-Wschód albo Katowice-Zachód, właściwym dla ostatniego miejsca zwykłego pobytu zmarłego. Przy nieruchomościach w rejonie oddziaływania eksploatacji roszczenia wobec kopalni wchodzą do masy spadkowej tak samo jak sama nieruchomość, więc spadkobiercy dziedziczą także niezałatwione zgłoszenia szkód. Rozdzielenie udziałów wymaga odrębnego postępowania o dział spadku.",
      },
      {
        question: "Gdzie w Katowicach składa się apelację od wyroku?",
        answer:
          "Do sądu, który wydał orzeczenie (art. 369 § 1 KPC); termin zachowuje także wniesienie apelacji wprost do sądu wyższej instancji (art. 369 § 3 KPC). Dla wyroków katowickich sądów rejonowych instancją odwoławczą jest Sąd Okręgowy w Katowicach, dla wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Katowicach przy ul. Alojzego Mickiewicza 5. Wcześniej trzeba w ciągu tygodnia od ogłoszenia wystąpić o uzasadnienie; dopiero od jego doręczenia biegnie dwutygodniowy okres na apelację.",
      },
      {
        question: "Rodzic pracuje w kopalni — czy nagrody i deputat liczą się do alimentów w Katowicach?",
        answer:
          "Tak. Sąd ocenia całość możliwości zarobkowych zobowiązanego (art. 135 § 1 KRO), więc uwzględnia także nagrody roczne, dodatki i ekwiwalent za deputat węglowy, nie tylko wynagrodzenie zasadnicze. Warto wnieść o zobowiązanie pracodawcy do przedstawienia zaświadczenia o dochodach z ostatnich dwunastu miesięcy. Sprawę rozpoznaje wydział rodzinny sądu rejonowego w Katowicach właściwego dla miejsca zamieszkania dziecka; strona dochodząca alimentów jest zwolniona z opłaty od pozwu.",
      },
      {
        question: "Komornik w Katowicach zajął emeryturę — ile może zabrać i jak się bronić?",
        answer:
          "Ze świadczenia emerytalnego komornik może zająć do 25 proc. przy zwykłych długach (art. 140 ust. 1 pkt 3 ustawy o emeryturach i rentach z FUS), a kwota emerytury wolna od egzekucji i potrąceń jest określona w ustawie i corocznie waloryzowana (art. 141 ust. 1 i 1a tej ustawy; aktualną kwotę ogłasza Prezes ZUS). Jeśli tytuł wykonawczy dotyczy długu przedawnionego, można wnieść powództwo o pozbawienie tytułu wykonalności (art. 840 KPC). Na czynności komornika przysługuje skarga do sądu rejonowego, przy którym działa komornik, w terminie tygodnia od dowiedzenia się o czynności (art. 767 KPC).",
      },
      {
        question: "Ile mam czasu na apelację od wyroku sądu w Katowicach?",
        answer:
          "Najpierw w ciągu tygodnia od ogłoszenia wyroku składa się wniosek o doręczenie wyroku z uzasadnieniem, opłacony kwotą 100 zł (art. 328 KPC). Apelację wnosi się w terminie dwóch tygodni od doręczenia uzasadnienia (art. 369 § 1 KPC), za pośrednictwem sądu, który wydał wyrok. Od wyroku sądu rejonowego apelację rozpoznaje Sąd Okręgowy w Katowicach, od wyroku sądu okręgowego — Sąd Apelacyjny w Katowicach. Opłata od apelacji jest taka sama jak od pozwu w danej sprawie.",
      },
      {
        question: "Ile trwa rozwód w Katowicach i co sąd ustala poza samym rozwiązaniem małżeństwa?",
        answer:
          "Sąd Okręgowy w Katowicach orzeka w wyroku rozwodowym także o władzy rodzicielskiej, kontaktach i alimentach na wspólne małoletnie dzieci oraz — jeżeli małżonkowie zajmują wspólne mieszkanie — o sposobie korzystania z niego (art. 58 KRO). Rozwód zgodny bez orzekania o winie kończy się zwykle na pierwszej rozprawie po kilku miesiącach od pozwu; spór o winę lub o dzieci wydłuża sprawę o przesłuchania świadków i opinię specjalistów. Opłata od pozwu wynosi 600 zł; przy rozwodzie orzeczonym na zgodny wniosek stron bez orzekania o winie połowa opłaty wraca po uprawomocnieniu wyroku (art. 79 ust. 1 pkt 3 lit. b UKSC).",
      },
      {
        question: "Odziedziczyłem mieszkanie w Katowicach ze szkodami górniczymi — czy roszczenie przechodzi na spadkobierców?",
        answer:
          "Tak, roszczenie o naprawienie szkody górniczej jest prawem majątkowym i wchodzi do spadku. Najpierw stwierdzenie nabycia spadku przed sądem rejonowym w Katowicach (ostatnie miejsce zwykłego pobytu zmarłego, art. 628 KPC; opłata 100 zł) albo akt poświadczenia dziedziczenia. Potem spadkobiercy występują do przedsiębiorcy górniczego z wnioskiem o ugodę, a przy odmowie — z pozwem; do roszczeń o szkody górnicze stosuje się przepisy Kodeksu cywilnego, w tym termin przedawnienia z art. 442¹ KC (art. 145 Prawa geologicznego i górniczego). Nabycie spadku zgłasza się do urzędu skarbowego w sześć miesięcy, żeby skorzystać ze zwolnienia dla najbliższej rodziny.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Katowicach", address: "ul. Andrzeja 16/18, 40-957 Katowice" },
    ],
    crossLinks: [
      { url: "/prawo-pracy/katowice", label: "Prawo pracy w Katowicach" },
      { url: "/spadki/katowice", label: "Sprawy spadkowe w Katowicach" },
      { url: "/nakaz-zaplaty/katowice", label: "Sprzeciw od nakazu zapłaty w Katowicach" },
      { url: "/miasta/krakow", label: "Pomoc prawna w Krakowie" },
    ],
    schemaServiceTypes: [
      "emerytury górnicze i pomostowe",
      "wypadki przy pracy w górnictwie i hutnictwie",
      "sprawy o choroby zawodowe",
      "spory zbiorowe i pracownicze",
      "sprawy odszkodowawcze za szkody górnicze",
    ],
    relatedCities: ["krakow", "czestochowa"],
  },

  szczecin_placeholder_remove: null as never, // keeps TS happy if we reorder; unused
} as unknown as Record<string, CityProfile>;

// Continue in part 2 below — splitting to keep edits manageable.
// (cities below are appended via Object.assign in the next step)

Object.assign(cityProfiles, {
  lublin: {
    slug: "lublin",
    name: "Lublin",
    voivodeship: "lubelskie",
    population: 340_000,
    metaTitle: "Pomoc prawna online Lublin",
    metaDescription:
      "Pomoc prawna online w Lublinie. e-Sąd / EPU (Lublin-Zachód), sprawy ARiMR/KOWR, gospodarstwa rolne, transgraniczne UA/BY. Sąd Okręgowy. Od 149 zł netto.",
    h1: "Pomoc prawna online w Lublinie — e-Sąd (EPU), sprawy rolne i transgraniczne",
    introNarrative:
      "Lublin jest siedzibą Sądu Rejonowego Lublin-Zachód, w którym znajduje się ogólnopolskie elektroniczne postępowanie upominawcze (EPU) — tzw. „e-sąd”. Każdy nakaz zapłaty wydany w EPU w Polsce pochodzi z Lublina. Drugą specyfiką regionu jest dominacja rolnictwa — co generuje sprawy z zakresu ARiMR (dotacje, kary, zwroty), KOWR (obrót gruntami rolnymi), spadkowe gospodarstwa rolne (art. 1058 i n. KC), spory wspólników w spółkach rolnych. Bliskość granicy z Ukrainą i Białorusią przekłada się na rosnący segment spraw transgranicznych — alimenty, spadki, działalność gospodarcza obywateli UA w Polsce. e-kancelaria oferuje pomoc prawną online w sprawach mieszkańców Lubelszczyzny.",
    typicalCases: [
      "sprzeciwy od nakazów zapłaty w EPU (Lublin-Zachód) — po sprzeciwie postępowanie jest umarzane, a powód może wnieść pozew w zwykłym trybie",
      "spory z ARiMR o dopłaty bezpośrednie i kary (cofnięcie pomocy, ROŚ)",
      "sprawy z KOWR — prawo pierwokupu, naruszenie ustawy o kształtowaniu ustroju rolnego",
      "dziedziczenie gospodarstwa rolnego (art. 1058 KC, ograniczenia)",
      "alimenty transgraniczne (UA, BY)",
      "sprawy dotyczące zatrudnienia obywateli UA (oświadczenia, zezwolenia)",
      "rozwody mieszkańców Lublina i regionu, w tym z orzekaniem o winie rozkładu pożycia",
      "odwołania od wypowiedzenia i sprawy o zaległe wynagrodzenie pracowników zatrudnionych w Lublinie",
      "stwierdzenie nabycia spadku obejmującego gospodarstwa rolne na Lubelszczyźnie",
      "rozwód z orzekaniem o winie przy przemocy domowej, z wnioskiem o eksmisję małżonka ze wspólnego mieszkania w Lublinie",
      "rozwód mieszkańców Lublina, gdy jedno z małżonków pracuje na stałe w Wielkiej Brytanii lub Niemczech",
      "odwołanie od zwolnienia dyscyplinarnego pracownika lubelskiego zakładu produkcyjnego lub magazynu",
      "pozew o odszkodowanie za mobbing i o wynagrodzenie za nadgodziny w handlu i logistyce w Lublinie",
      "obrona dłużnika w egzekucji komorniczej prowadzonej przez kancelarie komornicze w Lublinie, także po windykacji polubownej funduszu",
      "apelacje i zażalenia w procesie cywilnym kierowane do Sądu Apelacyjnego w Lublinie",
      "sprzeciw od nakazu zapłaty wydanego przez sąd rejonowy w Lublinie w zwykłym postępowaniu upominawczym z pozwu banku lub pożyczkodawcy",
      "obrona przed windykacją i egzekucją komorniczą w Lublinie po nakazie z e-Sądu doręczonym na nieaktualny adres",
      "stwierdzenie nabycia spadku i dział gospodarstwa rolnego na Lubelszczyźnie, gdy tylko jeden ze spadkobierców je prowadzi",
    ],
    localCostsNarrative:
      "Sprzeciw od nakazu zapłaty z EPU jest wolny od opłaty. Po skutecznym sprzeciwie e-Sąd umarza postępowanie, a powód ma trzy miesiące na wniesienie pozwu do sądu właściwości ogólnej pozwanego — wtedy opłata uiszczona w EPU zalicza się na poczet opłaty od nowego pozwu (art. 19 ust. 2 pkt 2 UKSC; art. 505³⁷ § 2 KPC). Skarga do sądu administracyjnego na decyzję ARiMR podlega wpisowi — przy należności pieniężnej wpisowi stosunkowemu, w pozostałych sprawach stałemu (rozporządzenie w sprawie wysokości oraz szczegółowych zasad pobierania wpisu w postępowaniu przed sądami administracyjnymi). Wniosek o stwierdzenie nabycia gospodarstwa rolnego — 100 zł + ewentualnie wycena gruntu przez biegłego (3 000–6 000 zł). Pomoc prawna online w e-kancelaria.app od 149 zł netto.",
    faqs: [
      {
        question: "Mam nakaz zapłaty z e-Sądu w Lublinie — jak wnieść sprzeciw?",
        answer:
          "Sprzeciw wnosi się w terminie 2 tygodni od doręczenia nakazu (art. 480² § 2 pkt 1 KPC) do sądu, który wydał nakaz (art. 480³ § 1 KPC) — w EPU do Sądu Rejonowego Lublin-Zachód, w formie dostępnej w systemie e-Sądu. Sprzeciw powinien wskazywać, czy nakaz jest zaskarżany w całości czy w części, i przedstawiać zarzuty (art. 480³ § 2 KPC); do sprzeciwu w EPU nie dołącza się dowodów (art. 505³⁵ KPC). Po skutecznym sprzeciwie e-Sąd umarza postępowanie (art. 505³⁶ KPC), a powód może w ciągu trzech miesięcy wnieść pozew w zwykłym trybie (art. 505³⁷ § 2 KPC).",
      },
      {
        question: "Czy mogę dziedziczyć gospodarstwo rolne, jeśli nie mam wykształcenia rolniczego?",
        answer:
          "To zależy od podstawy dziedziczenia. Do dziedziczenia z ustawy gospodarstw rolnych obejmujących grunty rolne o powierzchni przekraczającej 1 ha stosuje się przepisy szczególne (art. 1058 KC) — gospodarstwo dziedziczą wtedy spadkobiercy spełniający warunki z art. 1059 KC (m.in. stale pracujący bezpośrednio przy produkcji rolnej, mający przygotowanie zawodowe do jej prowadzenia, małoletni lub uczący się, trwale niezdolni do pracy); przepisy te dotyczą dziedziczenia z ustawy, nie testamentowego. Ograniczenia ustawy o kształtowaniu ustroju rolnego (nabywcą nieruchomości rolnej może być co do zasady rolnik indywidualny, a w razie sprzedaży prawo pierwokupu przysługuje m.in. KOWR) nie dotyczą nabycia w drodze dziedziczenia (art. 2a ust. 1 i ust. 3 pkt 2 oraz art. 3 ust. 1 i 4 tej ustawy). Inaczej jest przy nabyciu w drodze kupna — nabywcą może być co do zasady rolnik indywidualny, chyba że nabywca jest osobą bliską zbywcy lub zachodzi inny wyjątek z ustawy.",
      },
      {
        question: "ARiMR cofa mi dopłaty za nieprzestrzeganie ROŚ — co robić?",
        answer:
          "Decyzja ARiMR o cofnięciu pomocy podlega odwołaniu do Prezesa ARiMR w terminie 14 dni. Po wyczerpaniu trybu administracyjnego — skarga do Wojewódzkiego Sądu Administracyjnego w Lublinie (ul. Sławinkowska 11) w terminie 30 dni. Skarga musi zawierać zarzuty naruszenia prawa materialnego lub procesowego — sąd nie zastępuje organu, ocenia legalność. Wpis od skargi zależy od przedmiotu zaskarżenia — przy należności pieniężnej jest to wpis stosunkowy, w pozostałych sprawach stały (rozporządzenie w sprawie wysokości oraz szczegółowych zasad pobierania wpisu w postępowaniu przed sądami administracyjnymi).",
      },
      {
        question: "Który sąd orzeka rozwód w Lublinie?",
        answer:
          "Sąd Okręgowy w Lublinie przy ul. Krakowskie Przedmieście 43, wydział cywilny-rodzinny. Lubelskie sądy rejonowe rozwodów nie orzekają, mimo że to właśnie w Lublinie działa Sąd Rejonowy Lublin-Zachód prowadzący elektroniczne postępowanie upominawcze dla całego kraju — te dwie rzeczy nie mają ze sobą nic wspólnego. O właściwości rozstrzyga ostatnie wspólne miejsce zamieszkania małżonków, o ile jedno z nich nadal tam mieszka.",
      },
      {
        question: "Ile czasu ma pracownik w Lublinie na odwołanie od wypowiedzenia?",
        answer:
          "Dwadzieścia jeden dni od doręczenia oświadczenia pracodawcy — ten sam okres obowiązuje przy wypowiedzeniu, przy rozwiązaniu bez wypowiedzenia i przy odmowie przyjęcia do pracy. Pozwy pracownicze rozpoznaje wydział pracy sądu rejonowego; sprawy o uznanie wypowiedzenia za bezskuteczne i o przywrócenie do pracy należą do sądów rejonowych bez względu na wartość przedmiotu sporu (art. 461 § 1¹ KPC). Pracownik wnoszący powództwo jest zwolniony z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC).",
      },
      {
        question: "Czy gospodarstwo rolne w spadku po mieszkańcu Lubelszczyzny dziedziczy się inaczej?",
        answer:
          "Tak, w zakresie dziedziczenia z ustawy. Do dziedziczenia z ustawy gospodarstw rolnych obejmujących grunty rolne o powierzchni przekraczającej 1 ha stosuje się przepisy szczególne (art. 1058 i nast. KC) — gospodarstwo dziedziczą spadkobiercy spełniający warunki z art. 1059 KC. Przy dziedziczeniu na podstawie testamentu te przepisy nie mają zastosowania. Ma to znaczenie praktyczne na Lubelszczyźnie, gdzie sprawy spadkowe po rolnikach bywają wszczynane po wielu latach od śmierci. Właściwy jest wydział cywilny sądu rejonowego ostatniego miejsca zwykłego pobytu zmarłego (art. 628 KPC).",
      },
      {
        question: "Ile trwa rozwód w Lublinie i czy muszę być na rozprawie?",
        answer:
          "Sprawę rozpoznaje Sąd Okręgowy w Lublinie. Zgodny rozwód bez orzekania o winie, bez sporu o dzieci, kończy się zwykle na pierwszej rozprawie — po kilku miesiącach od złożenia pozwu. Spór o winę, władzę rodzicielską lub kontakty wydłuża postępowanie o przesłuchania świadków i opinię biegłych. Sąd przesłuchuje oboje małżonków; przy pobycie za granicą można wnieść o przesłuchanie zdalne. Opłata od pozwu wynosi 600 zł, a przy rozwodzie orzeczonym na zgodny wniosek stron bez orzekania o winie sąd zwraca połowę opłaty po uprawomocnieniu wyroku (art. 79 ust. 1 pkt 3 lit. b UKSC).",
      },
      {
        question: "Zwolniono mnie dyscyplinarnie w Lublinie — co mogę zrobić i w jakim terminie?",
        answer:
          "Odwołanie do sądu pracy wnosi się w ciągu 21 dni od doręczenia oświadczenia o rozwiązaniu umowy (art. 264 § 2 Kodeksu pracy). Sądem właściwym jest wydział pracy sądu rejonowego w Lublinie — według siedziby pracodawcy albo miejsca wykonywania pracy, do wyboru pracownika (art. 461 KPC). Pracownik może żądać przywrócenia do pracy albo odszkodowania; sąd bada, czy przyczyna była prawdziwa, konkretna i czy zachowano miesięczny termin od dowiedzenia się o niej przez pracodawcę. Pracownik wnoszący powództwo jest zwolniony z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC).",
      },
      {
        question: "Komornik w Lublinie prowadzi egzekucję z dawnego długu — jak się bronić?",
        answer:
          "Najpierw sprawdzić, czy roszczenie nie uległo już przedawnieniu i czy tytuł nie zapadł zaocznie na adres, pod którym dłużnik nie mieszkał. Skarga na czynność komornika, wnoszona do niego w ciągu tygodnia i rozpoznawana przez sąd rejonowy nadzorujący kancelarię, dotyczy tylko prawidłowości samej czynności. Podważenie zasadności roszczenia wymaga powództwa przeciwegzekucyjnego, najlepiej z wnioskiem o zawieszenie egzekucji na czas jego rozpoznania.",
      },
      {
        question: "Kto rozpoznaje apelację w procesie cywilnym w Lublinie?",
        answer:
          "Dla wyroków lubelskich sądów rejonowych — Sąd Okręgowy w Lublinie przy ul. Krakowskie Przedmieście 43. Dla wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Lublinie przy ul. Obrońców Pokoju 1, którego obszar obejmuje także okręgi radomski i siedlecki. Pismo składa się w sądzie, który orzekał, po uprzednim wniosku o uzasadnienie złożonym w ciągu tygodnia od ogłoszenia.",
      },
      {
        question: "Nakaz zapłaty z Lublina — czy to zawsze e-Sąd i jak się od niego odwołać?",
        answer:
          "Nie zawsze. Sąd Rejonowy Lublin-Zachód prowadzi elektroniczne postępowanie upominawcze dla całego kraju, ale mieszkańcy Lublina dostają też zwykłe nakazy z sądów rejonowych właściwych dla swojej dzielnicy. W obu przypadkach sprzeciw wnosi się w dwa tygodnie od doręczenia (art. 480² § 2 pkt 1 KPC) do sądu, który wydał nakaz (art. 480³ § 1 KPC); w postępowaniu upominawczym bez opłaty. Po sprzeciwie z EPU powód ma trzy miesiące na wniesienie pozwu do sądu właściwości ogólnej pozwanego.",
      },
      {
        question: "Komornik w Lublinie egzekwuje nakaz z e-Sądu, o którym nic nie wiem — co można zrobić?",
        answer:
          "W EPU nakaz doręczony na adres, pod którym pozwany nie mieszkał, można podważyć: wniosek o przywrócenie terminu do sprzeciwu (art. 169 KPC) składa się w tydzień od dowiedzenia się o nakazie, razem ze sprzeciwem, do Sądu Rejonowego Lublin-Zachód; jednocześnie wnosi się o wstrzymanie wykonania nakazu. W EPU pozew powinien zawierać numer PESEL lub NIP pozwanego będącego osobą fizyczną (art. 505³² § 2 pkt 1 KPC), a nakaz uznaje się za doręczony po dwukrotnym awizowaniu tylko wtedy, gdy adres, pod którym pozostawiono zawiadomienia, jest zgodny z adresem ujawnionym w rejestrze PESEL (art. 505³⁴ § 1 KPC). Na czynności komornika przysługuje skarga do sądu rejonowego w Lublinie, przy którym działa, w terminie tygodnia (art. 767 KPC).",
      },
      {
        question: "Jak podzielić odziedziczone gospodarstwo rolne pod Lublinem — dział spadku między rodzeństwem?",
        answer:
          "Po stwierdzeniu nabycia spadku (sąd rejonowy właściwy dla ostatniego miejsca zwykłego pobytu zmarłego, opłata 100 zł) można wnieść o dział spadku. Sąd, dzieląc gospodarstwo, bierze pod uwagę, kto je prowadzi i ma kwalifikacje, i może przyznać je jednemu spadkobiercy ze spłatą pozostałych (art. 213–218 KC stosowane odpowiednio, art. 1070 KC); spłaty można rozłożyć na raty do dziesięciu lat. Zgodny dział możliwy jest u notariusza. Ograniczenia w obrocie ziemią rolną z ustawy o kształtowaniu ustroju rolnego nie dotyczą dziedziczenia ani działu spadku między spadkobiercami.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Lublinie", address: "ul. Krakowskie Przedmieście 43, 20-076 Lublin" },
      { name: "Sąd Rejonowy Lublin-Zachód (e-Sąd / EPU)", address: "ul. Krakowskie Przedmieście 78, 20-076 Lublin" },
    ],
    crossLinks: [
      { url: "/nakaz-zaplaty/lublin", label: "Sprzeciw od nakazu zapłaty w Lublinie" },
      { url: "/windykacja/lublin", label: "Windykacja w Lublinie" },
      { url: "/alimenty/lublin", label: "Alimenty w Lublinie" },
      { url: "/miasta/lodz", label: "Pomoc prawna w Łodzi (windykacja)" },
    ],
    schemaServiceTypes: [
      "sprzeciwy od nakazów zapłaty w EPU",
      "spory z ARiMR i KOWR",
      "dziedziczenie gospodarstwa rolnego",
      "alimenty transgraniczne (UA, BY)",
      "zatrudnienie obywateli UA",
    ],
    relatedCities: ["lodz", "bialystok"],
  } as CityProfile,

  bydgoszcz: {
    slug: "bydgoszcz",
    name: "Bydgoszcz",
    voivodeship: "kujawsko-pomorskie",
    population: 340_000,
    metaTitle: "Pomoc prawna online Bydgoszcz",
    metaDescription:
      "Pomoc prawna online w Bydgoszczy. Spory transportowe (CMR, Pakiet Mobilności), diety kierowców, prawo ochrony środowiska. Sąd Okręgowy. Od 149 zł netto.",
    h1: "Pomoc prawna online w Bydgoszczy — transport, CMR, prawo pracy kierowców",
    introNarrative:
      "Bydgoszcz pełni rolę głównego ośrodka logistyczno-transportowego północnej Polski centralnej — co przekłada się na charakterystyczne dla tutejszego SO sprawy: transportowe (CMR, krajowy przewóz drogowy), magazynowe (umowy składu — Bydgoska Strefa Inwestycyjna), spory z umów spedycji, sprawy z zakresu prawa pracy w branży transportowej (czas pracy kierowców, AETR, ETS Pakiet Mobilności). Region jest również ośrodkiem przemysłu chemicznego i papierniczego, co generuje sprawy z zakresu prawa ochrony środowiska (decyzje WIOŚ, opłaty za korzystanie ze środowiska). e-kancelaria świadczy pomoc prawną online dla przedsiębiorców i pracowników branży transportowej z Kujaw i Pomorza.",
    typicalCases: [
      "spory transportowe (CMR, ustawa o transporcie drogowym, ETS Pakiet Mobilności)",
      "spory dotyczące czasu pracy kierowców i wynagrodzeń (Mobility Package)",
      "umowy spedycji i składu (umowy magazynowe)",
      "sprawy z zakresu prawa ochrony środowiska (kary WIOŚ, opłaty za emisje)",
      "spory korporacyjne w branży chemicznej i papierniczej",
      "sprawy o zwrot diet kierowców (zmiany przepisów po wyroku TK)",
      "rozwody mieszkańców Bydgoszczy i powiatu, w tym z ustaleniem kontaktów przy rozdzielonym miejscu zamieszkania rodziców",
      "nakazy kierowane do mieszkańców Bydgoszczy przez wierzycieli masowych i nabywców portfeli wierzytelności",
      "alimenty na dziecko oraz ich podwyższenie po zmianie sytuacji rodzica mieszkającego w Bydgoszczy",
      "obrona dłużnika w egzekucji komorniczej prowadzonej przez kancelarie komornicze w Bydgoszczy",
      "stwierdzenie nabycia spadku i zachowek po mieszkańcach Bydgoszczy i regionu kujawsko-pomorskiego",
      "apelacje i zażalenia w procesie cywilnym od orzeczeń sądów bydgoskich",
      "alimenty na dziecko od kierowcy w transporcie międzynarodowym, którego dochód składa się z diet i ryczałtów",
      "alimenty na rodzica w podeszłym wieku od dorosłych dzieci mieszkających w Bydgoszczy i okolicach",
      "rozwód bez orzekania o winie z porozumieniem rodzicielskim, gdy dziecko ma zostać w Bydgoszczy, a drugi rodzic wyprowadza się do innego miasta",
      "rozwód z podziałem obowiązków wobec kredytu hipotecznego na mieszkanie w Bydgoszczy",
      "stwierdzenie nabycia spadku po rodzicach z Bydgoszczy, gdy nie ma testamentu, a rodzeństwo nie utrzymuje kontaktu",
      "zachowek dla pominiętego w testamencie dziecka po spadkodawcy z regionu kujawsko-pomorskiego",
      "apelacja od wyroku sądu rejonowego w Bydgoszczy w sprawie o zapłatę z faktury transportowej",
      "sprzeciw od wyroku zaocznego i wniosek o przywrócenie terminu po doręczeniu pisma na nieaktualny adres w Bydgoszczy",
    ],
    localCostsNarrative:
      "Sprawa o zaległe wynagrodzenie i diety kierowcy zawodowego — zwolnienie z opłat (sprawa pracownicza). Stawka minimalna pełnomocnika w sprawach o zaległe wynagrodzenie — 75% stawki z innych spraw (np. przy WPS 50 000 zł — minimalna stawka 2 700 zł). Sprawa o zwrot kosztów przejazdów (diety) — często wymaga opinii biegłego księgowego (3 000–6 000 zł) z analizą tachografu i kart drogowych. Pomoc prawna online w e-kancelaria.app od 149 zł netto.",
    faqs: [
      {
        question: "Kierowca pracuje na trasie międzynarodowej — gdzie pozywać o zaległe wynagrodzenie?",
        answer:
          "Pracownik może wybrać sąd właściwy: 1) sąd miejsca zamieszkania pozwanego (pracodawcy); 2) sąd, w którego obszarze praca jest, była lub miała być wykonywana (art. 461 § 1 KPC) — dla kierowcy międzynarodowego interpretuje się to jako miejsce, z którego rozpoczynał i kończył podróże (zwykle siedziba pracodawcy lub baza). Dla pracodawcy z siedzibą w Bydgoszczy właściwy będzie SO w Bydgoszczy lub SR w Bydgoszczy, Wydział Pracy.",
      },
      {
        question: "Jak liczyć diety dla kierowcy po wyroku TK i Pakiecie Mobilności?",
        answer:
          "Należności na pokrycie kosztów podróży służbowej kierowcy w przewozach krajowych ustala się według art. 21a ustawy o czasie pracy kierowców, który odsyła do art. 77⁵ § 3–5 Kodeksu pracy; dla przewozów międzynarodowych zasady wynikają z regulaminu wynagradzania, układu zbiorowego pracy lub umowy o pracę. Kierowcy międzynarodowi podlegają ponadto w określonych sytuacjach zasadom delegowania pracowników (Pakiet Mobilności UE), co może oznaczać obowiązek wypłaty wynagrodzenia minimalnego państwa przyjmującego (np. Niemcy — Mindestlohn). To często rodzi spory o niedopłatę.",
      },
      {
        question: "WIOŚ nałożył karę na zakład przemysłowy — co dalej?",
        answer:
          "Decyzja WIOŚ o nałożeniu administracyjnej kary pieniężnej podlega odwołaniu do Głównego Inspektora Ochrony Środowiska w terminie 14 dni. Po wyczerpaniu trybu administracyjnego — skarga do WSA w Bydgoszczy (ul. Jana Kazimierza 5) w terminie 30 dni. Wpis od skargi zależy od przedmiotu zaskarżenia — przy należności pieniężnej jest to wpis stosunkowy (rozporządzenie w sprawie wysokości oraz szczegółowych zasad pobierania wpisu w postępowaniu przed sądami administracyjnymi). W praktyce SO w Bydgoszczy często rozpoznaje również sprawy cywilne związane ze szkodami środowiskowymi.",
      },
      {
        question: "Który sąd orzeka rozwód w Bydgoszczy?",
        answer:
          "Sąd Okręgowy w Bydgoszczy przy ul. Wały Jagiellońskie 2, wydział cywilny. Sąd rejonowy rozwodów nie orzeka — przejmuje dopiero późniejsze sprawy o kontakty z dzieckiem i o podział majątku. O właściwości rozstrzyga ostatnie wspólne miejsce zamieszkania małżonków, jeżeli jedno z nich nadal tam mieszka. Gdy oboje wyprowadzili się z regionu, sprawa idzie do sądu miejsca zamieszkania strony pozwanej.",
      },
      {
        question: "Który sąd w Bydgoszczy rozpozna sprawę po nakazie?",
        answer:
          "Sąd Rejonowy w Bydgoszczy przy ul. Wały Jagiellońskie 4 przy roszczeniach do stu tysięcy złotych, powyżej tej wartości Sąd Okręgowy w Bydgoszczy. Gdy orzeczenie ma sygnaturę z oznaczeniem Nc-e, wydał je Sąd Rejonowy Lublin-Zachód w postępowaniu elektronicznym i tam kieruje się pierwsze pismo, choćby obie strony mieszkały w Bydgoszczy. Dwa tygodnie liczą się od doręczenia, nie od daty orzeczenia.",
      },
      {
        question: "Kiedy można wystąpić o podwyższenie alimentów na dziecko w Bydgoszczy?",
        answer:
          "Gdy od poprzedniego orzeczenia zmieniły się usprawiedliwione potrzeby dziecka albo możliwości zarobkowe rodzica — na przykład wraz z pójściem do szkoły, kosztami leczenia albo wzrostem dochodów zobowiązanego. Nie ma minimalnego odstępu czasu, liczy się sama zmiana okoliczności i jej udokumentowanie. Sprawę rozpoznaje wydział rodzinny Sądu Rejonowego w Bydgoszczy właściwy dla miejsca zamieszkania dziecka.",
      },
      {
        question: "Jak podważyć egzekucję komorniczą w Bydgoszczy?",
        answer:
          "Zależnie od tego, co jest wadliwe. Jeżeli błędna jest sama czynność komornika, służy skarga wnoszona do niego w ciągu tygodnia i rozpoznawana przez Sąd Rejonowy w Bydgoszczy. Jeżeli wadliwa jest podstawa egzekucji — orzeczenie doręczone na nieaktualny adres albo roszczenie już przedawnione — potrzebne jest powództwo przeciwegzekucyjne, wytaczane przed sąd rzeczowo właściwy, w którego okręgu prowadzi się egzekucję (art. 843 § 1 KPC).",
      },
      {
        question: "Ile czasu ma spadkobierca w Bydgoszczy na odrzucenie spadku?",
        answer:
          "Sześć miesięcy od dnia, w którym dowiedział się o swoim powołaniu — przy dziedziczeniu ustawowym zwykle od śmierci spadkodawcy, przy dalszych krewnych od chwili, gdy odrzucili go bliżsi. Oświadczenie składa się przed notariuszem albo w wydziale cywilnym Sądu Rejonowego w Bydgoszczy. Milczenie do końca tego okresu oznacza nabycie z dobrodziejstwem inwentarza, czyli odpowiedzialność za długi tylko do wartości masy.",
      },
      {
        question: "Kto rozpoznaje apelację od wyroku sądu w Bydgoszczy?",
        answer:
          "Od wyroków Sądu Rejonowego w Bydgoszczy — Sąd Okręgowy w Bydgoszczy. Od wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Gdańsku, bo Bydgoszcz należy do jego obszaru, a nie do apelacji poznańskiej. Pismo w obu wypadkach składa się w sądzie, który orzekał (art. 369 § 1 KPC), i dopiero on przekazuje akta wyżej. Warunkiem apelacji jest wcześniejszy wniosek o doręczenie wyroku z uzasadnieniem (art. 328 § 1 i art. 369 § 1 KPC).",
      },
      {
        question: "Ojciec dziecka jest kierowcą w transporcie — czy diety liczą się do alimentów w Bydgoszczy?",
        answer:
          "Sąd ocenia rzeczywiste możliwości zarobkowe (art. 135 § 1 KRO), a w transporcie diety i ryczałty stanowią zwykle większość wypłaty — sąd bierze je pod uwagę przy ustalaniu, ile rodzic może łożyć na dziecko. Warto przedstawić wyciągi z kilku miesięcy i umowę z pracodawcą. Pozew składa się do wydziału rodzinnego sądu rejonowego w Bydgoszczy właściwego dla miejsca zamieszkania dziecka; strona dochodząca alimentów nie płaci opłaty od pozwu.",
      },
      {
        question: "Co z kredytem na mieszkanie po rozwodzie w Bydgoszczy?",
        answer:
          "Rozwód nie zmienia umowy z bankiem — oboje byli małżonkowie odpowiadają za kredyt do jego spłaty, dopóki bank nie zgodzi się na przejęcie długu przez jedno z nich. Sąd Okręgowy w Bydgoszczy w wyroku rozwodowym może na wniosek dokonać podziału majątku wspólnego, jeśli nie wydłuży to postępowania; w praktyce podział z kredytem trafia zwykle do osobnej sprawy przed sądem rejonowym. Do czasu podziału warto spisać porozumienie o tym, kto płaci raty, bo spłacający może żądać rozliczenia.",
      },
      {
        question: "Zostałem pominięty w testamencie — czy należy mi się zachowek po rodzicu z Bydgoszczy?",
        answer:
          "Zstępnym, małżonkowi i rodzicom spadkodawcy przysługuje zachowek w wysokości połowy udziału, jaki przypadłby im przy dziedziczeniu ustawowym, a osobom małoletnim i trwale niezdolnym do pracy — dwóch trzecich (art. 991 KC). Roszczenie przedawnia się po pięciu latach od ogłoszenia testamentu (art. 1007 KC). Pozew o zachowek kieruje się według zasad ogólnych do sądu miejsca zamieszkania pozwanego (art. 27 KPC) — do sądu rejonowego, a przy wartości powyżej 100 000 zł do sądu okręgowego (art. 17 pkt 4 KPC).",
      },
      {
        question: "Wyrok zapadł pod moją nieobecność w Bydgoszczy — jak wnieść sprzeciw i apelację?",
        answer:
          "Od wyroku zaocznego pozwany wnosi sprzeciw w terminie dwóch tygodni od doręczenia (art. 344 KPC), do sądu, który wydał wyrok. Jeśli wyrok doręczono na nieaktualny adres i termin minął bez winy pozwanego, razem ze sprzeciwem składa się wniosek o przywrócenie terminu — w ciągu tygodnia od ustania przyczyny uchybienia (art. 169 KPC). Sprzeciw powinien zawierać wszystkie zarzuty i dowody, a opłata wynosi połowę opłaty od pozwu. Dalsze etapy: apelacja do Sądu Okręgowego w Bydgoszczy w dwa tygodnie od doręczenia wyroku z uzasadnieniem.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Bydgoszczy", address: "ul. Wały Jagiellońskie 4, 85-128 Bydgoszcz" },
    ],
    crossLinks: [
      { url: "/prawo-pracy/bydgoszcz", label: "Prawo pracy w Bydgoszczy" },
      { url: "/nakaz-zaplaty/bydgoszcz", label: "Sprzeciw od nakazu zapłaty w Bydgoszczy" },
      { url: "/windykacja/bydgoszcz", label: "Windykacja w Bydgoszczy" },
      { url: "/miasta/torun", label: "Pomoc prawna w Toruniu" },
    ],
    schemaServiceTypes: [
      "spory transportowe (CMR, Pakiet Mobilności)",
      "czas pracy kierowców i wynagrodzenia",
      "umowy spedycji i składu",
      "prawo ochrony środowiska (WIOŚ)",
      "spory korporacyjne w branży chemicznej",
    ],
    relatedCities: ["torun", "poznan"],
  } as CityProfile,

  bialystok: {
    slug: "bialystok",
    name: "Białystok",
    voivodeship: "podlaskie",
    population: 290_000,
    metaTitle: "Pomoc prawna online Białystok",
    metaDescription:
      "Pomoc prawna online w Białymstoku. Sprawy spadkowe i alimentacyjne transgraniczne (BY, LT, RU), szkody łowieckie, Natura 2000. Od 149 zł netto.",
    h1: "Pomoc prawna online w Białymstoku — sprawy transgraniczne, szkody łowieckie, Natura 2000",
    introNarrative:
      "Białystok jest najbardziej wysuniętym na wschód dużym ośrodkiem sądowym Polski — bliskość granicy z Białorusią (60 km) i Litwą (90 km) generuje znaczący segment spraw transgranicznych, w tym alimentacyjnych, spadkowych po obywatelach białoruskich, działalność gospodarczą podmiotów ze Wschodu w Polsce. Region podlaski to również lider w produkcji rolnej i leśnej, co przekłada się na sprawy z zakresu prawa rolnego (KOWR, ARiMR), leśnego (Lasy Państwowe), sprawy o szkody łowieckie (gospodarka łowiecka — wilki, łosie, dziki) oraz sprawy planowania przestrzennego w gminach z dużym udziałem obszarów chronionych (Puszcza Białowieska, Knyszyńska). e-kancelaria świadczy pomoc prawną online dla mieszkańców Podlasia.",
    typicalCases: [
      "sprawy spadkowe i alimentacyjne transgraniczne (BY, LT, RU)",
      "spory z KOWR i ARiMR dotyczące gruntów rolnych",
      "szkody łowieckie (płochanie zwierzyny, szkody w uprawach, wypadki)",
      "spory z Lasami Państwowymi (najem gruntów, gospodarka leśna)",
      "sprawy z zakresu obszarów chronionych (Natura 2000, parki narodowe)",
      "spory z zakresu zatrudnienia obywateli białoruskich i ukraińskich",
      "rozwody mieszkańców Białegostoku, w tym przy jednej ze stron przebywającej za granicą",
      "nakazy kierowane do mieszkańców Podlasia przez wierzycieli masowych",
      "obrona dłużnika w egzekucji komorniczej prowadzonej przez kancelarie komornicze w Białymstoku",
      "apelacje i zażalenia w procesie cywilnym kierowane do Sądu Apelacyjnego w Białymstoku",
      "rozwód, gdy jedno z małżonków jest obywatelem Białorusi lub Ukrainy i przebywa poza Polską",
      "rozwód bez orzekania o winie mieszkańców Białegostoku z ustaleniem kontaktów z dzieckiem w układzie tygodniowym",
      "sprzeciw od nakazu zapłaty wydanego przeciwko mieszkańcowi Podlasia z pozwu nabywcy wierzytelności za telefon lub raty za sprzęt",
      "wezwania do zapłaty i windykacja telefoniczna wobec mieszkańców Białegostoku prowadzona przez nabywców przedawnionych długów konsumenckich",
      "stwierdzenie nabycia spadku po rolniku z Podlasia, gdy część spadkobierców mieszka na Białorusi lub Litwie",
      "apelacja od wyroku sądu rejonowego w Białymstoku w sprawie o zapłatę i sprzeciw od wyroku zaocznego",
    ],
    localCostsNarrative:
      "Sprawa o odszkodowanie za szkody łowieckie — szkodę szacuje się na wniosek właściciela lub posiadacza gruntów składany do dzierżawcy albo zarządcy obwodu łowieckiego (art. 46 ust. 2–3 Prawa łowieckiego), a szczegółowy sposób i terminy zgłaszania szkód określa rozporządzenie wydane na podstawie art. 49 tej ustawy. Opłata sądowa od pozwu zależy od wartości sporu (art. 13 UKSC; przy wartości powyżej 20 000 zł — 5% tej wartości). Sprawa o alimenty zasądzane od obywatela BY mieszkającego w Polsce — strona dochodząca alimentów nie ponosi kosztów sądowych (art. 96 ust. 1 pkt 2 UKSC). Pomoc online w e-kancelaria.app od 149 zł netto.",
    faqs: [
      {
        question: "Zwierzyna zniszczyła mi uprawę lub pogłowie — kto płaci?",
        answer:
          "Odpowiedzialność zależy od gatunku zwierzyny: 1) dziki, łosie, jelenie, daniele i sarny — za szkody w uprawach i płodach rolnych odpowiada dzierżawca lub zarządca obwodu łowieckiego (art. 46 ust. 1 pkt 1 Prawa łowieckiego); 2) zwierzęta chronione — Skarb Państwa odpowiada za szkody wyrządzone przez żubry (w uprawach), wilki i rysie (w pogłowiu zwierząt gospodarskich), niedźwiedzie (w pasiekach, pogłowiu i uprawach) oraz bobry (w gospodarstwie rolnym, leśnym lub rybackim); oględzin, szacowania i wypłaty odszkodowania dokonuje regionalny dyrektor ochrony środowiska (art. 126 ust. 1 i 3 ustawy o ochronie przyrody). Wniosek o szacowanie szkody łowieckiej składa się do dzierżawcy lub zarządcy obwodu w terminie umożliwiającym jej oszacowanie (art. 46 ust. 3 i 5 Prawa łowieckiego); szczegółowe terminy zgłaszania szkód określa rozporządzenie. W sprawach spornych o wysokość odszkodowania za szkody od zwierząt chronionych orzekają sądy powszechne (art. 126 ust. 10 ustawy o ochronie przyrody).",
      },
      {
        question: "Jak ściągnąć alimenty od ojca dziecka mieszkającego na Białorusi?",
        answer:
          "Egzekucja alimentów z Białorusi zależy od umów dwustronnych o pomocy prawnej i od prawa białoruskiego. Procedura zwykle obejmuje: 1) uzyskanie polskiego wyroku alimentacyjnego; 2) wniosek o uznanie i wykonanie wyroku na Białorusi za pośrednictwem właściwych organów; 3) postępowanie egzekucyjne według prawa białoruskiego. Alternatywą jest egzekucja z majątku zobowiązanego położonego w Polsce, jeśli go posiada.",
      },
      {
        question: "Co z planem zagospodarowania w gminie objętej Naturą 2000?",
        answer:
          "Gminy z większością obszaru w Naturze 2000 (np. Białowieża, Hajnówka, Narewka) podlegają szczególnym ograniczeniom przy uchwalaniu MPZP. Decyzje wymagają oceny oddziaływania na obszar Natura 2000. Skargę na uchwałę w sprawie MPZP wnosi się do WSA w Białymstoku (ul. Sienkiewicza 84); termin zależy od rodzaju zaskarżanego aktu (art. 53 Prawa o postępowaniu przed sądami administracyjnymi). Odszkodowanie od gminy za skutki uchwalenia lub zmiany planu miejscowego — gdy korzystanie z nieruchomości stało się niemożliwe lub istotnie ograniczone — przewiduje art. 36 ust. 1 ustawy o planowaniu i zagospodarowaniu przestrzennym.",
      },
      {
        question: "Który sąd orzeka rozwód w Białymstoku?",
        answer:
          "Sąd Okręgowy w Białymstoku przy ul. Marii Skłodowskiej-Curie 1, wydział cywilny. Gdy jeden z małżonków mieszka poza Polską, sąd białostocki pozostaje właściwy, jeżeli to tu było ostatnie wspólne miejsce zamieszkania i druga strona nadal tu mieszka. Stronę przebywającą za granicą przesłuchuje się wtedy zdalnie albo w drodze pomocy prawnej — sama jej nieobecność nie wstrzymuje rozpoznania i nie przesądza o winie rozkładu pożycia.",
      },
      {
        question: "Który sąd w Białymstoku rozpozna sprawę po nakazie?",
        answer:
          "Sąd Rejonowy w Białymstoku przy ul. Mickiewicza 103 przy roszczeniach do stu tysięcy złotych, powyżej Sąd Okręgowy w Białymstoku. Jeżeli orzeczenie ma sygnaturę z oznaczeniem Nc-e, wydał je w postępowaniu elektronicznym Sąd Rejonowy Lublin-Zachód i pierwsze pismo idzie tam, mimo podlaskiego adresu obu stron. Dwa tygodnie liczy się od doręczenia; po tym czasie orzeczenie staje się tytułem dla komornika.",
      },
      {
        question: "Komornik w Białymstoku prowadzi egzekucję ze starego długu — czy da się ją zatrzymać?",
        answer:
          "Tak, jeżeli roszczenie uległo już przedawnieniu, a orzeczenie zapadło zaocznie na nieaktualny adres. Sama skarga na czynność komornika tego nie załatwi — ona dotyczy prawidłowości czynności, nie zasadności roszczenia. Właściwą drogą jest powództwo przeciwegzekucyjne przed sąd rzeczowo właściwy, w którego okręgu prowadzi się egzekucję (art. 843 § 1 KPC), poprzedzone wnioskiem o zawieszenie egzekucji. Dla należności okresowych okres przedawnienia wynosi trzy lata, dla roszczeń stwierdzonych prawomocnym orzeczeniem — sześć lat (art. 118 i art. 125 § 1 KC).",
      },
      {
        question: "Gdzie w Białymstoku wnosi się apelację od wyroku?",
        answer:
          "Do sądu, który wydał orzeczenie (art. 369 § 1 KPC). Dla wyroków Sądu Rejonowego w Białymstoku instancją odwoławczą jest Sąd Okręgowy w Białymstoku, dla wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Białymstoku przy ul. Mickiewicza 5. Warunkiem apelacji jest wcześniejszy wniosek o doręczenie wyroku z uzasadnieniem, który trzeba złożyć w ciągu tygodnia od ogłoszenia wyroku (art. 328 § 1 i art. 369 § 1 KPC).",
      },
      {
        question: "Małżonek mieszka za granicą — czy sąd w Białymstoku orzeknie rozwód?",
        answer:
          "Tak, jeśli małżonkowie mieli ostatnie wspólne miejsce zamieszkania w okręgu Sądu Okręgowego w Białymstoku i choć jedno z nich nadal tu mieszka (art. 41 KPC). Pozew doręcza się za granicę — do państw Unii przez rozporządzenie o doręczeniach, poza Unię przez konwencję haską lub drogą konsularną, co wydłuża sprawę o kilka miesięcy. Gdy adres małżonka jest nieznany, sąd ustanawia kuratora dla nieznanego z miejsca pobytu. Opłata od pozwu wynosi 600 zł.",
      },
      {
        question: "Nakaz zapłaty za dług z 2015 roku — czy mieszkaniec Białegostoku może jeszcze wnieść sprzeciw?",
        answer:
          "Sprzeciw wnosi się w dwa tygodnie od doręczenia nakazu (art. 480² § 2 KPC), bez względu na wiek długu. Roszczenia o raty i abonament przedawniają się po trzech latach, licząc do końca roku (art. 118 KC) — dług z 2015 r. jest przedawniony, chyba że w międzyczasie zapadł wyrok albo dłużnik uznał dług. Sąd bada przedawnienie wobec konsumenta z urzędu, ale w sprzeciwie warto je podnieść wprost i zażądać umowy oraz dowodu cesji. Sprzeciw w postępowaniu upominawczym jest wolny od opłaty; sprawę po nim rozpoznaje sąd rejonowy w Białymstoku.",
      },
      {
        question: "Windykator dzwoni codziennie w sprawie długu, którego nie pamiętam — jak to zatrzymać w Białymstoku?",
        answer:
          "Na piśmie zażądać wskazania podstawy długu i dokumentów nabycia wierzytelności oraz oświadczyć, że kontakt ma odbywać się wyłącznie listownie. Dług przedawniony (trzy lata dla usług i pożyczek, art. 118 KC) nie może być skutecznie dochodzony przed sądem wobec konsumenta — sąd bada to z urzędu. Nie należy podpisywać ugody ani wpłacać „na zgodę”, bo może to zostać uznane za uznanie roszczenia, które przerywa przedawnienie (art. 123 § 1 pkt 2 KC). Uporczywe nękanie można zgłosić do UOKiK i na policję (art. 190a Kodeksu karnego).",
      },
      {
        question: "Spadkobierca mieszka na Białorusi — czy sąd w Białymstoku przeprowadzi sprawę spadkową?",
        answer:
          "Tak, jeśli ostatnie miejsce zwykłego pobytu zmarłego było w Polsce, właściwy jest sąd rejonowy w Białymstoku (art. 628 KPC; opłata od wniosku 100 zł). Uczestnika za granicą sąd zawiadamia — do Białorusi przez umowę dwustronną o pomocy prawnej, na Litwę przez rozporządzenie o doręczeniach — a przy nieznanym adresie ustanawia kuratora. Spadkobierca za granicą musi zachować sześciomiesięczny termin (art. 1015 § 1 KC) i złożyć oświadczenie przed sądem lub notariuszem albo pisemnie z podpisem urzędowo poświadczonym (art. 1018 § 3 KC). Do gruntów rolnych stosuje się przy dziedziczeniu ustawowym art. 1058 i nast. KC.",
      },
      {
        question: "Jak wnieść apelację od wyroku sądu w Białymstoku i ile to kosztuje?",
        answer:
          "W tydzień od ogłoszenia wyroku składa się wniosek o doręczenie wyroku z uzasadnieniem (opłata 100 zł, art. 328 KPC). Apelację wnosi się w dwa tygodnie od doręczenia uzasadnienia (art. 369 § 1 KPC) za pośrednictwem sądu, który wydał wyrok: od sądu rejonowego do Sądu Okręgowego w Białymstoku, od sądu okręgowego do Sądu Apelacyjnego w Białymstoku. Opłata od apelacji równa jest opłacie od pozwu w tej sprawie. Strona bez pełnomocnika może wnieść o ustanowienie adwokata z urzędu wraz ze zwolnieniem od kosztów.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Białymstoku", address: "ul. Marii Skłodowskiej-Curie 1, 15-950 Białystok" },
    ],
    crossLinks: [
      { url: "/alimenty/bialystok", label: "Alimenty w Białymstoku" },
      { url: "/spadki/bialystok", label: "Sprawy spadkowe w Białymstoku" },
      { url: "/nakaz-zaplaty/bialystok", label: "Sprzeciw od nakazu zapłaty w Białymstoku" },
      { url: "/miasta/lublin", label: "Pomoc prawna w Lublinie (sprawy rolne)" },
    ],
    schemaServiceTypes: [
      "sprawy spadkowe i alimentacyjne transgraniczne",
      "spory z KOWR i ARiMR",
      "szkody łowieckie",
      "spory z Lasami Państwowymi",
      "sprawy obszarów chronionych Natura 2000",
    ],
    relatedCities: ["lublin", "bydgoszcz"],
  } as CityProfile,

  czestochowa: {
    slug: "czestochowa",
    name: "Częstochowa",
    voivodeship: "śląskie",
    population: 215_000,
    metaTitle: "Pomoc prawna online Częstochowa",
    metaDescription:
      "Pomoc prawna online w Częstochowie. Sąd Okręgowy w Częstochowie. Sprawy pracownicze (huta, przemysł), spadkowe, rozwody. Gotowe pisma od 149 zł netto.",
    h1: "Pomoc prawna online w Częstochowie — sprawy procesowe, pracownicze, spadkowe",
    introNarrative:
      "Częstochowa, druga co do wielkości aglomeracja województwa śląskiego, łączy charakter ośrodka turystyczno-pielgrzymkowego z silnym zapleczem przemysłowym (huta ISD Częstochowa, ArcelorMittal Poland, przemysł szklarski w okolicy). Sąd Okręgowy w Częstochowie obsługuje sprawy całego subregionu — od spraw pracowniczych w przemyśle hutniczym i szklarskim, przez sprawy odszkodowawcze za wypadki przy pracy, po sprawy z zakresu prawa konsumenckiego i windykacji. Charakterystyczne są również sprawy z zakresu obrotu nieruchomościami w obszarze chronionym Jury Krakowsko-Częstochowskiej (Parkowy Krajobraz Orlich Gniazd). e-kancelaria świadczy pomoc prawną online dla mieszkańców Częstochowy i okolicznych powiatów.",
    typicalCases: [
      "sprawy pracownicze w przemyśle hutniczym i szklarskim",
      "wypadki przy pracy i choroby zawodowe (huta, koksownia)",
      "sprawy konsumenckie i windykacja zobowiązań",
      "spory spadkowe — nieruchomości w obszarze chronionym Jury",
      "sprawy o naruszenie posiadania nieruchomości (turystyka, pielgrzymki)",
      "spory z zakresu prawa rodzinnego (rozwody, alimenty)",
      "nakazy kierowane do mieszkańców Częstochowy przez nabywców portfeli wierzytelności konsumenckich",
      "apelacje i zażalenia w procesie cywilnym od orzeczeń sądów częstochowskich",
      "sprzeciw od nakazu zapłaty za pożyczkę „chwilówkę” z odsetkami i prowizją przekraczającymi limity ustawowe",
      "nakaz zapłaty przeciwko mieszkańcowi Częstochowy za nieopłacone składki OC po sprzedaży samochodu bez wyrejestrowania",
      "apelacja od wyroku sądu rejonowego w Częstochowie w sprawie o odszkodowanie za wypadek przy pracy w hucie",
      "wniosek o uzasadnienie wyroku i zażalenie na postanowienie o kosztach w procesie cywilnym mieszkańców Częstochowy",
      "rozwód mieszkańców Częstochowy z uregulowaniem opieki nad dziećmi, gdy jeden z rodziców pracuje w systemie zmianowym w hucie",
      "pozew o alimenty na dziecko przeciwko rodzicowi zatrudnionemu w częstochowskim przemyśle hutniczym lub motoryzacyjnym",
      "stwierdzenie nabycia spadku po mieszkańcu Częstochowy, gdy spadkobiercy nie mogą ustalić, czy istnieje testament",
    ],
    localCostsNarrative:
      "Sprawy z zakresu prawa pracy i ubezpieczeń społecznych są wolne od opłat sądowych dla pracownika (art. 96 ust. 1 pkt 4 u.k.s.c.). Sprawa o odszkodowanie po wypadku przy pracy — opłata według art. 13 UKSC (przy wartości powyżej 20 000 zł — 5% wartości sporu), z możliwością zwolnienia od kosztów ze względu na sytuację materialną (art. 102 UKSC). Sprawa spadkowa — opłata 100 zł od pierwszego wnioskodawcy. Wydatki na opinie biegłych z zakresu medycyny pracy nie obciążają z góry pracownika zwolnionego od kosztów sądowych (art. 2 ust. 1 i art. 96 ust. 1 pkt 4 UKSC). Analiza online w e-kancelaria.app od 149 zł netto.",
    faqs: [
      {
        question: "Doznałem wypadku przy pracy w hucie — jakie świadczenia mi przysługują?",
        answer:
          "Po wypadku przy pracy uznanym za pracowniczy przysługują świadczenia z ZUS (jednorazowe odszkodowanie, renta z tytułu niezdolności do pracy) oraz roszczenia uzupełniające od pracodawcy (odszkodowanie i zadośćuczynienie z art. 444–445 KC). Sprawa o roszczenia uzupełniające — przed sądem rejonowym albo, przy wartości przedmiotu sporu powyżej 100 000 zł, okręgowym (art. 17 pkt 4 KPC), właściwym według przepisów KPC (np. dla siedziby pracodawcy w okręgu częstochowskim). Przedawnienie 3 lata od dnia, w którym poszkodowany dowiedział się o szkodzie i osobie zobowiązanej.",
      },
      {
        question: "Mam nieruchomość w obszarze chronionym Jury — jakie są ograniczenia spadkowe?",
        answer:
          "Nieruchomości w obrębie Parku Krajobrazowego Orlich Gniazd lub Załęczańskiego Parku Krajobrazowego nie podlegają szczególnym ograniczeniom dziedziczenia — spadkobiercy nabywają je na zasadach ogólnych KC. Ograniczenia dotyczą natomiast późniejszego zagospodarowania (zakaz nowej zabudowy bez zgody RDOŚ, ograniczenia w wycince drzew). Przy podziale spadku obejmującego takie nieruchomości warto uzyskać opinię biegłego rzeczoznawcy uwzględniającą ograniczenia konserwatorskie i przyrodnicze.",
      },
      {
        question: "Ile trwa sprawa o rozwód w Sądzie Okręgowym w Częstochowie?",
        answer:
          "Sprawy o rozwód bez orzekania o winie i bez sporu o dzieci kończą się zazwyczaj na 1–2 rozprawach w ciągu 4–8 miesięcy. Sprawy z orzekaniem o winie lub sporem o opiekę nad dziećmi mogą trwać 12–24 miesięcy w I instancji. Sąd Okręgowy w Częstochowie jest sądem właściwym ze względu na ostatnie wspólne miejsce zamieszkania małżonków na terenie okręgu częstochowskiego.",
      },
      {
        question: "Który sąd w Częstochowie rozpozna sprawę po nakazie?",
        answer:
          "Sąd Rejonowy w Częstochowie przy ul. Dąbrowskiego 23/35 przy roszczeniach do stu tysięcy złotych, powyżej tej wartości Sąd Okręgowy w Częstochowie. Sygnatura z oznaczeniem Nc-e wskazuje jednak nie na sąd częstochowski, lecz na Sąd Rejonowy Lublin-Zachód, który prowadzi postępowanie elektroniczne dla całego kraju — wtedy sprzeciw idzie do Lublina, a po skutecznym sprzeciwie e-Sąd umarza postępowanie i powód może w ciągu trzech miesięcy wnieść pozew w zwykłym trybie (art. 505³⁶ i art. 505³⁷ § 2 KPC).",
      },
      {
        question: "Kto rozpoznaje apelację od wyroku sądu w Częstochowie?",
        answer:
          "Od wyroków Sądu Rejonowego w Częstochowie — Sąd Okręgowy w Częstochowie przy ul. Dąbrowskiego 23/35. Od wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Katowicach, bo Częstochowa należy do obszaru apelacji katowickiej. Pismo składa się w sądzie, który orzekał, i to on przekazuje akta wyżej; wcześniej trzeba w ciągu tygodnia od ogłoszenia wystąpić o uzasadnienie.",
      },
      {
        question: "Nakaz zapłaty za chwilówkę w Częstochowie — co sprawdzić przed sprzeciwem?",
        answer:
          "W sprzeciwie, wnoszonym w dwa tygodnie od doręczenia (art. 480² § 2 KPC), warto zakwestionować pozaodsetkowe koszty kredytu — według obecnego brzmienia art. 36a ustawy o kredycie konsumenckim nie mogą przekraczać 10 proc. całkowitej kwoty kredytu plus 10 proc. rocznie, łącznie nie więcej niż 45 proc. (dla starszych umów należy sprawdzić brzmienie przepisów obowiązujące w dniu zawarcia umowy) — oraz odsetki powyżej maksymalnych. Sąd bada też z urzędu, czy roszczenie wobec konsumenta nie jest przedawnione. Sprzeciw składa się do sądu, który wydał nakaz; po sprzeciwie z e-Sądu postępowanie jest umarzane, a powód może wnieść pozew w zwykłym trybie (art. 505³⁶ i art. 505³⁷ KPC).",
      },
      {
        question: "Chcę wnieść apelację od wyroku sądu w Częstochowie — od czego zacząć?",
        answer:
          "W ciągu tygodnia od ogłoszenia wyroku składa się wniosek o doręczenie wyroku z uzasadnieniem, z opłatą 100 zł (art. 328 KPC). Od doręczenia uzasadnienia biegną dwa tygodnie na apelację (art. 369 § 1 KPC), którą wnosi się za pośrednictwem sądu pierwszej instancji. Od wyroku sądu rejonowego apelację rozpoznaje Sąd Okręgowy w Częstochowie, od wyroku sądu okręgowego — Sąd Apelacyjny w Katowicach. Apelacja musi wskazywać zaskarżony wyrok, zarzuty i wniosek o zmianę lub uchylenie.",
      },
      {
        question: "Ile kosztuje rozwód w Częstochowie i czy sąd może zwolnić z opłaty?",
        answer:
          "Opłata od pozwu o rozwód wynosi 600 zł; przy rozwodzie orzeczonym na zgodny wniosek stron bez orzekania o winie Sąd Okręgowy w Częstochowie zwraca połowę opłaty po uprawomocnieniu wyroku (art. 79 ust. 1 pkt 3 lit. b UKSC). Osoba, której nie stać na opłatę, może wnieść o zwolnienie od kosztów sądowych, dołączając oświadczenie o stanie rodzinnym, majątku i dochodach (art. 102 ustawy o kosztach sądowych w sprawach cywilnych). Do pozwu dołącza się odpisy aktów stanu cywilnego i zaświadczenie o zarobkach, jeśli żąda się alimentów na dzieci.",
      },
      {
        question: "Gdzie w Częstochowie złożyć pozew o alimenty na dziecko i co dołączyć?",
        answer:
          "Do wydziału rodzinnego sądu rejonowego w Częstochowie właściwego dla miejsca zamieszkania dziecka albo pozwanego (art. 27 i art. 32 KPC); strona dochodząca alimentów nie płaci opłaty od pozwu. Dołącza się odpis aktu urodzenia dziecka, zestawienie miesięcznych wydatków z dowodami (rachunki za przedszkole, leczenie, zajęcia) oraz to, co wiadomo o dochodach pozwanego. Wraz z pozwem warto wnieść o zabezpieczenie alimentów na czas procesu (art. 753 KPC), żeby dziecko dostawało pieniądze jeszcze przed wyrokiem.",
      },
      {
        question: "Nie wiem, czy zmarły z Częstochowy zostawił testament — jak to sprawdzić przed sprawą spadkową?",
        answer:
          "O tym, czy zmarły sporządził testament notarialny, można zasięgnąć informacji w kancelarii notarialnej. Testament własnoręczny może być w domu zmarłego; każdy, kto go ma, obowiązany jest złożyć go w sądzie spadku po dowiedzeniu się o śmierci (art. 646 KPC). Wniosek o stwierdzenie nabycia spadku składa się do sądu rejonowego w Częstochowie (opłata 100 zł); sąd spadku bada z urzędu, czy spadkodawca pozostawił testament, i wzywa do jego złożenia osobę, u której się on znajduje (art. 670 § 1 KPC). Zatajenie testamentu może skutkować niegodnością dziedziczenia (art. 928 KC).",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Częstochowie", address: "ul. Dąbrowskiego 23/35, 42-200 Częstochowa" },
    ],
    crossLinks: [
      { url: "/prawo-pracy/czestochowa", label: "Prawo pracy w Częstochowie" },
      { url: "/spadki/czestochowa", label: "Sprawy spadkowe w Częstochowie" },
      { url: "/rozwod/czestochowa", label: "Rozwód w Częstochowie" },
      { url: "/miasta/katowice", label: "Pomoc prawna w Katowicach" },
    ],
    schemaServiceTypes: [
      "sprawy pracownicze w przemyśle",
      "wypadki przy pracy i choroby zawodowe",
      "sprawy konsumenckie i windykacja",
      "spory spadkowe nieruchomości",
      "sprawy rodzinne (rozwody, alimenty)",
    ],
    relatedCities: ["katowice", "lodz"],
  } as CityProfile,

  torun: {
    slug: "torun",
    name: "Toruń",
    voivodeship: "kujawsko-pomorskie",
    population: 200_000,
    metaTitle: "Pomoc prawna online Toruń",
    metaDescription:
      "Pomoc prawna online w Toruniu. Sąd Okręgowy w Toruniu. Sprawy akademickie (UMK), spadkowe (Stare Miasto UNESCO), pracownicze, gospodarcze. Od 149 zł netto.",
    h1: "Pomoc prawna online w Toruniu — sprawy procesowe, akademickie, spadkowe",
    introNarrative:
      "Toruń łączy charakter dużego ośrodka akademickiego (Uniwersytet Mikołaja Kopernika — drugi co do wielkości uniwersytet w Polsce) z dziedzictwem historycznym (Stare Miasto wpisane na Listę UNESCO). Sąd Okręgowy w Toruniu rozpoznaje sprawy z całego regionu — w tym charakterystyczne sprawy dotyczące własności intelektualnej w środowisku akademickim, spory o staż naukowy i prawa autorskie pracowników naukowych, sprawy spadkowe obejmujące nieruchomości w obszarze konserwatorskim oraz sprawy gospodarcze podmiotów z branży biotech i farmaceutycznej (klaster wokół UMK Collegium Medicum w Bydgoszczy). e-kancelaria świadczy pomoc prawną online dla mieszkańców Torunia i okolicznych powiatów.",
    typicalCases: [
      "sprawy spadkowe nieruchomości w obszarze konserwatorskim (Stare Miasto UNESCO)",
      "spory pracownicze i o staż w środowisku akademickim (UMK)",
      "sprawy z zakresu prawa autorskiego pracowników naukowych",
      "spory gospodarcze podmiotów z branży biotech",
      "sprawy z zakresu prawa rodzinnego (rozwody, alimenty)",
      "windykacja należności konsumenckich i B2B",
      "nakazy kierowane do mieszkańców Torunia przez nabywców wierzytelności konsumenckich",
      "sprzeciw od nakazu zapłaty wydanego przeciwko studentowi w Toruniu za umowę najmu i zaległe media po wyprowadzce",
      "nakaz zapłaty w EPU z pozwu funduszu sekurytyzacyjnego o dług z karty kredytowej sprzed kilku lat",
      "rozwód mieszkańców Torunia, w tym pracowników i doktorantów UMK, z ustaleniem kontaktów z dzieckiem między dwoma miastami",
      "alimenty na studiujące dorosłe dziecko od rodzica, gdy nauka na UMK trwa, a dziecko nie jest jeszcze samodzielne",
      "stwierdzenie nabycia spadku i zachowek po mieszkańcu Torunia, gdy cały majątek został zapisany jednemu z dzieci w testamencie",
    ],
    localCostsNarrative:
      "Sprawa spadkowa obejmująca nieruchomość w obszarze UNESCO — opłata standardowa 100 zł od wniosku o stwierdzenie nabycia + ewentualnie koszt opinii konserwatorskiej (1 500–4 000 zł), jeśli sprawa wymaga oceny dopuszczalnych przekształceń. Sprawy pracownicze pracowników naukowych — zwolnienie z opłat sądowych. Sprawy o prawa autorskie z stosunku pracy — opłata od pozwu według art. 26a ust. 1 UKSC: od roszczenia pieniężnego w wysokości z art. 13–13d (przy wartości powyżej 20 000 zł — 5% tej wartości), od innego roszczenia stała, 300 zł. Pomoc prawna online w e-kancelaria.app od 149 zł netto.",
    faqs: [
      {
        question: "Komu przysługują prawa autorskie do publikacji naukowej powstałej na UMK?",
        answer:
          "Zgodnie z ustawą o prawie autorskim i prawach pokrewnych autorskie prawa osobiste chronią więź twórcy (pracownika naukowego) z utworem (art. 16). Autorskie prawa majątkowe do utworu stworzonego w wyniku wykonywania obowiązków ze stosunku pracy nabywa pracodawca (uczelnia) w granicach wynikających z celu umowy o pracę i zgodnego zamiaru stron (art. 12 ust. 1); w odniesieniu do utworu naukowego instytucji naukowej przysługuje ponadto pierwszeństwo opublikowania (art. 14 ust. 1). W praktyce wymaga to analizy umowy o pracę i regulaminów uczelni. Spory rozpoznaje SO w Toruniu, jeśli pracodawca jest podmiotem z okręgu.",
      },
      {
        question: "Czy mogę przekształcić kamienicę w Starym Mieście odziedziczoną w spadku?",
        answer:
          "Prace konserwatorskie, restauratorskie i roboty budowlane przy zabytku wpisanym do rejestru, a także zmiana przeznaczenia zabytku lub sposobu korzystania z niego wymagają pozwolenia wojewódzkiego konserwatora zabytków (art. 36 ust. 1 pkt 1 i 9 ustawy o ochronie zabytków i opiece nad zabytkami). Przy dziedziczeniu i podziale spadku obejmującym taką nieruchomość warto zlecić opinię, która oceni rzeczywistą wartość rynkową uwzględniającą koszty konserwatorskie — może ona znacząco różnić się od wartości katastralnej.",
      },
      {
        question: "Mieszkam w Toruniu, ale pracodawca ma siedzibę w innym mieście — gdzie wnieść pozew pracowniczy?",
        answer:
          "Pracownik może wybrać sąd właściwy (art. 461 § 1 KPC): 1) sąd ogólnie właściwy dla pracodawcy (jego siedziba); 2) sąd, w którego obszarze praca jest, była lub miała być wykonywana. Jeśli wykonujesz pracę zdalnie z Torunia, możesz wnieść pozew do SR w Toruniu, Wydział Pracy. Pracownik wnoszący powództwo jest zwolniony z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC).",
      },
      {
        question: "Który sąd w Toruniu rozpozna sprawę po nakazie?",
        answer:
          "Sąd Rejonowy w Toruniu przy ul. Fosa Staromiejska 12/14 przy roszczeniach do stu tysięcy złotych, powyżej tej wartości Sąd Okręgowy w Toruniu. Sygnatura z oznaczeniem Nc-e wskazuje Sąd Rejonowy Lublin-Zachód, który prowadzi elektroniczne postępowanie upominawcze dla całego kraju — wtedy pierwsze pismo idzie do Lublina, choćby obie strony mieszkały w Toruniu. Dwa tygodnie liczy się od doręczenia, nie od daty orzeczenia.",
      },
      {
        question: "Mam nakaz zapłaty w Toruniu — czy sprzeciw coś kosztuje i co w nim napisać?",
        answer:
          "Sprzeciw od nakazu w postępowaniu upominawczym jest wolny od opłaty; wnosi się go w dwa tygodnie od doręczenia (art. 480² § 2 KPC) do sądu, który wydał nakaz. Trzeba w nim wskazać, czy zaskarża się nakaz w całości czy w części, oraz podnieść zarzuty: przedawnienie, brak dowodu istnienia umowy, brak legitymacji nabywcy wierzytelności, zawyżone odsetki. Po sprzeciwie sąd — dla mieszkańca Torunia sąd rejonowy w Toruniu — wyznacza rozprawę i rozpoznaje sprawę od nowa.",
      },
      {
        question: "Który sąd orzeka rozwód w Toruniu i jakie dokumenty trzeba złożyć?",
        answer:
          "Sąd Okręgowy w Toruniu — jeśli małżonkowie mieli tu ostatnie wspólne miejsce zamieszkania i choć jedno nadal tu mieszka (art. 41 KPC). Pozew składa się w dwóch egzemplarzach z odpisem aktu małżeństwa, aktami urodzenia małoletnich dzieci, zaświadczeniem o zarobkach (przy alimentach) i dowodem opłaty 600 zł. Przy zgodnym rozwodzie warto dołączyć porozumienie rodzicielskie o opiece i kontaktach — sąd zwykle je uwzględnia, jeśli jest zgodne z dobrem dziecka.",
      },
      {
        question: "Czy dorosłemu dziecku studiującemu w Toruniu należą się alimenty od rodzica?",
        answer:
          "Tak, obowiązek alimentacyjny nie wygasa z osiągnięciem pełnoletności — trwa, dopóki dziecko nie jest w stanie utrzymać się samodzielnie, a nauka w trybie dziennym zwykle to uzasadnia (art. 133 § 1 KRO). Rodzic może uchylić się od alimentów, gdy dziecko nie dokłada starań, by się usamodzielnić, np. powtarza lata bez postępów. Pozew składa dorosłe dziecko we własnym imieniu do wydziału rodzinnego sądu rejonowego w Toruniu, bez opłaty. Sąd bierze pod uwagę koszty utrzymania i nauki oraz możliwości zarobkowe rodzica.",
      },
      {
        question: "Rodzic z Torunia zapisał wszystko bratu — czy mogę żądać zachowku?",
        answer:
          "Tak. Dziecko pominięte w testamencie ma prawo do zachowku — połowy tego, co dostałoby przy dziedziczeniu ustawowym, a jeśli jest małoletnie lub trwale niezdolne do pracy, dwóch trzecich (art. 991 KC). Roszczenie kieruje się do spadkobiercy testamentowego, najpierw wezwaniem do zapłaty, potem pozwem do sądu właściwego według miejsca zamieszkania pozwanego (art. 27 KPC) — rejonowego, a przy wartości ponad 100 000 zł okręgowego (art. 17 pkt 4 KPC). Termin przedawnienia to pięć lat od ogłoszenia testamentu (art. 1007 KC). Darowizny otrzymane za życia spadkodawcy zalicza się na poczet zachowku.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Toruniu", address: "ul. Piekary 51, 87-100 Toruń" },
    ],
    crossLinks: [
      { url: "/spadki/torun", label: "Sprawy spadkowe w Toruniu" },
      { url: "/prawo-pracy/torun", label: "Prawo pracy w Toruniu" },
      { url: "/rozwod/torun", label: "Rozwód w Toruniu" },
      { url: "/miasta/bydgoszcz", label: "Pomoc prawna w Bydgoszczy" },
    ],
    schemaServiceTypes: [
      "sprawy spadkowe nieruchomości UNESCO",
      "spory pracownicze w środowisku akademickim",
      "sprawy z zakresu prawa autorskiego",
      "spory gospodarcze biotech",
      "windykacja należności",
    ],
    relatedCities: ["bydgoszcz", "poznan"],
  } as CityProfile,

  gdynia: {
    slug: "gdynia",
    name: "Gdynia",
    voivodeship: "pomorskie",
    population: 245_000,
    metroArea: "Trójmiasto: 750 tys.",
    metaTitle: "Pomoc prawna online Gdynia",
    metaDescription:
      "Pomoc prawna online w Gdyni. Sprawy portowe i morskie (Port Gdynia), pracownicze załogowe, transportowe, korporacyjne. Sąd właściwy w Gdańsku. Od 149 zł netto.",
    h1: "Pomoc prawna online w Gdyni — port, sprawy morskie i portowe",
    introNarrative:
      "Gdynia, dynamicznie rozwijające się miasto Trójmiasta, koncentruje się wokół Portu Gdynia — jednego z dwóch największych portów morskich w Polsce. Sąd Okręgowy w Gdańsku (właściwy również dla Gdyni) obsługuje sprawy portowe i morskie, w tym spory pracownicze załogowe (stevedorzy, kierowcy reach-stackerów, dyspozytorzy portowi), umowy spedycji morskiej, sprawy z zakresu Konwencji Międzynarodowej o Pracy na Morzu (MLC 2006), sprawy demurrage i detention kontenerów oraz spory korporacyjne w branżach maritime services. Charakterystyczne są również sprawy dotyczące mieszkań służbowych i lokali zakładowych (Stocznia Marynarki Wojennej). e-kancelaria świadczy pomoc prawną online dla mieszkańców Gdyni i okolic.",
    typicalCases: [
      "sprawy pracownicze w sektorze portowym i logistyce morskiej",
      "spory z zakresu Konwencji MLC 2006 (Maritime Labour Convention)",
      "sprawy demurrage i detention kontenerów",
      "umowy spedycji morskiej i agencyjne",
      "spory korporacyjne podmiotów maritime services",
      "sprawy o mieszkania służbowe i lokale zakładowe",
      "rozwody mieszkańców Gdyni rozpoznawane w Gdańsku, w tym w rodzinach marynarzy",
      "nakazy kierowane do mieszkańców Gdyni przez nabywców wierzytelności konsumenckich",
      "alimenty na dziecko przy dochodach rodzica z portu, stoczni i kontraktów morskich",
      "obrona dłużnika w egzekucji komorniczej prowadzonej przez kancelarie komornicze w Gdyni",
      "stwierdzenie nabycia spadku po mieszkańcach Gdyni, w tym przy majątku obejmującym jednostki pływające",
      "apelacje w procesie cywilnym od orzeczeń Sądu Rejonowego w Gdyni",
      "alimenty na dziecko od marynarza z Gdyni zatrudnionego u zagranicznego armatora, z dochodem w walucie obcej",
      "zabezpieczenie alimentów na czas procesu, gdy rodzic zobowiązany jest na kontrakcie i przez miesiące nie ma go w kraju",
      "rozwód mieszkańców Gdyni bez orzekania o winie, z ustaleniem miejsca zamieszkania dziecka i kontaktów dostosowanych do rozkładu rejsów",
      "rozwód z orzekaniem o winie po długotrwałym rozstaniu, gdy jedno z małżonków założyło nową rodzinę poza Trójmiastem",
      "windykacja przedawnionych opłat za parkingi i abonamenty wobec mieszkańców Gdyni przez nabywców wierzytelności",
      "obrona przed egzekucją komorniczą w Gdyni z wynagrodzenia wypłacanego przez port lub stocznię",
      "sprzeciw od nakazu zapłaty wydanego przez Sąd Rejonowy w Gdyni z pozwu wspólnoty mieszkaniowej lub zarządcy o zaległe opłaty",
      "stwierdzenie nabycia spadku po marynarzu z Gdyni, gdy majątek obejmuje oszczędności na zagranicznych rachunkach i udział w jachcie",
    ],
    localCostsNarrative:
      "Sprawy pracownicze pracowników portowych — pracownik wnoszący powództwo jest zwolniony z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC). Sprawa o demurrage — opłata według art. 13 UKSC (typowo 500–4 000 zł). Sprawy spedycyjne — opłata według art. 13 UKSC, koszty zastępstwa wg WPS. Opinie biegłych z zakresu prawa morskiego — 3 000–8 000 zł, wynagrodzenie tłumacza przysięgłego za tłumaczenie dokumentacji obcojęzycznej (umowy frachtowe, konosamenty) zlecone prywatnie ustala umowa ze zleceniodawcą (art. 16 ust. 1 ustawy o zawodzie tłumacza przysięgłego). Pomoc online w e-kancelaria.app od 149 zł netto.",
    faqs: [
      {
        question: "Jakie prawa ma pracownik portowy w razie sporu z pracodawcą w Gdyni?",
        answer:
          "Pracownik sektora portowego ma takie same uprawnienia jak pracownik w innych branżach (KP), z dodatkowymi przepisami branżowymi (ustawa o pracy na morzu z 5 sierpnia 2015 r. w odniesieniu do marynarzy). Sprawy z zakresu prawa pracy rozpoznaje sąd rejonowy — wydział pracy (sprawy o uznanie wypowiedzenia za bezskuteczne i o przywrócenie do pracy zawsze, bez względu na wartość sporu — art. 461 § 1¹ KPC), a w pozostałych sprawach przy wartości przedmiotu sporu powyżej 100 000 zł — SO w Gdańsku (art. 17 pkt 4 KPC). Pracownik wnoszący powództwo jest zwolniony z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC). Wybór sądu — sąd siedziby pracodawcy lub sąd wykonywania pracy (port w Gdyni; art. 461 § 1 KPC).",
      },
      {
        question: "Statek przekroczył free time w Porcie Gdynia — jak egzekwować demurrage?",
        answer:
          "Termin przedawnienia roszczenia o demurrage zależy od rodzaju umowy (przewóz ładunku, czarter) i wynika z Kodeksu morskiego — bywa krótszy od ogólnego terminu z KC, np. dwa lata dla roszczeń z umowy czarteru na czas (art. 199 KM), dlatego należy go ustalić na podstawie konkretnej umowy. Pozew kieruje się do sądu właściwego według przepisów KPC (np. według siedziby pozwanego — art. 27 i art. 30 KPC, albo miejsca wykonania umowy — art. 34 KPC); sąd okręgowy (dla Gdyni — SO w Gdańsku) jest właściwy rzeczowo przy wartości sporu powyżej 100 000 zł (art. 17 pkt 4 KPC). Konieczne jest udokumentowanie: konosamentu, daty wydania kontenera, free time wg taryfy armatora, faktycznego czasu przestoju, stawki demurrage. Dokumenty obcojęzyczne wymagają tłumaczenia przysięgłego.",
      },
      {
        question: "Mam mieszkanie służbowe ze Stoczni Marynarki Wojennej — czy mogę je wykupić?",
        answer:
          "Mieszkania służbowe i lokale zakładowe podlegają odrębnym regulacjom i aktom wewnętrznym właściciela. Czy i na jakich warunkach najemca może wykupić mieszkanie, zależy od właściciela lokalu (zakładu pracy) i obowiązujących go przepisów. W razie odmowy lub sporu — sprawa przed sądem właściwym według przepisów KPC (m.in. według miejsca położenia nieruchomości). Warto przed wystąpieniem z roszczeniem przeanalizować akty wewnętrzne pracodawcy regulujące zasady wykupu.",
      },
      {
        question: "Dlaczego rozwód mieszkańca Gdyni rozpoznaje sąd w Gdańsku?",
        answer:
          "Bo w Gdyni nie ma sądu okręgowego, a rozwód orzeka wyłącznie sąd okręgowy. Gdynia podlega Sądowi Okręgowemu w Gdańsku przy ul. Nowe Ogrody 30/34 i tam trafia całe postępowanie, mimo że sprawy rodzinne niższej rangi, alimentacyjne i o władzę rodzicielską, rozpoznaje na miejscu Sąd Rejonowy w Gdyni. Rozprawy odbywają się w Gdańsku, co warto uwzględnić przy planowaniu obecności świadków.",
      },
      {
        question: "Który sąd w Gdyni rozpozna sprawę po nakazie?",
        answer:
          "Sąd Rejonowy w Gdyni przy placu Konstytucji 5, jeżeli wartość roszczenia nie przekracza stu tysięcy złotych; powyżej tej wartości sprawa trafia do Sądu Okręgowego w Gdańsku. Gdy orzeczenie wydał w postępowaniu elektronicznym Sąd Rejonowy Lublin-Zachód, sprzeciw idzie do Lublina; po skutecznym sprzeciwie e-Sąd umarza postępowanie, a powód może w ciągu trzech miesięcy wnieść pozew w zwykłym trybie (art. 505³⁶ i art. 505³⁷ § 2 KPC). Dwa tygodnie liczy się od doręczenia.",
      },
      {
        question: "Gdzie w Gdyni składa się sprawę o alimenty na dziecko?",
        answer:
          "W wydziale rodzinnym i nieletnich Sądu Rejonowego w Gdyni, właściwym dla miejsca zamieszkania dziecka. To jedna z tych spraw, których nie przenosi się do Gdańska — sąd rejonowy w Gdyni rozpoznaje je na miejscu niezależnie od wysokości świadczenia. Dochodzący alimentów nie wnosi opłaty sądowej, a wyrokowi zasądzającemu alimenty sąd z urzędu nadaje rygor natychmiastowej wykonalności (art. 333 § 1 pkt 1 KPC).",
      },
      {
        question: "Do którego sądu w Gdyni wnosi się skargę na komornika?",
        answer:
          "Skargę składa się u samego komornika, który prowadzi egzekucję, w ciągu tygodnia od czynności, a rozpoznaje ją Sąd Rejonowy w Gdyni jako sąd nadzorujący daną kancelarię. Zajęcie rachunku bankowego pozostawia kwotę wolną odpowiadającą 75 procent minimalnego wynagrodzenia, odnawianą co miesiąc. Gdy egzekucja opiera się na orzeczeniu, o którym dłużnik nie wiedział, samą skargą sprawy się nie zamknie — potrzebne jest powództwo przeciwegzekucyjne.",
      },
      {
        question: "Gdzie w Gdyni złożyć wniosek o stwierdzenie nabycia spadku?",
        answer:
          "W wydziale cywilnym Sądu Rejonowego w Gdyni, właściwym dla ostatniego miejsca zwykłego pobytu zmarłego. Jeżeli w masie znajduje się jacht albo inna jednostka wpisana do rejestru, po orzeczeniu potrzebna jest jeszcze zmiana wpisu w rejestrze prowadzonym przez izbę morską lub polski związek żeglarski. Rozdzielenie udziałów między spadkobierców wymaga odrębnego postępowania o dział spadku.",
      },
      {
        question: "Kto rozpoznaje apelację od wyroku sądu w Gdyni?",
        answer:
          "Sąd Okręgowy w Gdańsku, bo Gdynia nie ma własnego sądu okręgowego. Apelację wnosi się do sądu, który wydał wyrok, czyli do Sądu Rejonowego w Gdyni przy placu Konstytucji 5 (art. 369 § 1 KPC); termin zachowuje także wniesienie jej wprost do sądu drugiej instancji (art. 369 § 3 KPC). Wcześniej trzeba wystąpić o doręczenie wyroku z uzasadnieniem, w ciągu tygodnia od ogłoszenia (art. 328 § 1 KPC); dwutygodniowy termin na apelację biegnie od doręczenia wyroku z uzasadnieniem (art. 369 § 1 KPC).",
      },
      {
        question: "Rodzic dziecka jest w rejsie przez pół roku — jak uzyskać alimenty w Gdyni?",
        answer:
          "Pozew składa się do wydziału rodzinnego Sądu Rejonowego w Gdyni, właściwego dla miejsca zamieszkania dziecka (art. 32 KPC). Razem z pozwem warto wnieść o zabezpieczenie alimentów na czas procesu (art. 753 KPC) — sąd może je przyznać bez rozprawy, a postanowienie jest wykonalne od razu. Nieobecność pozwanego nie wstrzymuje sprawy: doręczenia idą na adres w kraju, a sąd może przesłuchać go zdalnie. Dochód w walucie obcej sąd przelicza według kursu NBP.",
      },
      {
        question: "Ile kosztuje rozwód mieszkańca Gdyni i gdzie składa się pozew?",
        answer:
          "Pozew o rozwód mieszkańców Gdyni rozpoznaje Sąd Okręgowy w Gdańsku — Gdynia należy do jego okręgu, a sądem właściwym jest sąd ostatniego wspólnego miejsca zamieszkania małżonków, jeśli choć jedno z nich nadal tu mieszka (art. 41 KPC). Opłata od pozwu wynosi 600 zł; przy rozwodzie orzeczonym na zgodny wniosek stron bez orzekania o winie sąd zwraca połowę opłaty po uprawomocnieniu wyroku (art. 79 ust. 1 pkt 3 lit. b UKSC). Osoba w trudnej sytuacji może wnieść o zwolnienie od kosztów, dołączając oświadczenie o stanie rodzinnym i majątku.",
      },
      {
        question: "Komornik w Gdyni zajął pensję — ile może potrącić i gdzie się odwołać?",
        answer:
          "Z wynagrodzenia za pracę komornik potrąca do połowy przy zwykłych długach i do trzech piątych przy alimentach (art. 87 § 3 Kodeksu pracy), a przy zwykłych długach kwota wolna wynosi minimalne wynagrodzenie netto (art. 87¹ § 1 pkt 1 Kodeksu pracy). Na czynności komornika przysługuje skarga do Sądu Rejonowego w Gdyni, przy którym komornik działa, w terminie tygodnia (art. 767 KPC). Jeśli dług się przedawnił zanim powstał tytuł wykonawczy albo już po nim, można wnieść powództwo o pozbawienie tytułu wykonalności (art. 840 KPC).",
      },
      {
        question: "Wspólnota z Gdyni uzyskała nakaz zapłaty za zaległości — czy mogę go zakwestionować?",
        answer:
          "Tak, sprzeciwem wniesionym w dwa tygodnie od doręczenia (art. 480² § 2 KPC) do Sądu Rejonowego w Gdyni, bez opłaty w postępowaniu upominawczym. W sprzeciwie kwestionuje się wysokość naliczeń — warto zażądać uchwał wspólnoty o wysokości zaliczek i rozliczeń mediów — oraz podnosi przedawnienie: opłaty za lokal to świadczenia okresowe przedawniające się po trzech latach (art. 118 KC). Po sprzeciwie nakaz traci moc, a sąd rozpoznaje sprawę na rozprawie.",
      },
      {
        question: "Zmarły z Gdyni miał konto za granicą — czy polski sąd obejmie je sprawą spadkową?",
        answer:
          "Tak. Jeśli zmarły miał ostatnie zwykłe miejsce pobytu w Gdyni, Sąd Rejonowy w Gdyni stwierdza nabycie całego spadku, także majątku za granicą (rozporządzenie 650/2012), a spadkobiercy mogą uzyskać europejskie poświadczenie spadkowe, którym wykażą prawa przed bankiem w innym państwie UE. Poza Unią bank może wymagać własnej procedury. Wniosek o stwierdzenie nabycia spadku kosztuje 100 zł; jacht zarejestrowany w polskim rejestrze przechodzi na spadkobierców z chwilą otwarcia spadku, a zmianę wpisuje się na podstawie prawomocnego postanowienia.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Rejonowy w Gdyni", address: "pl. Konstytucji 5, 81-369 Gdynia" },
      { name: "Sąd Okręgowy w Gdańsku (II instancja / sprawy gospodarcze)", address: "ul. Nowe Ogrody 30/34, 80-803 Gdańsk" },
    ],
    crossLinks: [
      { url: "/prawo-pracy/gdynia", label: "Prawo pracy w Gdyni" },
      { url: "/spadki/gdynia", label: "Sprawy spadkowe w Gdyni" },
      { url: "/nakaz-zaplaty/gdynia", label: "Sprzeciw od nakazu zapłaty w Gdyni" },
      { url: "/miasta/gdansk", label: "Pomoc prawna w Gdańsku (Izba Morska)" },
    ],
    schemaServiceTypes: [
      "sprawy pracownicze w sektorze portowym",
      "spory MLC 2006",
      "sprawy demurrage i detention",
      "umowy spedycji morskiej",
      "spory korporacyjne maritime services",
    ],
    relatedCities: ["gdansk", "szczecin"],
  } as CityProfile,

  radom: {
    slug: "radom",
    name: "Radom",
    voivodeship: "mazowieckie",
    population: 210_000,
    metaTitle: "Pomoc prawna online Radom",
    metaDescription:
      "Pomoc prawna online w Radomiu. Sąd Okręgowy w Radomiu. Sprawy pracownicze (przemysł zbrojeniowy, lotniczy), spadkowe, gospodarcze. Od 149 zł netto.",
    h1: "Pomoc prawna online w Radomiu — sprawy procesowe, pracownicze, przemysłowe",
    introNarrative:
      "Radom jest największym ośrodkiem miejskim w południowej części Mazowsza, z silną tradycją przemysłową — Fabryka Broni „Łucznik”, lotnisko wojskowe i cywilne Radom-Sadków (Air Show), zakłady tytoniowe, przemysł obuwniczy. Sąd Okręgowy w Radomiu rozpoznaje sprawy z całego subregionu radomskiego — w tym charakterystyczne sprawy pracownicze w przemyśle zbrojeniowym i lotniczym, sprawy odszkodowawcze za wypadki przy pracy w zakładach produkcyjnych oraz sprawy z zakresu prawa pracy delegowanych pracowników na bazach NATO (Powidz, Łask). Region radomski to również duży obszar rolny — występują sprawy z zakresu obrotu gruntami rolnymi (KOWR) i dopłat ARiMR. e-kancelaria świadczy pomoc prawną online dla mieszkańców Radomia i powiatów sąsiednich.",
    typicalCases: [
      "sprawy pracownicze w przemyśle zbrojeniowym i lotniczym",
      "wypadki przy pracy w zakładach produkcyjnych",
      "spory pracownicze w sektorze obronności (klauzule poufności)",
      "sprawy spadkowe nieruchomości rolnych",
      "windykacja należności konsumenckich i B2B",
      "sprawy z zakresu prawa rodzinnego (rozwody, alimenty)",
      "nakazy kierowane do mieszkańców Radomia i powiatu przez wierzycieli masowych",
      "apelacje i zażalenia w procesie cywilnym od orzeczeń sądów radomskich",
      "rozwód mieszkańców Radomia z ustaleniem alimentów i kontaktów, gdy jeden z rodziców dojeżdża do pracy w Warszawie",
      "sprzeciw od nakazu zapłaty wydanego przez sąd rejonowy w Radomiu z pozwu pożyczkodawcy lub nabywcy wierzytelności",
      "pozew o alimenty na dziecko przeciwko rodzicowi z Radomia zatrudnionemu za granicą lub w delegacji, z wnioskiem o zabezpieczenie na czas procesu",
      "obrona przed windykacją przedawnionych rat za sprzęt AGD i pożyczek pozabankowych wobec mieszkańców Radomia",
      "odwołanie od wypowiedzenia i pozew o zaległe wynagrodzenie pracownika radomskich zakładów produkcyjnych i handlu",
      "stwierdzenie nabycia spadku po mieszkańcu Radomia obejmującego dom i grunt rolny, gdy spadkobiercy chcą sprzedać nieruchomość",
      "apelacja od wyroku sądu rejonowego w Radomiu w sprawie o zapłatę oraz sprzeciw od wyroku zaocznego",
    ],
    localCostsNarrative:
      "Sprawy pracownicze — pracownik wnoszący powództwo jest zwolniony z kosztów sądowych (art. 96 ust. 1 pkt 4 UKSC). Sprawa o odszkodowanie po wypadku przy pracy — opłata według art. 13 UKSC (przy wartości powyżej 20 000 zł — 5% wartości sporu), z możliwością zwolnienia od kosztów ze względu na sytuację materialną (art. 102 UKSC). Sprawa spadkowa obejmująca gospodarstwo rolne — opłata 100 zł od wniosku, ewentualnie wycena gospodarstwa przez biegłego (3 000–6 000 zł, zależnie od skali). Wydatki na opinię biegłego z zakresu medycyny pracy nie obciążają z góry pracownika zwolnionego od kosztów sądowych (art. 2 ust. 1 i art. 96 ust. 1 pkt 4 UKSC). Pomoc online w e-kancelaria.app od 149 zł netto.",
    faqs: [
      {
        question: "Doznałem wypadku w Fabryce Broni — jakie świadczenia mi przysługują?",
        answer:
          "Po wypadku przy pracy uznanym za pracowniczy przysługują świadczenia z ZUS (jednorazowe odszkodowanie zgodne z ustawą o świadczeniach z tytułu wypadków przy pracy, renta z tytułu niezdolności do pracy) oraz roszczenia uzupełniające od pracodawcy (odszkodowanie i zadośćuczynienie z art. 444–445 KC). W zakładach o szczególnym charakterze (przemysł zbrojeniowy) procedura jest dodatkowo regulowana wewnętrznymi zarządzeniami — warto zachować dokumentację BHP, protokoły powypadkowe i opinie biegłych. Spór sądowy — przed sądem rejonowym w Radomiu albo, przy wartości sporu powyżej 100 000 zł, okręgowym (art. 17 pkt 4 KPC).",
      },
      {
        question: "Czy mogę pracować w branży zbrojeniowej po objęciu klauzulą poufności?",
        answer:
          "Obowiązek zachowania w tajemnicy informacji, których ujawnienie mogłoby narazić pracodawcę na szkodę, wynika z Kodeksu pracy (art. 100 § 2 pkt 4), a zakaz konkurencji — z art. 101¹–101⁴ KP. Zakaz konkurencji po ustaniu stosunku pracy wymaga: 1) umowy zawartej na piśmie pod rygorem nieważności (art. 101³); 2) odszkodowania nie niższego niż 25% wynagrodzenia otrzymanego przed ustaniem stosunku pracy, za okres obowiązywania zakazu (art. 101² § 3); 3) określenia okresu obowiązywania zakazu (art. 101² § 1). Gdy pracodawca nie wypłaca odszkodowania, zakaz przestaje obowiązywać (art. 101² § 2). W branży zbrojeniowej dodatkowo obowiązują przepisy ustawy o ochronie informacji niejawnych — pracownik może być pociągnięty do odpowiedzialności karnej za ujawnienie informacji niejawnych nawet po zakończeniu stosunku pracy.",
      },
      {
        question: "Dziedziczę gospodarstwo rolne pod Radomiem — co dalej?",
        answer:
          "Do dziedziczenia z ustawy gospodarstw rolnych obejmujących grunty rolne o powierzchni przekraczającej 1 ha stosuje się przepisy szczególne (art. 1058 KC) — gospodarstwo dziedziczą wtedy spadkobiercy spełniający warunki z art. 1059 KC; przy dziedziczeniu testamentowym te przepisy nie mają zastosowania. Ograniczenia ustawy o kształtowaniu ustroju rolnego i prawo pierwokupu KOWR (przy sprzedaży) nie dotyczą nabycia w drodze dziedziczenia (art. 2a ust. 3 pkt 2 i art. 3 ust. 1 i 4 tej ustawy). Wniosek o stwierdzenie nabycia spadku składa się do sądu rejonowego ostatniego miejsca zwykłego pobytu spadkodawcy (art. 628 KPC) — dla mieszkańców powiatu radomskiego jest to SR w Radomiu. Opłata 100 zł. Jeśli planowana jest sprzedaż gospodarstwa po nabyciu — wówczas ograniczenia KOWR obowiązują.",
      },
      {
        question: "Który sąd w Radomiu rozpozna sprawę po nakazie?",
        answer:
          "Sąd Rejonowy w Radomiu przy ul. Warszawskiej 1 przy roszczeniach do stu tysięcy złotych, powyżej Sąd Okręgowy w Radomiu przy ul. Marszałka Józefa Piłsudskiego 10. Radom ma własny sąd okręgowy, więc sprawy o wyższej wartości nie idą do Warszawy. Sygnatura z oznaczeniem Nc-e oznacza natomiast postępowanie elektroniczne prowadzone przez Sąd Rejonowy Lublin-Zachód i tam kieruje się pierwsze pismo.",
      },
      {
        question: "Kto rozpoznaje apelację od wyroku sądu w Radomiu?",
        answer:
          "Od wyroków Sądu Rejonowego w Radomiu — Sąd Okręgowy w Radomiu. Od wyroków sądu okręgowego wydanych w pierwszej instancji — Sąd Apelacyjny w Lublinie, bo radomski okręg należy do apelacji lubelskiej, a nie warszawskiej; to najczęstsza pomyłka przy adresowaniu pism z tego regionu. W obu wypadkach pismo składa się w sądzie, który orzekał, po uprzednim wniosku o uzasadnienie złożonym w ciągu tygodnia od ogłoszenia.",
      },
      {
        question: "Który sąd orzeka rozwód w Radomiu i ile trwa sprawa?",
        answer:
          "Sąd Okręgowy w Radomiu — właściwy, gdy małżonkowie mieli tu ostatnie wspólne miejsce zamieszkania i choć jedno z nich nadal mieszka w okręgu (art. 41 KPC). Opłata od pozwu wynosi 600 zł; przy rozwodzie bez orzekania o winie połowa wraca po uprawomocnieniu wyroku. Rozwód zgodny kończy się zwykle na pierwszej rozprawie kilka miesięcy po pozwie; spór o winę albo o władzę rodzicielską wymaga świadków lub opinii biegłych i wydłuża sprawę do roku i dłużej.",
      },
      {
        question: "Mam nakaz zapłaty z sądu w Radomiu — ile mam czasu i czy sprzeciw coś kosztuje?",
        answer:
          "W postępowaniu upominawczym — dwa tygodnie od doręczenia (art. 480² § 2 pkt 1 KPC); w postępowaniu nakazowym zarzuty wnosi się w ciągu miesiąca (art. 480² § 2 pkt 3 KPC). Sprzeciw od nakazu w postępowaniu upominawczym jest wolny od opłaty; od zarzutów od nakazu w postępowaniu nakazowym (z weksla, uznania długu) pobiera się 3/4 opłaty od pozwu (art. 19 ust. 4 UKSC). Pismo składa się do sądu, który wydał nakaz. Trzeba w nim podnieść wszystkie zarzuty: przedawnienie (trzy lata do końca roku, art. 118 KC), brak dowodu cesji, zawyżone koszty pożyczki. Po sprzeciwie sąd rejonowy w Radomiu wyznacza rozprawę.",
      },
      {
        question: "Gdzie w Radomiu składa się pozew o alimenty i czy trzeba płacić?",
        answer:
          "Do wydziału rodzinnego sądu rejonowego w Radomiu — właściwego dla miejsca zamieszkania dziecka albo pozwanego (art. 27 i art. 32 KPC). Strona dochodząca alimentów nie płaci opłaty od pozwu (art. 96 ust. 1 pkt 2 ustawy o kosztach sądowych). Do pozwu dołącza się akt urodzenia dziecka i zestawienie miesięcznych wydatków z dowodami. Wraz z pozwem można wnieść o zabezpieczenie alimentów (art. 753 KPC) — sąd rozpoznaje je bez rozprawy, a postanowienie jest wykonalne od razu.",
      },
      {
        question: "Firma windykacyjna z Radomia grozi sądem za dług sprzed sześciu lat — czy może wygrać?",
        answer:
          "Dług z rat i pożyczek przedawnia się po trzech latach, licząc do końca roku kalendarzowego (art. 118 KC); po tym terminie sąd z urzędu oddala powództwo przeciwko konsumentowi (art. 117 § 2¹ KC), chyba że dłużnik w międzyczasie uznał dług lub zapadł już wyrok. Nie należy podpisywać ugód ani wpłacać drobnych kwot — może to zostać uznane za uznanie roszczenia, które przerywa przedawnienie (art. 123 § 1 pkt 2 KC). Jeśli mimo to przyjdzie nakaz zapłaty, sprzeciw wnosi się w dwa tygodnie do sądu rejonowego w Radomiu.",
      },
      {
        question: "Pracodawca w Radomiu zalega z wynagrodzeniem od dwóch miesięcy — co mogę zrobić?",
        answer:
          "Niewypłacanie wynagrodzenia w terminie może stanowić ciężkie naruszenie podstawowych obowiązków wobec pracownika — pracownik może wtedy rozwiązać umowę bez wypowiedzenia (art. 55 § 1¹ Kodeksu pracy) i żądać odszkodowania w wysokości wynagrodzenia za okres wypowiedzenia. O zaległą pensję pozywa się do wydziału pracy sądu rejonowego w Radomiu (siedziba pracodawcy lub miejsce pracy, art. 461 KPC), bez opłaty od pozwu (art. 96 ust. 1 pkt 4 UKSC); roszczenie przedawnia się po trzech latach (art. 291 KP). Równolegle można złożyć skargę do Państwowej Inspekcji Pracy, która wydaje nakaz wypłaty.",
      },
      {
        question: "Chcemy sprzedać dom po rodzicach w Radomiu — jak przeprowadzić sprawę spadkową?",
        answer:
          "Najpierw stwierdzenie nabycia spadku w sądzie rejonowym w Radomiu (ostatnie miejsce zwykłego pobytu zmarłego, art. 628 KPC; opłata 100 zł) albo akt poświadczenia dziedziczenia u notariusza. Następnie zgłoszenie nabycia do urzędu skarbowego w sześć miesięcy od uprawomocnienia — w najbliższej rodzinie daje zwolnienie z podatku. Sprzedaż przed upływem pięciu lat od nabycia przez spadkodawcę może rodzić PIT; okres liczy się od nabycia przez zmarłego, nie przez spadkobierców. Wszyscy spadkobiercy sprzedają wspólnie albo najpierw przeprowadzają dział spadku.",
      },
      {
        question: "Do którego sądu wnosi się apelację od wyroku sądu w Radomiu?",
        answer:
          "Apelację składa się w sądzie, który wydał wyrok, a on przekazuje ją wyżej: od wyroku sądu rejonowego do Sądu Okręgowego w Radomiu, od wyroku Sądu Okręgowego w Radomiu do Sądu Apelacyjnego w Lublinie. Najpierw w tydzień od ogłoszenia wyroku wniosek o uzasadnienie (opłata 100 zł), potem dwa tygodnie na apelację od doręczenia uzasadnienia (art. 369 § 1 KPC). Opłata od apelacji równa jest opłacie od pozwu; można wnieść o zwolnienie od kosztów. Wniesienie apelacji wstrzymuje uprawomocnienie wyroku.",
      },
    ],
    recommendedCourts: [
      { name: "Sąd Okręgowy w Radomiu", address: "ul. Marszałka Józefa Piłsudskiego 10, 26-600 Radom" },
    ],
    crossLinks: [
      { url: "/prawo-pracy/radom", label: "Prawo pracy w Radomiu" },
      { url: "/spadki/radom", label: "Sprawy spadkowe w Radomiu" },
      { url: "/nakaz-zaplaty/radom", label: "Sprzeciw od nakazu zapłaty w Radomiu" },
      { url: "/miasta/warszawa", label: "Pomoc prawna w Warszawie" },
    ],
    schemaServiceTypes: [
      "sprawy pracownicze w przemyśle zbrojeniowym",
      "wypadki przy pracy w zakładach produkcyjnych",
      "klauzule poufności i zakaz konkurencji",
      "sprawy spadkowe gospodarstw rolnych",
      "windykacja należności",
    ],
    relatedCities: ["warszawa", "lublin"],
  } as CityProfile,
});

// Cleanup placeholder property that exists only to satisfy TS during initial declaration
delete (cityProfiles as Record<string, unknown>).szczecin_placeholder_remove;
