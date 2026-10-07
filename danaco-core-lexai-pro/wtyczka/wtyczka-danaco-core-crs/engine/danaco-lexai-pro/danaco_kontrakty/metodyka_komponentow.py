#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoMetodykaKomponentow — synteza „co robi" per komponent danaco-* (HAND-AUTHORED)
=====================================================================================

Jedno źródło prawdy prozy metodycznej (1–5 zdań na komponent), NIE generowane —
pisane i utrzymywane ręcznie, cytowane przez DWA generatory:
  - `skrypty/generuj_etapy.py`   — moduły zbiorcze Case–Delta (`engine/skills/`),
  - `skrypty/generuj_agentow.py` — agenci etapowi (`agents/danaco-agent-<etap>.md`).

Cel: generowana treść ma nieść METODYKĘ PRAWNĄ (co komponent bada, jaki test
prawny stosuje, jakiej bramki/kotwicy dotyczy), nie tylko nazwę i odsyłacz do
SKILL.md. Ten plik jest jedynym miejscem, w którym tę prozę się pisze — obie
strony generacji (moduły zbiorcze i agenci etapowi) czerpią z tego samego
tekstu, więc nie ma dwóch niezależnych, rozjeżdżających się opisów tego
samego komponentu.

Klucz: slug skilla komponentu (`danaco-*`, jak w `RA.agent(komp)['skill']` i w
`K.MODULY_ZBIORCZE[etap]['komponenty']`). Wartość: proza (1–5 zdań, bez
nagłówków), styl zwięzły i konkretny — test prawny, nie ogólnik.

