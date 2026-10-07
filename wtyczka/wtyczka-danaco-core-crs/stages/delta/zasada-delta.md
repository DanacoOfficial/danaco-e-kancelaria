---
name: zasada-delta
description: >-
  Definiuje pięć rozłącznych trybów orzeczenia agenta w delcie: UTRZYMAJ, KORYGUJ, UZUPEŁNIJ,
  DODATKOWY oraz wprowadzone przez R5 WYCOFANIE (cięcie strat przy kumulatywnym spełnieniu czterech
  warunków i obligatoryjnej eskalacji do klienta). Opisuje zachowanie vault wg trybu, macierz typowych
  wariantów dla każdego etapu pipeline, powiązanie klas zapalnika A–E z domyślnym trybem oraz drzewo
  decyzyjne i kontrprzykłady pomagające agentowi poprawnie zakwalifikować zmianę sekcji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Zasada Delta — UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE

> Powiązania: [`SKILL.md`](SKILL.md) · [`agent.md`](agent.md) · [`pipeline-delta.md`](pipeline-delta.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md) · [`vault-schema.md`](vault-schema.md) · [`learning/wyniki-delta.md`](learning/wyniki-delta.md) · kontrakt: [`../../contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md) (4.7)

---

## 1. Pięć trybów wyniku (R5 dodaje WYCOFANIE jako 5. tryb)

Każdy agent delta orzeka — per swoją sekcję lub pod-tezę — **dokładnie jeden** z pięciu trybów.
Tryby są **rozłączne na poziomie sekcji**, ale różne sekcje jednego etapu mogą mieć różne tryby.

---

### UTRZYMAJ

```
Wcześniejszy wynik zgodny z nowymi okolicznościami; bez zmiany treści.
  → Wpis do danaco-log: "zweryfikowano [etap] — brak delty".
  → PDF: brak nowego artefaktu per etap. Paczka KANAŁ 2: vault / index / log.
```
**Sens.** To **jawne potwierdzenie**, że zmianę zweryfikowano i niczego nie ruszyła. UTRZYMAJ ≠
„nie sprawdziłem". To pełnoprawny wynik z audytowalnym śladem w dzienniku.

---

### KORYGUJ

```
Nowe okoliczności ZMIENIAJĄ wynik — sekcja vault zaktualizowana.
  → Nowa wersja sekcji; poprzednia zachowana (WERSJONOWANIE / archiwum).
  → Dotyczy KONKRETNEJ sekcji / tezy / oceny — NIE całości.
  → Wpis do danaco-log: "koryguj [etap] — sekcja: [lista]".
```
**Sens.** Stare było **błędne** w świetle nowego — zastępujemy, ale **archiwizujemy** poprzednią
wersję (ścieżka audytu, możliwość cofnięcia). Korekta jest **chirurgiczna** (sekcja/teza), nie hurtowa.

---

### UZUPEŁNIJ

```
Wynik się TRZYMA, ale materiał rozszerzony.
  → Sekcja vault dopisana ADDYTYWNIE (append) w TYM SAMYM wątku.
  → Nie zastępuje — DODAJE: nowe podstawy, nowe orzecznictwo, nowe argumenty.
  → Wpis do danaco-log: "uzupełnij [etap] — addytywne: [opis]".
```
**Sens.** Stare było **niepełne**, nie błędne. Dokładamy w obrębie tej samej tezy/linii. Klucze
sekcji rozszerzane, nie nadpisywane.

---

### DODATKOWY

```
Otworzono WĄTEK RÓWNOLEGŁY (poziomy lub pionowy).
  → Oryginał UTRZYMANY jako zgodny — NIE DOTKNIĘTY.
  → NOWA SEKCJA wyniku stricte dla wątku równoległego: vault.[etap]_dodatkowy.
  → Wpis do danaco-log: "dodatkowy [etap] — nowa sekcja: [opis]".
Typowe zapalniki:
  → niekorzystne rozstrzygnięcie sądu (PIONOWY — zaskarżenie; klasa C)
  → powiązane postępowanie (POZIOMY; klasa D)
  → stagnacja → skarga na przewlekłość (klasa E)
```
**Sens.** Powstaje **nowy front** (zaskarżenie, sprawa powiązana, skarga). Oryginalna linia żyje dalej
nietknięta; nowa linia ma własną sekcję. To kluczowe dla klasy C (DWA cele adwersaryjne — patrz
[`sad-jako-adwersarz.md`](sad-jako-adwersarz.md)).

---

### WYCOFANIE (piąty tryb — R5 — cięcie strat)

```
Kontynuacja postępowania jest dla klienta GORSZA niż zakończenie.
Warunki KUMULATYWNE (muszą zajść ŁĄCZNIE):
  (a) prognoza EV < 0 po uwzględnieniu profilu RYZYKA OGONA (R4)
  (b) linia wiodąca NIE przeszła PETL×3 i BRAK lepszych linii zapasowych
  (c) ryzyko res iudicata przy wycofaniu = ZARZĄDZALNE (art. 366 KPC)
  (d) operator ma prawo do wycofania:
        art. 203 §1 KPC — cofnięcie pozwu przed rozpoczęciem rozprawy (bez zgody pozwanego)
        art. 203 §2 KPC — cofnięcie po wdaniu się w spór → wymaga zgody pozwanego
        art. 391² §1 KPC — cofnięcie apelacji (środka odwoławczego)
Vault behavior:
  Oryginalna sekcja UTRZYMAJ +
  NOWA sekcja: { wycofanie: { podstawa: art.203§X / 391², uzasadnienie, skutki_res_iudicata } }
Produkt: pismo o cofnięcie pozwu / środka zaskarżenia (redakcja-delta) — DOPIERO PO DECYZJI KLIENTA.
WAŻNE: NIE automatyczne — orchestrator ESKALUJE:
       danaco-tool-orchestrator-checkpoint → Danaco Chat → decyzja klienta.
       Orchestrator NIE generuje pisma BEZ decyzji mocodawcy.
```
**Sens.** Sytuacja ekstremalna: dalsza walka jest **racjonalnie nieuzasadniona**. To **NIE decyzja
systemu** — to przygotowanie sekcji wycofania + **eskalacja do klienta**. Cofnięcie niesie skutki
materialnoprawne (powrót do stanu sprzed pozwu, ryzyko ponownego biegu przedawnienia, koszty
art. 203 §2–3 KPC) — wybór należy do mocodawcy.

---

## 2. Vault behavior per tryb (zwięzła macierz)

```
UTRZYMAJ    → brak zapisu per sekcja; ONLY log
KORYGUJ     → nadpisanie sekcji (nowa wersja; ARCHIWUM poprzedniej)
UZUPEŁNIJ   → append w sekcji (te same klucze rozszerzone)
DODATKOWY   → sekcja oryginalna NIENARUSZONA + nowa sekcja równoległa
WYCOFANIE   → UTRZYMAJ + nowa sekcja wycofanie + ESKALACJA operatora (STOP)
```

> **Kto pisze do `danaco-vault`:** wyłącznie **orchestrator** (integracja). Agent zapisuje wyłącznie
> do `danaco-agent-vault-delta` (orzeczenie trybu + uzasadnienie). MERGE i wersjonowanie = orchestrator.

---

## 3. Wynik per etap (macierz typowych wariantów)

| Etap | UTRZYMAJ | KORYGUJ | UZUPEŁNIJ | DODATKOWY |
|---|---|---|---|---|
| **case** | dane bez zmian | nowa instancja / sygn. / reżim | nowe terminy z zapalnika | korelacja z nowym postępowaniem |
| **akta** | brak nowych dok. | aktualizacja narracji per dok. | nowe dokumenty + streszczenia | analiza uzasadnienia sądu (klasa C) |
| **ratio** | kotwice aktualne | korekta podstawy / kotwicy | nowe zarzuty / argumenty | kotwice per zaskarżenie (klasa C) |
| **strategia** | linia aktualna | recalibration linii | nowa argumentacja | nowa linia per zaskarżenie / wątek poziomy |
| **sad** | linia niezmieniona | nowa teza per zmienioną linię | — | werdykt per linię zaskarżenia |
| **redakcja** | pismo niewymagane | korekta istniejącego | uzupełnienie pisma | nowe pismo per zapalnik |

> `sad` nie ma sensownego „UZUPEŁNIJ" — konfrontacja albo broni linię (UTRZYMAJ), albo wymusza nową
> tezę (KORYGUJ), albo dotyczy nowej linii (DODATKOWY).

---

## 4. Klasy zapalników a tryb wyniku (parametryzacja fokusu)

| Klasa | Wyzwalacz | Cel adwersaryjny | Typowy tryb |
|---|---|---|---|
| **A** | Nowy materiał faktyczny / dowodowy | PRZECIWNIK | KORYGUJ / UZUPEŁNIJ |
| **B** | Nowa argumentacja / linia | PRZECIWNIK | KORYGUJ / UZUPEŁNIJ |
| **C** | Niekorzystne rozstrzygnięcie sądu | **SĄD = przeciwnik** | DODATKOWY (pionowy); oryginał UTRZYMAJ |
| **D** | Wątek równoległy (poziomy / pionowy) | PRZECIWNIK + zawisłość / res iudicata | DODATKOWY; oryginał UTRZYMAJ |
| **E** | Stagnacja / bezczynność sądu / organu | **SĄD / ORGAN = przeciwnik** | DODATKOWY → skarga na przewlekłość |
| **…** | Cokolwiek nowego wym. czynności | Per sytuacja | Per sytuacja |

Zapalnik OTWARTY — klasy to PARAMETR (fokus), NIE zawężają etapów.
ZAWSZE pełny re-run: `case → akta → ratio → strategia → sad → redakcja`.

---

## 5. LEARNING — jak orzekać tryb

> **Drzewo decyzyjne (na poziomie sekcji):**
> ```
> Czy nowy fakt zmienia treść tej sekcji?
>   ├─ NIE  → UTRZYMAJ (wpis do log)
>   └─ TAK  → Czy zastępuje czy dokłada?
>             ├─ ZASTĘPUJE (stare błędne)        → KORYGUJ (archiwizuj poprzednią)
>             ├─ DOKŁADA (stare niepełne)        → UZUPEŁNIJ (append, ten sam wątek)
>             └─ OTWIERA NOWY FRONT              → DODATKOWY (oryginał UTRZYMAJ + nowa sekcja)
>                  └─ a jeśli front = "zakończ sprawę" i 4 warunki kumulatywne? → WYCOFANIE (eskalacja)
> ```

> **Kontrprzykład 1.** „Nowy dowód osłabia linię, więc UZUPEŁNIAM". BŁĄD — osłabienie/obalenie to
> KORYGUJ (zmiana oceny), nie UZUPEŁNIJ (dołożenie). UZUPEŁNIJ = wynik się trzyma.

> **Kontrprzykład 2.** „Niekorzystny wyrok → KORYGUJĘ starą linię". BŁĄD — to DODATKOWY: oryginał
> (vs. przeciwnik) zostaje, dochodzi wątek zaskarżenia (vs. sąd). Nie kasujesz dotychczasowej analizy.

> **Kontrprzykład 3.** „EV spadło, więc WYCOFANIE". BŁĄD — WYCOFANIE wymaga **wszystkich czterech**
> warunków kumulatywnych (a–d) i **eskalacji do klienta**. Sam ujemny EV nie wystarcza i nie upoważnia
> systemu do cofnięcia.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
