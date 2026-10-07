---
name: dekompozycja-etapow-v7
description: >-
  Baza metodyczna dekompozycji 7 etapów pipeline (case, akta, ratio, strategia,
  sad, redakcja oraz delta) na cel poznawczy, moduły M0-M6, bramki DanacoGate
  0-9 i zależności twarde/miękkie. Zawiera tablicę bramek, opis etapów z
  modułami i metodyką, mechanizm pętli PETL x3 między strategia a sad, tryby
  wyniku delta (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE), macierz
  sekwencji i zależności oraz odesłania do kontraktów agentów, mapy pokrycia
  i kanonu nazewnictwa.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Dekompozycja Etapów — v7

> Baza metodyczna systemu: rozbiór **7 etapów** (6 operacyjnych + delta) na cel,
> moduły, bramki, sekwencję i zależności twarde/miękkie. To dokument źródłowy dla
> kontraktów agentów i kontraktu orchestratora — definiuje **co każdy etap robi,
> czym mierzymy jakość i w jakiej kolejności**. Dekompozycja v7 wprowadza pary
> adwersaryjne (P4), egzekwowanie progów ilościowych (P2) i macierz etap×artefakt (P9).

---

## 0. Zasada dekompozycji

Etap nie jest „krokiem” — jest **jednostką kompetencji** z własnym celem
poznawczym, własnym zestawem modułów i własnym podzbiorem bramek. Dekompozycja
opisuje każdy etap czterema warstwami:

1. **Cel** — pytanie poznawcze, na które etap odpowiada.
2. **Moduły** — kolejne operacje realizujące cel (M0…MN).
3. **Bramki** — które z DanacoGate 0–9 kontrolują jakość tego etapu.
4. **Zależności** — co etap wymaga (twarde) i co może bez (miękkie).

Pipeline bazowy: `case → akta → ratio → strategia ⇄ sad → redakcja`. Delta =
identyczna sekwencja, delegatura delta. Strzałka `⇄` między strategia i sad oznacza
**pętlę konfrontacji PETL×3** — jedyne miejsce iteracji w pipeline.

---

## 1. Tablica bramek DanacoGate 0–9 (kontekst dekompozycji)

| Nr | Przedmiot | Waga | Stosowana w | Przy FAIL |
|---|---|---|---|---|
| 0 | Reżim i dopuszczalność | KRYTYCZNA | case M2, redakcja M1 + finał | STOP etapu |
| 1 | Terminy i koszty | KRYTYCZNA | case M3, akta M5, redakcja M4+M6 + finał | STOP eksportu |
| 2 | Pokrycie dow. + pinpoint | KRYTYCZNA | akta M3+M6, ratio M4, redakcja M4 + finał | STOP eksportu |
| 3 | Prowenancja LEX | BLOKUJĄCA | ratio M1+M2, redakcja finał | BLOKADA PDF |
| 4 | Formalia i brief | Wysoka | redakcja M1+M5 + finał | Retry agenta |
| 5 | Zarzuty zaskarżeniowe | KRYTYCZNA/Wysoka | redakcja M3 + finał [POMINIĘTA jeśli N/A] | Retry / STOP |
| 6 | Warstwa językowa | Średnia/BLOKUJĄCA | redakcja M2+M5 + finał | Retry / blokada |
| 7 | Spójność grafu | Wysoka | case M4, akta M3+M4, ratio M3–M5, strategia M1+M3, sad M2 + finał | Retry agenta |
| 8 | Wierność cytatu | Wysoka | ratio M2+M4+M5, redakcja M5 + finał | Retry agenta |
| 9 | Synteza — werdykt | — | strategia M3+M4, sad per-iter., finał | — |

**Wagi:** KRYTYCZNA = FAIL blokuje eksport (retry ×3 → takeover → STAN 2);
BLOKUJĄCA = FAIL blokuje PDF, bez retry; Wysoka = retry ×3 → takeover STAN 2.
**POMINIĘTA** nigdy nie symuluje PASS — adnotacja z przyczyną; przy bramkach
KRYTYCZNYCH = flaga dla operatora.

---