Komponenty poza MODULY_ZBIORCZE (`danaco-entry`) zachowane informacyjnie —
generator NIE wstawia ich do żadnego modułu/agenta, bo nie występują w żadnej
liście `komponenty` w kontraktach (rola przejęta przez orchestrator).
"""

METODYKA_KOMPONENTU: dict[str, str] = {
    # — Case — (MODULY_ZBIORCZE["case"]: wszczecie, forum, terminy, koszty, korelacje)
    "danaco-wszczecie": (
        "Wszczęcie i ramowanie sprawy — pierwsza decyzja strategiczna, nie formalność. "
        "Ustala reżim procesowy i rolę (aktywna/pasywna; reżimu nie zakłada domyślnie — "
        "wymusza potwierdzenie), cel i tryb, WPS, właściwość/forum oraz terminy i "
        "przedawnienie liczone względem daty bieżącej. Zakłada rejestr (`sprawa_init`) "
        "i metrykę — jedno źródło prawdy sprawy. Artefakt: Case Header (bramki 0, 1)."),
    "danaco-forum": (
        "Ustala drogę sądową: reżim procesowy, właściwość rzeczową i miejscową, tryb "
        "postępowania oraz klasyfikację pisma wszczynającego. Zabezpiecza fundament "
        "proceduralny całego pipeline'u — `zdarzenie.data` (R1) pod bramką 0 "
        "(KRYTYCZNA): brak tej daty to automatyczny FAIL bramki, nie ostrzeżenie."),
    "danaco-terminy": (
        "Analiza temporalna i intertemporalna: OBLICZA termin (konkretna data + liczba "
        "dni), nie deklaruje. Trzy rodzaje terminów (ustawowe, sądowe, zawite/prekluzyjne), "
        "reguły końca terminu, przedawnienie i prawo właściwe w czasie. Zarzut przedawnienia "
        "stawia wyłącznie po ustaleniu, że termin RZECZYWIŚCIE upłynął (bramka 1)."),
    "danaco-koszty": (
        "Kalkulacja kosztów postępowania jako element strategii: WPS, opłaty sądowe "
        "(stała/stosunkowa/tymczasowa), wynagrodzenie pełnomocnika obu stron i wydatki, "
        "ryzyko kosztowe (art. 98 KPC — odpowiedzialność za wynik) oraz przesłanki "
        "zwolnienia od kosztów. Reżim: UKSC (cywilny), wpis w PPSA (sądowoadministracyjny)."),
    "danaco-korelacje": (
        "Ostatni krok etapu Case: osąd o powiązaniach sprawy z portfelem (wzmacniają czy "
        "osłabiają linię wiodącą), obligatoryjne badanie blokad formalnych (res iudicata, "
        "litispendencja, art. 386 § 6 KPC) i sygnalizacja wzorca cross-portfolio (bramka 7, "
        "częściowo `POMINIĘTA` bez indeksu portfela)."),
    # — Akta — (MODULY_ZBIORCZE["akta"]: tools, compas, diagnostic, proof, streszczenia)
    "danaco-tools": (
        "Zasób wykonawczy, nie analityczny: doprowadza surowy materiał akt (PDF, skany, "
        "obrazy) do postaci nadającej się do analizy — ekstrakcja tekstu i tabel, OCR, "
        "hash, porównanie wersji, oraz skład DOCX→PDF przy finalizacji pisma. Dostarcza "
        "materiał, nie ustala faktów; bez bramek własnych."),
    "danaco-compas": (
        "Silnik pokrycia: mierzy kompletność i spójność zbioru akt wg progów P2 (min. 30 "
        "wczytanych dokumentów, 15 z pinpointem, 5 kluczowych, 3 sprzeczności) i zwraca "
        "listę niespójności — sam nie orzeka PASS/FAIL, dostarcza pomiar dla bramki 2 "
        "(pokrycie dowodowe) i bramki 7 (integralność indeksu)."),
    "danaco-diagnostic": (
        "Diagnostyka akt i rekonstrukcja stanu faktycznego: normalizacja dokumentów "
        "(struktura PDF, OCR, tabele) → ekstrakcja faktów z PRZYPISANIEM dowodowym "
        "(pinpoint „D-12”, „k. 45”; fakt bez dowodu = blokada, bramka 2), identyfikacja "
        "podmiotów, oś czasu jako dowód, korelacje krossdok i mapa dowodowa. Równolegle "
        "dekomponuje narrację przeciwnika w sześciu wymiarach."),
    "danaco-proof": (
        "Analiza dowodowa: rozkład ciężaru dowodu (art. 6 KC, art. 232 KPC) — powód "
        "dowodzi faktów prawotwórczych, pozwany tamujących i niweczących. Rozpoznaje "
        "fakty bezsporne/notoryjne i domniemania (odwracają ciężar), mapuje tezy do "
        "dowodów, wykrywa luki dowodowe i formułuje wnioski dowodowe domykające luki."),
    "danaco-streszczenia": (
        "Sporządza zwięzłe, indeksowalne streszczenie każdego dokumentu akt — paliwo dla "
        "twardego warunku powrotu do akt (filtr relacyjny R6) używanego później w module "
        "delta. Bez bramek własnych; obecnie w trybie zastępczym do czasu docelowego "
        "narzędzia streszczeń (TBD-01)."),
    # — Ratio — (MODULY_ZBIORCZE["ratio"]: sentinel, lex, orzecznictwo, zgodnosc, subsumpcja, flow)
    "danaco-sentinel": (
        "Sonda go/no-go PRZED pracą prawną, nie bramka sama w sobie: weryfikuje "
        "dostępność i spójność bazy Danaco LEX (LEX_TRACE) na dzień zdarzenia. Werdykt "
        "GO/NO-GO eskaluje do checkpointu prowadzącego przy NO-GO; zasila bramkę 1, nie "
        "posiada własnej bramki 0–9 (mechanizm odrębny od DanacoGate)."),
    "danaco-lex": (
        "Rdzeń antyhalucynacyjny: KAŻDA podstawa prawna pochodzi z bazy Danaco LEX, "
        "nigdy z pamięci. Pakiet prawny (`lex_pakiet`) daje brzmienie + orzecznictwo + "
        "komentarz + linie; każde wywołanie zostawia ślad prowenancji (LEX_TRACE). "
        "Cytat bez poprzedzającego wywołania jest wykrywany i blokowany (bramka 3); "
        "luka w bazie jest odnotowywana wprost, nie uzupełniana z pamięci (bramka 8)."),
    "danaco-orzecznictwo": (
        "Linie orzecznicze i rozbieżności judykatury: hierarchia wagi (uchwały SN z mocą "
        "zasad prawnych > orzeczenia SN > apelacyjne > pozostałe), ocena aktualności i "
        "kontrola wierności cytatu (`lex_wiernosc_cytatu`), by powołać orzeczenia "
        "bezpieczne i wiernie cytowane. Ustala, co sądy RZECZYWIŚCIE orzekają."),
    "danaco-zgodnosc": (
        "Kontrola konstytucyjno-konwencyjna: wskazanie wzorca (np. art. 2, 32, 45, 64 "
        "Konstytucji; art. 6 EKPC, art. 1 Prot. nr 1), test proporcjonalności i ścieżka "
        "procesowa (pytanie prawne, skarga konstytucyjna, skarga do ETPC). Argument o "
        "niezgodności postawiony niestarannie kompromituje całe pismo — stąd metoda."),
    "danaco-subsumpcja": (
        "Subsumpcja klasyczna — rdzeń rozumowania: kotwica PIĘCIOELEMENTOWA (norma → "
        "próg/przesłanka → fakt → dowód → skutek) jako test kompletności; brak choćby "
        "jednego elementu czyni subsumpcję niekompletną. Dobiera normy bazowe (≥5) i "
        "dodatkowe/wyjątki (≥3), wytycza warianty A/B/C i kandydatów na wiodącą linię."),
    "danaco-flow": (
        "Argumentacja nieoczywista — warstwa twórcza wzmacniająca subsumpcję klasyczną: "
        "ukryty lex specialis, klauzule generalne, synteza międzygałęziowa, wykładnia "
        "konstytucyjna i konwencyjna, zasady prawa. Argument musi być prawniczo poprawny "
        "i zakotwiczony w źródle — efektowny lecz pusty jest blokowany."),
    # — Strategia — (MODULY_ZBIORCZE["strategia"]: contra, armata, trigger, prognoza, ugoda)
    "danaco-contra": (
        "Kontrargumentacja w trybie czerwonego zespołu: macierz ≥6 kontrargumentów "
        "przeciwnika w sześciu wymiarach ataku, z ripostą i oceną ryzyka dla każdego, "
        "naniesiona na graf sprawy. Cel obronny — uprzedzić atak ripostą w piśmie i "
        "wzmocnić najsłabsze punkty, zanim staną się celem (bramka 7)."),
    "danaco-armata": (
        "Pogłębione, ofensywne podważenie stanowiska przeciwnika (dwa równoległe przebiegi: "
        "konstrukcja własnej linii + dekompozycja narracji przeciwnika w grafie), zakończone "
        "argumentacją OBALAJĄCĄ jego najsilniejszą linię, odporną na powracające zarzuty. "
        "Uruchamiana selektywnie przez Orchestrator (`orchestrator_armata`) tam, gdzie nie "
        "wystarczy odeprzeć — trzeba obalić."),
    "danaco-trigger": (
        "Synteza strategiczna: konwergencja ustaleń diagnostyki, prawa, subsumpcji i "
        "kontrargumentacji w JEDNĄ decyzję — wybór wiodącej linii (najsilniejszy łańcuch "
        "grafu od faktu do skutku), plan pism w cyklu sprawy, ocena szans. Pozostałe "
        "warianty stają się rezerwą argumentacyjną (bramki 7, 9)."),
    "danaco-prognoza": (
        "Prognoza procesowa, ryzyko i BATNA — rachunek, nie wróżba: szanse z siły "
        "wiodącej linii i ryzyk z kontrargumentacji, trzy scenariusze (optymistyczny / "
        "bazowy / pesymistyczny) i próg ugodowy. Nie obiecuje wyniku; szacuje z materiału "
        "sprawy, opatrzonego prowenancją (bramka 9)."),
    "danaco-ugoda": (
        "Analiza ugodowa jako porównanie wartości oczekiwanych: z prognozy ilościowej "
        "(`prognoza_ilosciowa`: EV sporu, P(wygranej), rozkład) i WPS wyznacza widełki "
        "(próg odejścia, równowaga, kotwica) i ocenia ofertę PRZYJMIJ/NEGOCJUJ/ODRZUĆ. "
        "Bez wartości oczekiwanej jawnie odmawia rekomendacji."),
    # — Sad — (MODULY_ZBIORCZE["sad"]: sedzia; etap osobny, nie część strategii)
    "danaco-sedzia": (
        "Próbny sąd wiodącej linii (instrument Orchestratora — bramka 9, PO Triggerze, "
        "PRZED Studiem): niezależny agent ma JĄ OBALIĆ jednym najlepszym ciosem i "
        "orzecznictwem obalającym. Werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY — nie liczba. "
        "W docelowej architekturze należy do Orchestratora, nie do agenta etapu."),
    # — Redakcja — (MODULY_ZBIORCZE["redakcja"]: studio, styl, zarzuty, zabezpieczenie, doreczenia)
    "danaco-studio": (
        "Wytwórstwo dokumentów: pakiet brandowany (mapa sprawy, karta kontrolna, analiza "
        "prawna 14-sekcyjna, memorandum) oraz pismo procesowe we wzorcu A–J + Bibliografia "
        "(dwa szablony operatora: obszerne/krótkie wg klasy profilu) z utrwalonych "
        "szablonów. Brief pisma (11 elementów) to punkt kontrolny prowadzącego "
        "(`orchestrator_checkpoint`) — akceptacja przed redakcją (bramki 4, 6, 8)."),
    "danaco-styl": (
        "Język ekspercki pisma: ton stanowczy (eliminacja hedgingu „wydaje się”, „być "
        "może”), most argumentacyjny teza→norma→autorytet→skutek, pełny pinpoint cytatu, "
        "brak pustych konkluzji. Pismo to stanowisko, nie sprawozdanie; progi jakości "
        "rosną z rygorem (bramka 6)."),
    "danaco-zarzuty": (
        "Zarzuty zaskarżeniowe (apelacja, zażalenie, skarga kasacyjna) jako konstrukcja "
        "procesowa, nie wyraz żalu: każdy zarzut = zaskarżone rozstrzygnięcie + naruszony "
        "przepis w PRAWIDŁOWYM formacie + wpływ uchybienia na wynik. Hierarchia i granice "
        "zaskarżenia; źle skonstruowany zarzut jest procesowo bezsilny (bramka 5)."),
    "danaco-zabezpieczenie": (
        "Zabezpieczenie roszczenia: dwie konieczne przesłanki — uprawdopodobnienie "
        "roszczenia ORAZ interes prawny (art. 730[1] § 1 KPC), dobór sposobu, opłata i "
        "termin, redakcja wniosku z poszanowaniem zakazu zaspokojenia roszczenia. "
        "Instrument o dużej sile, udzielany szybko — stąd przesłanek nie traktuje się "
        "formalnie (bramki 1, 2)."),
    "danaco-doreczenia": (
        "Doręczenia i e-składanie — warstwa wyjściowa do świata w granicach kontroli "
        "człowieka: przygotowanie pisma do kanału (e-Doręczenia, Portal Informacyjny, EPU) "
        "z checklistą oraz rejestr doręczeń wiązany z terminami (od doręczenia biegną "
        "terminy). GRANICA: kwalifikowany podpis i samo złożenie pozostają czynnością "
        "człowieka (bramka 1)."),
    # — Delta — (MODULY_ZBIORCZE["delta"]: update, event, egzekucja, reach)
    "danaco-update": (
        "Aktualizacja sprawy w toku i reakcja na stagnację z dziennika, nie z domysłu: "
        "delta + analiza temporalna `.danaco-log` wykrywa brak czynności w istotnym oknie. "
        "Rekomenduje czynność równoległą (ponaglenie, wniosek dowodowy, zabezpieczenie, "
        "zażalenie) z OBLICZONYM terminem i podstawą prawną — gotową do wykonania."),
    "danaco-event": (
        "Wątek wpadkowy (zażaleniowy, skargowy, wnioskowy, egzekucyjny) prowadzony jako "
        "podsprawa: dziedziczy kontekst sprawy głównej (odczyt grafu tylko-do-odczytu), "
        "ale ma własny izolowany strumień i rejestr — zapis wątku nie zanieczyszcza "
        "projekcji sprawy głównej. Kieruje do właściwej kompetencji wg charakteru wątku."),
    "danaco-egzekucja": (
        "Czynności egzekucyjne: ustalenie/uzyskanie tytułu wykonawczego (tytuł egzekucyjny "
        "+ klauzula wykonalności, art. 776 KPC — bez niego egzekucja niedopuszczalna), "
        "dobór sposobu egzekucji do realnego majątku dłużnika, wniosek do komornika, "
        "skarga na czynności komornika (art. 767 KPC) i kalkulacja opłat (bramki 0, 1)."),
    "danaco-reach": (
        "Etap wykonawczy po korzystnym rozstrzygnięciu — cel ostateczny to zaspokojenie, "
        "nie wyrok: klauzula wykonalności (art. 776 KPC), wszczęcie egzekucji, reakcja na "
        "czynności komornika (skarga, art. 767 KPC) i rozliczenie kosztów egzekucji "
        "(bramki 0, 1)."),
    # — Poza MODULY_ZBIORCZE — nieaktywny komponent (rola przejęta przez orchestrator),
    # wpis zachowany informacyjnie; generator NIE wstawia go do żadnego modułu, bo
    # "danaco-entry" nie występuje w żadnej liście `komponenty` w kontraktach.
    "danaco-entry": (
        "Rozpoznanie sytuacji wejściowej PRZED jakąkolwiek analizą: nowa sprawa bez "
        "akt / akta na wejściu / sprawa w toku. Bramka pre-0 (`intake_pre0`): konflikt "
        "interesów względem portfela + zgodność przyjęcia (RODO, identyfikacja klienta) "
        "— wykryty konflikt to blokada krytyczna. Dla sprawy w toku liczy deltę "
        "(`sprawa_diff`), nie analizuje od zera; kończy decyzją routingu, nie domysłem."),
}
