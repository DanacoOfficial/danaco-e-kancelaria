// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Poradniki sprawy zapisane jako dane (nowe poradniki od 12.10.2026; starsze zostają osobnymi stronami TSX).
 * Każda sekcja ma listę źródeł z `zrodla.ts`; „art. N” w tekście musi mieć w niej swoje źródło (test `rejestr-zrodel.test.ts`).
 * Część B (jak przygotować pismo) i C (wzór) dokłada `PismoWPoradniku` na podstawie `sprawy` z `index.ts`.
 */

export interface SekcjaPoradnika {
  id: string;
  naglowek: string;
  akapity: string[];
  punkty?: string[];
  zrodla: string[];
}

export interface PoradnikSprawy {
  slug: string;
  tytul: string;
  /** Krótki tytuł do okruszków i kart. */
  nazwa: string;
  title: string;
  meta: string;
  h1: string;
  lead: string;
  /** Kategoria stron miejskich (topics.ts). */
  kategoria: string;
  czytanie: string;
  krotkaOdpowiedz: { tekst: string; zrodla: string[] };
  sekcje: SekcjaPoradnika[];
  faq: { q: string; a: string; zrodla: string[] }[];
}

export const SPADEK_KROK_PO_KROKU: PoradnikSprawy = {
  slug: "spadek-krok-po-kroku",
  tytul: "Spadek krok po kroku — przyjęcie, odrzucenie, terminy",
  nazwa: "Spadek krok po kroku",
  title: "Spadek krok po kroku: przyjęcie i odrzucenie, 6 miesięcy",
  meta: "Co zrobić po śmierci bliskiej osoby: kto dziedziczy, termin sześciu miesięcy na przyjęcie lub odrzucenie spadku, długi, stwierdzenie nabycia spadku. Wzory pism.",
  h1: "Spadek krok po kroku: co zrobić po śmierci bliskiej osoby i jak przyjąć albo odrzucić spadek",
  lead: "Po śmierci bliskiej osoby biegnie termin, o którym łatwo zapomnieć: sześć miesięcy na decyzję, czy przyjąć spadek, czy go odrzucić. Poniżej: co wchodzi w skład spadku, kto dziedziczy, jak działają długi, gdzie złożyć oświadczenie i jak uzyskać potwierdzenie, kto odziedziczył. Na końcu instrukcje i wzory pism.",
  kategoria: "spadki",
  czytanie: "8 min czytania",
  krotkaOdpowiedz: {
    tekst:
      "Spadkobierca nabywa spadek z chwilą otwarcia spadku. Oświadczenie o przyjęciu albo o odrzuceniu spadku można złożyć w ciągu sześciu miesięcy od dnia, w którym spadkobierca dowiedział się o tytule swego powołania; brak oświadczenia w tym terminie jest jednoznaczny z przyjęciem spadku z dobrodziejstwem inwentarza. Od wyboru zależy odpowiedzialność za długi spadkowe.",
    zrodla: ["kc-925", "kc-1015"],
  },
  sekcje: [
    {
      id: "co-wchodzi-w-sklad",
      naglowek: "Co wchodzi w skład spadku",
      akapity: [
        "Prawa i obowiązki majątkowe zmarłego przechodzą z chwilą jego śmierci na jedną lub kilka osób stosownie do przepisów prawa spadkowego. Nie należą do spadku prawa i obowiązki ściśle związane z osobą zmarłego ani prawa, które z chwilą jego śmierci przechodzą na oznaczone osoby niezależnie od tego, czy są one spadkobiercami.",
        "Do spadku należą więc nie tylko mieszkanie, oszczędności czy samochód, lecz także długi. Do długów spadkowych należą też koszty pogrzebu w takim zakresie, w jakim pogrzeb odpowiada zwyczajom przyjętym w danym środowisku, koszty postępowania spadkowego, obowiązek zaspokojenia roszczeń o zachowek oraz obowiązek wykonania zapisów zwykłych i poleceń.",
      ],
      zrodla: ["kc-922"],
    },
    {
      id: "kto-dziedziczy",
      naglowek: "Kto dziedziczy",
      akapity: [
        "Jeżeli zmarły nie pozostawił testamentu, dziedziczą spadkobiercy ustawowi. W pierwszej kolejności z ustawy powołane są dzieci spadkodawcy oraz jego małżonek; dziedziczą oni w częściach równych, przy czym część przypadająca małżonkowi nie może być mniejsza niż jedna czwarta całości spadku. Jeżeli dziecko spadkodawcy nie dożyło otwarcia spadku, udział, który by mu przypadał, przypada jego dzieciom w częściach równych.",
        "Czy zmarły pozostawił testament, bada z urzędu sąd spadku w postępowaniu o stwierdzenie nabycia spadku. Dalsze kolejności dziedziczenia ustawowego zależą od tego, kto z rodziny żyje; ich opis wykracza poza ten poradnik, a sąd i tak ustala spadkobierców z urzędu.",
      ],
      zrodla: ["kc-931", "kpc-670"],
    },
    {
      id: "trzy-mozliwosci",
      naglowek: "Trzy możliwości: przyjąć wprost, przyjąć z dobrodziejstwem inwentarza, odrzucić",
      akapity: [
        "Spadkobierca może przyjąć spadek bez ograniczenia odpowiedzialności za długi (przyjęcie proste), przyjąć go z ograniczeniem tej odpowiedzialności (przyjęcie z dobrodziejstwem inwentarza) albo spadek odrzucić.",
        "W razie prostego przyjęcia spadku spadkobierca ponosi odpowiedzialność za długi spadkowe bez ograniczenia. W razie przyjęcia z dobrodziejstwem inwentarza odpowiada za długi tylko do wartości stanu czynnego spadku ustalonego w wykazie inwentarza albo spisie inwentarza; ograniczenie odpada, jeżeli spadkobierca podstępnie pominął przedmioty spadku albo podstępnie uwzględnił nieistniejące długi. Do chwili przyjęcia spadku spadkobierca odpowiada za długi spadkowe tylko ze spadku, a od chwili przyjęcia — z całego swego majątku.",
      ],
      zrodla: ["kc-1012", "kc-1031", "kc-1030"],
    },
    {
      id: "termin-szesciu-miesiecy",
      naglowek: "Termin sześciu miesięcy",
      akapity: [
        "Oświadczenie o przyjęciu lub o odrzuceniu spadku może być złożone w ciągu sześciu miesięcy od dnia, w którym spadkobierca dowiedział się o tytule swego powołania. Termin liczy się więc od dowiedzenia się o powołaniu, a nie od dnia śmierci. Do jego zachowania wystarcza złożenie przed upływem terminu wniosku do sądu o odebranie oświadczenia. Termin w miesiącach kończy się dniem o tej samej dacie.",
        "Brak oświadczenia spadkobiercy w tym terminie jest jednoznaczny z przyjęciem spadku z dobrodziejstwem inwentarza.",
      ],
      zrodla: ["kc-1015", "kc-112"],
    },
    {
      id: "jak-zlozyc-oswiadczenie",
      naglowek: "Jak i gdzie złożyć oświadczenie",
      akapity: [
        "Oświadczenie składa się przed sądem albo przed notariuszem. Można je złożyć ustnie albo na piśmie z podpisem urzędowo poświadczonym. Oświadczenie złożone pod warunkiem lub z zastrzeżeniem terminu jest nieważne, a złożonego oświadczenia nie można odwołać. Pełnomocnictwo do złożenia oświadczenia powinno być pisemne z podpisem urzędowo poświadczonym.",
        "Oświadczenie można złożyć przed notariuszem albo w sądzie rejonowym, w którego okręgu znajduje się miejsce zamieszkania lub pobytu składającego oświadczenie; notariusz lub sąd prześle je do sądu spadku. Od wniosku o odebranie oświadczenia o przyjęciu lub odrzuceniu spadku pobiera się opłatę stałą 100 złotych.",
      ],
      zrodla: ["kc-1018", "kpc-640", "uksc-49"],
    },
    {
      id: "skutki-odrzucenia",
      naglowek: "Co daje odrzucenie spadku",
      akapity: [
        "Spadkobierca, który spadek odrzucił, zostaje wyłączony od dziedziczenia, tak jakby nie dożył otwarcia spadku. Jeśli odrzuca spadek dziecko spadkodawcy, udział, który by mu przypadał, przypada jego dzieciom w częściach równych — dlatego odrzucenie jednej osoby może uruchomić własny termin u kolejnych spadkobierców.",
      ],
      zrodla: ["kc-1020", "kc-931", "kc-1015"],
    },
    {
      id: "stwierdzenie-nabycia",
      naglowek: "Jak uzyskać dokument potwierdzający, kto odziedziczył",
      akapity: [
        "Nabycie spadku stwierdza sąd na wniosek osoby mającej w tym interes; notariusz na zasadach określonych w przepisach odrębnych może sporządzić akt poświadczenia dziedziczenia. Wyłącznie właściwy do czynności w postępowaniu spadkowym jest sąd ostatniego miejsca zwykłego pobytu spadkodawcy (sąd spadku).",
        "Sąd wydaje postanowienie o stwierdzeniu nabycia spadku po przeprowadzeniu rozprawy, na którą wzywa wnioskodawcę oraz osoby mogące wchodzić w rachubę jako spadkobiercy. Od wniosku o stwierdzenie nabycia spadku pobiera się opłatę stałą 100 złotych.",
      ],
      zrodla: ["kc-1025", "kpc-628", "kpc-669", "uksc-49"],
    },
    {
      id: "zachowek",
      naglowek: "Zachowek: pamiętaj o przedawnieniu",
      akapity: [
        "Roszczenia uprawnionego z tytułu zachowku przedawniają się z upływem pięciu lat od ogłoszenia testamentu. Roszczenie przeciwko osobie obowiązanej do uzupełnienia zachowku z tytułu otrzymanych od spadkodawcy zapisu windykacyjnego lub darowizny przedawnia się z upływem pięciu lat od otwarcia spadku. Obowiązek zaspokojenia roszczeń o zachowek jest długiem spadkowym.",
      ],
      zrodla: ["kc-1007", "kc-922"],
    },
  ],
  faq: [
    { q: "Ile mam czasu na odrzucenie spadku?", a: "Sześć miesięcy od dnia, w którym dowiedziałeś się o tytule swego powołania do spadku. Do zachowania terminu wystarcza złożenie przed jego upływem wniosku do sądu o odebranie oświadczenia.", zrodla: ["kc-1015"] },
    { q: "Co się stanie, jeśli nic nie zrobię?", a: "Brak oświadczenia w terminie jest jednoznaczny z przyjęciem spadku z dobrodziejstwem inwentarza.", zrodla: ["kc-1015"] },
    { q: "Czy za długi zmarłego odpowiadam całym majątkiem?", a: "Przy przyjęciu prostym tak, bez ograniczenia. Przy przyjęciu z dobrodziejstwem inwentarza tylko do wartości stanu czynnego spadku ustalonego w wykazie lub spisie inwentarza.", zrodla: ["kc-1031"] },
    { q: "Gdzie złożyć oświadczenie o odrzuceniu spadku?", a: "Przed notariuszem albo w sądzie rejonowym, w którego okręgu znajduje się miejsce zamieszkania lub pobytu składającego oświadczenie.", zrodla: ["kpc-640", "kc-1018"] },
    { q: "Ile kosztuje wniosek o stwierdzenie nabycia spadku?", a: "Opłata stała wynosi 100 złotych od wniosku o stwierdzenie nabycia spadku.", zrodla: ["uksc-49"] },
    { q: "Czy mogę odwołać odrzucenie spadku?", a: "Nie. Oświadczenia o przyjęciu lub o odrzuceniu spadku nie można odwołać.", zrodla: ["kc-1018"] },
  ],
};

export const PORADNIKI_Z_REJESTRU: PoradnikSprawy[] = [SPADEK_KROK_PO_KROKU];

export const poradnikZRejestru = (slug: string): PoradnikSprawy | undefined => PORADNIKI_Z_REJESTRU.find((p) => p.slug === slug);