## 2. ETAP CASE — wszczęcie i dopuszczalność

**Cel:** *Czy wolno działać i przed kim?* Ustalenie ram postępowania zanim
cokolwiek policzymy.

**Bramki:** 0 (reżim/dopuszczalność, M2) · 1 (terminy/koszty, M3) · 7 (spójność grafu, M4).

| Moduł | Nazwa | Cel | Bramka |
|---|---|---|---|
| M1 | `danaco-mod-inicjacja` | Inicjacja sprawy i rejestru, dane stron, cel procesowy | — |
| M2 | `danaco-mod-wlasciwosc` | Właściwość rzeczowa/miejscowa, dopuszczalność, tryb | **0** |
| M3 | `danaco-mod-terminy-koszty` | Terminy materialne (przedawnienie), WPS, opłaty, ryzyko | **1** |
| M4 | `danaco-mod-korelacje` 🆕 | Res iudicata, litispendencja, portfolio sprawy [TBD] | **7** |

**Metodyka:** moduł M2 stosuje hierarchię właściwości (art. 16–46 KPC); M3 rozdziela
**przedawnienie materialne** (art. 117–125 KC) od terminów procesowych (pułapka —
łatwo zlać); M4 chroni przed wszczęciem sprawy już osądzonej (art. 366 KPC) lub
zawisłej (art. 192 pkt 1 KPC). Bramka 0 KRYTYCZNA: FAIL = STOP etapu (jeśli sprawa
niedopuszczalna, dalszy pipeline jest bezprzedmiotowy).

**Zależności:** wejściowy etap — brak twardych zależności wstecz. Twardo wymagany
przez wszystkie kolejne (case FAIL ×3 + takeover bez sukcesu → STOP całego biegu).

---

## 3. ETAP AKTA — rekonstrukcja faktów i dowodów

**Cel:** *Co się wydarzyło i czym to udowodnimy?* Z surowych dokumentów do
chronologii, faktów i mapy dowodowej.

**Bramki:** 1 (terminy/koszty z akt, M5) · 2 (pokrycie dow. + pinpoint, M3+M6) · 7 (spójność, M3+M4).

| Moduł | Nazwa | Cel | Bramka |
|---|---|---|---|
| M1 | `danaco-mod-ocr` | Wczytanie techniczne akt (compas, OCR/PDF) | — |
| M2 | `danaco-mod-streszczenia` 🆕 | Streszczenia per-dokument [TBD] | — |
| M3 | `danaco-mod-rekonstrukcja` | Rekonstrukcja 3-warstwowa (chronologia/fakty/argumentacja) | **2·7** |
| M4 | `danaco-mod-dekompozycja` | Dekompozycja narracji 6 wymiarów (pary adwersaryjne v7) | **7** |
| M5 | `danaco-mod-harmonogram` | Harmonogram procesowy z akt | **1** |
| M6 | `danaco-mod-mapa-dowodowa` | Mapa dowodowa, ciężar dowodu (art. 6 KC), pinpoint | **2** |

**Metodyka:** M3 buduje trzy warstwy (co się zdarzyło / co jest sporne / jak to
argumentować). M4 wprowadza **6-wymiarową dekompozycję** narracji przeciwnika
(faktyczny / prawny / dowodowy / proceduralny / konstytucyjny / strategiczny) jako
pary teza↔kontrteza (P4). M6 egzekwuje art. 6 KC z **pinpointem** (dokument/strona/
paragraf/zdanie) — bramka 2 KRYTYCZNA: brak pinpointu = STOP eksportu.

**Zależności:** TWARDA wstecz na case (potrzebne ramy postępowania). TWARDO
wymagany przez ratio (subsumpcja wymaga ustalonych faktów).

---

## 4. ETAP RATIO — praca normatywna i subsumpcja

**Cel:** *Jaka norma, jak aktualna, jak poparta?* Dobór normy, zakotwiczenie faktu,
poparcie autorytetem.

**Bramki:** 3 (prowenancja LEX, M1+M2) · 7 (spójność, M3–M5) · 8 (wierność cytatu, M2+M4+M5).

