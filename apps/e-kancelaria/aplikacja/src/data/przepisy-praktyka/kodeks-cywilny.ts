// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { PraktykaKodeksu } from "./typ";

export const PRAKTYKA: PraktykaKodeksu = {
  "5": {
    temat: "nadużycie prawa",
    skutek: [
      "Art. 5 to klauzula generalna, czyli ogólna reguła, po którą sąd sięga wtedy, gdy formalnie przysługujące prawo jest wykonywane w sposób, który wypacza jego sens. Skutek jest wyraźny: zachowanie sprzeczne ze społeczno-gospodarczym przeznaczeniem prawa albo z zasadami współżycia społecznego „nie korzysta z ochrony”, więc sąd może odmówić mu pomocy, choć na papierze uprawnienie istnieje.",
      "Dla zwykłej osoby ważne są dwa wnioski. Po pierwsze, powołanie się na art. 5 nie jest sposobem na uniknięcie każdego długu: orzecznictwo traktuje go jako wyjątek i wymaga wskazania szczególnych okoliczności sprawy. Po drugie, przepis chroni raczej tego, przeciwko komu skierowano roszczenie, niż daje podstawę do samodzielnego dochodzenia czegokolwiek.",
    ],
    pytania: [
      {
        q: "Czym jest „nadużycie prawa” i kiedy można się na nie powołać?",
        a: "Nadużyciem prawa jest wykonywanie uprawnienia w sposób sprzeczny z jego społeczno-gospodarczym przeznaczeniem lub z zasadami współżycia społecznego. Na art. 5 powołuje się zwykle strona, od której druga strona żąda czegoś formalnie przysługującego, ale w okolicznościach sprawy rażąco niesprawiedliwego. Sąd ocenia to indywidualnie, dlatego sama opinia, że „to nie fair”, nie wystarcza — trzeba wskazać konkretne fakty i dowody.",
        kotwice: ["sprzeczny ze społeczno-gospodarczym przeznaczeniem tego prawa lub z zasadami współżycia społecznego"],
      },
      {
        q: "Czy art. 5 KC pozwala uniknąć zapłaty długu?",
        a: "Co do zasady nie. Przepis nie unieważnia roszczenia, lecz pozwala sądowi w wyjątkowej sytuacji odmówić ochrony prawu wykonywanemu w sposób sprzeczny z jego przeznaczeniem. W orzecznictwie rozważano na przykład, czy zarzut przedawnienia można uznać za nadużycie prawa — zawsze jednak jako wyjątek, wymagający wykazania szczególnych okoliczności (zob. orzeczenia wyżej).",
      },
      {
        q: "Czy z art. 5 KC wynika samodzielne roszczenie?",
        a: "Nie. Przepis mówi o granicach wykonywania prawa: działanie lub zaniechanie uprawnionego, które je przekracza, „nie korzysta z ochrony”. Roszczenie trzeba więc oprzeć na innym przepisie, a art. 5 może być co najwyżej argumentem obronnym albo ograniczającym cudze uprawnienie.",
        kotwice: ["nie jest uważane za wykonywanie prawa i nie korzysta z ochrony"],
      },
    ],
  },
  "6": {
    temat: "ciężar dowodu",
    skutek: [
      "Art. 6 rozstrzyga, kto ponosi ryzyko nieudowodnienia faktu: osoba, która z tego faktu „wywodzi skutki prawne”. Kto żąda zapłaty, musi wykazać, że dług powstał; kto powołuje się na zapłatę lub potrącenie, musi wykazać fakty, z których to wynika. Jeżeli sąd nie jest przekonany co do faktu, negatywne skutki braku dowodu ponosi strona, która miała go udowodnić.",
      "W praktyce przed sprawą warto zadać sobie pytanie, jakich faktów potrzeba do wygrania i czym można je wykazać: umową, korespondencją, wyciągiem z rachunku, zeznaniami świadków. Samo twierdzenie, nawet prawdziwe, bez dowodu może nie wystarczyć. Zasady przeprowadzania dowodów w procesie cywilnym uzupełnia art. 232 Kodeksu postępowania cywilnego.",
    ],
    pytania: [
      {
        q: "Kto musi udowodnić roszczenie w sądzie?",
        a: "Co do zasady ten, kto z danego faktu wywodzi dla siebie skutki prawne. Powód wykazuje fakty uzasadniające żądanie (np. zawarcie umowy i jej niewykonanie), a pozwany — fakty, na które się powołuje, by żądanie oddalić (np. spełnienie świadczenia). Podział nie jest sztywny, bo przepisy szczególne czasem przenoszą ciężar dowodu na drugą stronę.",
        kotwice: ["Ciężar udowodnienia faktu spoczywa na osobie, która z faktu tego wywodzi skutki prawne"],
      },
      {
        q: "Co się stanie, jeśli nie mam dowodu?",
        a: "Sąd nie uzna faktu za ustalony, a negatywny skutek poniesie strona, na której spoczywał ciężar dowodu. Nie oznacza to automatycznej przegranej: dowodem może być nie tylko dokument, ale też zeznania, oględziny czy opinia biegłego, a sąd ocenia cały zebrany materiał łącznie. Dowody warto jednak zabezpieczać jak najwcześniej.",
      },
      {
        q: "Czy zarzut naruszenia art. 6 KC wystarczy, by wygrać apelację?",
        a: "Nie. To przepis o rozkładzie ciężaru dowodu, a nie o samym prawie do roszczenia. Sądy apelacyjne i Sąd Najwyższy przypominają, że do jego naruszenia dochodzi dopiero wtedy, gdy sąd przypisze obowiązek dowodowy niewłaściwej stronie; nie służy on do podważania oceny dowodów (zob. orzeczenia wyżej).",
      },
    ],
    liczby: ["232"],
  },
  "60": {
    temat: "oświadczenie woli",
    skutek: [
      "Art. 60 przyjmuje zasadę swobody wyrażania woli: decyzję o zawarciu umowy lub złożeniu innego oświadczenia można ujawnić słowami, pismem, wiadomością elektroniczną, a nawet zachowaniem, które ujawnia wolę „w sposób dostateczny”. Zastrzeżone są wyjątki wprowadzone ustawą, więc forma szczególna jest potrzebna tylko tam, gdzie wymaga jej przepis.",
      "W praktyce umowę można zawrzeć także ustnie albo przez e-mail, a wiążący skutek może wynikać z samego zachowania. Trudność jest dowodowa, nie prawna: im mniej pisemnych śladów, tym trudniej wykazać, co strony ustaliły (zob. art. 6 KC). Dlatego ustalenia warto utrwalać, nawet jeśli prawo nie wymaga formy pisemnej.",
    ],
    pytania: [
      {
        q: "Czy umowa ustna jest ważna?",
        a: "Co do zasady tak. Art. 60 przyjmuje swobodę wyrażania woli, dlatego forma pisemna jest potrzebna tylko wtedy, gdy wymaga jej ustawa albo gdy strony ją zastrzegły. Wyjątki dotyczą m.in. czynności, które ustawa każe dokonywać w formie aktu notarialnego lub pod rygorem nieważności na piśmie.",
        kotwice: ["Z zastrzeżeniem wyjątków w ustawie przewidzianych"],
      },
      {
        q: "Czy e-mail lub wiadomość w komunikatorze może być oświadczeniem woli?",
        a: "Tak, jeżeli ujawnia wolę w sposób dostateczny. Przepis wprost wymienia ujawnienie woli „w postaci elektronicznej”. Odrębną sprawą jest to, czy dla danej czynności ustawa nie wymaga formy szczególnej oraz jak udowodnić treść i autora wiadomości.",
        kotwice: ["w postaci elektronicznej"],
      },
      {
        q: "Czy milczenie może być oświadczeniem woli?",
        a: "Samo milczenie co do zasady nie jest oświadczeniem woli, bo przepis mówi o zachowaniu, które ujawnia wolę „w sposób dostateczny”. Wyjątki mogą wynikać z przepisów szczególnych lub z umowy. Nie należy zakładać, że brak reakcji zostanie uznany za zgodę, ani sądzić, że można go wykorzystać jako zgodę drugiej strony.",
        kotwice: ["które ujawnia jej wolę w sposób dostateczny"],
      },
    ],
    liczby: ["6"],
  },
  "65": {
    temat: "wykładnia oświadczeń woli",
    skutek: [
      "Art. 65 mówi, jak sąd ma rozumieć umowę i inne oświadczenia, gdy strony spierają się o ich znaczenie. Oświadczenie woli tłumaczy się tak, jak wymagają okoliczności, w których zostało złożone, zasady współżycia społecznego i ustalone zwyczaje (§ 1), a w umowach „raczej” bada się zgodny zamiar stron i cel umowy, aniżeli opiera się na jej dosłownym brzmieniu (§ 2).",
      "Dla zwykłej osoby wynika z tego ostrzeżenie i wskazówka. Ostrzeżenie: nie warto liczyć, że spór da się wygrać wyłącznie wąską interpretacją słów, bo sąd sprawdza, co strony naprawdę chciały osiągnąć. Wskazówka: do sporu o treść umowy przydają się dowody okoliczności jej zawarcia, takie jak korespondencja, wcześniejsze projekty umowy i sposób dotychczasowego wykonywania podobnych zobowiązań.",
    ],
    pytania: [
      {
        q: "Czy liczy się dosłowne brzmienie umowy?",
        a: "Brzmienie ma znaczenie, ale nie rozstrzyga samo. Zgodnie z art. 65 § 2 w umowach należy raczej badać, jaki był zgodny zamiar stron i cel umowy, aniżeli opierać się na jej dosłownym brzmieniu. Sąd bierze pod uwagę całość umowy i kontekst jej zawarcia.",
        kotwice: ["jaki był zgodny zamiar stron i cel umowy, aniżeli opierać się na jej dosłownym brzmieniu"],
      },
      {
        q: "Jakie okoliczności sąd uwzględnia przy tłumaczeniu oświadczenia woli?",
        a: "Według § 1: okoliczności, w których oświadczenie zostało złożone, zasady współżycia społecznego oraz ustalone zwyczaje. W praktyce są to m.in. wcześniejsze negocjacje, sposób wykonywania podobnych umów między stronami i znaczenie, jakie w danej branży przyjęło się nadawać określonym zwrotom.",
        kotwice: ["okoliczności, w których złożone zostało, zasady współżycia społecznego oraz ustalone zwyczaje"],
      },
      {
        q: "Do jakich oświadczeń stosuje się art. 65?",
        a: "Do wszystkich oświadczeń woli, nie tylko do umów. Paragraf 1 mówi ogólnie o „oświadczeniu woli”, a § 2 dodatkowo o umowach, więc przepis dotyczy także ofert, wypowiedzeń, pełnomocnictw i innych jednostronnych oświadczeń. Sąd Najwyższy stosował go na przykład do oceny zakresu pełnomocnictwa i do ustalania celu umowy (zob. orzeczenia wyżej).",
      },
    ],
  },
  "118": {
    temat: "terminy przedawnienia",
    skutek: [
      "Art. 118 ustala podstawowe terminy przedawnienia roszczeń majątkowych: sześć lat, a dla roszczeń o świadczenia okresowe oraz związanych z prowadzeniem działalności gospodarczej — trzy lata, o ile przepis szczególny nie stanowi inaczej. Dodatkowo koniec terminu przypada na ostatni dzień roku kalendarzowego, chyba że termin przedawnienia jest krótszy niż dwa lata.",
      "Dłużnik po upływie terminu może odmówić spełnienia świadczenia, ale musi się na przedawnienie powołać, bo sąd nie uwzględnia go z urzędu. Wierzyciel powinien liczyć się z tym, że dochodzenie roszczenia po terminie jest ryzykowne. Na bieg terminu wpływają jednak przerwanie i bieg po przerwaniu przedawnienia (art. 123 i 124 KC), więc zanim uzna się dług za przedawniony, trzeba sprawdzić, czy nie doszło do takich zdarzeń.",
    ],
    pytania: [
      {
        q: "Po ilu latach przedawnia się dług?",
        a: "Zasadniczo po sześciu latach. Dla roszczeń o świadczenia okresowe (np. czynsz, raty) oraz roszczeń związanych z prowadzeniem działalności gospodarczej termin wynosi trzy lata. Przepisy szczególne mogą przewidywać inne terminy, dlatego rodzaj roszczenia ma znaczenie.",
        kotwice: ["termin przedawnienia wynosi sześć lat, a dla roszczeń o świadczenia okresowe oraz roszczeń związanych z prowadzeniem działalności gospodarczej – trzy lata"],
      },
      {
        q: "Kiedy kończy się termin przedawnienia?",
        a: "Art. 118 dodaje regułę o końcu terminu: przypada on na ostatni dzień roku kalendarzowego, chyba że termin przedawnienia jest krótszy niż dwa lata. Sześcioletni termin może więc wygasnąć później, niż wynikałoby z prostego liczenia lat od dnia wymagalności roszczenia.",
        kotwice: ["koniec terminu przedawnienia przypada na ostatni dzień roku kalendarzowego, chyba że termin przedawnienia jest krótszy niż dwa lata"],
      },
      {
        q: "Czy przedawniony dług trzeba spłacić?",
        a: "Przedawnienie nie powoduje wygaśnięcia długu, lecz daje dłużnikowi prawo odmowy spełnienia świadczenia. Sąd nie bierze przedawnienia pod uwagę z urzędu, więc dłużnik powinien podnieść ten zarzut, i to jak najwcześniej. Sąd Najwyższy rozstrzygał m.in., że trzyletni termin obejmuje roszczenia związane z prowadzoną działalnością gospodarczą, a roszczenie poręczyciela przedawnia się w terminie wierzyciela wobec dłużnika głównego (zob. orzeczenia wyżej).",
      },
    ],
    liczby: ["123", "124"],
  },
  "123": {
    temat: "przerwanie przedawnienia",
    skutek: [
      "Art. 123 wylicza zdarzenia, które przerywają bieg przedawnienia: każdą czynność przed sądem lub innym organem powołanym do rozpoznawania spraw lub egzekwowania roszczeń, przedsięwziętą bezpośrednio w celu dochodzenia, ustalenia, zaspokojenia lub zabezpieczenia roszczenia (np. pozew albo wniosek o wszczęcie egzekucji), oraz uznanie roszczenia przez dłużnika.",
      "Dla dłużnika znaczy to, że podpisanie uznania długu, a zależnie od okoliczności także inne zachowanie ujawniające, że dług uznaje, może „wyzerować” upływ czasu. Dla wierzyciela — że samo wysłanie wezwania do zapłaty co do zasady nie przerywa przedawnienia, bo przepis wymaga czynności przed sądem lub innym organem albo uznania przez dłużnika. Przed podpisaniem jakiegokolwiek pisma o starym długu warto sprawdzić, jaki skutek ono wywoła.",
    ],
    pytania: [
      {
        q: "Czy wezwanie do zapłaty przerywa przedawnienie?",
        a: "Samo pismo wierzyciela do dłużnika, bez udziału sądu lub innego organu, nie jest czynnością, o której mowa w art. 123 § 1 pkt 1 — ten przepis dotyczy czynności „przed sądem lub innym organem” albo przed sądem polubownym. Bieg terminu może natomiast przerwać uznanie roszczenia przez dłużnika (pkt 2), na przykład złożone w odpowiedzi na wezwanie.",
        kotwice: ["przez uznanie roszczenia przez osobę, przeciwko której roszczenie przysługuje"],
      },
      {
        q: "Jakie czynności sądowe przerywają przedawnienie?",
        a: "Każda czynność przedsięwzięta bezpośrednio w celu dochodzenia, ustalenia, zaspokojenia lub zabezpieczenia roszczenia, na przykład wniesienie pozwu albo wniosek o wszczęcie egzekucji. Sąd Najwyższy uznał za taką czynność także wniosek o nadanie klauzuli wykonalności bankowemu tytułowi egzekucyjnemu oraz podniesienie przez pozwanego zarzutu potrącenia (zob. orzeczenia wyżej).",
        kotwice: ["przedsięwziętą bezpośrednio w celu dochodzenia lub ustalenia albo zaspokojenia lub zabezpieczenia roszczenia"],
      },
      {
        q: "Co dzieje się z przedawnieniem po jego przerwaniu?",
        a: "Zgodnie z art. 124 po każdym przerwaniu przedawnienie biegnie na nowo, a jeśli przerwanie nastąpiło przez czynność w postępowaniu przed sądem lub innym organem, przedawnienie nie biegnie na nowo, dopóki postępowanie nie zostanie zakończone. Dlatego trzeba znać zarówno datę przerwania, jak i datę zakończenia postępowania.",
      },
    ],
    liczby: ["124"],
  },
  "124": {
    temat: "bieg po przerwaniu",
    skutek: [
      "Art. 124 odpowiada na pytanie, co dalej z biegiem terminu po jego przerwaniu. Reguła ogólna: po każdym przerwaniu przedawnienie biegnie na nowo (§ 1). Wyjątek (§ 2): gdy przerwanie nastąpiło przez czynność w postępowaniu przed sądem lub innym organem albo przed sądem polubownym, przedawnienie nie biegnie na nowo, dopóki postępowanie nie zostanie zakończone.",
      "Wniesienie pozwu „zamraża” więc przedawnienie na czas procesu, a nowy bieg terminu zaczyna się dopiero po zakończeniu postępowania. Dla dłużnika oznacza to, że sam upływ lat od pierwotnej wymagalności długu nie wystarcza do uznania roszczenia za przedawnione — trzeba policzyć okresy od ostatniego przerwania i uwzględnić czas trwania postępowania. Dla wierzyciela wszczęcie egzekucji może wydłużyć możliwość dochodzenia długu.",
    ],
    pytania: [
      {
        q: "Czy po przerwaniu przedawnienie biegnie od początku?",
        a: "Tak. Art. 124 § 1 stanowi, że po każdym przerwaniu przedawnienie biegnie na nowo. Jeżeli przerwanie nastąpiło w postępowaniu przed sądem lub innym organem, nowy bieg rozpoczyna się dopiero po zakończeniu tego postępowania (§ 2).",
        kotwice: ["Po każdym przerwaniu przedawnienia biegnie ono na nowo."],
      },
      {
        q: "Co z przedawnieniem w trakcie postępowania egzekucyjnego?",
        a: "Czynności egzekucyjne podejmowane przez wierzyciela przerywają bieg przedawnienia, a w trakcie postępowania przedawnienie nie biegnie na nowo (§ 2). Sąd Najwyższy zwracał jednak uwagę, że znaczenie ma to, kto prowadził egzekucję: czynności zbywcy wierzytelności, który utracił uprawnienie do jej prowadzenia, nie przerywają przedawnienia roszczenia nabywcy (zob. orzeczenia wyżej).",
      },
      {
        q: "Jak sprawdzić, czy dług się przedawnił?",
        a: "Trzeba ustalić trzy rzeczy: jaki termin przedawnienia obowiązuje dla danego roszczenia (art. 118), kiedy roszczenie stało się wymagalne oraz czy po drodze bieg terminu został przerwany (art. 123) i kiedy zakończyło się ewentualne postępowanie (art. 124 § 2). Każda z tych okoliczności przesuwa datę przedawnienia, dlatego warto zebrać dokumenty: pozwy, nakazy zapłaty, wnioski egzekucyjne i pisma o uznaniu długu.",
      },
    ],
    liczby: ["118", "123"],
  },
  "353": {
    temat: "zobowiązanie i świadczenie",
    skutek: [
      "Art. 353 definiuje zobowiązanie: wierzyciel może żądać od dłużnika świadczenia, a dłużnik powinien świadczenie spełnić. Świadczenie może polegać na działaniu (np. zapłacie, wykonaniu usługi, wydaniu rzeczy) albo na zaniechaniu (np. powstrzymaniu się od określonej działalności).",
      "To podstawowy przepis prawa zobowiązań, na którym opierają się umowy, odszkodowania i zwroty bezpodstawnie uzyskanych korzyści. Dla zwykłej osoby wynika z niego, że wiążące zobowiązanie daje drugiej stronie prawo do żądania jego wykonania, także przed sądem, a niespełnienie świadczenia otwiera drogę do dalszych roszczeń, np. odszkodowania z art. 471 KC. Źródłem zobowiązania nie musi być umowa — może nim być także czyn niedozwolony albo bezpodstawne wzbogacenie.",
    ],
    pytania: [
      {
        q: "Czym jest zobowiązanie w rozumieniu Kodeksu cywilnego?",
        a: "To stosunek prawny między wierzycielem a dłużnikiem, w którym wierzyciel może żądać od dłużnika świadczenia, a dłużnik powinien je spełnić (art. 353 § 1). Najczęściej powstaje z umowy, ale może też wynikać z innych zdarzeń przewidzianych w prawie.",
        kotwice: ["wierzyciel może żądać od dłużnika świadczenia, a dłużnik powinien świadczenie spełnić"],
      },
      {
        q: "Co może być świadczeniem?",
        a: "Świadczenie może polegać na działaniu albo na zaniechaniu (§ 2). Działaniem jest m.in. zapłata, wykonanie dzieła czy wydanie rzeczy; zaniechaniem — na przykład niepodejmowanie określonej działalności przez czas trwania umownego zakazu. Swoboda kształtowania treści zobowiązań nie jest jednak nieograniczona, co podkreśla Sąd Najwyższy (zob. uwagę przy orzeczeniu wyżej).",
        kotwice: ["Świadczenie może polegać na działaniu albo na zaniechaniu"],
      },
      {
        q: "Czy wierzyciel też ma obowiązki wobec dłużnika?",
        a: "Zobowiązanie wiąże obie strony zasadami lojalności i współdziałania: sposób wykonania zobowiązania oraz współdziałanie wierzyciela opisuje art. 354 KC. Brak współdziałania wierzyciela, np. nieuzasadniona odmowa przyjęcia świadczenia, może wpływać na skutki niewykonania zobowiązania przez dłużnika.",
      },
    ],
    liczby: ["471", "354"],
  },
  "354": {
    temat: "wykonanie zobowiązania",
    skutek: [
      "Art. 354 mówi, jak wykonywać zobowiązania: zgodnie z ich treścią, w sposób odpowiadający ich celowi społeczno-gospodarczemu oraz zasadom współżycia społecznego, a jeżeli istnieją ustalone zwyczaje — także zgodnie z nimi (§ 1). Taki sam obowiązek współdziałania ciąży na wierzycielu (§ 2).",
      "Dłużnik nie wywiąże się więc z umowy, robiąc tylko tyle, ile wynika z dosłownych zapisów, jeśli sprzeciwia się to celowi umowy lub dobrym zwyczajom. Wierzyciel z kolei nie może blokować wykonania, np. odmawiając bez uzasadnienia przyjęcia świadczenia albo nie udostępniając miejsca, w którym ma być wykonana praca. Spór o to, kto nie współdziałał, rozstrzyga sąd na podstawie okoliczności konkretnej sprawy.",
    ],
    pytania: [
      {
        q: "Co oznacza, że dłużnik ma wykonać zobowiązanie „zgodnie z jego treścią”?",
        a: "Że świadczenie ma odpowiadać temu, co strony uzgodniły, a jeśli umowa czegoś nie reguluje — celowi zobowiązania, zasadom współżycia społecznego i ustalonym zwyczajom. Termin, miejsce i sposób zapłaty wynikają więc najpierw z umowy, a dopiero w jej braku z przepisów i zwyczajów.",
        kotwice: ["zgodnie z jego treścią i w sposób odpowiadający jego celowi społeczno-gospodarczemu oraz zasadom współżycia społecznego"],
      },
      {
        q: "Czy wierzyciel też musi współdziałać?",
        a: "Tak, § 2 nakłada na wierzyciela obowiązek współdziałania „w taki sam sposób”. Orzecznictwo odróżnia jednak współdziałanie od ogólnej lojalności kontraktowej: Sąd Najwyższy podkreślił, że z art. 354 nie da się wyprowadzić każdego obowiązku współdziałania, jakiego domaga się dłużnik (zob. orzeczenie wyżej).",
        kotwice: ["W taki sam sposób powinien współdziałać przy wykonaniu zobowiązania wierzyciel."],
      },
      {
        q: "Co grozi za wykonanie zobowiązania niezgodnie z umową?",
        a: "Niewykonanie lub nienależyte wykonanie zobowiązania uzasadnia odpowiedzialność odszkodowawczą dłużnika na podstawie art. 471 KC, chyba że wynika ono z okoliczności, za które dłużnik odpowiedzialności nie ponosi. Strony mogą też korzystać z innych uprawnień przewidzianych w umowie lub ustawie, na przykład z kar umownych.",
      },
    ],
    liczby: ["471"],
  },
  "384": {
    temat: "wzorce umowne",
    skutek: [
      "Art. 384 dotyczy regulaminów, ogólnych warunków umów i wzorów umów, którymi jedna strona posługuje się wobec wielu kontrahentów. Wzorzec wiąże drugą stronę, jeżeli został jej doręczony przed zawarciem umowy (§ 1). W umowach z konsumentami zwyczaj posługiwania się wzorcem nie wystarcza — wyjątek dotyczy tylko umów powszechnie zawieranych w drobnych, bieżących sprawach życia codziennego (§ 2).",
      "Dla konsumenta oznacza to, że przedsiębiorca powinien przekazać regulamin przed zawarciem umowy, a przy umowach online udostępnić go tak, by można go było przechowywać i odtwarzać (§ 4). Jeśli regulamin nie został doręczony, jego postanowienia mogą nie wiązać klienta. Ocena samej treści poszczególnych klauzul, czyli to, czy nie są niedozwolone, należy już do innych przepisów, w szczególności art. 385 i następnych.",
    ],
    pytania: [
      {
        q: "Czy regulamin zawsze wiąże klienta?",
        a: "Nie zawsze. Zgodnie z § 1 wzorzec wiąże drugą stronę, jeżeli został jej doręczony przed zawarciem umowy. W stosunkach z konsumentami zwyczajowe posługiwanie się wzorcem nie zastępuje doręczenia (§ 2), z wyjątkiem umów powszechnie zawieranych w drobnych, bieżących sprawach życia codziennego.",
        kotwice: ["wiąże drugą stronę, jeżeli został jej doręczony przed zawarciem umowy", "z wyjątkiem umów powszechnie zawieranych w drobnych, bieżących sprawach życia codziennego"],
      },
      {
        q: "Jak przedsiębiorca powinien udostępnić regulamin w internecie?",
        a: "Według § 4, jeżeli strona posługuje się wzorcem w postaci elektronicznej, powinna udostępnić go drugiej stronie przed zawarciem umowy w taki sposób, aby mogła ona wzorzec ten przechowywać i odtwarzać w zwykłym toku czynności. W praktyce chodzi o postać, którą klient może zapisać lub wydrukować, na przykład plik z regulaminem albo jego treść w wiadomości e-mail.",
        kotwice: ["aby mogła ona wzorzec ten przechowywać i odtwarzać w zwykłym toku czynności"],
      },
      {
        q: "Czy każde postanowienie regulaminu jest dozwolone?",
        a: "Nie. Art. 384 rozstrzyga, kiedy wzorzec wiąże, ale nie to, czy jego treść jest dopuszczalna. O niedozwolonych postanowieniach w umowach z konsumentami stanowią przepisy art. 385¹ i następne, a o sprzeczności wzorca z umową oraz jego jednoznaczności — art. 385. Warto więc sprawdzić nie tylko, czy regulamin został doręczony, ale też co w nim napisano.",
      },
    ],
    liczby: ["385"],
  },
  "385": {
    temat: "wzorzec a umowa",
    skutek: [
      "Art. 385 rozstrzyga dwie kwestie. Gdy treść umowy jest sprzeczna z wzorcem (np. z regulaminem), strony są związane umową (§ 1). Wzorzec powinien być sformułowany jednoznacznie i w sposób zrozumiały, a postanowienia niejednoznaczne tłumaczy się na korzyść konsumenta (§ 2).",
      "Dla konsumenta to ważna ochrona: jeśli w umowie indywidualnie uzgodniono co innego niż w regulaminie, pierwszeństwo ma umowa, a niejasny zapis regulaminu nie może być odczytany na jego niekorzyść. Ochrona ta nie obejmuje jednak postępowań o uznanie postanowień wzorca za niedozwolone (ostatnie zdanie § 2). Pytania o klauzule niedozwolone, np. dotyczące kursów walut w kredytach, dotyczą przede wszystkim art. 385¹.",
    ],
    pytania: [
      {
        q: "Co ma pierwszeństwo: umowa czy regulamin?",
        a: "Umowa. Zgodnie z art. 385 § 1 w razie sprzeczności treści umowy z wzorcem umowy strony są związane umową, a nie wzorcem. Jeśli więc w indywidualnie podpisanej umowie zapisano co innego niż w ogólnych warunkach, wiążący jest zapis umowy.",
        kotwice: ["W razie sprzeczności treści umowy z wzorcem umowy strony są związane umową."],
      },
      {
        q: "Co znaczy, że niejednoznaczne postanowienia tłumaczy się na korzyść konsumenta?",
        a: "Jeśli zapis wzorca można rozumieć na kilka sposobów, sąd przyjmuje wykładnię korzystniejszą dla konsumenta. Przedsiębiorca, który układa wzorzec, odpowiada więc za jego jasność: § 2 wymaga, aby wzorzec był sformułowany jednoznacznie i w sposób zrozumiały.",
        kotwice: ["Postanowienia niejednoznaczne tłumaczy się na korzyść konsumenta."],
      },
      {
        q: "Czy sądy badają przejrzystość postanowień umownych?",
        a: "Tak. Zasada jednoznaczności i zrozumiałości z § 2 bywa w orzecznictwie nazywana zasadą przejrzystości (transparentności) wzorca. Sąd Najwyższy oceniał w jej świetle m.in. postanowienia pozwalające bankowi jednostronnie ustalać kurs waluty; takie orzeczenia dotyczą art. 385¹, ale odwołują się do wymogu jasności wzorca (zob. orzeczenia wyżej).",
      },
    ],
  },
  "405": {
    temat: "bezpodstawne wzbogacenie",
    skutek: [
      "Art. 405 daje roszczenie o zwrot korzyści, którą ktoś uzyskał bez podstawy prawnej kosztem innej osoby: w pierwszej kolejności w naturze, a gdyby to nie było możliwe — przez zwrot jej wartości. Potrzebne są więc trzy elementy: uzyskanie korzyści majątkowej, brak podstawy prawnej i to, że korzyść nastąpiła kosztem innej osoby.",
      "Z przepisu korzysta np. ten, kto zapłacił na podstawie nieważnej umowy, nadpłacił należność albo przelał pieniądze na niewłaściwe konto. Roszczenie przysługuje zubożonemu, a nie osobie trzeciej. Pamiętaj o terminach: zwrot przedawnia się według art. 118 KC, a przepisy o nienależnym świadczeniu (art. 410 KC) mogą mieć w danej sytuacji pierwszeństwo.",
    ],
    pytania: [
      {
        q: "Kiedy można żądać zwrotu pieniędzy z tytułu bezpodstawnego wzbogacenia?",
        a: "Gdy ktoś uzyskał korzyść majątkową bez podstawy prawnej i kosztem Twojego majątku. Najczęstsze przykłady to zapłata po nieważności lub wygaśnięciu umowy, pomyłkowy przelew i nadpłata. Warunkiem jest istnienie korzyści po stronie wzbogaconego i zubożenia po stronie żądającego zwrotu.",
        kotwice: ["Kto bez podstawy prawnej uzyskał korzyść majątkową kosztem innej osoby"],
      },
      {
        q: "Czy zwrot obejmuje zawsze pieniądze?",
        a: "Nie. Zgodnie z art. 405 korzyść wydaje się w naturze, a jeśli to niemożliwe — zwraca się jej wartość. Sąd Najwyższy wskazał, że wysokość roszczenia o zwrot wartości wyznacza nie tylko wartość wzbogacenia, lecz także wielkość zubożenia (zob. orzeczenia wyżej).",
        kotwice: ["obowiązany jest do wydania korzyści w naturze, a gdyby to nie było możliwe, do zwrotu jej wartości"],
      },
      {
        q: "Kto może dochodzić roszczenia?",
        a: "Zubożony, czyli ten, kto poniósł stratę. Sąd Najwyższy podkreślał, że legitymacja czynna do dochodzenia roszczenia z tytułu bezpodstawnego wzbogacenia przysługuje zubożonemu, a nie osobie trzeciej, która świadczyła na rzecz wzbogaconego (zob. orzeczenia wyżej). Roszczenie można skierować przeciwko wzbogaconemu, czyli temu, kto uzyskał korzyść.",
      },
    ],
    liczby: ["118", "410"],
  },
  "415": {
    temat: "odpowiedzialność z winy",
    skutek: [
      "Art. 415 jest podstawą odpowiedzialności za czyny niedozwolone: kto z winy swej wyrządził drugiemu szkodę, obowiązany jest do jej naprawienia. Poszkodowany zazwyczaj musi wykazać cztery rzeczy: bezprawne zachowanie sprawcy, jego winę, szkodę oraz związek przyczynowy między zachowaniem a szkodą.",
      "W praktyce najtrudniejsze bywa udowodnienie winy i rozmiaru szkody (por. art. 6 KC o ciężarze dowodu). Odszkodowanie ma wyrównać szkodę, a nie ją powiększać. Roszczenia o naprawienie szkody z czynu niedozwolonego mają odrębny, zazwyczaj krótszy termin przedawnienia (art. 442¹ KC), dlatego nie warto zwlekać z wezwaniem sprawcy lub jego ubezpieczyciela do zapłaty.",
    ],
    pytania: [
      {
        q: "Kto odpowiada na podstawie art. 415 KC?",
        a: "Ten, kto z własnej winy wyrządził drugiemu szkodę. Zasada obejmuje zarówno osoby fizyczne, jak i podmioty prowadzące działalność — Sąd Najwyższy stosował ją m.in. do spółdzielni, która nie zadbała o bezpieczeństwo chodnika, oraz do notariusza odpowiadającego wobec klientów i osób trzecich (zob. orzeczenia wyżej).",
        kotwice: ["Kto z winy swej wyrządził drugiemu szkodę, obowiązany jest do jej naprawienia"],
      },
      {
        q: "Co trzeba udowodnić, żeby uzyskać odszkodowanie?",
        a: "Co do zasady poszkodowany wykazuje bezprawne zachowanie sprawcy, jego winę, szkodę (także jej wysokość) oraz związek przyczynowy. Ciężar dowodu spoczywa na tym, kto z faktu wywodzi skutki prawne (art. 6 KC), chyba że przepis szczególny stanowi inaczej.",
      },
      {
        q: "Czym art. 415 różni się od odpowiedzialności z umowy?",
        a: "Art. 415 dotyczy odpowiedzialności deliktowej, czyli za szkodę wyrządzoną czynem niedozwolonym, niezależnie od umowy. Odpowiedzialność za niewykonanie lub nienależyte wykonanie zobowiązania opisuje art. 471 KC. Sąd Najwyższy zaznaczał np., że odpowiedzialność pracodawcy za bezprawne rozwiązanie umowy ponad ramy art. 58 Kodeksu pracy opiera się na zasadach deliktowych z art. 415, a nie kontraktowych (zob. orzeczenia wyżej).",
      },
    ],
    liczby: ["6", "442", "471", "58"],
  },
  "471": {
    temat: "odpowiedzialność z umowy",
    skutek: [
      "Art. 471 przewiduje odpowiedzialność kontraktową: dłużnik naprawia szkodę wynikłą z niewykonania lub nienależytego wykonania zobowiązania, chyba że wynika ona z okoliczności, za które dłużnik odpowiedzialności nie ponosi. Wierzyciel nie musi więc dowodzić winy dłużnika — to dłużnik, by się uwolnić od odpowiedzialności, wykazuje okoliczności, za które nie odpowiada.",
      "Dla konsumenta lub przedsiębiorcy oznacza to wygodniejszą sytuację procesową niż przy czynach niedozwolonych: wystarczy wykazać zobowiązanie, jego niewykonanie albo nienależyte wykonanie, szkodę i związek przyczynowy. Warto też sprawdzić postanowienia umowy o karach umownych i o ograniczeniu odpowiedzialności, bo mogą zmienić rozmiar odszkodowania.",
    ],
    pytania: [
      {
        q: "Kto musi udowodnić winę dłużnika w odpowiedzialności z umowy?",
        a: "Wierzyciel wykazuje niewykonanie lub nienależyte wykonanie, szkodę i związek przyczynowy; to dłużnik, aby uniknąć odpowiedzialności, musi wykazać, że niewykonanie jest następstwem okoliczności, za które nie odpowiada. Taki układ wynika z końcowej części przepisu („chyba że…”) i jest stosowany m.in. w sprawach o szkody z wadliwego towaru (zob. orzeczenia wyżej).",
        kotwice: ["chyba że niewykonanie lub nienależyte wykonanie jest następstwem okoliczności, za które dłużnik odpowiedzialności nie ponosi"],
      },
      {
        q: "Jakie szkody obejmuje odszkodowanie z art. 471?",
        a: "Szkodę wynikłą z niewykonania lub nienależytego wykonania zobowiązania, czyli rzeczywiste straty i, co do zasady, utracone korzyści. Sąd Najwyższy przyjął m.in., że odszkodowanie może obejmować koszty usunięcia wad rzeczy wraz z podatkiem VAT, jeżeli koszty te są niezbędne do przywrócenia stanu poprzedniego (zob. orzeczenia wyżej).",
        kotwice: ["Dłużnik obowiązany jest do naprawienia szkody wynikłej z niewykonania lub nienależytego wykonania zobowiązania"],
      },
      {
        q: "Czy art. 471 stosuje się do wszystkich umów?",
        a: "Przepis jest ogólny i dotyczy każdego zobowiązania, także z umów nazwanych, takich jak sprzedaż, najem czy umowa o roboty budowlane, o ile przepisy szczególne nie stanowią inaczej. Orzecznictwo stosuje go m.in. do odpowiedzialności sprzedawcy za szkodę z wady rzeczy (zob. orzeczenia wyżej).",
      },
    ],
  },
  "509": {
    temat: "przelew wierzytelności",
    skutek: [
      "Art. 509 pozwala wierzycielowi przenieść wierzytelność na osobę trzecią (przelew, cesja) bez zgody dłużnika, chyba że sprzeciwiałoby się to ustawie, zastrzeżeniu umownemu albo właściwości zobowiązania. Wraz z wierzytelnością przechodzą na nabywcę wszelkie związane z nią prawa, w szczególności roszczenie o zaległe odsetki.",
      "Dla dłużnika oznacza to, że może nagle usłyszeć, iż jego wierzycielem jest inny podmiot, np. firma windykacyjna — bez swojej zgody. Zmienia się tylko osoba wierzyciela, a nie treść długu: dłużnik nadal może podnosić wobec nowego wierzyciela zarzuty, które miał wobec poprzedniego, takie jak przedawnienie czy kwestionowanie istnienia długu. Płatności należy dokonywać dopiero po upewnieniu się, kto jest wierzycielem.",
    ],
    pytania: [
      {
        q: "Czy wierzyciel może sprzedać mój dług bez mojej zgody?",
        a: "Co do zasady tak: art. 509 § 1 pozwala przenieść wierzytelność „bez zgody dłużnika”. Ograniczenia wynikają z ustawy, z zastrzeżenia umownego (umowa może wyłączyć przelew) albo z właściwości zobowiązania, np. gdy świadczenie jest ściśle związane z osobą wierzyciela.",
        kotwice: ["bez zgody dłużnika", "chyba że sprzeciwiałoby się to ustawie, zastrzeżeniu umownemu albo właściwości zobowiązania"],
      },
      {
        q: "Co przechodzi na nabywcę wraz z wierzytelnością?",
        a: "Zgodnie z § 2 wszelkie związane z nią prawa, w szczególności roszczenie o zaległe odsetki. Nabywca wchodzi w sytuację dotychczasowego wierzyciela, ale nie może uzyskać więcej, niż przysługiwało zbywcy. Sąd Najwyższy zaznaczał np., że przelew nie może pogorszyć sytuacji dłużnika, który nie był stroną umowy cesji (zob. orzeczenia wyżej).",
        kotwice: ["wszelkie związane z nią prawa, w szczególności roszczenie o zaległe odsetki"],
      },
      {
        q: "Jak zachować się po otrzymaniu zawiadomienia o przelewie?",
        a: "Sprawdź, kto jest nowym wierzycielem i jakiej kwoty żąda, a do czasu uzyskania wiarygodnej informacji ostrożnie dokonuj płatności. Przelew nie zmienia terminów ani warunków długu, a dłużnik zachowuje zarzuty, które miał wobec poprzedniego wierzyciela. W razie wątpliwości co do istnienia lub wysokości długu warto skonsultować się z prawnikiem, zanim zapłacisz lub uznasz dług na piśmie.",
      },
    ],
  },
  "535": {
    temat: "umowa sprzedaży",
    skutek: [
      "Art. 535 definiuje sprzedaż: sprzedawca zobowiązuje się przenieść na kupującego własność rzeczy i wydać mu rzecz, a kupujący zobowiązuje się rzecz odebrać i zapłacić sprzedawcy cenę. Obie strony mają więc obowiązki, które odpowiadają sobie nawzajem.",
      "W praktyce przepis wyznacza cztery podstawowe obowiązki: przeniesienie własności i wydanie rzeczy po stronie sprzedawcy oraz odbiór i zapłata ceny po stronie kupującego. Z umową sprzedaży wiążą się dalsze przepisy, m.in. o rękojmi za wady rzeczy i o reklamacjach w umowach z konsumentami. Niewykonanie któregokolwiek z obowiązków otwiera drogę do roszczeń, np. odszkodowania z art. 471 KC.",
    ],
    pytania: [
      {
        q: "Jakie obowiązki ma sprzedawca, a jakie kupujący?",
        a: "Sprzedawca zobowiązuje się przenieść na kupującego własność rzeczy i wydać mu rzecz, a kupujący — rzecz odebrać i zapłacić cenę. Tak określa to art. 535 § 1. Cena i rzecz są więc równorzędnymi elementami umowy: bez ustalenia, co jest sprzedawane i za ile, trudno mówić o skutecznej sprzedaży.",
        kotwice: ["sprzedawca zobowiązuje się przenieść na kupującego własność rzeczy i wydać mu rzecz, a kupujący zobowiązuje się rzecz odebrać i zapłacić sprzedawcy cenę"],
      },
      {
        q: "Czy umowa sprzedaży wymaga formy pisemnej?",
        a: "Zasadniczo nie, bo obowiązuje swoboda wyrażania woli z art. 60 KC, chyba że przepis szczególny wymaga formy szczególnej, np. aktu notarialnego przy sprzedaży nieruchomości. Brak umowy na piśmie utrudnia jednak udowodnienie ustaleń (art. 6 KC), dlatego warto zachować dowód zakupu, wiadomości i potwierdzenie płatności.",
      },
      {
        q: "Czy art. 535 dotyczy tylko rzeczy kupowanych w sklepie?",
        a: "Nie. Przepis obejmuje każdą sprzedaż rzeczy, także praw, np. udziałów w spółce — Sąd Najwyższy przyjął, że sprzedaż udziałów w spółce z ograniczoną odpowiedzialnością podlega art. 535 § 1 (zob. orzeczenia wyżej). Sprzedaż konsumencka ma dodatkowo własne regulacje ochronne.",
      },
    ],
    liczby: ["471", "60", "6", "1"],
  },
  "647": {
    temat: "umowa o roboty budowlane",
    skutek: [
      "Art. 647 opisuje umowę o roboty budowlane: wykonawca zobowiązuje się do oddania przewidzianego w umowie obiektu, wykonanego zgodnie z projektem i z zasadami wiedzy technicznej, a inwestor — do przygotowania robót (przekazania terenu budowy i dostarczenia projektu), odebrania obiektu i zapłaty umówionego wynagrodzenia.",
      "Dla inwestora będącego osobą prywatną, np. budującego dom, oznacza to własne obowiązki współdziałania: bez przekazania terenu i projektu wykonawca może nie być w stanie rozpocząć robót. Dla wykonawcy — odpowiedzialność za zgodność obiektu z projektem i zasadami wiedzy technicznej. W sporach o jakość, terminy i zapłatę kluczowe są umowa, protokoły odbioru i korespondencja stron.",
    ],
    pytania: [
      {
        q: "Czym umowa o roboty budowlane różni się od umowy o dzieło?",
        a: "Przy robotach budowlanych inwestor ma szczególne obowiązki współdziałania: przekazanie terenu budowy i dostarczenie projektu. Sąd Najwyższy uznał, że właśnie szczególne współdziałanie w zakresie przygotowania i wykonania inwestycji jest istotnym składnikiem umowy o roboty budowlane, odróżniającym ją od umowy o dzieło (zob. orzeczenia wyżej).",
        kotwice: ["w szczególności do przekazania terenu budowy i dostarczenia projektu"],
      },
      {
        q: "Czy remont albo rozbiórka to roboty budowlane?",
        a: "Mogą być. Sąd Najwyższy przyjął, że umowa o roboty budowlane obejmuje także rozbiórkę budynku, jeżeli prace są prowadzone w procesie inwestycyjnym na terenie, do którego inwestor ma tytuł prawny, i podlegają prawu budowlanemu; sąd apelacyjny uznał z kolei, że umowa o prace remontowe jest taką umową, gdy spełnia przesłanki z art. 647 (zob. orzeczenia wyżej).",
      },
      {
        q: "Co musi zrobić inwestor, a co wykonawca?",
        a: "Inwestor: przekazać teren budowy i dostarczyć projekt, odebrać obiekt i zapłacić umówione wynagrodzenie. Wykonawca: oddać obiekt zgodny z umową, projektem i zasadami wiedzy technicznej. Szczegóły, w tym terminy i tryb odbioru, określa umowa; spory dotyczą najczęściej jakości wykonania i zapłaty.",
        kotwice: ["do odebrania obiektu i zapłaty umówionego wynagrodzenia"],
      },
    ],
  },
  "659": {
    temat: "umowa najmu",
    skutek: [
      "Art. 659 definiuje najem: wynajmujący zobowiązuje się oddać najemcy rzecz do używania przez czas oznaczony lub nieoznaczony, a najemca zobowiązuje się płacić umówiony czynsz. Czynsz może być oznaczony w pieniądzach lub w świadczeniach innego rodzaju (§ 2).",
      "Dla najemcy i wynajmującego przepis wyznacza dwa filary: prawo do używania rzeczy oraz obowiązek zapłaty czynszu. Ważne jest, czy najem zawarto na czas oznaczony, czy nieoznaczony, bo od tego zależy m.in. sposób jego zakończenia. W przypadku lokali mieszkalnych obowiązują dodatkowo przepisy o ochronie praw lokatorów, które mogą ograniczać wypowiedzenie umowy i podwyżki czynszu.",
    ],
    pytania: [
      {
        q: "Na jaki okres można zawrzeć umowę najmu?",
        a: "Na czas oznaczony lub nieoznaczony (§ 1). Przepisy szczególne mogą jednak wprowadzać ograniczenia lub wymogi formy dla niektórych umów, zwłaszcza długotrwałych; w sprawach konkretnej umowy trzeba sprawdzić jej treść i przepisy dotyczące danego rodzaju najmu.",
        kotwice: ["przez czas oznaczony lub nieoznaczony"],
      },
      {
        q: "Czym może być czynsz?",
        a: "Pieniędzmi albo świadczeniami innego rodzaju (§ 2), np. wykonywaniem określonych prac lub dostawą towarów. Wysokość i terminy płatności ustalają strony, a w braku ustaleń stosuje się przepisy kodeksu.",
        kotwice: ["Czynsz może być oznaczony w pieniądzach lub w świadczeniach innego rodzaju"],
      },
      {
        q: "Czy umowa dotycząca korzystania z nieruchomości to zawsze najem?",
        a: "Nie zawsze nazwa umowy przesądza o jej charakterze. Sąd Najwyższy uznał, że umowa, której przedmiotem jest wyłącznie prawo do korzystania z nieruchomości bez zastrzeżenia prawa pobierania pożytków, jest umową najmu uregulowaną w art. 659 i następnych, nawet jeśli dotyczy zorganizowanego zespołu składników stanowiącego przedsiębiorstwo (zob. orzeczenia wyżej).",
      },
    ],
  },
  "710": {
    temat: "umowa użyczenia",
    skutek: [
      "Art. 710 definiuje użyczenie: użyczający zobowiązuje się zezwolić biorącemu, przez czas oznaczony lub nieoznaczony, na bezpłatne używanie oddanej mu w tym celu rzeczy. Kluczowa różnica wobec najmu to brak czynszu.",
      "Użyczenie jest typowe w rodzinie i wśród znajomych, np. przy udostępnieniu mieszkania lub samochodu, więc często zawiera się je bez żadnych formalności. Biorący nie płaci czynszu, ale powinien korzystać z rzeczy zgodnie z umową i jej przeznaczeniem, a w razie sporu strony często mają problem z udowodnieniem warunków. Gdy rzecz ma być używana długo albo chodzi o nieruchomość, warto spisać ustalenia: czas użyczenia, zasady ponoszenia kosztów i zwrotu rzeczy.",
    ],
    pytania: [
      {
        q: "Czym użyczenie różni się od najmu?",
        a: "Użyczenie jest bezpłatne (art. 710), a w najmie najemca płaci czynsz (art. 659). Z tego wynikają odmienne zasady odpowiedzialności za rzecz, ponoszenia kosztów jej utrzymania i zakończenia umowy, dlatego przy sporze o korzystanie z cudzej rzeczy trzeba najpierw ustalić, czy strony umówiły się na odpłatność.",
        kotwice: ["na bezpłatne używanie oddanej mu w tym celu rzeczy"],
      },
      {
        q: "Czy użyczenie może być bezterminowe?",
        a: "Tak, przepis dopuszcza użyczenie na czas oznaczony lub nieoznaczony. Zasady zakończenia takiej umowy i zwrotu rzeczy regulują odrębne przepisy o użyczeniu; przy umowie bez określonego terminu warto je sprawdzić lub skonsultować się z prawnikiem, zanim rzecz zostanie zwrócona albo odebrana.",
        kotwice: ["przez czas oznaczony lub nieoznaczony"],
      },
      {
        q: "Czy użyczenie wymaga umowy na piśmie?",
        a: "Co do zasady nie — obowiązuje swoboda wyrażania woli z art. 60 KC. Brak pisemnej umowy utrudnia jednak udowodnienie warunków (art. 6 KC), więc przy cenniejszych rzeczach i nieruchomościach warto spisać zasady korzystania, w tym kto ponosi koszty i kiedy rzecz wraca do użyczającego.",
      },
    ],
    liczby: ["659", "60", "6"],
  },
  "888": {
    temat: "umowa darowizny",
    skutek: [
      "Art. 888 definiuje darowiznę: darczyńca zobowiązuje się do bezpłatnego świadczenia na rzecz obdarowanego kosztem swego majątku. Kluczowe są dwie cechy: bezpłatność oraz to, że świadczenie pochodzi z majątku darczyńcy.",
      "Darowizna ma skutki szersze, niż się często zakłada: może być doliczana do spadku przy obliczaniu zachowku (art. 991 KC), podlega przepisom o odwołaniu z powodu rażącej niewdzięczności i bywa objęta podatkiem lub obowiązkiem zgłoszenia do urzędu skarbowego. Przy darowiźnie nieruchomości potrzebny jest akt notarialny. Warto o tym pamiętać, zanim przepisze się majątek w rodzinie.",
    ],
    pytania: [
      {
        q: "Czym jest darowizna?",
        a: "Umową, w której darczyńca zobowiązuje się do bezpłatnego świadczenia na rzecz obdarowanego kosztem swego majątku. Sąd Najwyższy podkreślał, że umowa darowizny ma przyczynę w zamiarze darczyńcy, aby kosztem własnego majątku nieodpłatnie wzbogacić inną osobę (zob. orzeczenie wyżej).",
        kotwice: ["darczyńca zobowiązuje się do bezpłatnego świadczenia na rzecz obdarowanego kosztem swego majątku"],
      },
      {
        q: "Czy darowizna wymaga formy szczególnej?",
        a: "To zależy od przedmiotu darowizny. Darowizna nieruchomości wymaga aktu notarialnego. W pozostałych przypadkach obowiązują przepisy o formie oświadczenia darczyńcy (art. 890 KC), dlatego przy większych wartościach warto skonsultować się z notariuszem, zanim świadczenie zostanie spełnione.",
      },
      {
        q: "Czy darowiznę można cofnąć?",
        a: "Tylko w przypadkach przewidzianych w ustawie. Darczyńca może odwołać wykonaną darowiznę z powodu rażącej niewdzięczności obdarowanego (art. 898 KC), a gdy po jej wykonaniu popadnie w niedostatek, obdarowany ma obowiązek, w granicach istniejącego jeszcze wzbogacenia, dostarczać mu środków, których mu brak do utrzymania (art. 897 KC). W innych sytuacjach możliwości są ograniczone.",
      },
    ],
    liczby: ["991", "890", "898", "897"],
  },
  "922": {
    temat: "co wchodzi w skład spadku",
    skutek: [
      "Art. 922 mówi, co przechodzi na spadkobierców: prawa i obowiązki majątkowe zmarłego przechodzą z chwilą jego śmierci na jedną lub kilka osób (§ 1). Nie należą do spadku prawa i obowiązki ściśle związane z osobą zmarłego ani prawa, które po jego śmierci przechodzą na oznaczone osoby niezależnie od tego, czy są spadkobiercami (§ 2). Do długów spadkowych należą m.in. koszty pogrzebu, koszty postępowania spadkowego oraz obowiązek zaspokojenia roszczeń o zachowek i wykonania zapisów zwykłych i poleceń (§ 3).",
      "Spadkobierca dziedziczy więc nie tylko majątek, lecz także długi, dlatego decyzję o przyjęciu lub odrzuceniu spadku warto podjąć świadomie i w terminie przewidzianym w kodeksie (co do zasady sześć miesięcy od dnia, w którym dowiedział się o tytule swojego powołania — art. 1015 KC). Do spadku nie wchodzą np. świadczenia z ubezpieczenia na życie wypłacane wskazanemu uposażonemu, bo przechodzą na oznaczone osoby niezależnie od dziedziczenia.",
    ],
    pytania: [
      {
        q: "Czy spadkobierca odpowiada za długi spadkodawcy?",
        a: "Tak, prawa i obowiązki majątkowe zmarłego przechodzą na spadkobierców (§ 1), a do długów spadkowych należą też koszty pogrzebu, koszty postępowania spadkowego, zachowek, zapisy zwykłe i polecenia (§ 3). Zakres odpowiedzialności zależy od sposobu przyjęcia spadku (wprost albo z dobrodziejstwem inwentarza), który regulują odrębne przepisy księgi spadkowej.",
        kotwice: ["Prawa i obowiązki majątkowe zmarłego przechodzą z chwilą jego śmierci na jedną lub kilka osób"],
      },
      {
        q: "Co nie wchodzi w skład spadku?",
        a: "Prawa i obowiązki ściśle związane z osobą zmarłego oraz prawa, które po jego śmierci przechodzą na oznaczone osoby niezależnie od dziedziczenia (§ 2). Sąd Najwyższy przyjął np., że uprawnienia z umowy podobnej do umowy zlecenia nie są dziedziczne, a w skład spadku wchodzą m.in. obowiązki z prawa pierwokupu oraz samoistne posiadanie rzeczy (zob. orzeczenia wyżej).",
        kotwice: ["prawa i obowiązki zmarłego ściśle związane z jego osobą"],
      },
      {
        q: "Czy koszty pogrzebu to dług spadkowy?",
        a: "Tak, w takim zakresie, w jakim pogrzeb odpowiada zwyczajom przyjętym w danym środowisku (§ 3). Osoba, która poniosła koszty pogrzebu, może więc żądać ich zwrotu ze spadku. Warto zachować rachunki i dowody zapłaty.",
        kotwice: ["koszty pogrzebu spadkodawcy w takim zakresie, w jakim pogrzeb ten odpowiada zwyczajom przyjętym w danym środowisku"],
      },
    ],
    liczby: ["1015"],
  },
  "991": {
    temat: "zachowek",
    skutek: [
      "Art. 991 przyznaje najbliższym — zstępnym, małżonkowi i rodzicom spadkodawcy, którzy byliby powołani do spadku z ustawy — prawo do zachowku, czyli do części wartości udziału, który przypadałby im w dziedziczeniu ustawowym. Wynosi on połowę tej wartości, a dwie trzecie, jeśli uprawniony jest trwale niezdolny do pracy albo jeśli zstępny jest małoletni (§ 1).",
      "Zachowek jest roszczeniem pieniężnym wobec spadkobiercy (§ 2), a nie prawem do rzeczy ze spadku. Przysługuje, jeżeli uprawniony nie otrzymał należnej mu kwoty w postaci darowizny, powołania do spadku lub zapisu. Testament może więc ograniczyć krąg spadkobierców, ale nie pozbawia najbliższych roszczenia o zachowek, chyba że doszło do wydziedziczenia albo uprawniony jest niegodny dziedziczenia. Roszczenie się przedawnia, więc nie warto zwlekać z wezwaniem do zapłaty.",
    ],
    pytania: [
      {
        q: "Kto może żądać zachowku?",
        a: "Zstępni (dzieci, wnuki), małżonek i rodzice spadkodawcy, ale tylko ci, którzy byliby powołani do spadku z ustawy. Jeśli ktoś z nich został pominięty w testamencie lub otrzymał mniej niż zachowek, może żądać od spadkobiercy zapłaty brakującej kwoty.",
        kotwice: ["Zstępnym, małżonkowi oraz rodzicom spadkodawcy, którzy byliby powołani do spadku z ustawy"],
      },
      {
        q: "Ile wynosi zachowek?",
        a: "Połowę wartości udziału, który przypadałby uprawnionemu przy dziedziczeniu ustawowym, a dwie trzecie tej wartości, jeżeli uprawniony jest trwale niezdolny do pracy albo jest małoletnim zstępnym (§ 1). Do wyliczenia stosuje się też przepisy o doliczaniu darowizn do spadku, dlatego dokładną kwotę ustala się zwykle z pomocą prawnika lub biegłego.",
        kotwice: ["dwie trzecie wartości udziału spadkowego, który by mu przypadał przy dziedziczeniu ustawowym", "połowa wartości tego udziału (zachowek)"],
      },
      {
        q: "Od kogo i w jaki sposób żąda się zachowku?",
        a: "Zachowek jest roszczeniem o zapłatę sumy pieniężnej skierowanym przeciwko spadkobiercy (§ 2). Zwykle najpierw wzywa się go do dobrowolnej zapłaty, a jeśli odmówi — wnosi pozew. Sąd Najwyższy wskazywał, że roszczenie o zachowek jest długiem pieniężnym, a termin jego spełnienia zależy od okoliczności, w tym od tego, kiedy zobowiązany mógł ocenić zasadność i wysokość roszczenia (zob. orzeczenie wyżej).",
        kotwice: ["przysługuje mu przeciwko spadkobiercy roszczenie o zapłatę sumy pieniężnej potrzebnej do pokrycia zachowku albo do jego uzupełnienia"],
      },
    ],
  },
};
