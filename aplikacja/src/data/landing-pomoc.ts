// Strony tematów /pomoc/<temat>: teksty z marketing/strategia-sprzedazy-20261008/wdrozenie/landing-pages.json
// (wersja 2026-10-08) oraz strona najmu według specyfikacji marketingu z 08.10.2026, sekcja 8.
// Poprawki z oceny marketing/ocena-stron-pomoc-20261008 (08.10.2026): treść prawna według poradników witryny.

import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM } from "@/data/plans";

export interface CtaDodatkowe {
  etykieta: string;
  topic: string;
  podtyp: string;
}

export interface StronaPomocy {
  slug: string;
  topic: string;
  podtyp: string;
  /** Krótka nazwa tematu: karta na /pomoc, okruszek, znacznik w nagłówku. */
  nazwa: string;
  /** Jedno zdanie pod nazwą tematu na karcie /pomoc. */
  opis: string;
  title: string;
  meta: string;
  h1: string;
  lead: string;
  dla: string[];
  /** Ramka „Termin” tylko przy rzeczywistym terminie; bez niego ramki nie ma. */
  termin?: string;
  dostajesz: string[];
  faq: [string, string][];
  poradnik?: string;
  ctaDodatkowe?: CtaDodatkowe;
}

/** Ceny netto z cennika (plans.ts); strona dopisuje „cena netto” małym drukiem. */
export const CENA_ANALIZY = NAJTANSZY_PAKIET.price;
export const CENA_PISMA = NAJTANSZY_PAKIET_Z_PISMEM.price;

export const POMOC_WSPOLNE = {
  eyebrow: "Kancelaria pomocy prawnej online",
  zastrzezenie: "Analizę przygotowuje system sztucznej inteligencji na podstawie przepisów i orzecznictwa. To nie jest porada prawna i nie zastępuje porady adwokata ani radcy prawnego. Terminy podane na stronie mają charakter ogólny; w Twojej sprawie decyduje treść pouczeń w piśmie i data doręczenia.",
  cena: `Analiza od ${CENA_ANALIZY} zł`,
  zakres: `Dokładny zakres, cenę netto, kwotę VAT i cenę brutto do zapłaty zobaczysz przed zamówieniem. Nie przewidujemy wyniku sprawy; zapewniamy rzetelną analizę dokumentów i jasny plan kroków.`,
  kroki: [["Opisz sprawę", "Wybierasz rodzaj sprawy i opisujesz sytuację własnymi słowami. Nie musisz znać prawniczego języka."], ["Dodaj dokumenty", "Wgrywasz pismo, umowę lub zdjęcia z telefonu. Sprawę bez konta usuwamy po 30 dniach."], ["Odbierz raport PDF", "Dostajesz ocenę sytuacji, podstawy prawne, terminy i rekomendację kroków. W wariancie z pismem także projekt pisma w PDF. Wynik zwykle do 15 minut."]] as [string, string][],
  ctaGlowne: "Opisz sprawę",
  ctaDrugie: "Zobacz przykład analizy",
};