| Moduł | Nazwa | Cel | Bramka |
|---|---|---|---|
| M0 | `danaco-mod-sentinel` | Sonda LEX_TRACE — go/no-go przed pracą normatywną (R1) | — |
| M1 | `danaco-mod-podstawy` | Podstawy prawne, metryki temporalne, macierz reżim×podstawa (P6) | **3** |
| M2 | `danaco-mod-orzecznictwo-ratio` | Linie orzecznicze, ranking siły kontekstowy (R7) | **3·8** |
| M3 | `danaco-mod-zgodnosc` | Kontrola konstytucyjna [WARUNKOWY] | **7** |
| M4 | `danaco-mod-subsumpcja` | Subsumpcja — kotwica 5-elementowa | **2·7·8** |
| M5 | `danaco-mod-argumentacja` | Argumentacja nieoczywista (klauzule gen., lex specialis) | **7·8** |

**Metodyka:** M0 (Sentinel) to **brama temporalna** (R1): NO-GO = eskalacja, nie
wolno subsumować na nieaktualnej normie. M1 stosuje prawo intertemporalne (która
norma w chwili zdarzenia) i macierz reżim×podstawa (P6). M4 to rdzeń: **kotwica
5-elementowa** (NORMA + PRÓG + FAKT + DOWÓD + SKUTEK) per teza per wariant. Bramka 3
BLOKUJĄCA: każdy cytat = wywołanie bazy LEX (prowenancja), nigdy z pamięci — FAIL =
BLOKADA PDF. Bramka 8: wierność cytatu 1:1 + most argumentacyjny (WSKAZUJE NORMĘ +
POPIERA AUTORYTETEM).

**Zależności:** TWARDA wstecz na akta. M3 (zgodność) warunkowy — uruchamiany tylko
przy zarzucie niekonstytucyjności. M0 (Sentinel) ma uprawnienie STOP całego ratio.

---

## 5. ETAP STRATEGIA — strategia, prognoza, armata

**Cel:** *Jak przeciwnik uderzy i jak silna jest linia?* Adwersaryjność i
probabilistyka.

**Bramki:** 7 (spójność, M1+M3) · 9 (synteza/werdykt, M3+M4).

| Moduł | Nazwa | Cel | Bramka |
|---|---|---|---|
| M1 | `danaco-mod-contra` | Kontrargumentacja (macierz 6 wymiarów, pary adwersaryjne v7) | **7** |
| M2 | `danaco-mod-armata` | Ofensywne podważenie najsilniejszego kontrargumentu (R10) | — |
| M3 | `danaco-mod-trigger` | Synteza, wybór linii wiodącej, model siły S | **7·9** |
| M4 | `danaco-mod-prognoza` | 3 scenariusze, ryzyko ogona (R4) | **9** |
| M5 | `danaco-mod-ugoda` | Widełki, BATNA, PRZYJMIJ/NEGOCJUJ/ODRZUĆ | — |

**Metodyka:** M3 stosuje **model siły linii** S = 0.4·min(ogniwa) + 0.6·geom-EV (P8)
— łańcuch jest tak silny jak najsłabsze ogniwo, dlatego min + geom-EV, nie średnia.
M2 (armata) produkuje sekcję `armata` (WRITE strategia → READ sad). **Protokół
R-ARMATA-SALWA:** armata MUSI przejść bramki 3 i 8 **przed** wejściem do PETL —
armata bez prowenancji NIE wchodzi do sądu próbnego.

**Zależności:** TWARDA wstecz na ratio. Sprzężona z sad pętlą PETL (zob. §6).

---

## 6. ETAP SAD — sąd próbny i pętla konfrontacji

**Cel:** *Czy obronię linię przed obaleniem?* Destrukcja własnej linii z ≥80%
przekonaniem zanim zrobi to przeciwnik.

**Bramki:** 7 (spójność, M2) · 9 (werdykt, per iteracja).

| Moduł | Nazwa | Cel | Bramka |
|---|---|---|---|
| M1 | `danaco-mod-atak-analiza` | Identyfikacja punktu nośnego linii | — |
| M2 | `danaco-mod-atak-teza` | Budowa tezy obalającej (4-elementowy cios) | **7·9** |

