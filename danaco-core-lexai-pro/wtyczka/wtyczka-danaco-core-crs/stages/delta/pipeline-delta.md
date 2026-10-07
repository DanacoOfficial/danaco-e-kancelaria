---
name: pipeline-delta
description: >-
  Opis deterministycznej i zawsze pełnej sekwencji re-runu delta (case-akta-ratio-strategia z pętlą
  sad PETL x3 do redakcji) oraz zasady, że klasa zapalnika zmienia fokus i cel adwersaryjny, nie
  zakres etapów. Dla każdego etapu podaje wejście, krok zero (odczyt poprzedniego wyniku i warunku
  akt), zadania delta ze szczególnym warunkiem dla klasy C i stagnacji, pięć trybów wyniku, bramki
  oraz sekcję vault. Zamyka integracją wyniku przez orchestratora i kontrprzykładem selektywnego re-runu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Pipeline Delta — Sekwencja Re-runu per Etap (zadania DELTA)

> Powiązania: [`SKILL.md`](SKILL.md) · [`agent.md`](agent.md) · [`zasada-delta.md`](zasada-delta.md) · [`twardy-warunek-akt.md`](twardy-warunek-akt.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md) · [`stagnacja-procesowa.md`](stagnacja-procesowa.md) · kontrakt: [`../../contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md) (4.6)

---

## 1. Sekwencja (ZAWSZE pełna)

```
case-delta → akta-delta → ratio-delta → strategia-delta ⇄ sad-delta (PETL×3) → redakcja-delta
```

Re-run jest **deterministyczny i pełny** niezależnie od klasy zapalnika. Klasa zmienia **fokus** i
**cel adwersaryjny**, nie zakres. Wynik każdego etapu: jeden z 5 trybów
(UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE) — patrz [`zasada-delta.md`](zasada-delta.md).

```
┌────────────┐   ┌────────────┐   ┌────────────┐   ┌────────────┐   ┌────────────┐
│ case-delta │──►│ akta-delta │──►│ ratio-delta│──►│ strategia  │◄═►│  sad-delta │──► redakcja-delta
│ reżim/term.│   │ dok./narr. │   │ kotwice    │   │   -delta   │   │  PETL×3    │       pismo
└────────────┘   └────────────┘   └────────────┘   └────────────┘   └────────────┘
   KROK 0 obligatoryjny w KAŻDYM etapie (READ poprzedni wynik + zapalnik + warunek akt)
```

---

## 2. case-delta

```
WEJŚCIE:  opis_zapalnika, klasa, sprawa_diff, vault.case
KROK 0:   READ vault.case + zapalnik + warunek akt (FALSE/UNCERTAIN/TRUE)
ZADANIA DELTA:
  → weryfikacja danych ewidencyjnych (strony, sygnatury, sąd) wobec zapalnika
  → nowe TERMINY procesowe z zapalnika (nowy dokument = nowe terminy)
  → weryfikacja właściwości i REŻIMU: czy zapalnik nie zmienia reżimu/instancji
    (środek zaskarżenia = inna instancja → bramka 0 KRYTYCZNA)
  WARUNEK SZCZEGÓLNY — zapalnik = STAGNACJA (klasa E):
  → obliczenie czasu bezczynności (porównanie dat z danaco-log)
  → identyfikacja właściwego trybu skargi:
        ustawa z 17.06.2004 (sąd) / KPA art. 37 ponaglenie / PPSA art. 55 (sądowoadm.)
  → weryfikacja zachowania terminu wniesienia skargi na przewlekłość
WYNIK:    UTRZYMAJ (dane/właściwość/reżim bez zmian) / KORYGUJ (nowa instancja)
          / UZUPEŁNIJ (nowe terminy + dane per zapalnik)
BRAMKI:   0 reżim (jeśli zmieniony — KRYTYCZNA) · 1 terminy (nowe — KRYTYCZNA) · 7 graf (Wysoka)
VAULT:    danaco-agent-vault-delta (sekcja delta-case)
```

---

## 3. akta-delta

```
WEJŚCIE:  opis_zapalnika, klasa, sprawa_diff, vault.akta, warunek akt
KROK 0 + TWARDY WARUNEK: jeśli TRUE → gradacja G1/G2/G3 (G3 dla klasy C)
ZADANIA DELTA:
  → wczytanie i streszczenie NOWYCH dokumentów (per zapalnik)
  → aktualizacja narracji faktów / osi czasu, jeśli nowy materiał zmienia chronologię
  WARUNEK SZCZEGÓLNY — klasa C (niekorzystny wyrok/postanowienie):
  → uzasadnienie sądu analizowane jako NARRACJA ADWERSARYJNA — 6-wymiarowa dekompozycja
    (FAKTYCZNY/PRAWNY/DOWODOWY/CHRONOLOGICZNY/PODMIOTOWY/CELOWOŚCIOWY) — patrz sad-jako-adwersarz.md
WYNIK:    UTRZYMAJ (brak nowych dok.) / KORYGUJ (narracja per dok.)
          / UZUPEŁNIJ (nowe dok. + streszczenia) / DODATKOWY (analiza uzasadnienia sądu — klasa C)
BRAMKI:   2 pokrycie dowodowe (KRYTYCZNA — twardy warunek) · 7 graf
VAULT:    danaco-agent-vault-delta (sekcja delta-akta)
```

---

## 4. ratio-delta

```
WEJŚCIE:  opis_zapalnika, klasa, vault.ratio, vault.akta(delta), cel_adwersaryjny
ZADANIA DELTA:
  → weryfikacja KOTWIC 5-elementowych (norma/próg/fakt/dowód/skutek) wobec nowego materiału
  → nowe zarzuty / podstawy prawne (cytat 1:1 z bazy LEX — bramka 3)
  WARUNEK SZCZEGÓLNY — klasa C (sąd = adwersarz):
  → identyfikacja UCHYBIEŃ PRAWNYCH sądu:
        naruszenie prawa materialnego (błędna wykładnia / pominięcie normy)
        naruszenie prawa procesowego (art. 379 KPC — nieważność / inne uchybienia)
        błąd w ustaleniach faktycznych (sprzeczność z materiałem dowodowym)
  → kotwica 5-elementowa PER KAŻDY potencjalny zarzut zaskarżenia
  → ranking uchybień wg wagi i szansy skuteczności zarzutu
WYNIK:    UTRZYMAJ (kotwice aktualne) / KORYGUJ (korekta podstawy/kotwicy)
          / UZUPEŁNIJ (nowe zarzuty) / DODATKOWY (kotwice per zaskarżenie — klasa C)
BRAMKI:   3 prowenancja cytatu (KRYTYCZNA) · 7 graf · 8 (jeśli wpływ na kalibrację)
VAULT:    danaco-agent-vault-delta (sekcja delta-ratio)
```

---

## 5. strategia-delta ⇄ sad-delta (pętla PETL×3)

```
WEJŚCIE:  vault.strategia, vault.ratio(delta), cel_adwersaryjny, klasa
strategia-delta:
  → recalibration linii wiodącej i zapasowych w świetle nowego materiału
  → most argumentacyjny: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM (orzecznictwo z LEX)
  → model siły linii: S = 0.4·min(ogniwa) + 0.6·EV (geom-EV) (P8)
  WARUNEK SZCZEGÓLNY — klasa C:
  → NOWA linia per zaskarżenie (tryb DODATKOWY):
        kontrargumentacja = obrona wyroku przez sąd II instancji
        armata = najsilniejszy zarzut zaskarżenia (R10)
        prognoza: utrzymanie / zmiana / uchylenie per środek zaskarżenia

sad-delta (PETL×3 — jak w biegu bazowym, SEKCJA 3 kontraktu):
  → teza obalająca; werdykt: BRONI SIĘ / UPADA / DO PRZEBUDOWY
  → FAIL = ≥80% przekonania o obaleniu; koniunkcja warunków (a)–(d)
  → vault sad-delta: seria iteracja_delta_N — NIENADPISYWALNA per iteracja
  WARUNEK SZCZEGÓLNY — klasa C:
  → teza obalająca = replika sądu II instancji na zarzuty zaskarżenia
  → werdykt per linię zaskarżenia

PĘTLA: strategia-delta ⇄ sad-delta ×3
  IF po 3× linia nadal UPADA i brak linii zapasowej → kandydat do WYCOFANIA (R5):
     test warunków kumulatywnych (a)–(d) → IF spełnione → eskalacja operatora (checkpoint)
WYNIK strategia: UTRZYMAJ / KORYGUJ (recalibration) / UZUPEŁNIJ / DODATKOWY (nowa linia)
WYNIK sad:       UTRZYMAJ / KORYGUJ (nowa teza) / DODATKOWY (werdykt per zaskarżenie)
BRAMKI:   7 graf · 9 spójność strategii · 8 kalibracja (KRYTYCZNA w sad)
VAULT:    danaco-agent-vault-delta (sekcje delta-strategia, delta-sad / iteracja_delta_N)
```

---

## 6. redakcja-delta

```
WEJŚCIE:  vault wszystkich poprzednich etapów delta, klasa, cel_adwersaryjny
ZADANIA DELTA:
  → READ wyniki wszystkich poprzednich etapów delta z danaco-agent-vault-delta
  → typ pisma per zapalnik:
        klasa A/B → pismo przygotowawcze / replika / wniosek dowodowy
        klasa C   → apelacja (art. 367 KPC) / zażalenie (art. 394 KPC) / skarga kasacyjna / skarga do WSA
        klasa D   → pismo w wątku powiązanym (zarzut zawisłości/res iudicata)
        klasa E   → skarga na przewlekłość / ponaglenie / skarga na bezczynność
        WYCOFANIE → pismo o cofnięcie pozwu/środka (TYLKO po decyzji klienta — checkpoint)
  → zarzuty: format 3-elementowy per uchybienie sądu (klasa C)
  → studio_analiza_prawna: TAK (wyłącznie redakcja)
WYNIK:    UTRZYMAJ (pismo niewymagane) / KORYGUJ (korekta istniejącego)
          / UZUPEŁNIJ (uzupełnienie pisma) / DODATKOWY (nowe pismo per zapalnik)
BRAMKI:   1 terminy · 2 pokrycie · 4 styl · 5 kompletność pisma · 6 prowenancja finalna · 8 kalibracja
VAULT:    danaco-agent-vault-delta (sekcja delta-redakcja)
```

---

## 7. Integracja (orchestrator po pipeline)

```
Per etap orchestrator stosuje tryb wyniku do danaco-vault (5 trybów — zasada-delta.md §2):
  UTRZYMAJ → only log    KORYGUJ → nadpis + archiwum    UZUPEŁNIJ → append
  DODATKOWY → nowa sekcja [etap]_dodatkowy    WYCOFANIE → +sekcja wycofanie + eskalacja
MERGE: danaco-vault (nowa wersja) = poprzednia + delta
LOG:   1 wpis per eksport (NIEUSUWALNY)        INDEX: aktualizacja IF nowe dokumenty
```

---

## 8. LEARNING — dlaczego pełny re-run, nie selektywny

> **Wzorzec.** Nowy fakt rzadko „uderza" tylko w jeden etap. Nowy dokument (akta) może zmienić kotwicę
> (ratio), ta — kolejność linii (strategia), a to — wynik konfrontacji (sad) i typ pisma (redakcja).
> Selektywny re-run grozi **niespójnością** między etapami.

> **Kontrprzykład.** „Zapalnik dotyczy terminu, więc puszczam tylko case-delta". BŁĄD — nowy termin
> może wymusić zmianę kolejności pism (strategia) i przyspieszenie redakcji; pominięcie tych etapów
> daje vault wewnętrznie sprzeczny. Re-run jest pełny — zawsze.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
