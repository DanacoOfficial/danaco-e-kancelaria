---
name: takeover
description: >-
  Specyfikacja mechanizmu awaryjnego R2 (3-strike i takeover chirurgiczny): po
  3x FAIL agenta etapowego w module orchestrator przejmuje wyłącznie ognisko
  porażki, nie cały etap, zachowując dorobek agenta w reszcie. Opisuje granicę
  wobec pętli PETL sądu, dossier 3 prób, obowiązek świeżej prowenancji
  cytatów (lex-szukaj, lex-wiernosc), eskalację wag bramek 3 i 8 do
  KRYTYCZNEJ, format eksportu STAN 2, algorytm krok po kroku, reguły
  brzegowe TK-1..TK-6 oraz przykłady prawnicze ilustrujące zasadę.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Reguła 3-strike i Takeover Chirurgiczny (R2)

> Inwariant: **R2 — TAKEOVER-CHIRURGICZNY** (nie całościowy)

---

## 1. Cel i rola

Takeover to **mechanizm awaryjny ostatniej szansy**. Gdy agent etapowy nie potrafi
wyprodukować poprawnego fragmentu mimo trzech prób (3-strike), orchestrator **przejmuje
rolę agenta — ale wyłącznie w ognisku porażki**, nie w całym etapie. To pozwala dokończyć
pismo zamiast zwracać błąd terminalny, jednocześnie zachowując maksimum dorobku agenta.

### Granica terminologiczna — KRYTYCZNA (nie zlewać dwóch „×3")

| Mechanizm | Natura porażki | Reakcja orchestratora | Sekcja |
|---|---|---|---|
| **3-strike / takeover** | porażka **WYKONANIA** agenta (3× FAIL bramki) | **PRZEJMUJE** rolę agenta w ognisku | ten plik |
| **PETL×3 (pętla sad)** | linia dobrze zbudowana, lecz **PRZEGRYWA MERYTORYCZNIE** | **WZMACNIA** linię; NIGDY nie przejmuje strategii/sad | `gate-system.md` + kontrakt SEKCJA 3 |

Oba mają „×3" i „FAIL" — to **dwa różne mechanizmy o różnych celach**. Takeover to reakcja
na *niekompetencję wykonawczą* (agent nie potrafi); pętla sad to reakcja na *słabość
merytoryczną dobrze wykonanej linii* (linia przegrywa z przeciwnikiem). Pomylenie ich =
albo orchestrator bezprawnie przejmie strategię (utrata bezstronności), albo będzie
w nieskończoność „wzmacniał" coś, czego agent po prostu nie umie wyprodukować.

---

## 2. Zasada chirurgiczności (R2)

> Orchestrator przejmuje **WYŁĄCZNIE ognisko porażki** agenta (konkretny moduł / sekcja),
> NIE cały etap. Reszta etapu — **UTRZYMAJ** z najlepszej iteracji agenta.

```
agent_failures ≥ 3  (per moduł / sekcja — NIE per cały etap):
  → orchestrator identyfikuje OGNISKO: dokładnie ten fragment, który 3× FAIL
  → przejęcie TYLKO ogniska: orchestrator wykonuje ten fragment + bramki
  → reszta etapu: dossier z najlepszej z 3 prób agenta (NIE cały takeover)
```

**Dlaczego chirurgicznie, a nie całościowo:** całościowe przejęcie etapu zmarnowałoby
poprawny dorobek agenta (np. agent dobrze zrekonstruował 13 z 14 wątków faktycznych, a
poległ tylko na harmonogramie terminów). Przejmując całość, orchestrator musiałby
odtworzyć wszystko od zera, mnożąc ryzyko własnego błędu i tracąc autorstwo merytoryczne
agenta. Chirurgiczne przejęcie izoluje uszkodzenie i naprawia *tylko je*.

```
ETAP (np. akta)
┌──────────────────────────────────────────────┐
│ moduł M1 ✓  moduł M2 ✓  [moduł M3 ✗✗✗]  M4 ✓ │
│  UTRZYMAJ    UTRZYMAJ    ◄── OGNISKO    UTRZYMAJ│
│  (agent)     (agent)     (orchestrator)  (agent)│
└──────────────────────────────────────────────┘
                              │
                              ▼
              takeover wyłącznie M3 + jego bramki
```

---

## 3. Dossier 3 prób

