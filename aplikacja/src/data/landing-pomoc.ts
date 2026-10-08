// Strony tematów /pomoc/<temat>: teksty z marketing/strategia-sprzedazy-20261008/wdrozenie/landing-pages.json
// (wersja 2026-10-08) oraz strona najmu według specyfikacji marketingu z 08.10.2026, sekcja 8.

export interface CtaDodatkowe {
  etykieta: string;
  topic: string;
  podtyp: string;
}

export interface StronaPomocy {
  slug: string;
  topic: string;
  podtyp: string;
  title: string;
  meta: string;
  h1: string;
  lead: string;
  dla: string[];
  termin: string;
  dostajesz: string[];
  faq: [string, string][];
  poradnik?: string;
  ctaDodatkowe?: CtaDodatkowe;
}

export const POMOC_WSPOLNE = {
  eyebrow: "Kancelaria pomocy prawnej online",
  zastrzezenie: "Analizę przygotowuje system sztucznej inteligencji na podstawie przepisów i orzecznictwa. To nie jest porada prawna i nie zastępuje porady prawnika wykonującego zawód. Terminy podane na stronie mają charakter ogólny; w Twojej sprawie decyduje treść pouczeń w piśmie i data doręczenia.",
  zakres: "Zakres analizy i kwotę zobaczysz przed zamówieniem. Nie przewidujemy wyniku sprawy; zapewniamy rzetelną analizę dokumentów i jasny plan kroków.",
  kroki: [["Opisz sprawę", "Wybierasz rodzaj sprawy i opisujesz sytuację własnymi słowami. Nie musisz znać prawniczego języka."], ["Dodaj dokumenty", "Wgrywasz pismo, umowę lub zdjęcia z telefonu. Treść sprawy usuwamy po 30 dniach."], ["Odbierz raport PDF", "Dostajesz ocenę sytuacji, podstawy prawne, terminy i rekomendację kroków. W wariancie z pismem także projekt pisma w PDF. Wynik do 15 minut."]] as [string, string][],
  ctaGlowne: "Opisz sprawę",
  ctaDrugie: "Zobacz przykład analizy",
};