**Pętla PETL×3 — mechanizm:**

```
WEJŚCIE A (linia broniona) — READ z vault strategii:
   linia_wiodaca (WYŁĄCZNIE główna) + armata
   WYKLUCZONE: petitum ewentualne / linie zapasowe / argumentacja warunkowa
   (izolacja: cios w OŚ pisma, nie peryferia)

WEJŚCIE B (cios) — produkt M1+M2 agenta sad:
   teza_obalająca + ognisko + podstawa (norma/orzeczenie 1:1) + skutek
   Zapis: danaco-agent-vault-sad (APPEND per iteracja — NIENADPISYWALNY)

ARBITER: orchestrator (TRZECIA niezależna pozycja — nie agent, nie operator)
   Próg: ≥80% przekonania o obaleniu → FAIL ; <80% → PASS
   Koniunkcja warunków (a)–(d) (P7)

   FAIL iter. 1–2: ujawnienie tezy → strategia WZMACNIA linię → kolejna runda
   3×FAIL: WARIANT A (linia zapasowa) / B (PRZEPUŚĆ) / C (STOP)
```

**Granica terminologiczna (NIE zlewać):** pętla PETL (linia dobrze zbudowana, lecz
przegrywa merytorycznie → wzmocnienie) ≠ reguła 3-strike (porażka *wykonania*
agenta → takeover). Oba mają „×3” i „FAIL”, ale różne cele.

**Metodyka:** izolacja linii (sad dostaje tylko linię wiodącą + armatę) wymusza
realną konfrontację — gdyby sad znał plan B, „odpuściłby”. Werdykty: BRONI SIĘ /
UPADA / DO PRZEBUDOWY.

**Zależności:** TWARDA sprzężona ze strategia (PETL). Po PASS (lub wyczerpaniu ×3 z
wariantem A/B) → redakcja.

---

## 7. ETAP REDAKCJA — pismo, audyt finalny, doręczenia

**Cel:** *Jak złożyć pismo, którego każde zdanie pełni funkcję?* Retoryka i formalizm.

**Bramki:** 1 (M4+M6) · 2 (M4) · 4 (M1+M5) · 5 (M3, warunkowo) · 6 (M2+M5) · 8 (M5) + **pełny finał 0–9**.

| Moduł | Nazwa | Cel | Bramka |
|---|---|---|---|
| M1 | `danaco-mod-brief` | Brief (11 elementów, checkpoint) | **0·4** |
| M2 | `danaco-mod-jezyk` | Warstwa językowa, most argumentacyjny, mikroredakcja | **6** |
| M3 | `danaco-mod-zarzuty` | Zarzuty zaskarżeniowe (3-elementowe) [WARUNKOWY] | **5** |
| M4 | `danaco-mod-zabezpieczenie` | Zabezpieczenie roszczenia (art. 730–757 KPC) [WARUNKOWY] | **1·2** |
| M5 | `danaco-mod-pismo` | Generowanie A–G (studio WYŁĄCZNIE tu) | **2·4·6·8** |
| M6 | `danaco-mod-doreczenia` | Doręczenia, e-składanie, EPU, Portal | **1** |

**Metodyka:** M2 egzekwuje **most argumentacyjny** — funkcja każdego zdania:
*ustala* (fakt) / *wskazuje* (normę) / *kwalifikuje* (skutek); mikroredakcja
5-poziomowa (surowy → elitarny). M5 to jedyne miejsce wywołania `danaco-studio`
(generator pisma A–G / A–D). Po M5 następuje **FINAŁ DanacoGate 0–9** — jedyny
pełny re-audyt na gotowym piśmie:

```
DOPUSZCZONE  → eksport KANAŁ 1 (PDF) + KANAŁ 2 (vault/index/log)
DO POPRAWY   → etap + konkretne korekty → ponowny finał
ZABLOKOWANE  → STOP; brak PDF; paczka vault/index/log z error_log
```

