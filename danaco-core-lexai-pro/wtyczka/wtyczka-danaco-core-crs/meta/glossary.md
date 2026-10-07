---
name: glossary
description: >-
  Słownik terminologiczny Danaco Core CRS — jedno źródło prawdy dla pojęć
  systemu. Definicje operacyjne w trzech warstwach: A. architektoniczne
  (orchestrator, agenci etapowi, vault/index/log, bramki DanacoGate, PETL,
  reguła 3-strike), B. metodyka prawnicza (subsumpcja, kotwica
  5-elementowa, most argumentacyjny, prowenancja, model siły linii,
  armata) oraz C. proceduralne i prawne (res iudicata, litispendencja,
  właściwość sądu, przedawnienie). Hasła ze znakiem „⚠” oznaczają pułapki
  semantyczne.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Słownik Terminów — Danaco Core CRS

> Pełny słownik pojęć architektonicznych i prawniczych systemu. Każde hasło to
> **definicja operacyjna** — nie skrót, lecz wyjaśnienie znaczenia, roli w
> systemie i reguł brzegowych. Słownik jest **jednym źródłem prawdy
> terminologicznej**: te same nazwy, te same definicje we wszystkich plikach.

---

## Jak czytać ten słownik

Hasła pogrupowane są w trzy warstwy:

- **A. Terminy architektoniczne** — elementy systemu (agenci, vault, bramki, kanały).
- **B. Terminy metodyki prawniczej** — pojęcia rozumowania (subsumpcja, kotwica, prowenancja).
- **C. Terminy proceduralne i prawne** — odniesienia do KC/KPC/KK/KPK/KPA/Konstytucji.

Konwencja: `nazwa-kanoniczna` → definicja → (gdzie ma to sens) reguła brzegowa
i powiązania. Hasła oznaczone „⚠” mają pułapkę semantyczną — łatwo je pomylić.

---

## A. TERMINY ARCHITEKTONICZNE

### danaco* (SKILL główny — jedyny punkt wejścia)
Punkt wejścia całego systemu. Skill realizujący rolę orchestratora: rozpoznaje
stan sprawy i deleguje. Każde wywołanie pluginu startuje tutaj. NIE jest etapem
operacyjnym. Wchłania `danaco-entry` i `danaco-dissect`.

### orchestrator (senior counsel AI) ⚠
Arbiter, kierownik, właściciel plików prawdy i **jedyny eksporter**.
**NIE jest agentem** — nie produkuje treści domenowej. Robi: routing, ocenę na
bramkach, zarządzanie pętlą PETL, takeover (3-strike), eksport (KANAŁ 1 i 2).
*Pułapka:* jeśli widzisz, że „orchestrator napisał akapit subsumpcji” poza
przypadkiem 3-strike — to błąd architektoniczny.

### danaco-agent-[etap]
Agent operacyjny per etap. **1 agent = 1 etap = 1 kontrakt dualny.** Brak
dublowania. Ten sam agent wywołany w trybie bazowym lub delta — zachowanie różni się per
delegatura kontraktu. Sześciu agentów: case, akta, ratio, strategia, sad, redakcja.

### danaco-agent-vault
Plik roboczy agenta (per etap) — **jedyne wyjście agenta**. Bieg bazowy: sekcje tworzone
od zera. Delta: najpierw odczyt (KROK 0), potem zapis. Zawsze zachowane 3 próby
(dossier reguły 3-strike). Agent NIE pisze do `danaco-vault` (to robi orchestrator).

### danaco-agent-vault-delta
Plik roboczy **per sesja delta**. NIE nadpisuje `danaco-agent-vault`. Format:
sekcja `zapalnik` + sekcja `delta-[etap]` per etap.

### danaco-agent-vault-sad ⚠
Osobny vault sądu próbnego — **NIENADPISYWALNY per iteracja** (APPEND ONLY).
`iteracja_1` / `iteracja_2` / `iteracja_3` zachowane niezależnie. *Pułapka:*
nadpisanie poprzedniej iteracji niszczy ślad pętli konfrontacji — zabronione.

### danaco-vault
Główne repozytorium sprawy. Zapis **wyłącznie orchestrator**. Część triady plików
prawdy (vault + index + log). Zarządzane przez `danaco-rejestr`. Zasada:
**1 zadanie = 1 wersja vault**.