export const STRONY_POMOCY: StronaPomocy[] = [
  {
    slug: "nakaz-zaplaty",
    topic: "pismo-sad",
    podtyp: "nakaz-zaplaty",
    nazwa: "Nakaz zapłaty",
    opis: "Sprzeciw od nakazu zapłaty z sądu albo z e-sądu (EPU).",
    title: "Sprzeciw od nakazu zapłaty: termin i analiza online",
    meta: "Sprzeciw od nakazu zapłaty w postępowaniu upominawczym i w EPU: termin, dokumenty, dostępne kroki. Analiza sprawy i projekt sprzeciwu w PDF.",
    h1: "Masz nakaz zapłaty? Sprawdź, co dalej",
    lead: "Wgraj nakaz, opisz sprawę i dowiedz się, jakie masz możliwości. Dostaniesz analizę, plan działania i projekt sprzeciwu w PDF.",
    dla: ["masz nakaz zapłaty z sądu albo z e-sądu (EPU),", "nie wiesz, czy dług jest zasadny, czy kwota jest prawidłowa,", "chcesz złożyć sprzeciw, ale nie wiesz, jak go napisać."],
    termin: "W postępowaniu upominawczym sprzeciw zwykle składa się w ciągu dwóch tygodni od doręczenia nakazu. Od nakazu wydanego w postępowaniu nakazowym wnosi się nie sprzeciw, lecz zarzuty. Rodzaj nakazu, właściwy środek i sposób liczenia terminu wskazuje pouczenie dołączone do nakazu.",
    dostajesz: ["ocenę, czy nakaz i roszczenie wyglądają na zasadne,", "podstawy prawne i wskazanie zarzutów, które warto podnieść,", "listę dokumentów i dowodów do dołączenia,", "projekt sprzeciwu w PDF z uzasadnieniem i wnioskami dowodowymi."],
    faq: [
      ["Ile mam czasu na sprzeciw od nakazu zapłaty?", "W postępowaniu upominawczym zwykle dwa tygodnie od doręczenia nakazu. Termin liczy się od doręczenia, a nie od dnia przeczytania pisma. Sprawdź pouczenie na nakazie."],
      ["Co powinien zawierać sprzeciw?", "Sprzeciw powinien wskazywać, czy zaskarżasz nakaz w całości, czy w części. Zarzuty i dowody warto przedstawić od razu, bo sąd może pominąć twierdzenia zgłoszone zbyt późno."],
      ["Co, jeśli termin już minął?", "W określonych sytuacjach możliwe jest przywrócenie terminu, gdy uchybienie nastąpiło bez Twojej winy. Wniosek składa się w ciągu tygodnia od ustania przyczyny uchybienia."],
      ["Czy dostanę gotowe pismo?", "W wariancie z pismem dostajesz projekt sprzeciwu w PDF. Przed złożeniem sprawdź dane stron i sygnaturę, wydrukuj i podpisz. Decyzję o złożeniu podejmujesz Ty."],
    ],
    poradnik: "sprzeciw-od-nakazu-zaplaty",
  },
  {
    slug: "wezwanie-parking",
    topic: "windykacja",
    podtyp: "wezwanie-zaplaty",
    nazwa: "Wezwanie z parkingu",
    opis: "Opłata dodatkowa za parking i nakaz zapłaty po wezwaniu.",
    title: "Wezwanie do zapłaty z parkingu: co zrobić, analiza",
    meta: "Masz wezwanie do zapłaty z parkingu? Sprawdź podstawę roszczenia, kwotę i terminy. Analiza i projekt odpowiedzi w PDF.",
    h1: "Wezwanie z parkingu? Sprawdź, co masz w ręku",
    lead: "Wezwanie do zapłaty nie jest wyrokiem. Wgraj je, opisz sprawę, a pokażemy podstawę roszczenia, składniki kwoty i dostępne kroki.",
    dla: ["masz wezwanie do zapłaty od operatora parkingu,", "nie wiesz, czy opłata dodatkowa jest uzasadniona,", "po wezwaniu przyszedł nakaz zapłaty z EPU."],
    termin: "Wezwanie do zapłaty zwykle wyznacza termin dobrowolnej zapłaty. Jeśli sprawa trafi do sądu, liczą się terminy z doręczonych pism sądowych, zwykle dwa tygodnie na sprzeciw od nakazu zapłaty.",
    dostajesz: ["omówienie, na jakiej podstawie operator żąda zapłaty,", "sprawdzenie składników kwoty: opłata, odsetki, koszty,", "listę dowodów, które warto zebrać (zdjęcia, bilet, oznakowanie),", "projekt odpowiedzi na wezwanie albo sprzeciwu w PDF."],
    faq: [
      ["Czy wezwanie do zapłaty z parkingu jest wyrokiem?", "Nie. To wezwanie wierzyciela do dobrowolnej zapłaty. Jeśli wierzyciel zdecyduje się dochodzić roszczenia, może skierować sprawę do sądu."],
      ["Co warto sprawdzić w wezwaniu?", "Podstawę roszczenia (umowa, regulamin, oznakowanie), kwotę i jej składniki, datę zdarzenia oraz termin wskazany w piśmie. Pomagają też zdjęcia miejsca i bilet."],
      ["Co zrobić z nakazem zapłaty z EPU po wezwaniu?", "Nakaz ma własny termin na sprzeciw, zwykle dwa tygodnie od doręczenia. Zobacz stronę o nakazie zapłaty albo wgraj nakaz do analizy."],
      ["Czy analiza rozstrzygnie, czy muszę zapłacić?", "Analiza ocenia Twoją sytuację na podstawie dokumentów i przepisów oraz wskazuje kroki. Nie przesądza o wyniku ewentualnego sporu."],
    ],
    poradnik: "wezwanie-do-zaplaty-parking-market",
  },
  {
    slug: "windykacja-komornik",
    topic: "windykacja",
    podtyp: "komornik",
    nazwa: "Windykacja i komornik",
    opis: "Wezwanie od windykatora, cesja długu, zajęcie przez komornika.",
    title: "Skarga na komornika i wezwanie do zapłaty: analiza",
    meta: "Skarga na komornika i odpowiedź na wezwanie do zapłaty od windykatora: podstawy roszczenia, przedawnienie, terminy. Analiza i projekt pisma w PDF.",
    h1: "Windykator albo komornik? Najpierw porządek w dokumentach",
    lead: "Wgraj wezwanie, nakaz lub zawiadomienie komornika. Sprawdzimy podstawy roszczenia, terminy i dostępne kroki, a w wariancie z pismem przygotujemy projekt pisma w PDF.",
    dla: ["masz wezwanie od firmy windykacyjnej,", "Twój dług został sprzedany (cesja),", "komornik zajął rachunek lub wynagrodzenie."],
    termin: "Skargę na czynność komornika wnosi się w terminie tygodnia: od dnia czynności, gdy byłeś przy niej obecny albo zawiadomiony o jej terminie; w innych przypadkach od dnia zawiadomienia o czynności, a w braku zawiadomienia od dnia, w którym dowiedziałeś się o niej. Skargę wnosi się do komornika, który dokonał czynności, a rozpoznaje ją sąd rejonowy.",
    dostajesz: ["sprawdzenie podstaw roszczenia i jego wysokości,", "ocenę ewentualnego przedawnienia,", "omówienie kroków wobec komornika i wierzyciela,", "projekt pisma (np. skargi na czynności komornika albo odpowiedzi na wezwanie) w PDF."],
    faq: [
      ["Czy wezwanie od windykatora jest wyrokiem?", "Nie. To wezwanie do zapłaty. Dopiero tytuł wykonawczy, np. wyrok lub nakaz z klauzulą wykonalności, pozwala wszcząć egzekucję komorniczą."],
      ["Kiedy roszczenie jest przedawnione?", "Co do zasady po 6 latach; roszczenia związane z działalnością gospodarczą i o świadczenia okresowe po 3 latach, a koniec terminu przypada na ostatni dzień roku kalendarzowego. Po upływie terminu nie można domagać się zaspokojenia roszczenia przeciwko konsumentowi; w pozostałych sprawach dłużnik może uchylić się od zaspokojenia roszczenia."],
      ["Co to jest cesja wierzytelności?", "Wierzyciel może sprzedać dług innej firmie. Nowy wierzyciel powinien wykazać nabycie wierzytelności, a dłużnik zachowuje zarzuty, które miał wobec poprzedniego wierzyciela."],
      ["Jaki termin mam na skargę na czynność komornika?", "Tydzień: od dnia czynności, gdy byłeś przy niej obecny albo zawiadomiony o jej terminie; w innych przypadkach od zawiadomienia, a w braku zawiadomienia od dnia, w którym dowiedziałeś się o czynności. Skargę wnosi się do komornika, który dokonał czynności."],
    ],
    poradnik: "windykacja-jak-sie-bronic",
  },
  {
    slug: "pismo-procesowe",
    topic: "pismo-sad",
    podtyp: "pozew",
    nazwa: "Pismo do sądu",
    opis: "Pozew, odpowiedź na pozew, apelacja albo zażalenie.",
    title: "Pozew o zapłatę, apelacja, zażalenie: pismo online",
    meta: "Pozew o zapłatę, odpowiedź na pozew, apelacja i zażalenie: rodzaj pisma, termin, wymagana treść. Analiza sytuacji i projekt pisma w PDF.",
    h1: "Pismo do sądu przygotowane na podstawie Twoich dokumentów",
    lead: "Wskaż rodzaj pisma i wgraj dokumenty. Dostaniesz analizę sytuacji oraz projekt pisma z żądaniami (petitum), uzasadnieniem i wnioskami dowodowymi w PDF.",
    dla: ["musisz odpowiedzieć na pozew lub pismo sądu,", "chcesz złożyć apelację, zażalenie albo wniosek,", "potrzebujesz poprawnej struktury pisma procesowego."],
    termin: "Długość terminu zależy od rodzaju czynności, a jego początek wskazują przepisy i pouczenie: zwykle jest to doręczenie pisma, ale niektóre terminy biegną od ogłoszenia orzeczenia. Wniosek o doręczenie wyroku z uzasadnieniem składa się w ciągu tygodnia od ogłoszenia wyroku, a apelację w ciągu dwóch tygodni od doręczenia wyroku z uzasadnieniem.",
    dostajesz: ["analizę sytuacji procesowej i terminów,", "wskazanie właściwego sądu,", "podstawy prawne i wybór argumentów,", "projekt pisma w PDF z żądaniami, uzasadnieniem i wnioskami dowodowymi."],
    faq: [
      ["Jakie pisma można przygotować?", "Najczęściej odpowiedź na pozew, sprzeciw od nakazu zapłaty, apelację, zażalenie oraz pozew w typowych sprawach. Rodzaj pisma wybierasz w formularzu."],
      ["Czy sąd przyjmie pismo przygotowane online?", "Sąd ocenia treść i spełnienie wymogów formalnych, a nie sposób przygotowania pisma. Pismo musi być podpisane przez Ciebie."],
      ["Czy projekt pisma przesądza o wyniku sprawy?", "Nie. Wynik sprawy zależy od okoliczności i dowodów. Zapewniamy rzetelną analizę i poprawnie zbudowane pismo."],
      ["Od kiedy liczy się termin na pismo?", "Zwykle od doręczenia pisma, na które odpowiadasz. Sprawdź pouczenie i dowód doręczenia."],
    ],
  },
  {
    slug: "rozwod",
    topic: "rozwod",
    podtyp: "rozwod-bez-orzekania",
    nazwa: "Rozwód",
    opis: "Pozew o rozwód z orzekaniem o winie albo bez.",
    title: "Pozew o rozwód online: analiza sytuacji i pismo w PDF",
    meta: "Pozew o rozwód z orzekaniem o winie lub bez: dokumenty, kwestie do rozstrzygnięcia, plan działania. Analiza sytuacji i projekt pozwu w PDF.",
    h1: "Rozwód krok po kroku, w Twoim tempie",
    lead: "Opisz sytuację własnymi słowami i dodaj dokumenty. Raport uporządkuje fakty, wskaże podstawy prawne i przygotuje projekt pozwu w PDF.",
    dla: ["rozważasz rozwód i chcesz zrozumieć, od czego zacząć,", "potrzebujesz pozwu z uzasadnieniem i wnioskami dowodowymi,", "zależy Ci na dyskrecji i na braku wizyt."],
    dostajesz: ["uporządkowanie faktów i żądań (rozwód, władza rodzicielska, alimenty),", "podstawy prawne i omówienie opcji: z orzekaniem o winie lub bez,", "wskazanie właściwego sądu,", "projekt pozwu w PDF z uzasadnieniem i wnioskami dowodowymi."],
    faq: [
      ["Do którego sądu składa się pozew o rozwód?", "Do sądu okręgowego. Miejscowo właściwy jest zwykle sąd ostatniego wspólnego miejsca zamieszkania małżonków, jeśli choć jedno z nich nadal mieszka w jego okręgu."],
      ["Czym różni się rozwód z orzekaniem o winie od rozwodu bez orzekania?", "Przy rozwodzie bez orzekania o winie sąd nie ustala winnego rozkładu pożycia, co wymaga zgodnego stanowiska małżonków w tej kwestii. Przy orzekaniu o winie sąd bada przyczyny rozkładu."],
      ["Ile wynosi opłata sądowa od pozwu?", "Opłata od pozwu o rozwód wynosi 600 zł i jest opłatą sądową, niezależną od naszej usługi. Szczegóły sprawdź w przepisach o kosztach sądowych."],
      ["Czy ktoś zobaczy moją sprawę?", "Treść sprawy zgłoszonej bez konta i wgrane pliki usuwamy automatycznie po 30 dniach; sprawy w koncie zostają w przestrzeni konta. Połączenie jest szyfrowane. Zasady przetwarzania opisuje Polityka prywatności."],
    ],
    poradnik: "rozwod-krok-po-kroku",
  },
  {
    slug: "alimenty",
    topic: "rozwod",
    podtyp: "alimenty",
    nazwa: "Alimenty",
    opis: "Ustalenie, podwyższenie albo obniżenie alimentów.",
    title: "Pozew o alimenty online: analiza sprawy i pismo w PDF",
    meta: "Pozew o alimenty, podwyższenie lub obniżenie alimentów: dochody, wydatki, dowody i żądanie. Analiza sprawy i projekt pozwu w PDF.",
    h1: "Alimenty: uporządkuj dowody i sformułuj żądanie",
    lead: "Wgraj dokumenty o dochodach i wydatkach, opisz sytuację rodziny. Dostaniesz analizę, plan działania i projekt pozwu o alimenty w PDF.",
    dla: ["chcesz ustalić albo podwyższyć alimenty na dziecko,", "zobowiązany chce obniżenia alimentów z powodu zmiany sytuacji,", "potrzebujesz pozwu z uzasadnieniem i wskazaniem dowodów."],
    dostajesz: ["zestawienie potrzeb uprawnionego i możliwości zobowiązanego,", "wskazanie dowodów, które warto dołączyć,", "podstawy prawne i rekomendację kwoty żądania do uzasadnienia,", "projekt pozwu w PDF z wnioskami dowodowymi."],
    faq: [
      ["Do którego sądu składa się pozew o alimenty?", "Do sądu rejonowego. Powód może wybrać sąd właściwy dla miejsca zamieszkania pozwanego albo uprawnionego do alimentów."],
      ["Kiedy można zmienić wysokość alimentów?", "Gdy zmieniły się potrzeby uprawnionego lub możliwości zarobkowe i majątkowe zobowiązanego. Warto udokumentować zmianę."],
      ["Czy za pozew o alimenty płaci się opłatę sądową?", "Strona dochodząca roszczeń alimentacyjnych nie ma obowiązku uiszczenia kosztów sądowych; tak samo strona pozwana w sprawie o obniżenie alimentów. Zwolnienie nie obejmuje zobowiązanego, który sam wnosi pozew o obniżenie alimentów. Szczegóły określają przepisy o kosztach sądowych."],
      ["Jakie dokumenty warto zebrać?", "Zaświadczenia o dochodach, rachunki i faktury za utrzymanie dziecka, orzeczenia lub ugody dotyczące alimentów oraz korespondencję między stronami."],
    ],
    poradnik: "alimenty-jak-uzyskac",
  },
  {
    slug: "spadek",
    topic: "spadek",
    podtyp: "odrzucenie-spadku",
    nazwa: "Spadek i zachowek",
    opis: "Przyjęcie albo odrzucenie spadku, zachowek, stwierdzenie nabycia spadku.",
    title: "Odrzucenie spadku i zachowek: analiza sprawy online",
    meta: "Odrzucenie spadku, przyjęcie z dobrodziejstwem inwentarza i zachowek: terminy, długi, dostępne kroki. Analiza sprawy i projekt pisma w PDF.",
    h1: "Spadek po bliskiej osobie: spokojnie, krok po kroku",
    lead: "Wgraj dokumenty i opisz sytuację. Pokażemy dostępne kroki, terminy i podstawy prawne, a w wariancie z pismem także projekt pisma w PDF.",
    dla: ["rozważasz odrzucenie spadku z długami,", "pominięto Cię w testamencie i myślisz o zachowku,", "potrzebujesz stwierdzenia nabycia spadku albo działu spadku."],
    termin: "Spadek można przyjąć albo odrzucić w ciągu 6 miesięcy od dowiedzenia się o tytule powołania do spadku. Roszczenie o zachowek wobec spadkobiercy testamentowego przedawnia się z upływem 5 lat od ogłoszenia testamentu, a wobec obdarowanego, od którego darowiznę trzeba doliczyć, z upływem 5 lat od otwarcia spadku.",
    dostajesz: ["omówienie skutków przyjęcia i odrzucenia spadku,", "sprawdzenie terminów liczonych w Twojej sprawie,", "podstawy prawne i rekomendację kroków,", "projekt pisma w PDF (np. wniosek o stwierdzenie nabycia spadku albo wezwanie do zapłaty zachowku)."],
    faq: [
      ["Ile czasu mam na odrzucenie spadku?", "Sześć miesięcy od dowiedzenia się o tytule powołania do spadku. Termin liczy się od dowiedzenia się, a nie od śmierci spadkodawcy."],
      ["Co, jeśli nie złożę oświadczenia w terminie?", "Brak oświadczenia w terminie oznacza przyjęcie spadku z dobrodziejstwem inwentarza, co ogranicza odpowiedzialność za długi do wartości stanu czynnego spadku ustalonego w wykazie lub spisie inwentarza."],
      ["Gdzie składa się oświadczenie o odrzuceniu spadku?", "Przed sądem rejonowym albo przed notariuszem. Sposób wybierasz zależnie od okoliczności."],
      ["Po jakim czasie przedawnia się roszczenie o zachowek?", "Roszczenie o zachowek wobec spadkobiercy testamentowego przedawnia się z upływem 5 lat od ogłoszenia testamentu. Wobec obdarowanego, od którego darowiznę trzeba doliczyć, termin 5 lat biegnie od otwarcia spadku."],
    ],
    ctaDodatkowe: { etykieta: "Stwierdzenie nabycia spadku", topic: "spadek", podtyp: "stwierdzenie-spadku" },
    poradnik: "spadek-krok-po-kroku",
  },
  {
    slug: "wypowiedzenie-praca",
    topic: "praca",
    podtyp: "zwolnienie",
    nazwa: "Wypowiedzenie umowy o pracę",
    opis: "Odwołanie od wypowiedzenia albo rozwiązania umowy do sądu pracy.",
    title: "Odwołanie od wypowiedzenia umowy o pracę: analiza",
    meta: "Odwołanie od wypowiedzenia umowy o pracę do sądu pracy: termin 21 dni, dokumenty, dostępne kroki. Analiza sprawy i projekt odwołania w PDF.",
    h1: "Wypowiedzenie umowy o pracę: sprawdź, co możesz zrobić",
    lead: "Wgraj wypowiedzenie i umowę, opisz sytuację. Dostaniesz analizę, plan działania i projekt odwołania do sądu pracy w PDF.",
    dla: ["pracodawca wypowiedział Ci umowę o pracę,", "pracodawca rozwiązał umowę bez wypowiedzenia,", "chcesz sprawdzić, czy wypowiedzenie było zasadne i poprawne."],
    termin: "Odwołanie od wypowiedzenia umowy o pracę wnosi się do sądu pracy w ciągu 21 dni od doręczenia pisma wypowiadającego umowę.",
    dostajesz: ["ocenę formalnej i merytorycznej poprawności wypowiedzenia,", "omówienie roszczeń: przywrócenie do pracy albo odszkodowanie,", "listę dowodów i świadków, o których warto pomyśleć,", "projekt odwołania do sądu pracy w PDF."],
    faq: [
      ["Ile mam czasu na odwołanie od wypowiedzenia?", "21 dni od doręczenia pisma wypowiadającego umowę o pracę. Liczy się data doręczenia, więc zachowaj kopertę lub potwierdzenie odbioru."],
      ["Czego mogę żądać przy bezzasadnym wypowiedzeniu?", "W zależności od sytuacji uznania wypowiedzenia za bezskuteczne, przywrócenia do pracy albo odszkodowania."],
      ["Po jakim czasie przedawniają się roszczenia o wynagrodzenie?", "Roszczenia ze stosunku pracy przedawniają się z upływem 3 lat od dnia, w którym stały się wymagalne."],
      ["Czy mogę złożyć odwołanie samodzielnie?", "Tak. Pracownik może samodzielnie złożyć pozew do sądu pracy. Projekt pisma pomaga zachować wymagane elementy."],
    ],
    poradnik: "wypowiedzenie-umowy-o-prace",
  },
  {
    slug: "umowa",
    topic: "umowa-podpis",
    podtyp: "umowa-inna",
    nazwa: "Umowa przed podpisem",
    opis: "Ryzykowne zapisy i propozycje zmian przed podpisaniem umowy.",
    title: "Analiza umowy przed podpisem online",
    meta: "Wgraj umowę przed podpisem. Wskażemy ryzykowne zapisy i zaproponujemy zmiany. Raport w PDF, wynik zwykle do 15 minut.",
    h1: "Umowa do podpisu? Sprawdź ją spokojnie",
    lead: "Wgraj umowę najmu, pracy, kupna albo współpracy. Wskażemy ryzykowne zapisy, wyjaśnimy je prostym językiem i zaproponujemy, co zmienić.",
    dla: ["podpisujesz umowę najmu, pracy, kupna lub współpracy,", "masz wątpliwości co do kar umownych i wypowiedzenia,", "chcesz wiedzieć, na co zwrócić uwagę przed podpisem."],
    dostajesz: ["wskazanie ryzykownych i niejasnych zapisów,", "wyjaśnienie ich skutków prostym językiem,", "propozycje zmian do negocjacji,", "listę pytań do drugiej strony."],
    faq: [
      ["Jakie umowy analizujecie?", "Najem, praca, kupno-sprzedaż, współpraca, pożyczka, cesja, licencja i inne. Rodzaj wybierasz w formularzu."],
      ["Czy mogę zmienić umowę po podpisaniu?", "Zmiana wymaga zgody drugiej strony. Dlatego najwygodniejszy moment na uwagi to chwila przed podpisem."],
      ["Co to są klauzule niedozwolone?", "To postanowienia umów konsumenckich, które kształtują prawa konsumenta w sposób sprzeczny z dobrymi obyczajami i rażąco naruszają jego interesy. Prezes UOKiK prowadzi ich rejestr."],
      ["Czy analiza zastąpi negocjacje?", "Nie. Raport pomaga się do nich przygotować: wskazuje zapisy do zmiany i argumenty."],
    ],
    poradnik: "analiza-umowy-online",
  },
  {
    slug: "najem",
    topic: "sprawa-umowa",
    podtyp: "niewykonanie",
    nazwa: "Najem",
    opis: "Zwrot kaucji, wypowiedzenie najmu i umowa najmu przed podpisaniem.",
    title: "Najem: kaucja, wypowiedzenie i umowa — analiza online",
    meta: "Spór o kaucję, wypowiedzenie najmu albo umowa do podpisu? Sprawdź zasady i terminy. Analiza sytuacji i projekt pisma w PDF.",
    h1: "Kaucja, wypowiedzenie najmu, umowa — co dalej",
    lead: "Spór o kaucję, wypowiedzenie umowy najmu albo sprawdzenie umowy przed podpisaniem: dostaniesz analizę sytuacji, terminy i projekt pisma w PDF.",
    dla: ["spierasz się z wynajmującym albo najemcą o zwrot kaucji,", "masz wypowiedzenie umowy najmu albo chcesz ją wypowiedzieć,", "chcesz sprawdzić umowę najmu, także najmu okazjonalnego, przed podpisaniem."],
    termin: "Przy najmie lokalu mieszkalnego kaucja podlega zwrotowi w ciągu miesiąca od opróżnienia lokalu, po potrąceniu należności wynajmującego z tytułu najmu. Okres wypowiedzenia wynika z umowy albo z przepisów i zależy m.in. od tego, czy umowa jest zawarta na czas określony; sprawdź treść swojej umowy.",
    dostajesz: ["ocenę rozliczenia kaucji i dokonanych potrąceń,", "omówienie zasad wypowiedzenia wynikających z umowy i z przepisów,", "listę dowodów, które warto zebrać (protokół zdania lokalu, zdjęcia, korespondencja),", "projekt pisma w PDF, np. wezwania do zwrotu kaucji albo odpowiedzi na wypowiedzenie."],
    faq: [
      ["Kiedy wynajmujący powinien oddać kaucję?", "Przy najmie lokalu mieszkalnego kaucja podlega zwrotowi w ciągu miesiąca od opróżnienia lokalu, po potrąceniu należności wynajmującego z tytułu najmu. Warto mieć podpisany protokół zdania lokalu."],
      ["Czy wynajmujący może potrącić koszty remontu?", "Może potrącić należności z tytułu najmu, np. za uszkodzenia wykraczające poza zwykłe zużycie. Za zużycie będące następstwem prawidłowego używania lokalu najemca co do zasady nie odpowiada, dlatego znaczenie mają protokół i zdjęcia."],
      ["Co zawiera analiza umowy najmu?", "Wskazanie ryzykownych i niejasnych zapisów (kaucja, kary umowne, wypowiedzenie, najem okazjonalny), wyjaśnienie ich skutków prostym językiem i propozycje zmian do negocjacji."],
    ],
  },
  {
    slug: "konsument",
    topic: "konsument",
    podtyp: "reklamacja",
    nazwa: "Reklamacja i zwrot",
    opis: "Reklamacja towaru i odstąpienie od umowy zawartej na odległość.",
    title: "Reklamacja i zwrot towaru: rękojmia, odstąpienie, pismo",
    meta: "Reklamacja i zwrot towaru: niezgodność towaru z umową, odstąpienie od umowy zawartej na odległość, terminy. Analiza i projekt pisma w PDF.",
    h1: "Reklamacja i zwrot towaru: poznaj swoje prawa",
    lead: "Opisz problem z towarem lub usługą i wgraj dokumenty zakupu. Dostaniesz analizę, plan działania i projekt pisma w PDF.",
    dla: ["sprzedawca odrzucił reklamację,", "chcesz odstąpić od umowy zawartej na odległość,", "rozważasz pozew o zwrot pieniędzy."],
    termin: "Od umowy zawartej na odległość można zwykle odstąpić w ciągu 14 dni. Sprzedawca odpowiada za niezgodność towaru z umową istniejącą w chwili dostarczenia i ujawnioną w ciągu 2 lat od dostarczenia (potocznie: rękojmia). Na odpowiedź na reklamację sprzedawca ma 14 dni, a brak odpowiedzi w tym terminie oznacza uznanie reklamacji.",
    dostajesz: ["ocenę, czy przysługują Ci uprawnienia z tytułu niezgodności towaru z umową, z gwarancji albo prawo odstąpienia,", "wybór żądania: naprawa, wymiana, obniżenie ceny, zwrot pieniędzy,", "podstawy prawne i terminy,", "projekt reklamacji, odstąpienia albo pozwu w PDF."],
    faq: [
      ["Ile czasu ma sprzedawca na odpowiedź na reklamację?", "14 dni. Brak odpowiedzi w tym terminie oznacza uznanie reklamacji za zasadną."],
      ["Jak długo sprzedawca odpowiada za niezgodność towaru z umową?", "Za niezgodność istniejącą w chwili dostarczenia towaru i ujawnioną w ciągu dwóch lat od dostarczenia. W umowach z konsumentem stosuje się tu przepisy ustawy o prawach konsumenta, a nie przepisy Kodeksu cywilnego o rękojmi."],
      ["Czy odpowiedzialność sprzedawcy i gwarancja to to samo?", "Nie. Odpowiedzialność za niezgodność towaru z umową (potocznie: rękojmia) wynika z ustawy i obciąża sprzedawcę, a gwarancja wynika z oświadczenia gwaranta, np. producenta, i ma własne warunki."],
      ["Do kiedy mogę odstąpić od umowy zawartej online?", "Zwykle w ciągu 14 dni od objęcia towaru w posiadanie, bez podawania przyczyny. Wyjątki dotyczą niektórych rodzajów umów."],
    ],
    poradnik: "reklamacja-konsumenta",
  },
];

