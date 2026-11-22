// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { PraktykaKodeksu } from "./typ";

export const PRAKTYKA: PraktykaKodeksu = {
  "23": {
    temat: "obowiązki małżonków",
    skutek: [
      "Art. 23 wyraża podstawowe zasady małżeństwa: małżonkowie mają równe prawa i obowiązki. Są obowiązani do wspólnego pożycia, do wzajemnej pomocy i wierności oraz do współdziałania dla dobra rodziny, którą przez swój związek założyli. Przepis jest ogólny i nie przewiduje bezpośrednio sankcji za naruszenie wymienionych obowiązków.",
      "Znaczenie praktyczne ujawnia się w innych sprawach rodzinnych: naruszenie obowiązków z art. 23 bywa oceniane przy rozstrzyganiu o rozwodzie i o winie za rozkład pożycia (art. 56 i 57 KRO), przy sporach o alimenty między małżonkami oraz przy orzekaniu o władzy rodzicielskiej i kontaktach z dziećmi. Zasada równości oznacza, że żaden z małżonków nie ma uprzywilejowanej pozycji w decydowaniu o sprawach rodziny, a decyzje dotyczące wspólnych spraw powinny być podejmowane wspólnie.",
      "W razie sporu małżonków o sprawy rodziny, np. o wychowanie dzieci czy zarząd wspólnym majątkiem, można skorzystać z mediacji, a gdy porozumienie jest niemożliwe — z pomocy sądu rodzinnego.",
    ],
    pytania: [
      {
        q: "Jakie obowiązki mają małżonkowie?",
        a: "Zgodnie z art. 23 małżonkowie mają równe prawa i obowiązki w małżeństwie. Są obowiązani do wspólnego pożycia, do wzajemnej pomocy i wierności oraz do współdziałania dla dobra rodziny, którą przez swój związek założyli. Obowiązki te mają charakter wzajemny i dotyczą obojga małżonków w takim samym stopniu.",
        kotwice: ["Małżonkowie mają równe prawa i obowiązki w małżeństwie.", "do wspólnego pożycia, do wzajemnej pomocy i wierności oraz do współdziałania dla dobra rodziny"],
      },
      {
        q: "Czy małżonek może żądać wierności przed sądem?",
        a: "Obowiązek wierności jest obowiązkiem prawnym małżonków, ale nie podlega przymusowemu wykonaniu. Jego naruszenie ma znaczenie przede wszystkim przy ocenie przyczyn rozkładu pożycia w sprawie o rozwód i przy orzekaniu o winie (art. 57 KRO).",
      },
      {
        q: "Co oznacza równość praw i obowiązków małżonków?",
        a: "Że żaden z małżonków nie ma z mocy prawa pozycji nadrzędnej: obowiązki w rodzinie dzielą się według możliwości i okoliczności, a nie według płci. Równość nie oznacza jednak, że każdy ma wykonywać identyczne czynności — sposób wypełniania obowiązków (np. praca zawodowa, opieka nad dziećmi) małżonkowie ustalają wspólnie.",
      },
    ],
    liczby: ["56", "57"],
  },
  "27": {
    temat: "utrzymanie rodziny",
    skutek: [
      "Art. 27 nakłada na oboje małżonków obowiązek przyczyniania się do zaspokajania potrzeb rodziny, którą przez swój związek założyli, każdy według swych sił oraz swoich możliwości zarobkowych i majątkowych. Zadośćuczynienie temu obowiązkowi może polegać także, w całości lub w części, na osobistych staraniach o wychowanie dzieci i na pracy we wspólnym gospodarstwie domowym.",
      "Z przepisu wynika, że wkład w utrzymanie rodziny nie sprowadza się do pieniędzy: małżonek, który zajmuje się domem i dziećmi, wypełnia obowiązek, nawet jeśli nie osiąga dochodów. Obowiązek istnieje w czasie trwania małżeństwa i dotyczy potrzeb całej rodziny, a nie indywidualnych alimentów między małżonkami, które reguluje odrębny przepis (m.in. art. 60 KRO po rozwodzie).",
    ],
    pytania: [
      {
        q: "Czy małżonek zajmujący się domem i dziećmi wypełnia obowiązek z art. 27?",
        a: "Tak. Zadośćuczynienie obowiązkowi przyczyniania się do zaspokajania potrzeb rodziny może polegać także, w całości lub w części, na osobistych staraniach o wychowanie dzieci i na pracy we wspólnym gospodarstwie domowym. Wkład rodzica opiekującego się dziećmi jest więc traktowany na równi z wkładem finansowym.",
        kotwice: ["na osobistych staraniach o wychowanie dzieci i na pracy we wspólnym gospodarstwie domowym"],
      },
      {
        q: "Czy małżonkowie muszą dzielić się kosztami po równo?",
        a: "Nie. Każdy z małżonków przyczynia się do zaspokajania potrzeb rodziny według swych sił oraz swoich możliwości zarobkowych i majątkowych, więc udziały mogą być różne, np. gdy jedno zarabia więcej. Liczy się realne zaangażowanie obojga w utrzymanie rodziny, a nie dokładny podział kosztów.",
        kotwice: ["każdy według swych sił oraz swych możliwości zarobkowych i majątkowych"],
      },
      {
        q: "Czy art. 27 daje podstawę do alimentów między małżonkami?",
        a: "Nie bezpośrednio. To przepis o wspólnym utrzymaniu rodziny w trakcie małżeństwa. Alimenty między małżonkami lub byłymi małżonkami regulują odrębne przepisy, np. art. 60 KRO o obowiązku po rozwodzie. W orzecznictwie odróżnia się obowiązek wspólnego zaspokajania potrzeb rodziny od indywidualnego obowiązku alimentacyjnego między małżonkami.",
      },
    ],
    liczby: ["60"],
  },
  "56": {
    temat: "przesłanki rozwodu",
    skutek: [
      "Art. 56 określa, kiedy sąd może orzec rozwód. Jeżeli między małżonkami nastąpił zupełny i trwały rozkład pożycia, każdy z małżonków może żądać, aby sąd rozwiązał małżeństwo przez rozwód (§ 1). Rozkład pożycia musi być więc zupełny (obejmować więzi duchowe, fizyczne i gospodarcze) i trwały (niemożliwy do odwrócenia w przewidywalnej przyszłości).",
      "Przepis przewiduje dwa ograniczenia. Mimo rozkładu pożycia rozwód nie jest dopuszczalny, jeżeli wskutek niego miałoby ucierpieć dobro wspólnych małoletnich dzieci małżonków albo jeżeli z innych względów orzeczenie rozwodu byłoby sprzeczne z zasadami współżycia społecznego (§ 2). Rozwód nie jest też dopuszczalny, jeżeli żąda go małżonek wyłącznie winny rozkładu pożycia, chyba że drugi małżonek wyrazi zgodę albo odmowa jego zgody jest w danych okolicznościach sprzeczna z zasadami współżycia społecznego (§ 3).",
      "Dla osób rozważających rozwód praktyczne wnioski są takie: sąd bada całokształt relacji małżonków, a nie tylko deklaracje stron; zgodne stanowisko małżonków ułatwia sprawę, ale nie zastępuje oceny przesłanek; dobro małoletnich dzieci ma szczególną wagę. Orzekając rozwód, sąd rozstrzyga też o władzy rodzicielskiej, kontaktach i alimentach (art. 58 KRO), a na zgodne żądanie małżonków zaniecha orzekania o winie.",
    ],
    pytania: [
      {
        q: "Kiedy sąd orzeknie rozwód?",
        a: "Gdy między małżonkami nastąpił zupełny i trwały rozkład pożycia i nie zachodzą przeszkody z § 2 i 3. Rozkład jest zupełny, gdy ustały więzi duchowe, fizyczne i gospodarcze, i trwały, gdy nie ma widoków na ich odbudowanie. Ocenę zawsze przeprowadza sąd na podstawie dowodów, w tym wyjaśnień małżonków i zeznań świadków.",
        kotwice: ["Jeżeli między małżonkami nastąpił zupełny i trwały rozkład pożycia, każdy z małżonków może żądać"],
      },
      {
        q: "Czy rozwód można uzyskać, gdy małżonkowie mają małoletnie dzieci?",
        a: "Tak, ale nie wtedy, gdy wskutek rozwodu miałoby ucierpieć dobro wspólnych małoletnich dzieci małżonków albo gdyby z innych względów orzeczenie rozwodu było sprzeczne z zasadami współżycia społecznego (§ 2). W praktyce sąd bada sytuację dzieci, możliwość sprawowania nad nimi opieki i wpływ rozwodu na ich sytuację, a przy orzekaniu uwzględnia przede wszystkim ich dobro.",
        kotwice: ["rozwód nie jest dopuszczalny, jeżeli wskutek niego miałoby ucierpieć dobro wspólnych małoletnich dzieci małżonków"],
      },
      {
        q: "Czy małżonek winny rozkładu pożycia może żądać rozwodu?",
        a: "Zgodnie z § 3 rozwód nie jest dopuszczalny, jeżeli żąda go małżonek wyłącznie winny rozkładu pożycia, chyba że drugi małżonek wyrazi zgodę na rozwód albo odmowa jego zgody jest w danych okolicznościach sprzeczna z zasadami współżycia społecznego. Przepis chroni więc małżonka niewinnego przed rozwodem wbrew jego woli, ale nie daje mu absolutnego prawa weta.",
        kotwice: ["jeżeli żąda go małżonek wyłącznie winny rozkładu pożycia"],
      },
    ],
    liczby: ["58"],
  },
  "58": {
    temat: "co sąd orzeka w rozwodzie",
    skutek: [
      "Art. 58 wylicza rozstrzygnięcia, które sąd zamieszcza w wyroku rozwodowym. W wyroku orzekającym rozwód sąd rozstrzyga o władzy rodzicielskiej nad wspólnym małoletnim dzieckiem obojga małżonków i kontaktach rodziców z dzieckiem oraz orzeka, w jakiej wysokości każdy z małżonków jest obowiązany do ponoszenia kosztów utrzymania i wychowania dziecka (§ 1). Sąd uwzględnia pisemne porozumienie małżonków o sposobie wykonywania władzy rodzicielskiej i utrzymywaniu kontaktów, jeżeli jest ono zgodne z dobrem dziecka. W braku porozumienia sąd rozstrzyga o sposobie wspólnego wykonywania władzy rodzicielskiej, uwzględniając prawo dziecka do wychowania przez oboje rodziców (§ 1a).",
      "Jeżeli małżonkowie zajmują wspólne mieszkanie, sąd w wyroku rozwodowym orzeka też o sposobie korzystania z tego mieszkania przez czas wspólnego zamieszkiwania rozwiedzionych małżonków; w wypadkach wyjątkowych, gdy jeden z małżonków swym rażąco nagannym postępowaniem uniemożliwia wspólne zamieszkiwanie, sąd może nakazać jego eksmisję na żądanie drugiego małżonka (§ 2). Na wniosek jednego z małżonków sąd może w wyroku rozwodowym dokonać podziału majątku wspólnego, jeżeli nie spowoduje to nadmiernej zwłoki w postępowaniu (§ 3).",
    ],
    pytania: [
      {
        q: "Co sąd rozstrzyga w wyroku rozwodowym?",
        a: "O władzy rodzicielskiej nad wspólnym małoletnim dzieckiem i kontaktach rodziców z dzieckiem, o wysokości, w jakiej każdy z małżonków ma ponosić koszty utrzymania i wychowania dziecka, o sposobie korzystania ze wspólnego mieszkania oraz — na wniosek — o podziale majątku wspólnego. Rozstrzygnięcie o winie wynika z odrębnych przepisów (art. 57 KRO).",
        kotwice: ["sąd rozstrzyga o władzy rodzicielskiej nad wspólnym małoletnim dzieckiem obojga małżonków i kontaktach rodziców z dzieckiem"],
      },
      {
        q: "Czy w rozwodzie można nakazać eksmisję małżonka?",
        a: "Tylko w wypadkach wyjątkowych, gdy jeden z małżonków swym rażąco nagannym postępowaniem uniemożliwia wspólne zamieszkiwanie, i na żądanie drugiego małżonka (§ 2). Sąd Najwyższy podkreślał, że przepis ten ma charakter wyjątkowy i odnosi się wyłącznie do postępowania rozwodowego, więc nie może być podstawą eksmisji byłego małżonka po rozwodzie (zob. orzeczenie wyżej).",
        kotwice: ["gdy jeden z małżonków swym rażąco nagannym postępowaniem uniemożliwia wspólne zamieszkiwanie, sąd może nakazać jego eksmisję na żądanie drugiego małżonka"],
      },
      {
        q: "Czy podział majątku można załatwić w wyroku rozwodowym?",
        a: "Tak, na wniosek jednego z małżonków, ale tylko jeśli przeprowadzenie podziału nie spowoduje nadmiernej zwłoki w postępowaniu (§ 3). W przeciwnym razie podział majątku wspólnego odbywa się w odrębnym postępowaniu, nawet po uprawomocnieniu się wyroku rozwodowego.",
        kotwice: ["jeżeli przeprowadzenie tego podziału nie spowoduje nadmiernej zwłoki w postępowaniu"],
      },
    ],
    liczby: ["57"],
  },
  "133": {
    temat: "alimenty na dziecko",
    skutek: [
      "Art. 133 ustanawia obowiązek alimentacyjny rodziców wobec dziecka: rodzice obowiązani są do świadczeń alimentacyjnych względem dziecka, które nie jest jeszcze w stanie utrzymać się samodzielnie, chyba że dochody z majątku dziecka wystarczają na pokrycie kosztów jego utrzymania i wychowania (§ 1). Poza tym wypadkiem uprawniony do świadczeń alimentacyjnych jest tylko ten, kto znajduje się w niedostatku (§ 2).",
      "Obowiązek nie wygasa z chwilą pełnoletności dziecka: trwa, dopóki dziecko nie jest w stanie utrzymać się samodzielnie, np. gdy się uczy. Rodzice mogą jednak uchylić się od świadczeń względem dziecka pełnoletniego, jeżeli są one połączone z nadmiernym dla nich uszczerbkiem albo jeżeli dziecko nie dokłada starań w celu uzyskania możności samodzielnego utrzymania się (§ 3). Wysokość alimentów zależy od usprawiedliwionych potrzeb dziecka i możliwości rodziców (art. 135 KRO), a zmiana okoliczności pozwala żądać zmiany orzeczenia (art. 138 KRO).",
      "Praktycznie warto zgromadzić dowody kosztów utrzymania dziecka oraz dochodów rodziców. Powód w sprawie o alimenty jest co do zasady zwolniony od kosztów sądowych (ustawa o kosztach sądowych w sprawach cywilnych), a sąd może zabezpieczyć alimenty na czas procesu.",
    ],
    pytania: [
      {
        q: "Do kiedy rodzice muszą płacić alimenty na dziecko?",
        a: "Dopóki dziecko nie jest w stanie utrzymać się samodzielnie (§ 1). Nie oznacza to automatycznie osiągnięcia pełnoletności: obowiązek trwa na ogół do zakończenia nauki i podjęcia pracy zapewniającej samodzielność. Względem dziecka pełnoletniego rodzice mogą uchylić się od świadczeń, jeśli łączy się to z nadmiernym uszczerbkiem albo dziecko nie dokłada starań, aby się usamodzielnić (§ 3).",
        kotwice: ["względem dziecka, które nie jest jeszcze w stanie utrzymać się samodzielnie", "jeżeli dziecko nie dokłada starań w celu uzyskania możności samodzielnego utrzymania się"],
      },
      {
        q: "Czy rodzic musi płacić alimenty, gdy dziecko ma własny majątek?",
        a: "Nie, jeżeli dochody z majątku dziecka wystarczają na pokrycie kosztów jego utrzymania i wychowania (§ 1 in fine). Jest to wyjątek: w przeciwnym razie rodzice obowiązani są do świadczeń alimentacyjnych względem dziecka. Same oszczędności dziecka nie wyłączają obowiązku, jeśli nie przynoszą dochodu wystarczającego na jego potrzeby.",
        kotwice: ["chyba że dochody z majątku dziecka wystarczają na pokrycie kosztów jego utrzymania i wychowania"],
      },
      {
        q: "Od kogo można żądać alimentów poza dzieckiem i rodzicami?",
        a: "Zgodnie z § 2 poza przypadkiem dziecka, które nie może utrzymać się samodzielnie, uprawniony do świadczeń alimentacyjnych jest tylko ten, kto znajduje się w niedostatku. Krąg zobowiązanych i kolejność obowiązku alimentacyjnego określają dalsze przepisy kodeksu, zależne od pokrewieństwa i sytuacji stron.",
        kotwice: ["uprawniony do świadczeń alimentacyjnych jest tylko ten, kto znajduje się w niedostatku"],
      },
    ],
    liczby: ["135", "138"],
  },
  "135": {
    temat: "zakres alimentów",
    skutek: [
      "Art. 135 odpowiada na pytanie, ile wynoszą alimenty. Zakres świadczeń alimentacyjnych zależy od usprawiedliwionych potrzeb uprawnionego oraz od zarobkowych i majątkowych możliwości zobowiązanego (§ 1). Sąd bierze więc pod uwagę z jednej strony koszty utrzymania uprawnionego (wyżywienie, mieszkanie, leczenie, edukację), z drugiej — rzeczywiste i potencjalne możliwości zarobkowe zobowiązanego.",
      "Wykonanie obowiązku alimentacyjnego względem dziecka, które nie jest jeszcze w stanie utrzymać się samodzielnie, albo wobec osoby niepełnosprawnej może polegać w całości lub w części na osobistych staraniach o utrzymanie lub wychowanie uprawnionego; w takim wypadku świadczenie alimentacyjne pozostałych zobowiązanych polega na pokrywaniu w całości lub w części kosztów utrzymania lub wychowania (§ 2). Na zakres alimentów nie wpływają m.in. świadczenia z pomocy społecznej lub funduszu alimentacyjnego podlegające zwrotowi, świadczenie wychowawcze i świadczenia rodzinne (§ 3).",
      "Dla rodzica ważne jest, że osobiste starania o dziecko są traktowane jako element wykonania obowiązku — rodzic, z którym dziecko mieszka, wypełnia go przede wszystkim przez opiekę, a drugi rodzic zwykle przez świadczenia pieniężne.",
    ],
    pytania: [
      {
        q: "Od czego zależy wysokość alimentów?",
        a: "Od usprawiedliwionych potrzeb uprawnionego oraz od zarobkowych i majątkowych możliwości zobowiązanego (§ 1). Sąd zestawia koszty utrzymania dziecka z możliwościami zarobkowymi rodzica, w tym tymi, które mógłby osiągać, gdyby wykorzystywał swoje kwalifikacje. Okoliczności zmieniają się z czasem, dlatego wysokość alimentów można zmienić (art. 138 KRO).",
        kotwice: ["Zakres świadczeń alimentacyjnych zależy od usprawiedliwionych potrzeb uprawnionego oraz od zarobkowych i majątkowych możliwości zobowiązanego."],
      },
      {
        q: "Czy opieka nad dzieckiem jest formą alimentów?",
        a: "Tak. Zgodnie z § 2 wykonanie obowiązku alimentacyjnego względem dziecka, które nie jest jeszcze w stanie utrzymać się samodzielnie, może polegać w całości lub w części na osobistych staraniach o jego utrzymanie lub wychowanie. Wtedy świadczenie alimentacyjne pozostałych zobowiązanych polega na pokrywaniu w całości lub w części kosztów utrzymania lub wychowania.",
        kotwice: ["może polegać w całości lub w części na osobistych staraniach o utrzymanie lub o wychowanie uprawnionego"],
      },
      {
        q: "Czy świadczenie wychowawcze lub świadczenia rodzinne zmniejszają alimenty?",
        a: "Nie. Na zakres świadczeń alimentacyjnych nie wpływają m.in. świadczenie wychowawcze, świadczenia rodzinne, rodzicielskie świadczenie uzupełniające oraz podlegające zwrotowi przez zobowiązanego świadczenia z pomocy społecznej i funduszu alimentacyjnego (§ 3). Sąd nie zmniejsza więc alimentów z tego powodu, że dziecko otrzymuje takie świadczenia.",
        kotwice: ["Na zakres świadczeń alimentacyjnych nie wpływają"],
      },
    ],
    liczby: ["138"],
  },
  "138": {
    temat: "zmiana alimentów",
    skutek: [
      "Art. 138 jest krótki, ale ważny: w razie zmiany stosunków można żądać zmiany orzeczenia lub umowy dotyczącej obowiązku alimentacyjnego. Chodzi o zmianę okoliczności, które były podstawą ustalenia alimentów, czyli o zmianę usprawiedliwionych potrzeb uprawnionego albo możliwości zarobkowych i majątkowych zobowiązanego.",
      "Dla osoby płacącej alimenty może to oznaczać podstawę do obniżenia świadczenia (np. utrata pracy, choroba, pojawienie się kolejnego dziecka), a dla osoby uprawnionej — do podwyższenia (np. wzrost kosztów utrzymania dziecka, rozpoczęcie nauki, zwiększenie się dochodów zobowiązanego). Zmiana musi być istotna i trwała; sąd porównuje sytuację z chwili poprzedniego orzeczenia z obecną. Wniosek o zmianę składa się do sądu, a do czasu uprawomocnienia się nowego orzeczenia obowiązuje dotychczasowa wysokość — nie wolno samodzielnie przestać płacić.",
      "Warto przygotować dokumenty potwierdzające zmianę: zaświadczenia o dochodach, rachunki, dokumentację medyczną lub szkolną. Wysokość alimentów zależy od usprawiedliwionych potrzeb uprawnionego i możliwości zobowiązanego (art. 135 § 1 KRO).",
    ],
    pytania: [
      {
        q: "Kiedy można żądać zmiany alimentów?",
        a: "W razie zmiany stosunków, czyli istotnej i trwałej zmiany okoliczności, które były podstawą ustalenia alimentów: potrzeb uprawnionego albo możliwości zarobkowych i majątkowych zobowiązanego. Art. 138 dopuszcza żądanie zmiany zarówno orzeczenia sądowego, jak i umowy dotyczącej obowiązku alimentacyjnego.",
        kotwice: ["W razie zmiany stosunków można żądać zmiany orzeczenia lub umowy dotyczącej obowiązku alimentacyjnego."],
      },
      {
        q: "Czy mogę sam obniżyć alimenty po utracie pracy?",
        a: "Nie. Do czasu uprawomocnienia się nowego orzeczenia obowiązuje dotychczasowa wysokość alimentów. Samodzielne zaprzestanie płacenia grozi zaległościami, egzekucją komorniczą, a w skrajnych przypadkach odpowiedzialnością karną za uporczywe uchylanie się od alimentów. Zmianę trzeba uzyskać w sądzie albo w porozumieniu z drugą stroną zawartym w odpowiedniej formie.",
      },
      {
        q: "Jakie dokumenty przydają się w sprawie o zmianę alimentów?",
        a: "Zaświadczenia o dochodach i zatrudnieniu, rozliczenia podatkowe, rachunki za koszty utrzymania dziecka, dokumentacja medyczna lub szkolna oraz dowody wydatków. Sąd porównuje sytuację z chwili poprzedniego orzeczenia z obecną, dlatego warto udokumentować, co się zmieniło i kiedy.",
      },
    ],
    liczby: ["135", "1"],
  },
};