### danaco-index
Katalog akt / portfolio sprawy. Właściciel: `danaco-rejestr`. Źródło prawdy o
tym, które etapy są ukończone (czytane przez orchestrator przy routingu). Podstawa
filtru relacyjnego twardego warunku powrotu do akt (R6).

### danaco-log ⚠
Dziennik **NIEUSUWALNY** (append-only). Tu i **wyłącznie tu** żyją błędy, statusy
bramek, decyzje routingu, wpisy STOP. *Pułapka:* błąd nigdy nie trafia do PDF
(zasada czystości brandowej) — trafia do logu.

### kontrakt dualny
`danaco-contract-[etap]`: 1 dokument, 2 delegatury (CZĘŚĆ I bazowa + CZĘŚĆ II delta).
1 kontrakt = 1 agent = 1 etap. Łącznie 7 dokumentów (6 agentów + 1 orchestratora).

### danaco-contract-orchestrator
Kontrakt master orchestratora — **singleton wielosekcyjny**. Zastępuje
(archiwizuje) dawny kontrakt punktu wejścia oraz `danaco-kontrakt-delta.md`. 6 sekcji:
PIPELINE BAZOWY / GATE / SAD-KONFRONTACJA / DELTA / ARTEFAKTY / PLIKI-PRAWDY.

### delegatura etapu (bazowa / delta)
Sekcja kontraktu z zakresem pracy agenta per ścieżka wywołania. CZĘŚĆ I =
delegatura bazowa (analiza od zera). CZĘŚĆ II = delegatura delta (weryfikacja +
delta). Nie są osobnymi plikami — są sekcjami w jednym dokumencie.

### alias rozpoznawczy
Typ elementu systemu zakodowany w nazwie pliku/schematu, by deweloper rozpoznał
typ bez czytania treści: `contract` (danaco-contract-*), `skill` (SKILL.md /
danaco-*), `agent` (danaco-agent-[etap]), `tool` (danaco-tool-*), `mod`
(danaco-mod-*).

### DanacoGate (bramka)
System bramek jakości **0–9**. Per-moduł = podzbiór przyrostowy bramek właściwych
dla etapu. Finał = pełny re-audyt 0–9 na gotowym piśmie (redakcja M5). Status:
**PASS / FAIL / POMINIĘTA**.

### PASS / FAIL / POMINIĘTA ⚠
Statusy bramki. PASS = warunek spełniony. FAIL = niespełniony → retry agenta
(max ×3). POMINIĘTA = brak danych do oceny → jawna adnotacja z przyczyną.
*Pułapka:* POMINIĘTA **NIE symuluje PASS** — bramka bez danych zwraca POMINIĘTA,
nie zielone światło.

### PETL (Pętla Ewaluacji Tezy Linii)
Pętla konfrontacji linii wiodącej z tezą obalającą (`strategia ⇄ sad`). Max ×3.
Arbiter: orchestrator. Próg: **≥80% przekonania o obaleniu → FAIL**; <80% → PASS.
FAIL iter. 1–2: ujawnienie tezy → strategia wzmacnia → kolejna runda. 3×FAIL:
WARIANT A (linia zapasowa) / B (PRZEPUŚĆ) / C (STOP). Wynik per iteracja
archiwizowany w `danaco-agent-vault-sad` (append-only). Koniunkcja warunków (a)–(d).

### reguła 3-strike → takeover chirurgiczny (R2) ⚠
Po 3×FAIL agenta orchestrator przejmuje **CHIRURGICZNIE** — wyłącznie ognisko
(moduł/sekcja), nie cały etap. Korzysta z dossier wszystkich 3 prób. Wynik =
STAN 2. Reszta etapu pozostaje UTRZYMAJ. *Pułapka:* takeover to nie przepisanie
całego etapu — to punktowa interwencja w jeden feralny moduł.

### STAN 1 / 2 / 3
Stany wyjścia etapu. STAN 1 = normalny (PDF + vault + autor: agent). STAN 2 =
awaryjny (takeover chirurgiczny — autor: orchestrator-za-agenta, flaga UX).
STAN 3 = error terminalny (brak PDF + vault z error logiem).