export const stronaPomocy = (slug: string): StronaPomocy | undefined => STRONY_POMOCY.find((s) => s.slug === slug);

// Poradnik /porady/<slug> → strona tematu (blok „Potrzebujesz analizy?”).
export const POMOC_PORADNIKA: Record<string, string> = {
  "sprzeciw-od-nakazu-zaplaty": "nakaz-zaplaty",
  "e-sad-elektroniczny-nakaz-zaplaty": "nakaz-zaplaty",
  "wezwanie-do-zaplaty-parking-market": "wezwanie-parking",
  "windykacja-jak-sie-bronic": "windykacja-komornik",
  "egzekucja-komornicza-w-pigulce": "windykacja-komornik",
  "rozwod-krok-po-kroku": "rozwod",
  "alimenty-jak-uzyskac": "alimenty",
  "wypowiedzenie-umowy-o-prace": "wypowiedzenie-praca",
  "analiza-umowy-online": "umowa",
  "reklamacja-konsumenta": "konsument",
  "sprawa-spadkowa-polsko-niemiecka-2026": "spadek",
  "spadek-krok-po-kroku": "spadek",
};

// Strona tematu /pomoc/<temat> → główny wzór pisma (`/wzory/<pismo>`, data/tresci): odsyłacz „Instrukcja i wzór” w panelu bocznym.
export const POMOC_WZORY: Record<string, string> = {
  "nakaz-zaplaty": "sprzeciw-od-nakazu-zaplaty",
  "wezwanie-parking": "odpowiedz-na-wezwanie-do-zaplaty",
  "windykacja-komornik": "odpowiedz-na-wezwanie-do-zaplaty",
  rozwod: "pozew-o-rozwod",
  alimenty: "pozew-o-alimenty",
  spadek: "oswiadczenie-o-odrzuceniu-spadku",
  "wypowiedzenie-praca": "odwolanie-od-wypowiedzenia-umowy-o-prace",
};

// Temat strony /<temat>/<miasto> → strona tematu niezależna od miasta.
export const POMOC_TEMATU_MIEJSKIEGO: Record<string, string> = {
  rozwod: "rozwod",
  "nakaz-zaplaty": "nakaz-zaplaty",
  alimenty: "alimenty",
  windykacja: "windykacja-komornik",
  "prawo-pracy": "wypowiedzenie-praca",
  spadki: "spadek",
  "pisma-procesowe": "pismo-procesowe",
};

// Bez znaczników UTM: odsyłacz wewnętrzny z UTM rozpoczyna w GA4 nową sesję i nadpisuje źródło wejścia z reklamy.
export function adresKreatoraPomocy(topic: string, podtyp: string): string {
  return `/zgloszenie?${new URLSearchParams({ topic, podtyp }).toString()}`;
}