```
Orchestrator analizuje WSZYSTKIE 3 próby agenta:
  → ekstrahuje dobre fragmenty z każdej próby
  → komponuje „najlepszą z 3" dla reszty etapu (poza ogniskiem)
  → uzupełnia WŁASNĄ produkcją WYŁĄCZNIE w ognisku
```

Dossier korzysta z faktu, że wszystkie iteracje są zachowane (vault append-only,
nienadpisywalny). Orchestrator nie wybiera mechanicznie „ostatniej próby", lecz **syntetyzuje
maksimum jakości** z trzech podejść — próba 2 mogła mieć lepszą sekcję X, a próba 3 lepszą
sekcję Y.

---

## 4. Obowiązkowa świeża prowenancja (twarda reguła — NIE opcjonalna)

Każda treść wyprodukowana przez orchestrator w trybie takeover:

```
→ MUSI mieć NOWĄ prowenancję wywołaną z bazy (NIE z dossier agenta)
→ ZAKAZ recyklingu cytatu z prób agenta bez weryfikacji 1:1
→ danaco-tool-lex-wiernosc:  wywołanie OBLIGATORYJNE per każdy cytat
→ danaco-tool-lex-szukaj:    NOWE wyszukiwanie normy (NIE z cache agenta)
```

### Metodyka prawnicza — dlaczego świeża prowenancja

Agent poległ właśnie w tym ognisku — jego cytaty/normy mogą być **przyczyną** porażki
(halucynacja orzeczenia, błędny pinpoint, nieaktualna podstawa). Recykling tych samych
cytatów do treści takeover przeniósłby wadę dalej. Świeże wywołanie bazy LEX gwarantuje,
że fragment ostatniej szansy stoi na **zweryfikowanym 1:1 autorytecie**, a nie na
odziedziczonym błędzie. To realizacja inwariantu **R3 — PINPOINT-ADWERSARYJNY**: każdy
przywołany autorytet musi wytrzymać kontrolę przeciwnika na rozprawie.

---

## 5. Eskalacja wag bramek 3 i 8 w trybie takeover

```
NORMALNIE:        bramka 3 = BLOKUJĄCA   |  bramka 8 = Wysoka
W TRYBIE TAKEOVER: bramka 3 = KRYTYCZNA   |  bramka 8 = KRYTYCZNA
                   (jak bramka 0 — STOP bez retry)
```

**Uzasadnienie:** halucynacja orzeczenia przy *najwyższym ryzyku* (treść produkowana
awaryjnie, po trzech porażkach agenta) = pismo z **fałszywym autorytetem** → natychmiastowa
ekspozycja na rozprawie, gdy przeciwnik lub sąd zweryfikuje cytat. W trybie takeover nie
ma marginesu na „retry" tych bramek — albo prowenancja jest czysta 1:1, albo eksport
zostaje zablokowany.

| Bramka | Waga normalna | Waga w takeover | Przy FAIL w takeover |
|---|---|---|---|
| 3 — prowenancja LEX | BLOKUJĄCA | **KRYTYCZNA** | STOP bez retry → blokada eksportu |
| 8 — wierność cytatu | Wysoka | **KRYTYCZNA** | STOP bez retry → blokada eksportu |

---

## 6. Eksport takeover (STAN 2)

```
wykonał:            danaco_orchestrator                  (STAN 2 — flaga UX)
ognisko:            [nazwa modułu / sekcji] — NOT cały etap
prowenancja_fresh:  TRUE   (wymagane pole — FALSE = BLOKADA eksportu)
```

Wynik takeover to zawsze **STAN 2** (awaryjny — orchestrator-za-agenta). Pole `wykonał`
zmienia się z `danaco-agent-[etap]` na `danaco_orchestrator`, co jest sygnałem UX dla
operatora, że ten fragment powstał awaryjnie. Pole `prowenancja_fresh` musi być `TRUE` —
jeśli świeża prowenancja nie została wywołana, eksport jest blokowany (zabezpieczenie
przed obejściem reguły z §4).

> **Czystość brandowa:** mimo trybu awaryjnego PDF pozostaje czysty. Adnotacja „wykonał:
> orchestrator" żyje w warstwie metadanych/UX i `danaco-log`, **nie w treści pisma**.

---

## 7. Algorytm krok-po-kroku (operacyjny)