### KANAŁ 1 / KANAŁ 2
Dwa równoległe kanały wyjścia. KANAŁ 1 = PDF dla operatora (czysty brandowo).
KANAŁ 2 = vault/index/log dla Hub (wersjonowane — jedyne źródła prawdy).

### zasada czystości brandowej
PDF nigdy nie nosi zapisów technicznych, logów ani błędów. Błędy żyją WYŁĄCZNIE
w `danaco-log`. Operator widzi produkt, nie maszynerię.

### zależność twarda
Etap B wymaga ukończonego etapu A. FAIL A (×3 + takeover bez sukcesu) → STOP biegu;
vault eksportowany do punktu zatrzymania; log: wpis STOP.

### zależność miękka
Kontynuacja możliwa bez ukończonego etapu. Feralny etap = STAN 3, pozostałe
realizują się normalnie.

### danaco-most ⚠
WYŁĄCZNIE infrastruktura HUB↔silnik (skrzynka zadań / sync / brief). *Pułapka:*
NIE jest metodą transportu wyników między etapami — tę rolę pełni vault. Nie mylić
z „mostem argumentacyjnym” (to pojęcie metodyki, patrz niżej).

### danaco-rejestr
Właściciel `danaco-index`. Zarządza katalogiem akt i wersjonowaniem vault.

### danaco-compas (dawniej kompas)
Istniejący silnik COVERAGE. Nie reimplementowany w studio. Wchodzi w akta M1
(`danaco-mod-ocr`).

### danaco-diagnostic
Istniejący silnik deep analysis — 6-wymiarowa dekompozycja. Używany w akta M3+M4
i przy twardym warunku powrotu do akt (delta).

### danaco-studio ⚠
Generator pisma. Wywoływany **WYŁĄCZNIE** w etapie redakcja (moduł M5). *Pułapka:*
żaden inny etap nie generuje pisma — studio nie jest narzędziem ogólnym.

### danaco-tool-*
Kanoniczny schemat nazw narzędzi MCP. Mapowanie na rzeczywisty call-name MCP —
osobna dokumentacja (`tools/_index.md`).

### danaco-entry / danaco-dissect (nieaktywne)
Komponenty infrastruktury, których logika została przeniesiona do SKILL-a głównego (`SKILL.md`, jedyny punkt wejścia).
`danaco-entry` = logika rozpoznania stanu wejścia. `danaco-dissect` = scenariusz
„nowa sprawa = pełny pipeline”. Fizycznie istnieją jako pliki referencyjne w
`components/infra-group/`, ale nie są zarejestrowane jako samodzielne skille.

---

## B. TERMINY METODYKI PRAWNICZEJ

### subsumpcja
Podciągnięcie ustalonego stanu faktycznego pod hipotezę normy prawnej. Rdzeń
etapu ratio. Realizowana przez **kotwicę 5-elementową**.

### kotwica 5-elementowa ⚠
Obligatoryjna struktura subsumpcji: **NORMA + PRÓG + FAKT + DOWÓD + SKUTEK**.
Per teza per wariant (A/B/C). *Pułapka:* brak któregokolwiek z 5 elementów =
subsumpcja niekompletna (FAIL bramki 8). „Próg” to wartość/warunek ilościowy normy
(np. termin, kwota, stopień) — element często pomijany, egzekwowany w kodzie (P2).

### most argumentacyjny ⚠
Funkcja zdania w piśmie. Most **WSKAZUJE NORMĘ + POPIERA AUTORYTETEM** —
łączy fakt z normą i wzmacnia ją orzecznictwem/doktryną. Każde zdanie pisma pełni
funkcję: *ustala* (fakt) / *wskazuje* (normę) / *kwalifikuje* (skutek). *Pułapka:*
nie mylić z `danaco-most` (infrastruktura HUB).

### prowenancja (cytatu)
Ślad źródłowy cytatu: id bazy + data dostępu + fragment + pinpoint. **Bramka 3:**
każdy cytat = wywołanie `danaco-tool-lex-*`, NIGDY z pamięci agenta. Wierność 1:1.

### pinpoint
Precyzyjne wskazanie źródła: dokument / strona / paragraf / zdanie. Obowiązkowy
przy bramkach 2 (dowód), 3 (cytat), 8 (wierność).

