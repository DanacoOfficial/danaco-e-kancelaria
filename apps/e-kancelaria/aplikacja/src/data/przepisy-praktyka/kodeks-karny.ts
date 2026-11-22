// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { PraktykaKodeksu } from "./typ";

export const PRAKTYKA: PraktykaKodeksu = {
  "1": {
    temat: "odpowiedzialność karna",
    skutek: [
      "Art. 1 wyznacza trzy filary odpowiedzialności karnej. Po pierwsze, odpowiada tylko ten, kto popełnia czyn zabroniony pod groźbą kary przez ustawę obowiązującą w czasie jego popełnienia (§ 1) — nie wolno karać za zachowanie, które w chwili czynu nie było zagrożone karą. Po drugie, nie stanowi przestępstwa czyn zabroniony, którego społeczna szkodliwość jest znikoma (§ 2). Po trzecie, nie popełnia przestępstwa sprawca czynu zabronionego, jeżeli nie można mu przypisać winy w czasie czynu (§ 3).",
      "Dla osoby podejrzanej lub oskarżonej ma to praktyczne znaczenie: obrona może powoływać się na znikomą społeczną szkodliwość, oceniane według kryteriów z art. 115 § 2, albo na brak winy, np. z powodu niepoczytalności lub usprawiedliwionego błędu co do bezprawności. Ocena zależy zawsze od okoliczności konkretnej sprawy i należy do sądu; nie istnieje stała „kwota szkody”, poniżej której czyn nigdy nie jest przestępstwem.",
    ],
    pytania: [
      {
        q: "Czy można zostać ukaranym za czyn, który w chwili popełnienia nie był przestępstwem?",
        a: "Nie. Zgodnie z art. 1 § 1 odpowiedzialności karnej podlega ten tylko, kto popełnia czyn zabroniony pod groźbą kary przez ustawę obowiązującą w czasie jego popełnienia. To klasyczna zasada, że nie ma przestępstwa ani kary bez ustawy obowiązującej w chwili czynu.",
        kotwice: ["Odpowiedzialności karnej podlega ten tylko, kto popełnia czyn zabroniony pod groźbą kary przez ustawę obowiązującą w czasie jego popełnienia."],
      },
      {
        q: "Czym jest znikoma społeczna szkodliwość czynu?",
        a: "To okoliczność, która sprawia, że czyn zabroniony nie stanowi przestępstwa (§ 2). Sąd ocenia stopień szkodliwości według kryteriów z art. 115 § 2, takich jak rodzaj naruszonego dobra, rozmiary szkody, sposób i okoliczności popełnienia czynu, postać zamiaru i motywacja sprawcy. Sąd Najwyższy podkreśla, że społeczna szkodliwość jest właściwością stopniowalną (zob. orzeczenie wyżej).",
        kotwice: ["Nie stanowi przestępstwa czyn zabroniony, którego społeczna szkodliwość jest znikoma."],
      },
      {
        q: "Co oznacza „brak winy” sprawcy?",
        a: "Zgodnie z § 3 nie popełnia przestępstwa sprawca czynu zabronionego, jeżeli nie można mu przypisać winy w czasie czynu. Wina oznacza możliwość postawienia sprawcy zarzutu, że mógł i powinien był zachować się zgodnie z prawem; jej brak mogą uzasadniać m.in. niepoczytalność albo usprawiedliwiony błąd co do bezprawności czynu. O tym rozstrzyga sąd na podstawie dowodów.",
        kotwice: ["Nie popełnia przestępstwa sprawca czynu zabronionego, jeżeli nie można mu przypisać winy w czasie czynu."],
      },
    ],
    liczby: ["115"],
  },
  "9": {
    temat: "umyślność i nieumyślność",
    skutek: [
      "Art. 9 rozróżnia czyn umyślny i nieumyślny, a od tego często zależy, czy zachowanie jest w ogóle przestępstwem i jaka grozi kara. Czyn jest umyślny, gdy sprawca ma zamiar jego popełnienia: chce go popełnić albo, przewidując możliwość popełnienia czynu, na to się godzi (§ 1). Czyn jest nieumyślny, gdy sprawca nie ma zamiaru jego popełnienia, lecz popełnia go na skutek niezachowania ostrożności wymaganej w danych okolicznościach, mimo że możliwość popełnienia czynu przewidywał albo mógł przewidzieć (§ 2).",
      "Wiele przestępstw jest karalnych tylko wtedy, gdy sprawca działa umyślnie; inne można popełnić także nieumyślnie, zwykle przy łagodniejszej karze. Sprawca ponosi też surowszą odpowiedzialność, gdy ustawa uzależnia ją od określonego następstwa czynu zabronionego, jeżeli następstwo to przewidywał albo mógł przewidzieć (§ 3). Rozróżnienie zamiaru ewentualnego i nieumyślności „świadomej” jest jedną z najtrudniejszych kwestii w praktyce sądowej, dlatego ocena należy do sądu i zależy od całokształtu okoliczności czynu.",
    ],
    pytania: [
      {
        q: "Czym różni się zamiar bezpośredni od ewentualnego?",
        a: "Przy zamiarze bezpośrednim sprawca chce popełnić czyn zabroniony. Przy zamiarze ewentualnym przewiduje możliwość jego popełnienia i na to się godzi (§ 1). W obu przypadkach czyn jest umyślny, choć w praktyce dowodowej zamiar ewentualny jest trudniejszy do wykazania, bo wymaga ustalenia, że sprawca nie tylko widział ryzyko, lecz także je akceptował.",
        kotwice: ["sprawca ma zamiar jego popełnienia, to jest chce go popełnić albo przewidując możliwość jego popełnienia, na to się godzi"],
      },
      {
        q: "Kiedy czyn jest nieumyślny?",
        a: "Gdy sprawca nie ma zamiaru jego popełnienia, lecz popełnia go na skutek niezachowania ostrożności wymaganej w danych okolicznościach, mimo że możliwość popełnienia czynu przewidywał albo mógł przewidzieć (§ 2). Typowym przykładem jest wypadek spowodowany nieostrożnością, w którym sprawca nie chciał skutku, ale nie dochował wymaganej ostrożności.",
        kotwice: ["na skutek niezachowania ostrożności wymaganej w danych okolicznościach, mimo że możliwość popełnienia tego czynu przewidywał albo mógł przewidzieć"],
      },
      {
        q: "Co oznacza surowsza odpowiedzialność za następstwo czynu?",
        a: "Zgodnie z § 3 sprawca ponosi surowszą odpowiedzialność, którą ustawa uzależnia od określonego następstwa czynu zabronionego, jeżeli następstwo to przewidywał albo mógł przewidzieć. Chodzi o sytuacje, w których przepis przewiduje wyższą karę, gdy skutkiem czynu jest np. ciężki uszczerbek na zdrowiu lub śmierć, a sprawca mógł się tego spodziewać.",
        kotwice: ["Sprawca ponosi surowszą odpowiedzialność, którą ustawa uzależnia od określonego następstwa czynu zabronionego, jeżeli następstwo to przewidywał albo mógł przewidzieć."],
      },
    ],
  },
  "115": {
    temat: "znaczenie pojęć w kodeksie",
    skutek: [
      "Art. 115 to słownik pojęć używanych w całym Kodeksie karnym. Najważniejsze dla zwykłej osoby: § 2 wymienia kryteria oceny stopnia społecznej szkodliwości czynu; § 5 i § 6 określają mienie znacznej wartości (powyżej 200 000 złotych) i wielkiej wartości (powyżej 1 000 000 złotych); § 11 definiuje osobę najbliższą; § 13 — funkcjonariusza publicznego; § 16 — stan nietrzeźwości (ponad 0,5 promila alkoholu we krwi albo ponad 0,25 mg w wydychanym powietrzu).",
      "Wiele skutków prawnych zależy od przekroczenia progów z tego przepisu, np. kwalifikacja czynu jako przestępstwa przeciwko mieniu znacznej wartości albo odpowiedzialność za kierowanie pojazdem w stanie nietrzeźwości. Definicje obowiązują „w rozumieniu tego kodeksu”, a inne ustawy, np. Kodeks wykroczeń, mogą używać własnych — zawsze trzeba więc sprawdzić, o jaki akt prawny chodzi.",
    ],
    pytania: [
      {
        q: "Jak sąd ocenia społeczną szkodliwość czynu?",
        a: "Według § 2 sąd bierze pod uwagę rodzaj i charakter naruszonego lub zagrożonego dobra, rozmiary wyrządzonej lub grożącej szkody, sposób i okoliczności popełnienia czynu, wagę naruszonych obowiązków, postać zamiaru, motywację sprawcy, rodzaj naruszonych reguł ostrożności i stopień ich naruszenia. Sąd Najwyższy podkreśla, że ocena wymaga uwzględnienia wszystkich tych kryteriów (zob. orzeczenia wyżej).",
        kotwice: ["rodzaj i charakter naruszonego lub zagrożonego dobra, rozmiary wyrządzonej lub grożącej szkody, sposób i okoliczności popełnienia czynu"],
      },
      {
        q: "Od jakiej kwoty mienie jest „znacznej wartości”?",
        a: "Zgodnie z § 5 mieniem znacznej wartości jest mienie, którego wartość w czasie popełnienia czynu zabronionego przekracza 200 000 złotych, a mieniem wielkiej wartości (§ 6) — mienie o wartości przekraczającej 1 000 000 złotych. Liczy się wartość w czasie popełnienia czynu, a nie w czasie orzekania, więc późniejsze zmiany cen nie mają znaczenia.",
        kotwice: ["przekracza 200 000 złotych", "przekracza 1 000 000 złotych"],
      },
      {
        q: "Kiedy mamy do czynienia ze stanem nietrzeźwości?",
        a: "Według § 16 stan nietrzeźwości zachodzi, gdy zawartość alkoholu we krwi przekracza 0,5 promila albo prowadzi do stężenia przekraczającego tę wartość, lub gdy zawartość alkoholu w wydychanym powietrzu przekracza 0,25 mg w 1 dm³ albo prowadzi do stężenia przekraczającego tę wartość. Przekroczenie progu ma znaczenie m.in. dla odpowiedzialności za prowadzenie pojazdu w stanie nietrzeźwości (art. 178a Kodeksu karnego).",
        kotwice: ["zawartość alkoholu we krwi przekracza 0,5 promila albo prowadzi do stężenia przekraczającego tę wartość"],
      },
    ],
    liczby: ["178", "1", "13", "16"],
  },
  "148": {
    temat: "zabójstwo",
    skutek: [
      "Art. 148 określa odpowiedzialność za zabójstwo. Typ podstawowy zagrożony jest karą pozbawienia wolności na czas nie krótszy od lat 10 albo karą dożywotniego pozbawienia wolności (§ 1). Surowsza kara — nie krótsza od lat 15 albo dożywocie — grozi w przypadkach kwalifikowanych, m.in. ze szczególnym okrucieństwem, w związku z wzięciem zakładnika, zgwałceniem lub rozbojem, w wyniku motywacji zasługującej na szczególne potępienie albo z użyciem materiałów wybuchowych (§ 2). Łagodniejsza odpowiedzialność, od roku do lat 10, dotyczy zabójstwa pod wpływem silnego wzburzenia usprawiedliwionego okolicznościami (§ 4). Karalne są także przygotowania do zabójstwa (§ 5).",
      "Znaczenie praktyczne ma przede wszystkim ocena strony podmiotowej: zabójstwo wymaga zamiaru, bezpośredniego lub ewentualnego, a od okoliczności zależy, czy czyn zostanie zakwalifikowany jako typ podstawowy, kwalifikowany czy uprzywilejowany. Sąd Najwyższy wypowiadał się m.in. o tym, czym jest szczególne okrucieństwo oraz na czym polega zamiar ewentualny. Są to sprawy, w których obrona wymaga profesjonalnego pełnomocnika; niniejsza strona ma charakter wyłącznie informacyjny.",
    ],
    pytania: [
      {
        q: "Jaka kara grozi za zabójstwo?",
        a: "W typie podstawowym — pozbawienie wolności na czas nie krótszy od lat 10 albo dożywotnie pozbawienie wolności (§ 1). W typach kwalifikowanych z § 2 i § 3 — nie krócej niż 15 lat albo dożywocie, a przy zabójstwie pod wpływem silnego wzburzenia usprawiedliwionego okolicznościami — od roku do lat 10 (§ 4). Konkretną karę wymierza sąd w granicach zagrożenia, biorąc pod uwagę okoliczności czynu i sprawcy.",
        kotwice: ["na czas nie krótszy od lat 10 albo karze dożywotniego pozbawienia wolności", "od roku do lat 10"],
      },
      {
        q: "Co to jest zabójstwo ze szczególnym okrucieństwem?",
        a: "To jeden z typów kwalifikowanych z § 2 pkt 1. Sąd Najwyższy wyjaśnił, że znamieniem kwalifikującym jest okrucieństwo szczególne, wyrażające się w zadawaniu cierpienia oczywiście zbędnego dla zrealizowania strony przedmiotowej zbrodni, udręczeniu ofiary i pozbawieniu jej przyrodzonej godności (zob. orzeczenie wyżej).",
        kotwice: ["ze szczególnym okrucieństwem"],
      },
      {
        q: "Czy zabójstwo może być popełnione z zamiarem ewentualnym?",
        a: "Sąd Najwyższy wskazuje, że zamiar ewentualny polega na przewidywaniu możliwości popełnienia czynu zabronionego i godzeniu się na jego popełnienie, także przy zabójstwie z art. 148 § 1 (zob. orzeczenie wyżej). Zamiar ocenia sąd na podstawie całokształtu okoliczności: sposobu działania, użytego narzędzia, miejsca i siły ciosów oraz zachowania sprawcy przed czynem i po nim.",
      },
    ],
  },
  "156": {
    temat: "ciężki uszczerbek",
    skutek: [
      "Art. 156 penalizuje spowodowanie ciężkiego uszczerbku na zdrowiu w postaci m.in. pozbawienia wzroku, słuchu, mowy lub zdolności płodzenia, innego ciężkiego kalectwa, ciężkiej choroby nieuleczalnej lub długotrwałej, choroby realnie zagrażającej życiu, trwałej choroby psychicznej, całkowitej albo znacznej trwałej niezdolności do pracy w zawodzie lub trwałego, istotnego zeszpecenia albo zniekształcenia ciała. Kara: od lat 3 do 20 (§ 1); przy działaniu nieumyślnym — do lat 3 (§ 2); gdy następstwem jest śmierć człowieka — nie krócej niż 5 lat albo dożywocie (§ 3).",
      "Dla zwykłej osoby ważne jest odróżnienie ciężkiego uszczerbku od lżejszych obrażeń z art. 157: ciężki uszczerbek wymaga wystąpienia jednego ze skutków wymienionych w § 1, a ocenę skutków opiera się zwykle na opinii biegłego lekarza. Istotna jest też strona podmiotowa — z samego faktu zadania ciosu nie wynika automatycznie zamiar spowodowania ciężkiego uszczerbku, o czym wypowiadały się sądy.",
    ],
    pytania: [
      {
        q: "Co to jest ciężki uszczerbek na zdrowiu?",
        a: "Zgodnie z § 1 jest to m.in. pozbawienie człowieka wzroku, słuchu, mowy lub zdolności płodzenia, inne ciężkie kalectwo, ciężka choroba nieuleczalna lub długotrwała, choroba realnie zagrażająca życiu, trwała choroba psychiczna, całkowita albo znaczna trwała niezdolność do pracy w zawodzie oraz trwałe, istotne zeszpecenie lub zniekształcenie ciała. Lista jest zamknięta — skutek spoza niej należy kwalifikować z art. 157.",
        kotwice: ["pozbawienia człowieka wzroku, słuchu, mowy, zdolności płodzenia", "choroby realnie zagrażającej życiu"],
      },
      {
        q: "Jaka kara grozi za spowodowanie ciężkiego uszczerbku na zdrowiu?",
        a: "Od lat 3 do 20 (§ 1). Jeżeli sprawca działa nieumyślnie — do lat 3 (§ 2). Gdy następstwem czynu jest śmierć człowieka, kara wynosi nie mniej niż 5 lat albo dożywotnie pozbawienie wolności (§ 3). Wymierzając karę, sąd bierze pod uwagę okoliczności czynu, sposób działania i postać zamiaru.",
        kotwice: ["podlega karze pozbawienia wolności od lat 3 do 20", "na czas nie krótszy od lat 5 albo karze dożywotniego pozbawienia wolności"],
      },
      {
        q: "Czy każde uderzenie w twarz to ciężki uszczerbek?",
        a: "Nie. Kwalifikacja z art. 156 wymaga, by nastąpił jeden z ciężkich skutków wymienionych w § 1 i by sprawca obejmował zamiarem takie następstwo. Sąd Apelacyjny podkreślił, że z samego faktu uderzenia szklanką w twarz nie można domniemywać zamiaru spowodowania uszkodzeń ciała, o jakich mowa w art. 156 § 1 (zob. orzeczenie wyżej). Lżejsze obrażenia kwalifikuje się z art. 157.",
      },
    ],
    liczby: ["157"],
  },
  "157": {
    temat: "uszczerbek na zdrowiu",
    skutek: [
      "Art. 157 obejmuje spowodowanie naruszenia czynności narządu ciała lub rozstroju zdrowia innego niż ciężki uszczerbek z art. 156 § 1. Typ podstawowy zagrożony jest karą pozbawienia wolności od 3 miesięcy do lat 5 (§ 1); gdy naruszenie czynności narządu ciała lub rozstrój zdrowia trwa nie dłużej niż 7 dni — grzywną, ograniczeniem wolności albo pozbawieniem wolności do lat 2 (§ 2). Przy działaniu nieumyślnym kara jest łagodniejsza (§ 3).",
      "Praktycznie najważniejsza jest zasada ścigania: jeżeli naruszenie czynności narządu ciała lub rozstrój zdrowia nie trwał dłużej niż 7 dni, ściganie odbywa się z oskarżenia prywatnego (§ 4) — pokrzywdzony sam występuje do sądu jako oskarżyciel prywatny — chyba że pokrzywdzonym jest osoba najbliższa zamieszkująca wspólnie ze sprawcą. Jeżeli pokrzywdzonym jest osoba najbliższa, ściganie przestępstwa nieumyślnego z § 3 następuje na jej wniosek (§ 5). Czas trwania skutków ocenia się zwykle na podstawie opinii biegłego, dlatego dokumentacja medyczna z pierwszych dni po zdarzeniu ma kluczowe znaczenie.",
    ],
    pytania: [
      {
        q: "Czym różni się art. 157 od art. 156?",
        a: "Art. 156 dotyczy ciężkiego uszczerbku na zdrowiu, czyli skutków wymienionych w jego § 1 (np. utrata wzroku, choroba realnie zagrażająca życiu), a art. 157 — każdego innego naruszenia czynności narządu ciała lub rozstroju zdrowia. Granicę wyznacza więc ciężkość i trwałość skutków, a w sporach rozstrzyga ją zwykle opinia biegłego.",
        kotwice: ["inny niż określony w art. 156 § 1"],
      },
      {
        q: "Kiedy ściganie następuje z oskarżenia prywatnego?",
        a: "Gdy naruszenie czynności narządu ciała lub rozstrój zdrowia nie trwał dłużej niż 7 dni (§ 2 lub § 3), z wyjątkiem sytuacji, w której pokrzywdzonym jest osoba najbliższa zamieszkująca wspólnie ze sprawcą (§ 4). W trybie prywatnoskargowym pokrzywdzony sam wnosi akt oskarżenia do sądu, dlatego od razu trzeba zabezpieczyć dowody i opinię lekarską.",
        kotwice: ["odbywa się z oskarżenia prywatnego, chyba że pokrzywdzonym jest osoba najbliższa zamieszkująca wspólnie ze sprawcą"],
      },
      {
        q: "Co zrobić po pobiciu?",
        a: "Jak najszybciej zgłosić zdarzenie policji, uzyskać dokumentację medyczną (obdukcję lub zaświadczenie lekarskie z opisem obrażeń) i zabezpieczyć dowody: zdjęcia obrażeń, nagrania z monitoringu, dane świadków. To właśnie one pozwalają ustalić, czy naruszenie trwało dłużej niż 7 dni, a od tego zależy tryb ścigania i zagrożenie karą.",
      },
    ],
  },
  "190": {
    temat: "groźba karalna",
    skutek: [
      "Art. 190 penalizuje groźbę karalną: kto grozi innej osobie popełnieniem przestępstwa na jej szkodę lub na szkodę osoby dla niej najbliższej, a groźba wzbudza w osobie, do której została skierowana lub której dotyczy, uzasadnioną obawę, że będzie spełniona, podlega karze pozbawienia wolności do lat 3 (§ 1). Ściganie następuje na wniosek pokrzywdzonego (§ 2).",
      "Dla zwykłej osoby ważne jest to, że nie każda gwałtowna wypowiedź w kłótni jest przestępstwem. Liczy się, czy groźba dotyczy popełnienia przestępstwa i czy wzbudza uzasadnioną obawę, ocenianą według okoliczności sprawy, a nie wyłącznie według subiektywnego odczucia. Osoba, która chce ścigania, musi złożyć wniosek, bo bez niego postępowanie co do zasady nie jest wszczynane. Warto zabezpieczyć dowody: wiadomości, nagrania, dane świadków.",
    ],
    pytania: [
      {
        q: "Kiedy groźba jest przestępstwem?",
        a: "Gdy sprawca grozi innej osobie popełnieniem przestępstwa na jej szkodę lub na szkodę osoby dla niej najbliższej, a groźba wzbudza w osobie, do której została skierowana lub której dotyczy, uzasadnioną obawę, że będzie spełniona. Sama niegrzeczna lub wulgarna wypowiedź, która nie wskazuje popełnienia przestępstwa, nie spełnia znamion art. 190.",
        kotwice: ["jeżeli groźba wzbudza w osobie, do której została skierowana lub której dotyczy, uzasadnioną obawę, że będzie spełniona"],
      },
      {
        q: "Co znaczy „uzasadniona obawa”?",
        a: "To obawa, że groźba zostanie spełniona, mająca obiektywne podstawy w okolicznościach sprawy. Sąd bada nie tylko to, czy pokrzywdzony się bał, ale też czy w danej sytuacji jego obawa była uzasadniona, np. wobec dotychczasowego zachowania sprawcy, jego możliwości i sposobu wypowiedzenia groźby. Sam subiektywny strach, niepoparty okolicznościami, może nie wystarczyć do skazania.",
      },
      {
        q: "Jak ścigana jest groźba karalna?",
        a: "Zgodnie z § 2 ściganie następuje na wniosek pokrzywdzonego. Oznacza to, że postępowanie karne toczy się, jeśli pokrzywdzony złoży zawiadomienie zawierające żądanie ścigania sprawcy. Zawiadomienie można złożyć na policji lub w prokuraturze; warto dołączyć dowody, takie jak wiadomości tekstowe czy nagrania.",
        kotwice: ["Ściganie następuje na wniosek pokrzywdzonego."],
      },
    ],
  },
  "207": {
    temat: "znęcanie się",
    skutek: [
      "Art. 207 penalizuje znęcanie się fizycznie lub psychicznie nad osobą najbliższą albo nad inną osobą pozostającą w stałym lub przemijającym stosunku zależności od sprawcy: kara od 3 miesięcy do lat 5 (§ 1). Surowiej odpowiada ten, kto znęca się nad osobą nieporadną ze względu na wiek, stan psychiczny lub fizyczny — od 6 miesięcy do lat 8 (§ 1a). Znęcanie połączone ze szczególnym okrucieństwem zagrożone jest karą od roku do lat 10 (§ 2), a gdy następstwem jest targnięcie się pokrzywdzonego na własne życie — od lat 2 do 15 (§ 3).",
      "Znęcanie się to nie pojedyncza awantura, lecz zachowanie o określonej intensywności i trwałości, polegające na zadawaniu cierpień fizycznych lub psychicznych. To przestępstwo ścigane z urzędu, więc zawiadomienie może złożyć każdy świadek, nie tylko pokrzywdzony. Osoby doświadczające przemocy domowej mogą skorzystać z procedury „Niebieskiej Karty” i środków ochrony, takich jak zakaz zbliżania się do pokrzywdzonego czy nakaz opuszczenia wspólnego mieszkania przez sprawcę.",
    ],
    pytania: [
      {
        q: "Kto jest „osobą najbliższą”?",
        a: "Definicję zawiera art. 115 § 11: małżonek, wstępny, zstępny, rodzeństwo, powinowaty w tej samej linii lub stopniu, osoba pozostająca w stosunku przysposobienia oraz jej małżonek, a także osoba pozostająca we wspólnym pożyciu. Art. 207 chroni jednak także inne osoby pozostające w stałym lub przemijającym stosunku zależności od sprawcy.",
        kotwice: ["nad osobą najbliższą lub nad inną osobą pozostającą w stałym lub przemijającym stosunku zależności od sprawcy"],
      },
      {
        q: "Jakie kary grożą za znęcanie się?",
        a: "Od 3 miesięcy do lat 5 (§ 1); od 6 miesięcy do lat 8, gdy ofiarą jest osoba nieporadna ze względu na wiek, stan psychiczny lub fizyczny (§ 1a); od roku do lat 10 przy szczególnym okrucieństwie (§ 2); od lat 2 do 15, gdy następstwem jest targnięcie się pokrzywdzonego na własne życie (§ 3).",
        kotwice: ["podlega karze pozbawienia wolności od 3 miesięcy do lat 5", "podlega karze pozbawienia wolności od 6 miesięcy do lat 8"],
      },
      {
        q: "Czy znęcanie się dotyczy tylko przemocy fizycznej?",
        a: "Nie. Przepis wprost wymienia znęcanie się „fizycznie lub psychicznie”. Znęcaniem może być więc także systematyczne poniżanie, izolowanie czy zastraszanie. Sąd Najwyższy zwracał też uwagę, że występek z § 1 popełniony z użyciem przemocy na szkodę małoletniego spełnia kryteria z art. 41a § 1 Kodeksu karnego (zob. orzeczenie wyżej).",
        kotwice: ["Kto znęca się fizycznie lub psychicznie"],
      },
    ],
    liczby: ["115", "11", "41"],
  },
  "278": {
    temat: "kradzież",
    skutek: [
      "Art. 278 definiuje kradzież: kto zabiera w celu przywłaszczenia cudzą rzecz ruchomą, podlega karze pozbawienia wolności od 3 miesięcy do lat 5 (§ 1). Tej samej karze podlega zabór cudzej karty uprawniającej do podjęcia pieniędzy z automatu bankowego (§ 1a) oraz uzyskanie bez zgody cudzego programu komputerowego w celu osiągnięcia korzyści majątkowej (§ 2). W wypadku mniejszej wagi kara jest łagodniejsza: grzywna, ograniczenie wolności albo pozbawienie wolności do roku (§ 3). Kradzież szczególnie zuchwała zagrożona jest karą od 6 miesięcy do lat 8 (§ 3a). Na wniosek pokrzywdzonego ścigana jest kradzież na szkodę osoby najbliższej (§ 4).",
      "Granica między przestępstwem a wykroczeniem zależy od wartości skradzionej rzeczy: kradzież rzeczy o niewielkiej wartości jest co do zasady wykroczeniem (art. 119 Kodeksu wykroczeń), a nie przestępstwem z art. 278. Wartość i okoliczności czynu ustala się na podstawie dowodów — rachunków, wycen i nagrań z monitoringu. Przedmiotem kradzieży może być też rzecz znajdująca się w nielegalnym władztwie, bo przepis chroni władztwo faktyczne nad rzeczą.",
    ],
    pytania: [
      {
        q: "Kiedy kradzież jest przestępstwem, a kiedy wykroczeniem?",
        a: "Art. 278 dotyczy przestępstwa kradzieży, zagrożonego karą pozbawienia wolności od 3 miesięcy do lat 5. Kradzież rzeczy o niewielkiej wartości kwalifikuje się jako wykroczenie z art. 119 Kodeksu wykroczeń. O kwalifikacji decyduje wartość rzeczy ustalona w czasie czynu oraz okoliczności zdarzenia; w razie wątpliwości warto skonsultować się z prawnikiem.",
        kotwice: ["Kto zabiera w celu przywłaszczenia cudzą rzecz ruchomą"],
      },
      {
        q: "Co to jest kradzież szczególnie zuchwała?",
        a: "To kradzież, której definicję zawiera art. 115 § 9a: sprawca wykazuje postawę lekceważącą lub wyzywającą wobec posiadacza rzeczy lub innych osób albo używa przemocy innego rodzaju niż przemoc wobec osoby w celu zawładnięcia rzeczą, a także kradzież rzeczy znajdującej się bezpośrednio na osobie lub w noszonym przez nią ubraniu. Zagrożona jest karą od 6 miesięcy do lat 8 (art. 278 § 3a).",
        kotwice: ["Kto dopuszcza się kradzieży szczególnie zuchwałej"],
      },
      {
        q: "Czy kradzież w rodzinie jest ścigana z urzędu?",
        a: "Nie. Zgodnie z § 4, jeżeli kradzież popełniono na szkodę osoby najbliższej, ściganie następuje na wniosek pokrzywdzonego. Bez wniosku postępowanie nie jest wszczynane, chyba że przepisy szczególne stanowią inaczej.",
        kotwice: ["Jeżeli kradzież popełniono na szkodę osoby najbliższej, ściganie następuje na wniosek pokrzywdzonego."],
      },
    ],
    liczby: ["119", "115", "9"],
  },
  "286": {
    temat: "oszustwo",
    skutek: [
      "Art. 286 penalizuje oszustwo: kto w celu osiągnięcia korzyści majątkowej doprowadza inną osobę do niekorzystnego rozporządzenia własnym lub cudzym mieniem za pomocą wprowadzenia jej w błąd albo wyzyskania błędu lub niezdolności do należytego pojmowania przedsiębranego działania, podlega karze pozbawienia wolności od 6 miesięcy do lat 8 (§ 1). Tej samej karze podlega, kto żąda korzyści majątkowej w zamian za zwrot bezprawnie zabranej rzeczy (§ 2). W wypadku mniejszej wagi grozi grzywna, ograniczenie wolności albo pozbawienie wolności do lat 2 (§ 3). Oszustwo na szkodę osoby najbliższej ścigane jest na wniosek (§ 4).",
      "Samo niespłacenie długu lub niewykonanie umowy nie jest jeszcze oszustwem: sądy badają, czy sprawca od początku nie zamierzał się wywiązać i czy świadomie wprowadził kontrahenta w błąd, aby uzyskać korzyść. Ofiary oszustw powinny jak najszybciej zabezpieczyć dowody: umowy, wiadomości, przelewy, ogłoszenia i dane rachunków bankowych, oraz zgłosić sprawę policji lub prokuraturze.",
    ],
    pytania: [
      {
        q: "Czy niespłacenie pożyczki lub niewykonanie umowy jest oszustwem?",
        a: "Nie zawsze. Oszustwo wymaga wprowadzenia w błąd albo wyzyskania błędu w celu osiągnięcia korzyści majątkowej i doprowadzenia do niekorzystnego rozporządzenia mieniem. W orzecznictwie podkreśla się, że sama niewypłacalność lub niewykonanie zobowiązania nie przesądzają o oszustwie, dlatego sądy oceniają zamiar sprawcy w chwili zawierania umowy (zob. orzeczenia wyżej).",
        kotwice: ["za pomocą wprowadzenia jej w błąd albo wyzyskania błędu lub niezdolności do należytego pojmowania przedsiębranego działania"],
      },
      {
        q: "Czy do oszustwa potrzebna jest szkoda?",
        a: "Sądy apelacyjne wskazują, że powstanie szkody nie jest warunkiem koniecznym dla bytu przestępstwa oszustwa; konieczne jest natomiast doprowadzenie innej osoby do niekorzystnego rozporządzenia mieniem, wskutek którego pogarsza się jej sytuacja majątkowa. Niekorzystność rozporządzenia nie może być utożsamiana z wyrządzeniem szkody (zob. orzeczenia wyżej).",
        kotwice: ["doprowadza inną osobę do niekorzystnego rozporządzenia własnym lub cudzym mieniem"],
      },
      {
        q: "Czy umowa musi być spisana, aby mówić o oszustwie?",
        a: "Nie. Sąd Apelacyjny wskazał, że dla bytu przestępstwa z art. 286 § 1 nie jest konieczne, aby ustalenia między stronami miały formę pisemną czy notarialną (zob. orzeczenia wyżej). Ważne jest natomiast udowodnienie, że ustalenia zostały poczynione i że sprawca wprowadził pokrzywdzonego w błąd, dlatego przydają się wiadomości, nagrania i zeznania świadków.",
      },
    ],
  },
};
