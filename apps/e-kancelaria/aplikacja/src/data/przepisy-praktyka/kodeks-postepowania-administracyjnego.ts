// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { PraktykaKodeksu } from "./typ";

export const PRAKTYKA: PraktykaKodeksu = {
  "7": {
    temat: "zasada prawdy obiektywnej",
    skutek: [
      "Art. 7 wyraża jedną z podstawowych zasad postępowania administracyjnego. W toku postępowania organy administracji publicznej stoją na straży praworządności, z urzędu lub na wniosek stron podejmują wszelkie czynności niezbędne do dokładnego wyjaśnienia stanu faktycznego oraz do załatwienia sprawy, mając na względzie interes społeczny i słuszny interes obywateli.",
      "Dla strony postępowania oznacza to, że organ nie może poprzestać na twierdzeniach wnioskodawcy ani wyłącznie na dokumentach, które ten przedstawił: ma obowiązek z własnej inicjatywy zebrać i ocenić materiał dowodowy potrzebny do ustalenia faktów. Jednocześnie przepis każe organowi uwzględniać zarówno interes społeczny, jak i słuszny interes obywateli, więc rozstrzygnięcie nie powinno być oparte wyłącznie na formalnych przesłankach, jeśli sprzeciwiałoby się to słusznym interesom strony.",
      "Praktycznie: strona powinna aktywnie wskazywać dowody i okoliczności, a jeśli uważa, że organ nie wyjaśnił sprawy do końca, może to podnieść w odwołaniu od decyzji. Naruszenie obowiązku dokładnego wyjaśnienia stanu faktycznego bywa jedną z przyczyn uchylenia decyzji w postępowaniu odwoławczym lub przez sąd administracyjny.",
    ],
    pytania: [
      {
        q: "Co oznacza, że organ ma „stać na straży praworządności”?",
        a: "Organ administracji publicznej stosuje prawo z urzędu, dbając o jego przestrzeganie w toku postępowania, a nie tylko reaguje na wnioski stron. Z art. 7 wynika obowiązek podejmowania wszelkich czynności niezbędnych do załatwienia sprawy, w tym z urzędu lub na wniosek strony, mając na względzie interes społeczny i słuszny interes obywateli.",
        kotwice: ["stoją na straży praworządności, z urzędu lub na wniosek stron podejmują wszelkie czynności niezbędne do dokładnego wyjaśnienia stanu faktycznego oraz do załatwienia sprawy"],
      },
      {
        q: "Czy organ może oprzeć decyzję tylko na tym, co przedstawiłem?",
        a: "Nie powinien. Skoro organ ma podejmować wszelkie czynności niezbędne do dokładnego wyjaśnienia stanu faktycznego, powinien z własnej inicjatywy zebrać dowody potrzebne do ustalenia okoliczności sprawy. Strona nie jest jednak zwolniona z aktywności: powinna wskazywać dowody i okoliczności, które są dla niej korzystne.",
        kotwice: ["do dokładnego wyjaśnienia stanu faktycznego"],
      },
      {
        q: "Co mogę zrobić, jeśli organ nie wyjaśnił sprawy?",
        a: "Można wskazać to w odwołaniu od decyzji (art. 127 i 129 KPA), wnosząc o przeprowadzenie dodatkowych dowodów, a w razie utrzymania decyzji w mocy — wystąpić ze skargą do sądu administracyjnego. Warto zebrać wszystkie dokumenty i wskazać, jakie okoliczności pozostały niewyjaśnione.",
      },
    ],
    liczby: ["127", "129"],
  },
  "10": {
    temat: "czynny udział strony",
    skutek: [
      "Art. 10 gwarantuje stronie postępowania administracyjnego czynny udział w każdym stadium postępowania. Przed wydaniem decyzji organ musi umożliwić stronie wypowiedzenie się co do zebranych dowodów i materiałów oraz zgłoszonych żądań (§ 1). Organ może odstąpić od tej zasady tylko wtedy, gdy załatwienie sprawy nie cierpi zwłoki ze względu na niebezpieczeństwo dla życia lub zdrowia ludzkiego albo ze względu na grożącą niepowetowaną szkodę materialną (§ 2), a przyczyny odstąpienia musi utrwalić w aktach sprawy w drodze adnotacji (§ 3).",
      "W praktyce organ zwykle zawiadamia stronę o zakończeniu postępowania dowodowego i wyznacza termin na zapoznanie się z aktami oraz zajęcie stanowiska. Strona powinna z tej możliwości korzystać: ma prawo przejrzeć akta, zgłosić uwagi, wskazać dodatkowe dowody. Pominięcie tej gwarancji bez uzasadnionej przyczyny jest naruszeniem przepisów postępowania, które może prowadzić do uchylenia decyzji w trybie odwoławczym lub przez sąd administracyjny.",
    ],
    pytania: [
      {
        q: "Czy organ musi dać mi szansę wypowiedzenia się przed wydaniem decyzji?",
        a: "Tak. Zgodnie z § 1 organ jest obowiązany zapewnić stronom czynny udział w każdym stadium postępowania, a przed wydaniem decyzji umożliwić im wypowiedzenie się co do zebranych dowodów i materiałów oraz zgłoszonych żądań. Strona ma więc prawo do zapoznania się z aktami i do zajęcia stanowiska, zanim zapadnie rozstrzygnięcie.",
        kotwice: ["przed wydaniem decyzji umożliwić im wypowiedzenie się co do zebranych dowodów i materiałów oraz zgłoszonych żądań"],
      },
      {
        q: "Kiedy organ może odstąpić od tej zasady?",
        a: "Tylko w przypadkach, gdy załatwienie sprawy nie cierpi zwłoki ze względu na niebezpieczeństwo dla życia lub zdrowia ludzkiego albo ze względu na grożącą niepowetowaną szkodę materialną (§ 2). Organ musi utrwalić w aktach sprawy, w drodze adnotacji, przyczyny odstąpienia (§ 3), co pozwala kontrolować zasadność takiego kroku.",
        kotwice: ["ze względu na niebezpieczeństwo dla życia lub zdrowia ludzkiego albo ze względu na grożącą niepowetowaną szkodę materialną"],
      },
      {
        q: "Co zrobić, jeśli decyzję wydano bez możliwości wypowiedzenia się?",
        a: "Można podnieść to w odwołaniu od decyzji, wskazując, że naruszono prawo strony do czynnego udziału w postępowaniu, oraz przedstawić stanowisko i dowody, których organ nie wziął pod uwagę. Termin na odwołanie wynosi co do zasady czternaście dni od doręczenia decyzji (art. 129 § 2 KPA), więc nie należy zwlekać.",
      },
    ],
    liczby: ["129"],
  },
  "35": {
    temat: "terminy załatwienia sprawy",
    skutek: [
      "Art. 35 wyznacza terminy, w jakich organ powinien załatwić sprawę. Zasada ogólna: bez zbędnej zwłoki (§ 1). Niezwłocznie powinny być załatwiane sprawy, które można rozpatrzyć na podstawie dowodów przedstawionych przez stronę łącznie z żądaniem wszczęcia postępowania albo na podstawie faktów i dowodów powszechnie znanych lub znanych organowi z urzędu (§ 2). Sprawa wymagająca postępowania wyjaśniającego powinna być załatwiona nie później niż w ciągu miesiąca, a sprawa szczególnie skomplikowana — w ciągu dwóch miesięcy od dnia wszczęcia postępowania; w postępowaniu odwoławczym termin wynosi miesiąc od dnia otrzymania odwołania (§ 3).",
      "Do terminów nie wlicza się m.in. terminów przewidzianych w przepisach prawa dla dokonania określonych czynności, okresów zawieszenia postępowania, okresu trwania mediacji oraz okresów opóźnień spowodowanych z winy strony albo przyczyn niezależnych od organu (§ 5). Przepisy szczególne mogą przewidywać inne terminy (§ 4). Dla strony oznacza to, że upływ miesiąca nie zawsze jest dowodem bezczynności organu — trzeba sprawdzić, czy nie biegły okresy wyłączone z terminu.",
      "Gdy organ przekracza termin, strona może wnieść ponaglenie do organu wyższego stopnia (art. 37 KPA), a w razie dalszej bezczynności skargę do sądu administracyjnego. Warto zachować dowód wszczęcia postępowania i korespondencję z organem.",
    ],
    pytania: [
      {
        q: "W jakim terminie urząd powinien załatwić sprawę?",
        a: "Bez zbędnej zwłoki (§ 1). Sprawę wymagającą postępowania wyjaśniającego należy załatwić nie później niż w ciągu miesiąca, sprawę szczególnie skomplikowaną — nie później niż w ciągu dwóch miesięcy od dnia wszczęcia postępowania, a w postępowaniu odwoławczym — w ciągu miesiąca od dnia otrzymania odwołania (§ 3). Przepisy szczególne mogą wyznaczać inne terminy (§ 4).",
        kotwice: ["nie później niż w ciągu miesiąca", "nie później niż w ciągu dwóch miesięcy od dnia wszczęcia postępowania"],
      },
      {
        q: "Które sprawy urząd powinien załatwić niezwłocznie?",
        a: "Sprawy, które mogą być rozpatrzone na podstawie dowodów przedstawionych przez stronę łącznie z żądaniem wszczęcia postępowania, na podstawie faktów i dowodów powszechnie znanych lub znanych organowi z urzędu albo możliwych do ustalenia na podstawie danych, którymi rozporządza ten organ (§ 2). Warto więc dołączać do wniosku komplet dokumentów.",
        kotwice: ["Niezwłocznie powinny być załatwiane sprawy, które mogą być rozpatrzone w oparciu o dowody przedstawione przez stronę łącznie z żądaniem wszczęcia postępowania"],
      },
      {
        q: "Co zrobić, gdy urząd nie załatwia sprawy w terminie?",
        a: "Po upływie terminu strona może wnieść ponaglenie do organu wyższego stopnia (art. 37 KPA), a jeżeli to nie pomoże — skargę na bezczynność do sądu administracyjnego. Przed podjęciem kroków należy sprawdzić, czy do terminu nie wlicza się okresów zawieszenia postępowania, mediacji lub opóźnień z winy strony (§ 5).",
        kotwice: ["okresów zawieszenia postępowania, okresu trwania mediacji oraz okresów opóźnień spowodowanych z winy strony albo przyczyn niezależnych od organu"],
      },
    ],
    liczby: ["37"],
  },
  "104": {
    temat: "decyzja administracyjna",
    skutek: [
      "Art. 104 stanowi, że organ administracji publicznej załatwia sprawę przez wydanie decyzji, chyba że przepisy kodeksu stanowią inaczej (§ 1). Decyzje rozstrzygają sprawę co do jej istoty w całości lub w części albo w inny sposób kończą sprawę w danej instancji (§ 2). To podstawowy akt, w którym organ rozstrzyga o prawach i obowiązkach strony, np. przyznaje świadczenie, odmawia pozwolenia lub nakłada karę.",
      "Dla strony wynika z tego kilka wniosków. Od decyzji przysługują środki zaskarżenia: odwołanie, a po wyczerpaniu toku instancji skarga do sądu administracyjnego, więc termin odwołania (art. 129 § 2 KPA — czternaście dni od doręczenia) należy liczyć od doręczenia decyzji. Decyzja powinna zawierać uzasadnienie faktyczne i prawne, w tym wskazanie faktów uznanych za udowodnione, dowodów, na których się oparto, oraz przyczyn odmowy wiarygodności innym dowodom, co podkreślają sądy. Decyzja nie może też wykraczać poza zakres przedmiotowy wszczętego postępowania.",
    ],
    pytania: [
      {
        q: "W jakiej formie organ załatwia sprawę administracyjną?",
        a: "Przez wydanie decyzji, chyba że przepisy kodeksu stanowią inaczej (§ 1). Decyzja rozstrzyga sprawę co do jej istoty w całości lub w części albo w inny sposób kończy sprawę w danej instancji (§ 2). Przepisy kodeksu przewidują też inne formy, np. postanowienia dotyczące kwestii wpadkowych, ale to decyzja zamyka sprawę.",
        kotwice: ["Organ administracji publicznej załatwia sprawę przez wydanie decyzji, chyba że przepisy kodeksu stanowią inaczej."],
      },
      {
        q: "Czy decyzja musi być uzasadniona?",
        a: "Co do zasady tak. Sądy podkreślają, że decyzja powinna zawierać uzasadnienie faktyczne i prawne, w tym wskazanie faktów, które organ uznał za udowodnione, dowodów, na których się oparł, oraz przyczyn, z powodu których innym dowodom odmówił wiarygodności i mocy dowodowej (zob. orzeczenia wyżej). Brak należytego uzasadnienia może być podstawą uchylenia decyzji.",
      },
      {
        q: "Co mogę zrobić z niekorzystną decyzją?",
        a: "Odwołać się do organu wyższego stopnia w terminie czternastu dni od doręczenia decyzji (art. 129 § 2 KPA), a po wyczerpaniu toku instancji wnieść skargę do sądu administracyjnego. Odwołanie wnosi się za pośrednictwem organu, który wydał decyzję. Warto zachować decyzję wraz z kopertą lub potwierdzeniem doręczenia, bo od daty doręczenia biegnie termin.",
      },
    ],
    liczby: ["129"],
  },
  "127": {
    temat: "odwołanie od decyzji",
    skutek: [
      "Art. 127 przyznaje stronie prawo do odwołania od decyzji wydanej w pierwszej instancji, ale tylko do jednej instancji (§ 1). Zasadniczo właściwy do rozpatrzenia odwołania jest organ administracji publicznej wyższego stopnia, chyba że ustawa przewiduje inny organ odwoławczy (§ 2). Od decyzji wydanej w pierwszej instancji przez ministra lub samorządowe kolegium odwoławcze odwołanie nie służy, ale strona niezadowolona z decyzji może zwrócić się do tego organu z wnioskiem o ponowne rozpatrzenie sprawy (§ 3).",
      "Decyzja wydana w pierwszej instancji, od której uzasadnienia organ odstąpił z powodu uwzględnienia w całości żądania strony, jest ostateczna (§ 1a). Dla strony ma to praktyczne znaczenie: gdy decyzja jest w pełni korzystna, odwołanie nie przysługuje. Gdy zaś decyzja jest niekorzystna, odwołanie zaskarża ją w całości lub w części i uruchamia ponowne rozpatrzenie sprawy co do istoty przez organ wyższego stopnia. Termin do wniesienia odwołania wynosi co do zasady czternaście dni od doręczenia decyzji (art. 129 § 2 KPA).",
      "Po wydaniu decyzji przez organ odwoławczy strona może jeszcze wnieść skargę do sądu administracyjnego, ale dopiero po wyczerpaniu przysługujących środków zaskarżenia w postępowaniu administracyjnym.",
    ],
    pytania: [
      {
        q: "Ile instancji przysługuje w postępowaniu administracyjnym?",
        a: "Od decyzji wydanej w pierwszej instancji służy stronie odwołanie tylko do jednej instancji (§ 1). Jest to zasada dwuinstancyjności postępowania administracyjnego. Po decyzji organu odwoławczego strona może wnieść skargę do sądu administracyjnego, co jest jednak kontrolą sądową, a nie kolejną instancją administracyjną.",
        kotwice: ["Od decyzji wydanej w pierwszej instancji służy stronie odwołanie tylko do jednej instancji."],
      },
      {
        q: "Kto rozpatruje odwołanie?",
        a: "Organ administracji publicznej wyższego stopnia, chyba że ustawa przewiduje inny organ odwoławczy (§ 2). Odwołanie wnosi się jednak za pośrednictwem organu, który wydał decyzję (art. 129 § 1 KPA), a ten może uwzględnić je sam, jeśli uzna, że w całości zasługuje na uwzględnienie.",
        kotwice: ["Właściwy do rozpatrzenia odwołania jest organ administracji publicznej wyższego stopnia, chyba że ustawa przewiduje inny organ odwoławczy."],
      },
      {
        q: "Co zrobić, gdy decyzję wydał minister lub samorządowe kolegium odwoławcze?",
        a: "Od takiej decyzji nie służy odwołanie, ale strona może zwrócić się do tego samego organu z wnioskiem o ponowne rozpatrzenie sprawy; stosuje się do niego odpowiednio przepisy o odwołaniach (§ 3). W razie niekorzystnej decyzji po ponownym rozpatrzeniu można wnieść skargę do sądu administracyjnego.",
        kotwice: ["strona niezadowolona z decyzji może zwrócić się do tego organu z wnioskiem o ponowne rozpatrzenie sprawy"],
      },
    ],
    liczby: ["129"],
  },
  "129": {
    temat: "termin na odwołanie",
    skutek: [
      "Art. 129 określa, jak i kiedy wnosi się odwołanie od decyzji administracyjnej. Odwołanie wnosi się do właściwego organu odwoławczego za pośrednictwem organu, który wydał decyzję (§ 1), w terminie czternastu dni od dnia doręczenia decyzji stronie, a gdy decyzja została ogłoszona ustnie — od dnia jej ogłoszenia stronie (§ 2). Przepisy szczególne mogą przewidywać inne terminy do wniesienia odwołania (§ 3).",
      "Termin czternastu dni jest krótki, a jego przekroczenie co do zasady zamyka drogę do zwykłego odwołania, dlatego po otrzymaniu decyzji należy od razu sprawdzić datę doręczenia i policzyć termin. Odwołanie składa się w urzędzie, który wydał decyzję (można je też nadać w placówce pocztowej operatora wyznaczonego, co zachowuje termin), a nie bezpośrednio do organu wyższego stopnia. W piśmie wystarczy wskazać, że nie zgadzasz się z decyzją, ale warto podać zarzuty i wnioski dowodowe. Jeżeli przepis szczególny przewiduje inny termin, trzeba ten termin sprawdzić w pouczeniu o środkach zaskarżenia.",
    ],
    pytania: [
      {
        q: "Ile mam czasu na odwołanie od decyzji administracyjnej?",
        a: "Czternaście dni od dnia doręczenia decyzji stronie, a gdy decyzja została ogłoszona ustnie — od dnia jej ogłoszenia stronie (§ 2). Przepisy szczególne mogą przewidywać inne terminy (§ 3), dlatego zawsze warto sprawdzić pouczenie dołączone do decyzji.",
        kotwice: ["w terminie czternastu dni od dnia doręczenia decyzji stronie, a gdy decyzja została ogłoszona ustnie – od dnia jej ogłoszenia stronie"],
      },
      {
        q: "Gdzie złożyć odwołanie?",
        a: "Odwołanie wnosi się do właściwego organu odwoławczego, ale za pośrednictwem organu, który wydał decyzję (§ 1). W praktyce składa się je więc w urzędzie, który wydał decyzję, a ten przekazuje je dalej, chyba że sam uwzględni odwołanie. Pismo warto złożyć w sposób pozwalający udowodnić datę wniesienia, np. z potwierdzeniem wpływu.",
        kotwice: ["Odwołanie wnosi się do właściwego organu odwoławczego za pośrednictwem organu, który wydał decyzję."],
      },
      {
        q: "Co zrobić, gdy termin na odwołanie już minął?",
        a: "Jeżeli uchybienie terminowi nastąpiło bez winy strony, można wnieść wniosek o przywrócenie terminu (art. 58 KPA) i jednocześnie dokonać czynności, której w terminie nie dokonano; wniosek składa się w ciągu siedmiu dni od ustania przyczyny uchybienia. Bez takiego wniosku decyzja co do zasady staje się ostateczna.",
      },
    ],
    liczby: ["58"],
  },
};
