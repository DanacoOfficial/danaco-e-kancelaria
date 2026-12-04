// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { PraktykaKodeksu } from "./typ";

export const PRAKTYKA: PraktykaKodeksu = {
  "126": {
    temat: "wymogi pisma procesowego",
    skutek: [
      "Art. 126 wylicza, co powinno znaleźć się w każdym piśmie procesowym: oznaczenie sądu, dane stron i ich pełnomocników, rodzaj pisma, osnowę wniosku lub oświadczenia, a gdy to konieczne — fakty i dowody na ich wykazanie, podpis oraz wykaz załączników (§ 1). Pierwsze pismo w sprawie ma dodatkowe wymogi, m.in. oznaczenie przedmiotu sporu, adresy stron oraz numer PESEL lub NIP albo numer w rejestrze (§ 2); dalsze pisma powinny zawierać sygnaturę akt (§ 2¹).",
      "Dla osoby występującej w sądzie bez prawnika to praktyczna lista kontrolna. Pismo, które nie spełnia wymogów formalnych, jest wzywane do uzupełnienia, co wydłuża sprawę, a przy terminach może narazić na kłopot, jeśli braki nie zostaną usunięte w czasie. Pełnomocnik, który wcześniej nie złożył pełnomocnictwa, dołącza je do pisma (§ 3), a pismo wnoszone elektronicznie opatruje się kwalifikowanym podpisem elektronicznym, podpisem zaufanym albo osobistym (§ 5).",
    ],
    pytania: [
      {
        q: "Co powinno zawierać każde pismo procesowe?",
        a: "Oznaczenie sądu, imiona i nazwiska lub nazwy stron wraz z przedstawicielami i pełnomocnikami, oznaczenie rodzaju pisma, osnowę wniosku lub oświadczenia, a w razie potrzeby wskazanie faktów i dowodów na ich wykazanie, podpis oraz wymienienie załączników. Do pisma dołącza się załączniki, które w nim wymieniono.",
        kotwice: ["oznaczenie sądu, do którego jest skierowane", "oznaczenie rodzaju pisma", "wymienienie załączników"],
      },
      {
        q: "Czym różni się pierwsze pismo w sprawie od dalszych pism?",
        a: "Pierwsze pismo ma dodatkowe wymogi z § 2: oznaczenie przedmiotu sporu, miejsca zamieszkania lub siedziby i adresy stron oraz ich przedstawicieli, a także numer PESEL lub NIP powoda będącego osobą fizyczną albo numer w rejestrze powoda niebędącego osobą fizyczną. Dalsze pisma, poza podstawowymi elementami z § 1, powinny zawierać sygnaturę akt.",
        kotwice: ["Dalsze pisma procesowe, poza elementami określonymi w § 1, powinny zawierać sygnaturę akt."],
      },
      {
        q: "Czy skarga kasacyjna musi spełniać wymagania pierwszego pisma w sprawie?",
        a: "Nie. Sąd Najwyższy w kilku postanowieniach przyjął, że skarga kasacyjna nie musi spełniać wymagań z art. 126 § 2 dla pierwszego pisma w sprawie. Z orzecznictwa wynika też, że obowiązek wskazania adresu strony będącej osobą fizyczną dotyczy jej adresu zamieszkania, a pierwsze pismo wniesione przez pełnomocnika powinno zawierać pełnomocnictwo (zob. orzeczenia wyżej).",
      },
    ],
  },
  "187": {
    temat: "co zawiera pozew",
    skutek: [
      "Art. 187 mówi, co musi zawierać pozew: spełniać warunki pisma procesowego oraz dokładnie określać żądanie, a w sprawach o prawa majątkowe także wartość przedmiotu sporu (chyba że przedmiotem jest oznaczona kwota pieniężna), wskazywać datę wymagalności roszczenia, fakty, na których powód opiera żądanie, a w miarę potrzeby także te uzasadniające właściwość sądu, oraz informację, czy strony podjęły próbę mediacji lub innego pozasądowego rozwiązania sporu — albo wyjaśnienie, dlaczego jej nie podjęto (§ 1).",
      "Dla powoda to lista rzeczy, które trzeba przygotować przed złożeniem pozwu; braki formalne opóźniają sprawę. Pozew może zawierać także wnioski dowodowe i inne wnioski, np. o zabezpieczenie powództwa czy o wezwanie świadków i biegłych (§ 2). Dobrze sformułowane, konkretne żądanie to podstawa całej sprawy: sąd nie rozstrzyga o tym, o co powód nie wnosi.",
    ],
    pytania: [
      {
        q: "Co musi zawierać pozew?",
        a: "Dokładnie określone żądanie (w sprawach o prawa majątkowe także wartość przedmiotu sporu, chyba że chodzi o oznaczoną kwotę pieniężną), datę wymagalności roszczenia w sprawach o zasądzenie, wskazanie faktów, na których powód opiera żądanie, oraz informację o próbie mediacji lub innego pozasądowego sposobu rozwiązania sporu albo wyjaśnienie, dlaczego jej nie podjęto. Pozew powinien też spełniać warunki pisma procesowego z art. 126.",
        kotwice: ["dokładnie określone żądanie", "oznaczenie daty wymagalności roszczenia w sprawach o zasądzenie roszczenia", "informację, czy strony podjęły próbę mediacji lub innego pozasądowego sposobu rozwiązania sporu"],
      },
      {
        q: "Czy trzeba próbować mediacji przed wniesieniem pozwu?",
        a: "Przepis nie nakazuje mediacji, ale wymaga, aby pozew zawierał informację, czy strony podjęły próbę mediacji lub innego pozasądowego sposobu rozwiązania sporu, a jeżeli takich prób nie podjęto — wyjaśnienie przyczyn ich niepodjęcia. Samo przekazanie tej informacji jest więc obowiązkiem powoda.",
        kotwice: ["a w przypadku gdy takich prób nie podjęto, wyjaśnienie przyczyn ich niepodjęcia"],
      },
      {
        q: "Jak precyzyjne musi być żądanie pozwu?",
        a: "Bardzo. Art. 187 wymaga „dokładnie określonego żądania”, a Sąd Najwyższy podkreślał, że prawidłowe prowadzenie procesu wymaga precyzyjnego i jednoznacznego sformułowania żądania, wskazującego rodzaj ochrony prawnej, której powód oczekuje; w pozwie należy też wskazać okoliczności uzasadniające właściwość sądu, gdy ustawa przewiduje właściwość przemienną (zob. orzeczenia wyżej).",
      },
    ],
    liczby: ["126"],
  },
  "232": {
    temat: "ciężar dowodu w procesie",
    skutek: [
      "Art. 232 nakłada na strony obowiązek wskazywania dowodów dla stwierdzenia faktów, z których wywodzą skutki prawne. Zdanie drugie przewiduje dodatkowo, że sąd może dopuścić dowód niewskazany przez stronę, a więc ma pewną swobodę uzupełnienia materiału dowodowego, choć nie ma takiego obowiązku.",
      "W praktyce oznacza to, że strona sama odpowiada za zebranie i zgłoszenie dowodów: dokumentów, zeznań świadków, opinii biegłych. Sąd z urzędu nie zastąpi jej w tym zadaniu, więc brak dowodu na ważny fakt zwykle obciąża tę stronę, która z faktu wywodzi korzystne skutki (por. art. 6 KC). Dowody należy zgłaszać w odpowiednim czasie, bo spóźnione mogą zostać pominięte.",
    ],
    pytania: [
      {
        q: "Kto w procesie cywilnym musi wskazać dowody?",
        a: "Strony. Zgodnie z art. 232 zdanie pierwsze strony są obowiązane wskazywać dowody dla stwierdzenia faktów, z których wywodzą skutki prawne. Sąd Najwyższy i sądy apelacyjne podkreślają, że adresatem tej normy są strony, a nie sąd.",
        kotwice: ["Strony są obowiązane wskazywać dowody dla stwierdzenia faktów, z których wywodzą skutki prawne."],
      },
      {
        q: "Czy sąd może sam dopuścić dowód?",
        a: "Tak, ale nie musi. Zdanie drugie art. 232 stanowi, że sąd może dopuścić dowód niewskazany przez stronę. Możliwość ta nie zwalnia stron z obowiązku inicjatywy dowodowej, dlatego nie należy zakładać, że sąd uzupełni braki za stronę.",
        kotwice: ["Sąd może dopuścić dowód niewskazany przez stronę."],
      },
      {
        q: "Jak art. 232 KPC ma się do art. 6 KC?",
        a: "Art. 6 KC rozstrzyga, na kim spoczywa ciężar udowodnienia faktu (na tym, kto wywodzi z niego skutki prawne), a art. 232 KPC nakłada na strony obowiązek wskazywania dowodów. Oba przepisy uzupełniają się: pierwszy mówi, kto ponosi ryzyko braku dowodu, drugi — kto ma o dowody zadbać w toku procesu. W orzecznictwie bywają powoływane łącznie.",
      },
    ],
    liczby: ["6"],
  },
  "339": {
    temat: "wyrok zaoczny",
    skutek: [
      "Art. 339 pozwala sądowi wydać wyrok zaoczny na posiedzeniu niejawnym, gdy pozwany w wyznaczonym terminie nie złożył odpowiedzi na pozew (§ 1). W takim przypadku przyjmuje się za prawdziwe twierdzenia powoda o faktach zawarte w pozwie lub pismach procesowych doręczonych pozwanemu przed posiedzeniem, chyba że budzą one uzasadnione wątpliwości albo zostały przytoczone w celu obejścia prawa (§ 2).",
      "Dla pozwanego to poważne ostrzeżenie: brak odpowiedzi na pozew w terminie może skutkować wyrokiem, w którym sąd przyjmie wersję powoda za prawdziwą, bez przeprowadzania pełnego postępowania dowodowego. Dlatego otrzymanie pozwu wymaga niezwłocznej reakcji: zapoznania się z żądaniem, ustalenia terminu na odpowiedź i przygotowania stanowiska, a jeśli to potrzebne — wniesienia środka zaskarżenia od wyroku zaocznego w ustawowym terminie.",
      "Dla powoda przepis oznacza, że starannie sformułowane fakty w pozwie mają szczególną wagę, bo sąd opiera na nich wyrok, ale nie przyjmie ich, jeżeli budzą uzasadnione wątpliwości lub zmierzają do obejścia prawa.",
    ],
    pytania: [
      {
        q: "Kiedy sąd może wydać wyrok zaoczny?",
        a: "Zgodnie z art. 339 § 1 sąd może wydać wyrok zaoczny na posiedzeniu niejawnym, gdy pozwany w wyznaczonym terminie nie złożył odpowiedzi na pozew. Oznacza to, że do wyroku zaocznego może dojść bez rozprawy i bez udziału pozwanego, jeżeli nie odpowiedział na pozew w terminie wyznaczonym przez sąd.",
        kotwice: ["Sąd może wydać wyrok zaoczny na posiedzeniu niejawnym, gdy pozwany w wyznaczonym terminie nie złożył odpowiedzi na pozew."],
      },
      {
        q: "Czy sąd musi uwierzyć wszystkiemu, co napisał powód?",
        a: "Nie. Sąd przyjmuje za prawdziwe twierdzenia powoda o faktach, ale nie wtedy, gdy budzą one uzasadnione wątpliwości albo zostały przytoczone w celu obejścia prawa (§ 2). Sąd ocenia więc wiarygodność twierdzeń także w razie braku odpowiedzi pozwanego.",
        kotwice: ["chyba że budzą one uzasadnione wątpliwości albo zostały przytoczone w celu obejścia prawa"],
      },
      {
        q: "Co zrobić po otrzymaniu pozwu?",
        a: "Przede wszystkim sprawdzić, w jakim terminie należy odpowiedzieć na pozew, i dotrzymać go, składając odpowiedź z własnym stanowiskiem, wnioskami dowodowymi i dokumentami. Jeżeli wyrok zaoczny już zapadł, trzeba w ustawowym terminie wnieść od niego środek zaskarżenia; termin i sposób opisuje pouczenie dołączone do wyroku. W razie wątpliwości lepiej skonsultować się z prawnikiem jak najszybciej.",
      },
    ],
  },
  "455": {
    temat: "rozprawa mimo nieobecności",
    skutek: [
      "Art. 455 stanowi, że rozprawa odbywa się bez względu na niestawiennictwo jednej ze stron. Przepis ma więc chronić tempo postępowania: nieobecność strony nie powinna blokować rozpoznania sprawy.",
      "Dla uczestnika procesu wynika z tego praktyczna wskazówka: nie należy zakładać, że rozprawa się nie odbędzie tylko dlatego, że ktoś się na niej nie stawi. Jeżeli nieobecność jest usprawiedliwiona, trzeba zawiadomić o niej sąd i wnieść o odroczenie rozprawy, zanim zapadnie rozstrzygnięcie. W zwykłym procesie cywilnym o skutkach niestawiennictwa decydują także inne przepisy, m.in. o odroczeniu rozprawy (art. 214) oraz o wyroku zaocznym (art. 339).",
      "Warto pamiętać, że brzmienie przepisu jest bardzo krótkie, a jego zastosowanie zależy od rodzaju postępowania, w którym jest stosowany. Dlatego przed podjęciem decyzji o niestawiennictwie warto sprawdzić, jakie skutki przewidują przepisy właściwe dla danej sprawy.",
    ],
    pytania: [
      {
        q: "Czy rozprawa odbędzie się, jeśli nie przyjdę do sądu?",
        a: "Zgodnie z art. 455 rozprawa odbywa się bez względu na niestawiennictwo jednej ze stron, więc sąd może rozpoznać sprawę mimo Twojej nieobecności. Nie oznacza to, że nieobecność jest bez znaczenia: sąd może wtedy opierać się na materiale zebranym bez Twojego udziału, a Ty tracisz możliwość złożenia wyjaśnień i zadawania pytań.",
        kotwice: ["Rozprawa odbywa się bez względu na niestawiennictwo jednej ze stron."],
      },
      {
        q: "Co zrobić, gdy nie mogę stawić się z ważnego powodu?",
        a: "Zawiadomić sąd jak najwcześniej i uprawdopodobnić przyczynę, np. zwolnieniem lekarskim, oraz wnieść o odroczenie rozprawy. W zwykłym procesie sąd odracza rozprawę, gdy nieobecność strony jest usprawiedliwiona (art. 214). Bez takiego zawiadomienia sąd może rozpoznać sprawę mimo nieobecności.",
      },
      {
        q: "Czy nieobecność na rozprawie oznacza przegraną sprawę?",
        a: "Nie automatycznie. Sąd rozstrzyga na podstawie zebranego materiału i obowiązujących przepisów, a nieobecność strony może wpłynąć na ocenę jej wniosków i zarzutów, zwłaszcza gdy nie zdążyła ich złożyć na piśmie. W sprawach, w których pozwany nie odpowiedział na pozew, w grę wchodzi dodatkowo wyrok zaoczny (art. 339).",
      },
    ],
    liczby: ["214", "339"],
  },
  "480(2)": {
    temat: "termin na zaskarżenie",
    skutek: [
      "Art. 480² określa, co sąd zapisuje w nakazie zapłaty i w jakim terminie pozwany może go zaskarżyć. Sąd nakazuje pozwanemu, aby w oznaczonym terminie zaspokoił roszczenie w całości wraz z kosztami albo wniósł środek zaskarżenia (§ 1). Dla nakazu zapłaty wydanego w postępowaniu upominawczym i doręczanego w kraju termin wynosi dwa tygodnie od dnia doręczenia nakazu (§ 2 pkt 1); dłuższe terminy dotyczą doręczenia za granicą: miesiąc w Unii Europejskiej i trzy miesiące poza jej terytorium.",
      "Najważniejszy skutek praktyczny jest zapisany w § 4: nakaz zapłaty, od którego nie wniesiono środka zaskarżenia, ma skutki prawomocnego wyroku. Oznacza to, że po upływie terminu wierzyciel może prowadzić egzekucję, a pozwany traci możliwość zakwestionowania roszczenia w tym postępowaniu. Dlatego po otrzymaniu nakazu zapłaty trzeba od razu sprawdzić datę doręczenia i policzyć termin, a następnie wnieść sprzeciw (w postępowaniu upominawczym) lub zarzuty (w nakazowym) albo zapłacić należność.",
      "Pozwanemu nakaz doręcza się z odpisem pozwu, odpisami załączników i pouczeniem o terminie i sposobie zaskarżenia oraz skutkach niezaskarżenia (§ 3). Warto zachować kopertę lub potwierdzenie odbioru, bo data doręczenia decyduje o terminie.",
    ],
    pytania: [
      {
        q: "Ile mam czasu na sprzeciw od nakazu zapłaty?",
        a: "W postępowaniu upominawczym, gdy nakaz doręcza się w kraju, termin wynosi dwa tygodnie od dnia doręczenia nakazu (art. 480² § 2 pkt 1). Gdy doręczenie ma miejsce poza granicami kraju na terytorium Unii Europejskiej, termin wynosi miesiąc, a poza terytorium Unii — trzy miesiące. Termin liczy się od doręczenia, a nie od daty wydania nakazu.",
        kotwice: ["dwa tygodnie od dnia doręczenia nakazu w przypadku nakazu zapłaty wydanego w postępowaniu upominawczym, gdy doręczenie nakazu pozwanemu ma mieć miejsce w kraju", "trzy miesiące od dnia doręczenia nakazu"],
      },
      {
        q: "Co się stanie, jeśli nie zaskarżę nakazu zapłaty?",
        a: "Zgodnie z § 4 nakaz zapłaty, od którego nie wniesiono środka zaskarżenia, ma skutki prawomocnego wyroku. Wierzyciel może wtedy wystąpić o nadanie klauzuli wykonalności i wszcząć egzekucję, a pozwany nie może już w tym postępowaniu kwestionować roszczenia.",
        kotwice: ["Nakaz zapłaty, od którego nie wniesiono środka zaskarżenia, ma skutki prawomocnego wyroku."],
      },
      {
        q: "Co powinien zawierać odpis doręczonego nakazu?",
        a: "Pozwanemu nakaz zapłaty doręcza się z odpisem pozwu, z odpisami załączników do pozwu oraz pouczeniem o terminie i sposobie zaskarżenia nakazu oraz skutkach jego niezaskarżenia (§ 3). Jeżeli pouczenia lub załączników brakuje, warto to natychmiast zgłosić w sądzie, nie czekając na upływ terminu.",
        kotwice: ["pouczeniem o terminie i sposobie zaskarżenia nakazu oraz skutkach jego niezaskarżenia"],
      },
    ],
  },
  "499": {
    temat: "kiedy sąd wyda nakaz",
    skutek: [
      "Art. 499 wskazuje, kiedy sąd wydaje nakaz zapłaty w postępowaniu upominawczym: w sprawach określonych w art. 480¹ § 1, chyba że według treści pozwu roszczenie jest oczywiście bezzasadne, twierdzenia co do faktów budzą wątpliwość albo zaspokojenie roszczenia zależy od świadczenia wzajemnego.",
      "Dla powoda oznacza to, że pozew w tym trybie musi być przekonujący i spójny już na pierwszy rzut oka: sąd ocenia go bez wysłuchania pozwanego, więc luki lub niejasności w opisie faktów mogą zakończyć się odmową wydania nakazu i skierowaniem sprawy na zwykły tryb. Dla pozwanego — że nakaz wydany bez jego udziału ma ograniczony zakres weryfikacji, a w razie spraw wymagających świadczenia wzajemnego (np. zapłaty za towar, który ma być wydany po zapłacie) sąd nie powinien go wydawać.",
      "Po doręczeniu nakazu pozwany ma prawo wnieść sprzeciw (art. 505), a ważny jest termin określony w art. 480² § 2.",
    ],
    pytania: [
      {
        q: "Kiedy sąd odmówi wydania nakazu zapłaty w postępowaniu upominawczym?",
        a: "Gdy według treści pozwu roszczenie jest oczywiście bezzasadne, twierdzenia co do faktów budzą wątpliwość albo zaspokojenie roszczenia zależy od świadczenia wzajemnego. W takich przypadkach sąd nie wydaje nakazu, a sprawa toczy się w zwykłym trybie.",
        kotwice: ["roszczenie jest oczywiście bezzasadne", "twierdzenia co do faktów budzą wątpliwość", "zaspokojenie roszczenia zależy od świadczenia wzajemnego"],
      },
      {
        q: "Czy pozwany jest słuchany przed wydaniem nakazu?",
        a: "Nie. Nakaz zapłaty w postępowaniu upominawczym wydaje sąd na podstawie treści pozwu, zanim pozwany zajmie stanowisko. Dlatego art. 499 opiera ocenę na tym, co wynika z pozwu: jeśli roszczenie jest oczywiście bezzasadne lub fakty budzą wątpliwość, nakazu nie wydaje się. Pozwany może się bronić po doręczeniu nakazu, wnosząc sprzeciw.",
        kotwice: ["chyba że według treści pozwu"],
      },
      {
        q: "Co zrobić po otrzymaniu nakazu zapłaty?",
        a: "Natychmiast sprawdzić datę doręczenia i termin na zaskarżenie (art. 480² § 2: w kraju dwa tygodnie od doręczenia w postępowaniu upominawczym), a następnie wnieść sprzeciw (art. 505) albo zapłacić należność. Niezaskarżony nakaz ma skutki prawomocnego wyroku, więc zwłoka jest ryzykowna.",
      },
    ],
    liczby: ["505", "480"],
  },
  "505": {
    temat: "sprzeciw od nakazu",
    skutek: [
      "Art. 505 daje pozwanemu prawo wniesienia sprzeciwu od nakazu zapłaty (§ 1). Skutek sprzeciwu opisuje § 2: nakaz traci moc w części zaskarżonej sprzeciwem, a sprzeciw jednego ze współpozwanych o to samo roszczenie albo co do jednego lub niektórych uwzględnionych roszczeń powoduje utratę mocy nakazu jedynie co do nich. Na wniosek strony sąd wydaje postanowienie stwierdzające utratę mocy nakazu w całości lub w części (§ 3).",
      "Dla pozwanego oznacza to realną szansę na obronę: wniesienie sprzeciwu w terminie (art. 480² § 2: w kraju dwa tygodnie od doręczenia nakazu w postępowaniu upominawczym) powoduje, że sprawa jest rozpoznawana merytorycznie, a pozwany może przedstawić zarzuty i dowody. Sprzeciw może dotyczyć całości albo tylko części roszczenia — nakaz traci moc tylko w zakresie, w jakim został zaskarżony.",
      "Przy sprzeciwie ważne jest też to, by w piśmie wskazać, w jakiej części nakaz jest zaskarżany, oraz opłacić sprzeciw, jeśli tego wymagają przepisy o kosztach sądowych. Sąd Najwyższy wskazał, że podstawą obliczenia wpisu od sprzeciwu jest wartość zaskarżonej części roszczenia.",
    ],
    pytania: [
      {
        q: "Czy od nakazu zapłaty można się bronić?",
        a: "Tak. Art. 505 § 1 stanowi, że od nakazu zapłaty pozwany może wnieść sprzeciw. Po wniesieniu sprzeciwu w terminie nakaz traci moc w części nim zaskarżonej, a sprawa jest rozpoznawana na zwykłych zasadach.",
        kotwice: ["Od nakazu zapłaty pozwany może wnieść sprzeciw."],
      },
      {
        q: "Czy sprzeciw może dotyczyć tylko części długu?",
        a: "Tak. Nakaz zapłaty traci moc tylko w części zaskarżonej sprzeciwem (§ 2). Pozwany może więc kwestionować całość lub jedynie część roszczenia; w niezaskarżonej części nakaz zachowuje moc. Sąd Najwyższy podkreślał, że od sprzeciwu pobiera się opłatę od wartości zaskarżonej części roszczenia (zob. orzeczenie wyżej).",
        kotwice: ["Nakaz zapłaty traci moc w części zaskarżonej sprzeciwem."],
      },
      {
        q: "Co ze współpozwanymi, gdy sprzeciw wniesie tylko jeden z nich?",
        a: "Sprzeciw jednego tylko ze współpozwanych o to samo roszczenie oraz co do jednego lub niektórych uwzględnionych roszczeń powoduje utratę mocy nakazu jedynie co do nich (§ 2). Pozostali współpozwani, którzy sprzeciwu nie wnieśli, muszą liczyć się z tym, że wobec nich nakaz zachowuje moc, więc każdy ze współpozwanych powinien dbać o własny termin.",
        kotwice: ["Sprzeciw jednego tylko ze współpozwanych o to samo roszczenie oraz co do jednego lub niektórych uwzględnionych roszczeń powoduje utratę mocy nakazu jedynie co do nich."],
      },
    ],
    liczby: ["480"],
  },
  "758": {
    temat: "właściwość w egzekucji",
    skutek: [
      "Art. 758 przesądza, że sprawy egzekucyjne należą do właściwości sądów rejonowych i działających przy tych sądach komorników. Oznacza to, że wniosek o wszczęcie egzekucji składa się do komornika działającego przy właściwym sądzie rejonowym, a nie np. do sądu okręgowego.",
      "Dla wierzyciela to wskazówka, gdzie skierować wniosek egzekucyjny; dla dłużnika — do jakiego organu kierować skargi na czynności komornika (do sądu rejonowego, przy którym działa komornik). Przy wyborze komornika i właściwości sądu należy uwzględnić też przepisy o właściwości miejscowej i o rewirach komorniczych, które szczegółowo określają, który komornik może prowadzić daną egzekucję.",
      "Przepis ma charakter organizacyjny, ale jego znajomość oszczędza czas: pismo wysłane do niewłaściwego organu bywa przekazywane dalej, co może opóźnić podjęcie czynności egzekucyjnych.",
    ],
    pytania: [
      {
        q: "Do którego sądu należy sprawa egzekucyjna?",
        a: "Do sądu rejonowego, a konkretnie do komornika działającego przy tym sądzie. Art. 758 stanowi, że sprawy egzekucyjne należą do właściwości sądów rejonowych i działających przy tych sądach komorników.",
        kotwice: ["Sprawy egzekucyjne należą do właściwości sądów rejonowych i działających przy tych sądach komorników."],
      },
      {
        q: "Gdzie składa się wniosek o wszczęcie egzekucji?",
        a: "Do komornika sądowego, działającego przy właściwym sądzie rejonowym; do wniosku dołącza się tytuł wykonawczy, czyli tytuł egzekucyjny opatrzony klauzulą wykonalności. Właściwość miejscową komornika ustala się według odrębnych przepisów, w zależności od rodzaju egzekucji.",
      },
      {
        q: "Co jest tytułem egzekucyjnym?",
        a: "Katalog tytułów egzekucyjnych zawiera art. 777 KPC. Należą do nich m.in. prawomocne orzeczenie sądu, ugoda zawarta przed sądem oraz akt notarialny, w którym dłużnik poddał się egzekucji. Tytuł egzekucyjny musi uzyskać klauzulę wykonalności, zanim komornik rozpocznie działania.",
      },
    ],
    liczby: ["777"],
  },
  "777": {
    temat: "tytuły egzekucyjne",
    skutek: [
      "Art. 777 wylicza tytuły egzekucyjne, czyli dokumenty, na podstawie których komornik może prowadzić egzekucję. Należą do nich m.in. prawomocne orzeczenie sądu lub orzeczenie podlegające natychmiastowemu wykonaniu, ugoda zawarta przed sądem, a także akt notarialny, w którym dłużnik poddał się egzekucji i który spełnia warunki wskazane w przepisie (§ 1 pkt 4–6).",
      "Dla dłużnika to ważne ostrzeżenie: podpisując akt notarialny z poddaniem się egzekucji, zgadza się na to, że wierzyciel uzyska tytuł egzekucyjny bez wyroku sądu. Przepis wymaga m.in. wskazania w akcie terminu lub zdarzenia, od którego zależy wykonanie obowiązku, a przy aktach dla zabezpieczenia pożyczek zawieranych przez konsumentów ustawa ogranicza wysokość sumy, do której dłużnik może się poddać egzekucji (§ 2¹). Dla wierzyciela — że bez tytułu egzekucyjnego opatrzonego klauzulą wykonalności egzekucja nie ruszy.",
    ],
    pytania: [
      {
        q: "Jakie dokumenty są tytułami egzekucyjnymi?",
        a: "Zgodnie z art. 777 § 1 m.in. prawomocne orzeczenie sądu lub podlegające natychmiastowemu wykonaniu, ugoda zawarta przed sądem, orzeczenie referendarza sądowego, inne orzeczenia, ugody i akty, które z mocy ustawy podlegają wykonaniu w drodze egzekucji sądowej, oraz akty notarialne zawierające poddanie się egzekucji, spełniające warunki z pkt 4–6.",
        kotwice: ["orzeczenie sądu prawomocne lub podlegające natychmiastowemu wykonaniu, jak również ugoda zawarta przed sądem", "akt notarialny, w którym dłużnik poddał się egzekucji"],
      },
      {
        q: "Czy akt notarialny z poddaniem się egzekucji jest tytułem egzekucyjnym?",
        a: "Tak, jeżeli spełnia warunki z art. 777 § 1 pkt 4–6, m.in. obejmuje obowiązek zapłaty sumy pieniężnej określonej w akcie oraz wskazuje termin wykonania lub zdarzenie, od którego zależy wykonanie obowiązku. Sąd Najwyższy przyjął m.in., że dopuszczalne jest nadanie klauzuli wykonalności aktowi notarialnemu z poddaniem się egzekucji świadczeń alimentacyjnych (zob. orzeczenie wyżej).",
      },
      {
        q: "Czy w umowie pożyczki można poddać się egzekucji bez limitu kwoty?",
        a: "Nie, jeżeli pożyczkobiorcą jest osoba fizyczna, a pożyczka nie jest związana bezpośrednio z działalnością gospodarczą lub zawodową. Art. 777 § 2¹ ogranicza wówczas sumę, do której dłużnik poddaje się egzekucji: nie może przekraczać kwoty pożyczki powiększonej o odsetki maksymalne, odsetki maksymalne za opóźnienie za okres do 6 miesięcy oraz maksymalną wysokość pozaodsetkowych kosztów kredytu.",
        kotwice: ["wysokość sumy pieniężnej, do której dłużnik poddaje się egzekucji, nie może przekraczać sumy kwoty pożyczki powiększonej o wysokość odsetek maksymalnych"],
      },
    ],
  },
  "840": {
    temat: "pozbawienie wykonalności",
    skutek: [
      "Art. 840 daje dłużnikowi możliwość wytoczenia powództwa o pozbawienie tytułu wykonawczego wykonalności w całości lub części albo o jego ograniczenie. Podstawy są trzy: dłużnik przeczy zdarzeniom, na których oparto wydanie klauzuli wykonalności; po powstaniu tytułu egzekucyjnego nastąpiło zdarzenie, wskutek którego zobowiązanie wygasło albo nie może być egzekwowane (np. spełnienie świadczenia, a przy wyroku sądowym także zdarzenia po zamknięciu rozprawy); albo małżonek, wobec którego nadano klauzulę, wykaże, że egzekwowane świadczenie wierzycielowi nie należy się.",
      "W praktyce to główne narzędzie obrony dłużnika, który zapłacił dług lub z innego powodu zobowiązanie wygasło po powstaniu tytułu, a mimo to wierzyciel prowadzi egzekucję. Powództwo wnosi się do sądu, a samo jego wytoczenie nie wstrzymuje automatycznie egzekucji — o wstrzymaniu decyduje sąd na wniosek dłużnika. Przy tytule pochodzącym od organu administracyjnego o wygaśnięciu zobowiązania rozstrzyga ten organ (§ 2).",
    ],
    pytania: [
      {
        q: "Kiedy dłużnik może wnieść powództwo przeciwegzekucyjne?",
        a: "Gdy przeczy zdarzeniom, na których oparto wydanie klauzuli wykonalności, gdy po powstaniu tytułu egzekucyjnego nastąpiło zdarzenie, wskutek którego zobowiązanie wygasło albo nie może być egzekwowane, albo gdy małżonek, wobec którego nadano klauzulę, wykaże, że egzekwowane świadczenie wierzycielowi nie należy się (§ 1).",
        kotwice: ["po powstaniu tytułu egzekucyjnego nastąpiło zdarzenie, wskutek którego zobowiązanie wygasło albo nie może być egzekwowane"],
      },
      {
        q: "Czy zapłata długu po wydaniu wyroku jest podstawą powództwa?",
        a: "Tak. Zdarzeniem, wskutek którego zobowiązanie wygasło, jest m.in. spełnienie świadczenia po powstaniu tytułu egzekucyjnego. W orzecznictwie przyjmuje się, że takie zdarzenie uzasadnia żądanie pozbawienia tytułu wykonawczego wykonalności, gdy wierzyciel został zaspokojony poza egzekucją, np. dobrowolnie przez dłużnika; przy wyroku sądowym dłużnik może też oprzeć powództwo na zdarzeniach po zamknięciu rozprawy.",
        kotwice: ["gdy tytułem jest orzeczenie sądowe, dłużnik może oprzeć powództwo także na zdarzeniach, które nastąpiły po zamknięciu rozprawy"],
      },
      {
        q: "Czy można skarżyć nadanie klauzuli wykonalności i jednocześnie wnieść powództwo?",
        a: "Sąd Najwyższy wyraził pogląd, że możliwość wniesienia zażalenia na postanowienie o nadanie klauzuli wykonalności nie wyklucza samo przez się skorzystania z powództwa z art. 840, jeżeli spełnione są jego przesłanki (zob. orzeczenia wyżej). Wybór środka zależy od tego, czy zarzuty dotyczą samego nadania klauzuli, czy zdarzeń wpływających na istnienie lub wykonalność zobowiązania.",
      },
    ],
  },
};