```
1. Detekcja: licznik agent_failures[moduł] osiąga 3 (per moduł, nie per etap).
2. Identyfikacja ogniska: orchestrator lokalizuje DOKŁADNY fragment 3× FAIL.
3. Dossier: odczyt 3 prób z danaco-agent-vault (append-only) → ekstrakcja najlepszego.
4. Reszta etapu: UTRZYMAJ = synteza najlepszych fragmentów agenta (poza ogniskiem).
5. Produkcja ogniska: orchestrator wytwarza fragment OD ZERA.
6. Świeża prowenancja: per cytat → danaco-tool-lex-szukaj + danaco-tool-lex-wiernosc.
7. Bramki ogniska: 3 i 8 jako KRYTYCZNE (STOP bez retry) + pozostałe właściwe etapowi.
   IF bramka 3/8 FAIL → STOP → log(takeover FAIL, prowenancja) → STAN 3.
8. Złożenie: ognisko (orchestrator) + reszta (agent UTRZYMAJ) → vault.[etap].
9. Flaga: wykonał=danaco_orchestrator, ognisko=[…], prowenancja_fresh=TRUE.
10. Log: danaco-tool-orchestrator-log(TAKEOVER, etap, ognisko, prowenancja_fresh, wynik).
11. Eksport: STAN 2 (kontynuacja pipeline lub finał Gate).
```

---

## 8. Reguły brzegowe i pułapki

| # | Reguła |
|---|---|
| TK-1 | Licznik FAIL jest **per moduł/sekcja**, nie per cały etap — 3 porażki różnych modułów ≠ takeover. |
| TK-2 | Takeover NIGDY nie dotyczy pętli sad (tam działa wzmocnienie linii, nie przejęcie). |
| TK-3 | `prowenancja_fresh = FALSE` = bezwzględna blokada eksportu (nie da się obejść). |
| TK-4 | W ognisku bramki 3 i 8 nie mają retry — FAIL = STAN 3 (error), nie kolejna próba. |
| TK-5 | Reszta etapu poza ogniskiem zachowuje autorstwo agenta (UTRZYMAJ) — orchestrator jej nie przepisuje. |
| TK-6 | Wynik takeover to zawsze STAN 2, niezależnie od jakości — przejęcie = sygnał awaryjny dla operatora. |

---

## 9. Treść learningowa — jak rozumieć takeover prawniczo

**Analogia kancelaryjna:** młodszy prawnik (agent) trzykrotnie oddaje wadliwy fragment
pisma — np. źle wyliczony termin do wniesienia zażalenia. Senior counsel (orchestrator)
nie przepisuje całego pisma od nowa (to byłoby marnotrawstwo i ryzyko nowych błędów), lecz
**bierze pióro tylko do tego jednego akapitu**, samodzielnie weryfikuje termin u źródła
(KPC + doręczenie), i wkleja poprawiony fragment. Reszta pisma — dobra robota młodszego —
zostaje.

**Pułapka „skoro przejmuję, to przejmę wszystko":** kuszące, ale błędne. Całościowe
przejęcie (a) niszczy poprawny dorobek, (b) mnoży powierzchnię błędu seniora, (c) zaciera
autorstwo merytoryczne. Chirurgiczność jest oszczędna i bezpieczniejsza.

**Pułapka recyklingu cytatu:** „agent już znalazł art. 394 KPC, użyję tego". Niebezpieczne
— jeśli agent poległ, jego cytat mógł być właśnie źródłem porażki (zły paragraf, nieaktualne
brzmienie). Świeże wywołanie bazy jest tańsze niż wpadka na rozprawie.

**Kontrprzykład poprawnego zachowania:** agent 3× FAIL na sekcji „orzecznictwo" w ratio.
Orchestrator: zostawia podstawy prawne i subsumpcję agenta (UTRZYMAJ), przejmuje TYLKO
sekcję orzecznictwa, dla każdego orzeczenia robi nowe `lex-szukaj` + `lex-wiernosc`
(pinpoint 1:1), traktuje bramki 3 i 8 jako STOP bez retry, eksportuje STAN 2 z
`prowenancja_fresh=TRUE`.

---

## 10. Powiązania

- `SKILL.md` — kompetencja #5 (takeover).
- `gate-system.md` — wagi bramek (normalne vs. takeover) i podzbiory per etap.
- `propagacja-porazki.md` — co, gdy takeover sam zawiedzie (STAN 3).
- `exit-states.md` — STAN 2 (orchestrator-za-agenta).
- `tools/danaco-tool-orchestrator-takeover.md` — implementacja narzędzia.
- `../contracts/danaco-contract-orchestrator.md` — SEKCJA 1 (KROK 4) i SEKCJA 3 (granica wobec PETL).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