### metryki temporalne
Atrybut normy: data wejścia w życie / nowelizacje / data uchylenia. Prawo
intertemporalne: która norma obowiązywała **w chwili zdarzenia**. Sonda sentinel
(go/no-go) chroni przed pracą na nieaktualnej normie (R1).

### model siły linii
Formuła oceny argumentu: **S = 0.4·min(ogniwa) + 0.6·geom-EV** (P8). Łączy
najsłabsze ogniwo łańcucha z geometryczną wartością oczekiwaną pewności węzłów.
Kalkulacja: `danaco-tool-orchestrator-armata`.

### geom-EV (geometryczna wartość oczekiwana) ⚠
Składnik modelu siły. Geometryczna, **nie arytmetyczna** — bo iloczyn pewności
ujawnia, że łańcuch jest tak silny jak najsłabsze ogniwo. *Pułapka:* średnia
arytmetyczna „rozmywa” słabe ogniwo i zawyża siłę.

### armata ⚠
Komponent strategii: **ofensywne podważenie najsilniejszego kontrargumentu**
przeciwnika / najsłabszego ogniwa linii. Sekcja `armata`: WRITE przez
agent_strategia → READ przez agent_sad. *Pułapka:* armata ≠ `danaco-most`.
R10 = ARMATA-SALWA (sekwencja uderzeń).

### izolacja linii (sad) ⚠
`danaco-agent-sad` otrzymuje **WYŁĄCZNIE** linię wiodącą + armatę. Wykluczone:
petitum ewentualne, linie zapasowe, argumentacja warunkowa. Cel: cios w oś pisma,
nie w peryferia. *Pułapka:* danie sądowi linii zapasowej osłabia konfrontację —
sąd „odpuszcza”, bo wie, że jest plan B.

### sąd próbny (sad)
Etap destrukcyjny: agent próbuje obalić własną linię z ≥80% przekonaniem.
Werdykty: **BRONI SIĘ / UPADA / DO PRZEBUDOWY**. To wewnętrzny adwersarz przed
realnym przeciwnikiem.

### pary adwersaryjne v7 (P4)
Metoda dekompozycji narracji przeciwnika w 6 wymiarach (faktyczny / prawny /
dowodowy / proceduralny / konstytucyjny / strategiczny) — każdy wymiar jako para
teza ↔ kontrteza.

### macierz reżim×podstawa (P6)
Narzędzie doboru podstawy prawnej: krzyżuje reżim odpowiedzialności (np.
kontraktowy / deliktowy) z podstawą roszczenia, ujawniając warianty i konkurencję
podstaw.

### ranking siły kontekstowy (R7)
Uszeregowanie linii orzeczniczych wg siły **w kontekście danej sprawy** (nie
abstrakcyjnie): uchwała SN > wyrok SN > linia SA > pojedyncze orzeczenie SR, ale
ważona aktualnością i podobieństwem stanu faktycznego.

### ryzyko ogona (R4)
Ocena scenariuszy skrajnych o niskim prawdopodobieństwie, lecz wysokim skutku
(np. nieoczekiwana przegrana z kosztami). Element prognozy (3 scenariusze).

### przesianie dwutorowe + dziennik (R8)
Metoda filtrowania materiału: dwa niezależne tory selekcji (np. relewancja
faktyczna i relewancja dowodowa) z dziennikiem decyzji, by nic nie zginęło
„po cichu”.

---

## C. TERMINY PROCEDURALNE I PRAWNE

### ciężar dowodu (art. 6 KC)
„Ciężar udowodnienia faktu spoczywa na osobie, która z faktu tego wywodzi skutki
prawne.” Rdzeń mapy dowodowej (akta M6). Lex specialis może przenosić ciężar
(domniemania, art. 471 KC, prawo konsumenckie).

### res iudicata (powaga rzeczy osądzonej, art. 366 KPC)
Prawomocny wyrok wiąże co do przedmiotu rozstrzygnięcia między tymi samymi
stronami. Badana w case (korelacje) — chroni przed wszczęciem sprawy już
osądzonej. W delcie: „res iudicata zarządzalna” jako przesłanka WYCOFANIA.