export const STRONY_POMOCY: StronaPomocy[] = [
  {
    slug: "nakaz-zaplaty",
    topic: "pismo-sad",
    podtyp: "nakaz-zaplaty",
    title: "Nakaz zapłaty: sprzeciw i analiza sprawy online",
    meta: "Masz nakaz zapłaty? Sprawdź termin, dokumenty i dostępne kroki. Analiza sprawy i projekt sprzeciwu w PDF. Wynik do 15 minut.",
    h1: "Masz nakaz zapłaty? Sprawdź, co dalej",
    lead: "Wgraj nakaz, opisz sprawę i dowiedz się, jakie masz możliwości. Dostaniesz analizę, plan działania i projekt sprzeciwu w PDF.",
    dla: ["dostałeś nakaz zapłaty z sądu albo z e-sądu (EPU),", "nie wiesz, czy dług jest zasadny, czy kwota jest prawidłowa,", "chcesz złożyć sprzeciw, ale nie wiesz, jak go napisać."],
    termin: "W postępowaniu upominawczym sprzeciw zwykle składa się w ciągu dwóch tygodni od doręczenia nakazu. Dokładny termin i sposób jego liczenia znajdziesz w pouczeniu na nakazie.",
    dostajesz: ["ocenę, czy nakaz i roszczenie wyglądają na zasadne,", "podstawy prawne i wskazanie zarzutów, które warto podnieść,", "listę dokumentów i dowodów do dołączenia,", "projekt sprzeciwu w PDF z uzasadnieniem i wnioskami dowodowymi."],
    faq: [
      ["Ile mam czasu na sprzeciw od nakazu zapłaty?", "W postępowaniu upominawczym zwykle dwa tygodnie od doręczenia nakazu. Termin liczy się od doręczenia, nie od dnia, w którym przeczytałeś pismo. Sprawdź pouczenie na nakazie."],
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
    title: "Wezwanie do zapłaty z parkingu: co zrobić, analiza",
    meta: "Dostałeś wezwanie do zapłaty z parkingu? Sprawdź podstawę roszczenia, kwotę i terminy. Analiza i projekt odpowiedzi w PDF.",
    h1: "Wezwanie z parkingu? Sprawdź, co masz w ręku",
    lead: "Wezwanie do zapłaty nie jest wyrokiem. Wgraj je, opisz sprawę, a pokażemy podstawę roszczenia, składniki kwoty i dostępne kroki.",
    dla: ["dostałeś wezwanie do zapłaty od operatora parkingu,", "nie wiesz, czy opłata dodatkowa jest uzasadniona,", "dostałeś nakaz zapłaty z EPU po wezwaniu."],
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
    slug: "rozwod",
    topic: "rozwod",
    podtyp: "rozwod-bez-orzekania",
    title: "Pozew o rozwód online: analiza sytuacji i pismo w PDF",
    meta: "Rozwód z orzekaniem o winie lub bez. Opisz sytuację, a dostaniesz analizę, plan działania i projekt pozwu w PDF. Bez wizyt.",
    h1: "Rozwód krok po kroku, w Twoim tempie",
    lead: "Opisz sytuację własnymi słowami i dodaj dokumenty. Raport uporządkuje fakty, wskaże podstawy prawne i przygotuje projekt pozwu w PDF.",
    dla: ["rozważasz rozwód i chcesz zrozumieć, od czego zacząć,", "potrzebujesz pozwu z uzasadnieniem i wnioskami dowodowymi,", "zależy Ci na dyskrecji i na braku wizyt."],
    termin: "Pozew o rozwód składa się do sądu okręgowego. Miejscowo właściwy jest zwykle sąd ostatniego wspólnego miejsca zamieszkania małżonków, jeśli jedno z nich nadal tam mieszka.",
    dostajesz: ["uporządkowanie faktów i żądań (rozwód, władza rodzicielska, alimenty),", "podstawy prawne i omówienie opcji: z orzekaniem o winie lub bez,", "wskazanie właściwego sądu,", "projekt pozwu w PDF z uzasadnieniem i wnioskami dowodowymi."],
    faq: [
      ["Do którego sądu składa się pozew o rozwód?", "Do sądu okręgowego. Miejscowo właściwy jest zwykle sąd ostatniego wspólnego miejsca zamieszkania małżonków, jeśli choć jedno z nich nadal mieszka w jego okręgu."],
      ["Czym różni się rozwód z orzekaniem o winie od rozwodu bez orzekania?", "Przy rozwodzie bez orzekania o winie sąd nie ustala winnego rozkładu pożycia, co wymaga zgodnego stanowiska małżonków w tej kwestii. Przy orzekaniu o winie sąd bada przyczyny rozkładu."],
      ["Ile wynosi opłata sądowa od pozwu?", "Opłata od pozwu o rozwód wynosi 600 zł i jest opłatą sądową, niezależną od naszej usługi. Szczegóły sprawdź w przepisach o kosztach sądowych."],
      ["Czy ktoś zobaczy moją sprawę?", "Treść sprawy i wgrane pliki usuwamy automatycznie po 30 dniach, a połączenie jest szyfrowane. Zasady przetwarzania opisuje Polityka prywatności."],
    ],
    poradnik: "rozwod-krok-po-kroku",
  },
  {
    slug: "alimenty",
    topic: "rozwod",
    podtyp: "alimenty",
    title: "Pozew o alimenty online: analiza sprawy i pismo w PDF",
    meta: "Ustalenie, podwyższenie lub obniżenie alimentów. Opisz sytuację, a przygotujemy analizę i projekt pozwu w PDF. Bez wizyt.",
    h1: "Alimenty: uporządkuj dowody i sformułuj żądanie",
    lead: "Wgraj dokumenty o dochodach i wydatkach, opisz sytuację rodziny. Dostaniesz analizę, plan działania i projekt pozwu o alimenty w PDF.",
    dla: ["chcesz ustalić albo podwyższyć alimenty na dziecko,", "zobowiązany chce obniżenia alimentów z powodu zmiany sytuacji,", "potrzebujesz pozwu z uzasadnieniem i wskazaniem dowodów."],
    termin: "Alimenty można zmienić, gdy zmieniły się potrzeby uprawnionego albo możliwości zobowiązanego. Pozew o alimenty trafia do sądu rejonowego; powód może wybrać sąd właściwy dla pozwanego lub dla uprawnionego.",
    dostajesz: ["zestawienie potrzeb uprawnionego i możliwości zobowiązanego,", "wskazanie dowodów, które warto dołączyć,", "podstawy prawne i rekomendację kwoty żądania do uzasadnienia,", "projekt pozwu w PDF z wnioskami dowodowymi."],
    faq: [
      ["Do którego sądu składa się pozew o alimenty?", "Do sądu rejonowego. Powód może wybrać sąd właściwy dla miejsca zamieszkania pozwanego albo uprawnionego do alimentów."],
      ["Kiedy można zmienić wysokość alimentów?", "Gdy zmieniły się potrzeby uprawnionego lub możliwości zarobkowe i majątkowe zobowiązanego. Warto udokumentować zmianę."],
      ["Czy za pozew o alimenty płaci się opłatę sądową?", "Powód w sprawach o alimenty jest zwolniony z kosztów sądowych. Szczegóły i wyjątki określają przepisy o kosztach sądowych."],
      ["Jakie dokumenty warto zebrać?", "Zaświadczenia o dochodach, rachunki i faktury za utrzymanie dziecka, orzeczenia lub ugody dotyczące alimentów oraz korespondencję między stronami."],
    ],
    poradnik: "alimenty-jak-uzyskac",
  },
  {
    slug: "spadek",
    topic: "spadek",
    podtyp: "odrzucenie-spadku",
    title: "Odrzucenie spadku i zachowek: analiza sprawy online",
    meta: "Przyjąć czy odrzucić spadek? Sprawdź terminy, długi i dostępne kroki. Analiza sprawy i projekt pisma w PDF. Bez wizyt.",
    h1: "Spadek po bliskiej osobie: spokojnie, krok po kroku",
    lead: "Wgraj dokumenty i opisz sytuację. Pokażemy dostępne kroki, terminy i podstawy prawne, a w wariancie z pismem także projekt pisma w PDF.",
    dla: ["rozważasz odrzucenie spadku z długami,", "pominięto Cię w testamencie i myślisz o zachowku,", "potrzebujesz stwierdzenia nabycia spadku albo działu spadku."],
    termin: "Spadek można przyjąć albo odrzucić w ciągu 6 miesięcy od dowiedzenia się o tytule powołania do spadku. Zachowek przedawnia się po 5 latach od ogłoszenia testamentu.",
    dostajesz: ["omówienie skutków przyjęcia i odrzucenia spadku,", "sprawdzenie terminów liczonych w Twojej sprawie,", "podstawy prawne i rekomendację kroków,", "projekt pisma w PDF (np. wniosek o stwierdzenie nabycia spadku albo wezwanie do zapłaty zachowku)."],
    faq: [
      ["Ile czasu mam na odrzucenie spadku?", "Sześć miesięcy od dowiedzenia się o tytule powołania do spadku. Termin liczy się od dowiedzenia się, a nie od śmierci spadkodawcy."],
      ["Co, jeśli nie złożę oświadczenia w terminie?", "Brak oświadczenia w terminie oznacza przyjęcie spadku z dobrodziejstwem inwentarza, co ogranicza odpowiedzialność za długi do wartości odziedziczonego majątku."],
      ["Gdzie składa się oświadczenie o odrzuceniu spadku?", "Przed sądem rejonowym albo przed notariuszem. Sposób wybierasz zależnie od okoliczności."],
      ["Po jakim czasie przedawnia się zachowek?", "Roszczenie o zachowek przedawnia się z upływem 5 lat od ogłoszenia testamentu."],
    ],
    poradnik: "sprawa-spadkowa-polsko-niemiecka-2026",
    ctaDodatkowe: {"etykieta": "Sprawa spadkowa", "topic": "spadek", "podtyp": "stwierdzenie-spadku"},
  },
  {
    slug: "najem",
    topic: "sprawa-umowa",
    podtyp: "niewykonanie",
    title: "Najem: kaucja, wypowiedzenie i umowa – analiza online",
    meta: "Spór o kaucję, wypowiedzenie najmu albo umowa do podpisu? Sprawdź zasady i terminy. Analiza sytuacji i projekt pisma w PDF. Wynik do 15 minut.",
    h1: "Kaucja, wypowiedzenie najmu, umowa – co dalej",
    lead: "Spór o kaucję, wypowiedzenie umowy najmu albo sprawdzenie umowy przed podpisaniem: dostaniesz analizę sytuacji, terminy i projekt pisma w PDF.",
    dla: ["spierasz się z wynajmującym albo najemcą o zwrot kaucji,", "dostałeś wypowiedzenie umowy najmu albo chcesz ją wypowiedzieć,", "chcesz sprawdzić umowę najmu, także najmu okazjonalnego, przed podpisaniem."],
    termin: "Przy najmie lokalu mieszkalnego kaucja podlega zwrotowi w ciągu miesiąca od opróżnienia lokalu, po potrąceniu należności wynajmującego z tytułu najmu. Okres wypowiedzenia wynika z umowy albo z przepisów i zależy m.in. od tego, czy umowa jest zawarta na czas określony; sprawdź treść swojej umowy.",
    dostajesz: ["ocenę rozliczenia kaucji i dokonanych potrąceń,", "omówienie zasad wypowiedzenia wynikających z umowy i z przepisów,", "listę dowodów, które warto zebrać (protokół zdania lokalu, zdjęcia, korespondencja),", "projekt pisma w PDF, np. wezwania do zwrotu kaucji albo odpowiedzi na wypowiedzenie."],
    faq: [
      ["Kiedy wynajmujący powinien oddać kaucję?", "Przy najmie lokalu mieszkalnego kaucja podlega zwrotowi w ciągu miesiąca od opróżnienia lokalu, po potrąceniu należności wynajmującego z tytułu najmu. Warto mieć podpisany protokół zdania lokalu."],
      ["Czy wynajmujący może potrącić koszty remontu?", "Może potrącić należności z tytułu najmu, np. za uszkodzenia wykraczające poza zwykłe zużycie. Za zużycie będące następstwem prawidłowego używania lokalu najemca co do zasady nie odpowiada, dlatego znaczenie mają protokół i zdjęcia."],
      ["Co zawiera analiza umowy najmu?", "Wskazanie ryzykownych i niejasnych zapisów (kaucja, kary umowne, wypowiedzenie, najem okazjonalny), wyjaśnienie ich skutków prostym językiem i propozycje zmian do negocjacji."],
    ],
  },
  {
    slug: "wypowiedzenie-praca",
    topic: "praca",
    podtyp: "zwolnienie",
    title: "Wypowiedzenie umowy o pracę: odwołanie i analiza online",
    meta: "Dostałeś wypowiedzenie? Sprawdź termin 21 dni i dostępne kroki. Analiza sprawy i projekt odwołania do sądu pracy w PDF.",
    h1: "Wypowiedzenie umowy o pracę: sprawdź, co możesz zrobić",
    lead: "Wgraj wypowiedzenie i umowę, opisz sytuację. Dostaniesz analizę, plan działania i projekt odwołania do sądu pracy w PDF.",
    dla: ["dostałeś wypowiedzenie lub rozwiązanie umowy bez wypowiedzenia,", "doświadczasz mobbingu albo dyskryminacji,", "pracodawca zalega z wynagrodzeniem."],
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
    slug: "windykacja-komornik",
    topic: "windykacja",
    podtyp: "komornik",
    title: "Windykacja i komornik: analiza sprawy i pismo online",
    meta: "Wezwanie od windykatora, cesja długu, zajęcie przez komornika. Sprawdź podstawy roszczenia i terminy. Analiza i pismo w PDF.",
    h1: "Windykator albo komornik? Najpierw porządek w dokumentach",
    lead: "Wgraj wezwanie, nakaz lub zawiadomienie komornika. Sprawdzimy podstawy roszczenia, terminy i dostępne kroki, a w wariancie z pismem przygotujemy projekt pisma w PDF.",
    dla: ["dostałeś wezwanie od firmy windykacyjnej,", "Twój dług został sprzedany (cesja),", "komornik zajął rachunek lub wynagrodzenie."],
    termin: "Skargę na czynność komornika wnosi się zwykle w ciągu tygodnia od czynności albo od dnia, w którym dowiedziałeś się o niej. Sprawdź pouczenie w zawiadomieniu.",
    dostajesz: ["sprawdzenie podstaw roszczenia i jego wysokości,", "ocenę ewentualnego przedawnienia,", "omówienie kroków wobec komornika i wierzyciela,", "projekt pisma (np. skargi na czynności komornika albo odpowiedzi na wezwanie) w PDF."],
    faq: [
      ["Czy wezwanie od windykatora jest wyrokiem?", "Nie. To wezwanie do zapłaty. Dopiero tytuł wykonawczy, np. wyrok lub nakaz z klauzulą wykonalności, pozwala wszcząć egzekucję komorniczą."],
      ["Kiedy roszczenie jest przedawnione?", "Co do zasady po 6 latach, a roszczenia związane z działalnością gospodarczą po 3 latach. Wobec konsumenta sąd bierze przedawnienie pod uwagę z urzędu; w pozostałych sprawach trzeba podnieść zarzut przedawnienia."],
      ["Co to jest cesja wierzytelności?", "Wierzyciel może sprzedać dług innej firmie. Nowy wierzyciel powinien wykazać nabycie wierzytelności, a dłużnik zachowuje zarzuty, które miał wobec poprzedniego wierzyciela."],
      ["Jaki termin mam na skargę na czynność komornika?", "Zwykle tydzień od dokonania czynności albo od dnia, w którym dowiedziałeś się o niej. Szczegóły są w pouczeniu."],
    ],
    poradnik: "windykacja-jak-sie-bronic",
  },
  {
    slug: "pismo-procesowe",
    topic: "pismo-sad",
    podtyp: "pozew",
    title: "Pismo procesowe online: pozew, odpowiedź, apelacja",
    meta: "Pozew, odpowiedź na pozew, apelacja, zażalenie. Wgraj dokumenty, a dostaniesz analizę i projekt pisma w PDF. Wynik do 15 minut.",
    h1: "Pismo do sądu przygotowane na podstawie Twoich dokumentów",
    lead: "Wskaż rodzaj pisma i wgraj dokumenty. Dostaniesz analizę sytuacji oraz projekt pisma z petitum, uzasadnieniem i wnioskami dowodowymi w PDF.",
    dla: ["musisz odpowiedzieć na pozew lub pismo sądu,", "chcesz złożyć apelację, zażalenie albo wniosek,", "potrzebujesz poprawnej struktury pisma procesowego."],
    termin: "Terminy procesowe liczą się od doręczenia pisma, a ich długość zależy od rodzaju czynności. Apelację zwykle składa się w ciągu dwóch tygodni od doręczenia wyroku z uzasadnieniem, a wniosek o uzasadnienie w ciągu siedmiu dni.",
    dostajesz: ["analizę sytuacji procesowej i terminów,", "wskazanie właściwego sądu,", "podstawy prawne i wybór argumentów,", "projekt pisma w PDF z petitum, uzasadnieniem i wnioskami dowodowymi."],
    faq: [
      ["Jakie pisma można przygotować?", "Najczęściej odpowiedź na pozew, sprzeciw od nakazu zapłaty, apelację, zażalenie oraz pozew w typowych sprawach. Rodzaj pisma wybierasz w formularzu."],
      ["Czy sąd przyjmie pismo przygotowane online?", "Sąd ocenia treść i spełnienie wymogów formalnych, a nie sposób przygotowania pisma. Pismo musi być podpisane przez Ciebie."],
      ["Czy projekt pisma przesądza o wyniku sprawy?", "Nie. Wynik sprawy zależy od okoliczności i dowodów. Zapewniamy rzetelną analizę i poprawnie zbudowane pismo."],
      ["Od kiedy liczy się termin na pismo?", "Zwykle od doręczenia pisma, na które odpowiadasz. Sprawdź pouczenie i dowód doręczenia."],
    ],
  },
  {
    slug: "umowa",
    topic: "umowa-podpis",
    podtyp: "umowa-inna",
    title: "Analiza umowy przed podpisem online",
    meta: "Wgraj umowę przed podpisem. Wskażemy ryzykowne zapisy i zaproponujemy zmiany. Raport w PDF, wynik do 15 minut.",
    h1: "Umowa do podpisu? Sprawdź ją spokojnie",
    lead: "Wgraj umowę najmu, pracy, kupna albo współpracy. Wskażemy ryzykowne zapisy, wyjaśnimy je prostym językiem i zaproponujemy, co zmienić.",
    dla: ["podpisujesz umowę najmu, pracy, kupna lub współpracy,", "masz wątpliwości co do kar umownych i wypowiedzenia,", "chcesz wiedzieć, na co zwrócić uwagę przed podpisem."],
    termin: "Najłatwiej zmienić umowę przed podpisem. Po podpisie zapisy zwykle wiążą obie strony, a zmiana wymaga zgody kontrahenta.",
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
    slug: "konsument",
    topic: "konsument",
    podtyp: "reklamacja",
    title: "Reklamacja towaru i odstąpienie od umowy: pismo online",
    meta: "Sprzedawca odrzucił reklamację? Sprawdź rękojmię, odstąpienie od umowy i kroki. Analiza i pismo w PDF, wynik do 15 minut.",
    h1: "Reklamacja, zwrot, rękojmia: poznaj swoje prawa",
    lead: "Opisz problem z towarem lub usługą i wgraj dokumenty zakupu. Dostaniesz analizę, plan działania i projekt pisma w PDF.",
    dla: ["sprzedawca odrzucił reklamację,", "chcesz odstąpić od umowy zawartej na odległość,", "rozważasz pozew o zwrot pieniędzy."],
    termin: "Od umowy zawartej na odległość można zwykle odstąpić w ciągu 14 dni. Rękojmia za nowy towar trwa 2 lata. Sprzedawca ma 14 dni na odpowiedź na reklamację, a brak odpowiedzi oznacza uznanie żądania.",
    dostajesz: ["ocenę, czy przysługuje Ci rękojmia, gwarancja albo odstąpienie,", "wybór żądania: naprawa, wymiana, obniżenie ceny, zwrot pieniędzy,", "podstawy prawne i terminy,", "projekt reklamacji, odstąpienia albo pozwu w PDF."],
    faq: [
      ["Ile czasu ma sprzedawca na odpowiedź na reklamację?", "14 dni. Brak odpowiedzi w tym terminie oznacza uznanie reklamacji za zasadną."],
      ["Jak długo trwa rękojmia?", "Za nowy towar sprzedawca odpowiada przez dwa lata od wydania towaru, jeśli niezgodność z umową istniała w chwili wydania lub ujawniła się w tym czasie."],
      ["Czy rękojmia i gwarancja to to samo?", "Nie. Rękojmia wynika z ustawy i dotyczy sprzedawcy, a gwarancja z oświadczenia gwaranta, np. producenta, i ma własne warunki."],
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