**Zależności:** TWARDA wstecz na sad (linia musi przejść konfrontację). M3 i M4
warunkowe. Etap terminalny pipeline — jego wyjście to artefakty dla operatora i Hub.

---

## 8. ETAP DELTA — re-run różnicowy (sprawa w toku)

**Cel:** *Co się zmieniło i jak zareagować?* Identyczna sekwencja jak w biegu bazowym, inne
wywołanie.

**Mechanizm:** orchestrator czyta **zapalnik** (otwarty — nie klasyfikuje), liczy
diff (`danaco-tool-sprawa-diff`), deleguje agentów z wywołaniem `delta`. Każdy agent:

```
KROK 0 (obowiązkowy): READ poprzedniego wyniku z danaco-agent-vault
Twardy warunek powrotu do akt (if/then — nie uznanie agenta; R6 + filtr relacyjny)
Zadania DELTA per moduł → wynik:
   UTRZYMAJ  · KORYGUJ  · UZUPEŁNIJ  · DODATKOWY  · WYCOFANIE
Vault: danaco-agent-vault-delta (per sesja, NIE nadpisuje agent-vault)
```

**Pięć trybów wyniku:** UTRZYMAJ (log only) · KORYGUJ (nowa wersja) · UZUPEŁNIJ
(append) · DODATKOWY (sekcja równoległa) · WYCOFANIE (R5 — cięcie strat,
art. 203 §1–3 KPC, eskalacja OBLIGATORYJNA).

**Moduły warunkowe delta** (osobna kategoria if/then, NIE część re-runu):
egzekucja (IF tytuł wykonawczy) · klauzula (IF wyrok prawomocny AND brak tytułu) ·
terminy (IF termin procesowy) · ugoda (IF gotowość obu stron) · zabezpieczenie
(IF nowe przesłanki) · incydent (wątek incydentalny — mini-pipeline).

**Przypadki szczególne:** sąd jako adwersarz (zapalnik = niekorzystne
rozstrzygnięcie → cel: uchybienia sądu) · stagnacja procesowa (brak czynności =
zapalnik, mimo braku nowego dokumentu).

---

## 9. Macierz sekwencji i zależności (przegląd)

```
ETAP        ZALEŻNOŚĆ WSTECZ   TYP        BRAMKI      UPRAWNIENIE STOP
─────────── ────────────────── ────────── ─────────── ──────────────────
case        —                  wejściowy  0·1·7       bramka 0 → STOP etapu
akta        case               TWARDA     1·2·7       bramka 2 → STOP eksportu
ratio       akta               TWARDA     3·7·8       sentinel NO-GO → STOP ratio
                                                       bramka 3 → BLOKADA PDF
strategia   ratio              TWARDA     7·9         —
sad         strategia (PETL)   TWARDA⇄    7·9         3×FAIL → wariant A/B/C
redakcja    sad                TWARDA     1·2·4·5·6·8 finał ZABLOKOWANE → STOP
delta       =sekwencja bazowa  delegatura =per etap   WYCOFANIE → eskalacja
```

**Reguła zależności twardej:** etap B wymaga ukończonego A. FAIL A (×3 + takeover
bez sukcesu) → STOP biegu, vault do punktu zatrzymania, log: wpis STOP. Cała
sekwencja bazowa jest twarda — to nie pipeline równoległy, lecz łańcuch kompetencji.

**Reguła zależności miękkiej:** dotyczy modułów warunkowych i niektórych ścieżek
delta — feralny element = STAN 3, reszta realizuje się normalnie.

---

## 10. Powiązania

- Kontrakty agentów → `../contracts/danaco-contract-[etap].md`
- Kontrakt orchestratora (bramki, PETL, delta) → `../contracts/danaco-contract-orchestrator.md`
- Mapa komponentów (etap → komponenty) → [`mapa-pokrycia-37.md`](mapa-pokrycia-37.md)
- Kanon nazw (moduły, namespace) → [`kanon-nazewnictwa-v1.4.md`](kanon-nazewnictwa-v1.4.md)
- Słownik (kotwica, most, PETL, S) → [`glossary.md`](glossary.md)
- Punkt wejścia → [`../SKILL.md`](../SKILL.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