### litispendencja (zawisłość sporu, art. 192 pkt 1 KPC)
Stan, w którym ta sama sprawa toczy się już przed innym sądem. Badana w case
(korelacje) razem z res iudicata i portfolio sprawy.

### właściwość rzeczowa / miejscowa (art. 16–46 KPC)
Rzeczowa: który sąd co do rodzaju i wartości (SR vs SO). Miejscowa: który sąd
terytorialnie. Rdzeń modułu `danaco-mod-wlasciwosc` (case).

### WPS (wartość przedmiotu sporu, art. 19–26 KPC)
Podstawa właściwości rzeczowej i opłaty sądowej. Liczona w case (M3 terminy-koszty).

### przedawnienie (art. 117–125 KC)
Upływ czasu pozbawiający roszczenie zaskarżalności. Badane w case (terminy
materialne): bieg, zawieszenie (art. 121 KC), przerwanie (art. 123 KC).
*Pułapka:* przedawnienie materialne ≠ termin procesowy.

### termin procesowy
Termin czynności w postępowaniu (np. zażalenie, apelacja). Inny reżim niż
przedawnienie materialne. Zarządzany w redakcji (doręczenia) i delcie
(`danaco-mod-delta-terminy`).

### zabezpieczenie roszczenia (art. 730–757 KPC)
Tymczasowa ochrona przed prawomocnym rozstrzygnięciem. Przesłanki: uprawdopodobnienie
roszczenia + interes prawny w udzieleniu zabezpieczenia. Moduł warunkowy redakcji.

### zarzuty zaskarżeniowe
Podstawy środka zaskarżenia (apelacja: art. 368 KPC; zażalenie: art. 394 KPC).
Format 3-elementowy: przepis naruszony + sposób naruszenia + wpływ na rozstrzygnięcie.
Moduł warunkowy redakcji.

### cofnięcie pozwu (art. 203 §1–3 KPC)
Podstawa trybu **WYCOFANIE** (R5) w delcie: cięcie strat z obligatoryjną eskalacją
do operatora. Wymaga rozważenia zgody pozwanego i ryzyka kosztowego.

### klauzula wykonalności / tytuł wykonawczy
Warunek egzekucji. Moduły warunkowe delta: `danaco-mod-delta-klauzula` (IF wyrok
prawomocny AND brak tytułu) → `danaco-mod-delta-egzekucja` (IF tytuł wykonawczy).

### stagnacja procesowa / skarga na przewlekłość
Brak czynności sądu/organu przez nieuzasadniony czas. Zapalnik delty: re-run pod
kątem skargi na przewlekłość (ustawa z 2004 r.) / ponaglenia (art. 37 KPA) /
skargi na bezczynność. **Brak nowego dokumentu ≠ brak zapalnika.**

### sąd jako adwersarz ⚠
Tryb szczególny delegatury delta, gdy zapalnik = niekorzystne rozstrzygnięcie sądu.
Cel zmieniony: identyfikacja **uchybień sądu** zamiast kontrargumentacji vs strona.
Sąd jest NIEFORMALNYM adwersarzem — nie podmiotem formalnym postępowania.

### hierarchia źródeł prawa
Konstytucja → ratyfikowane umowy międzynarodowe → ustawy → rozporządzenia →
akty prawa miejscowego. Moc wiążąca i kontrola konstytucyjna (warunkowy moduł
`danaco-mod-zgodnosc`). Podstawa rankingu autorytetu w ratio.

### linie orzecznicze (SN / SA / NSA / TK / ETPC)
Uporządkowane wg mocy: uchwała (zwł. zasada prawna) > wyrok SN > linia SA/NSA >
orzeczenie sądu powszechnego. TK — kontrola konstytucyjna. ETPC — standard
konwencyjny. Ranking siły zawsze **kontekstowy** (R7).

---

## Powiązania

- Kanon nazw → [`kanon-nazewnictwa-v1.4.md`](kanon-nazewnictwa-v1.4.md)
- Mapa komponentów → [`mapa-pokrycia-37.md`](mapa-pokrycia-37.md)
- Dekompozycja etapów → [`dekompozycja-etapow-v7.md`](dekompozycja-etapow-v7.md)
- Punkt wejścia → [`../SKILL.md`](../SKILL.md)
- Kontrakt orchestratora → [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
