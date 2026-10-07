---
name: routing
description: >-
  Deterministyczna logika pierwszej decyzji orchestratora: rozpoznanie stanu sprawy i wybór ścieżki. Zawiera walidację integralności repo (hash, STAN 3 przy błędzie), kolejność rozpoznania wejścia (etap: > pusty vault > niepusty vault), trzy ścieżki (bazowa, delta z klasami A-E i regułą R6, pojedynczy etap), zasady inicjacji agenta z kontraktem, propagację PASS/FAIL, schemat ASCII decyzji, reguły brzegowe RT-1-RT-6 oraz przykłady i kontrprzykład błędnej klasyfikacji bazowa/delta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Logika Routingu `danaco*`

## 1. Cel i rola

Routing to **pierwsza decyzja orchestratora** w każdej sesji: rozpoznanie, **w jakim
stanie jest sprawa**, i dobór właściwej ścieżki wykonania. Od tej decyzji zależy cały
dalszy bieg — jaki kontrakt (delegatura bazowa vs. delta) otrzyma agent, jakie parametry,
jaka sekwencja etapów i jaki tryb eksportu.

Routing jest **deterministyczny** — przy identycznym wejściu zawsze ta sama ścieżka.
To wymóg audytowalności: orchestrator musi umieć uzasadnić, dlaczego potraktował sprawę
jako nową (bieg bazowy) a nie jako kontynuację (delta), bo od tego zależy m.in. czy uruchomiono
twardy warunek powrotu do akt (R6) i czy do agentów trafił opis zapalnika.

### Metodyka prawnicza

Rozróżnienie bieg bazowy/delta odpowiada realnej dychotomii pracy procesowej:
- **bieg bazowy** = przyjęcie nowej sprawy → pełna analiza od zera (właściwość, terminy, linia, pismo wszczynające).
- **delta** = sprawa w toku → reakcja na *zdarzenie procesowe* (nowy dowód, postanowienie sądu, bezczynność) bez budowania wszystkiego od nowa, lecz z **pełnym re-runem analitycznym** w świetle zapalnika.

Trzecia ścieżka (etap pojedynczy) to tryb **diagnostyczno-serwisowy** — operator chce
zweryfikować lub odświeżyć jeden etap bez przebiegu całego pipeline.

---

## 2. KROK 1 — Walidacja i odczyt repo

```
→ danaco-tool-sprawa-projekcja  → pobranie vault/index/log z VPS
→ danaco-tool-hash              → weryfikacja integralności (hash per dokument)
→ IF hash_mismatch:
      STOP → danaco-tool-orchestrator-log(ERROR integralność) → STAN 3
→ IF brak repo:
      danaco-tool-sprawa-init   → inicjacja pustej struktury → ŚCIEŻKA 1 (bazowa)
```

**Reguła brzegowa — integralność przed wszystkim:** jeśli hash któregokolwiek dokumentu
prawdy nie zgadza się z zapisanym, orchestrator **nie wykonuje routingu** — repo mogło
zostać uszkodzone lub zmodyfikowane poza systemem. Praca na zepsutych aktach = ryzyko
oparcia pisma na nieaktualnym/fałszywym stanie. Wynik: STAN 3 (error terminalny), wpis do
logu, brak PDF.

---

## 3. KROK 2 — Rozpoznanie stanu wejścia (kolejność deterministyczna)

Warunki sprawdzane **w tej kolejności** — pierwszy spełniony wygrywa:

```
Warunek 1: prompt zawiera "etap: [nazwa]"
   → ŚCIEŻKA 3 (pojedynczy etap)

Warunek 2: vault = null  LUB  ukończone_etapy = 0
   → ŚCIEŻKA 1 (bazowa / nowa sprawa)

Warunek 3: vault istnieje  AND  ukończone_etapy ≥ 1  AND  brak "etap:"
   → ŚCIEŻKA 2 (delta / sprawa w toku)
```

```
                 ┌────────────────────────────┐
   PROMPT  ─────►│ "etap:[nazwa]" w prompcie? │──TAK──► ŚCIEŻKA 3
                 └─────────────┬──────────────┘
                               │ NIE
                               ▼
                 ┌────────────────────────────┐
                 │ vault=null OR etapy=0 ?     │──TAK──► ŚCIEŻKA 1 (bazowa)
                 └─────────────┬──────────────┘
                               │ NIE
                               ▼
                 ┌────────────────────────────┐
                 │ vault∧etapy≥1 ∧ brak "etap:"│──TAK──► ŚCIEŻKA 2 (delta)
                 └────────────────────────────┘
```

**Dlaczego ta kolejność jest sztywna:** parametr `etap:` jest *jawną intencją operatora*
i ma pierwszeństwo (operator celowo chce jeden etap, niezależnie od stanu vault).
Dopiero przy jego braku rozstrzyga stan repo: pusty → nowa sprawa, niepusty → kontynuacja.
Odwrócenie kolejności mogłoby uruchomić pełny pipeline tam, gdzie operator chciał tylko
serwisu jednego etapu.

---

## 4. ŚCIEŻKA 1 — NOWA SPRAWA (wywołanie: `bazowe`)

```
Sekwencja:   case → akta → ratio → strategia ⇄ sad (max ×3) → redakcja
Kontrakty:   danaco-contract-[etap] — delegatura bazowa (CZĘŚĆ I) per etap
Zależności:  TWARDE (każdy etap zależy od poprzedniego)
Wywołanie:   orchestrator → danaco-agent-[etap] + kontrakt + "wywołanie: bazowe"
Propagacja porażki twardej: STOP → vault do punktu → log z adnotacją STOP
```

**Charakterystyka:** brak istniejącej analizy → orchestrator buduje sprawę od zera.
Każdy etap **musi** ukończyć się PASS, zanim ruszy następny (zależność twarda — patrz
`propagacja-porazki.md`), bo wynik poprzedniego jest wejściem kolejnego (np. ratio nie
ma czego subsumować, jeśli akta nie zrekonstruowały stanu faktycznego).

Parametry przekazywane agentowi w biegu bazowym:
```
{ dane_sprawy, vault_sections_read }
```

---

## 5. ŚCIEŻKA 2 — SPRAWA W TOKU (wywołanie: `delta` — `danaco-delta`)

```
Przygotowanie (orchestrator, przed inicjacją agentów):
  → danaco-tool-sprawa-diff        → delta vault (co się zmieniło)
  → danaco-tool-orchestrator-log   → ostatnia czynność i data (test stagnacji)
  → ustalenie opisu zapalnika      → string + klasa (A–E/otwarta) + cel_adwersaryjny

Sekwencja:   case → akta → ratio → strategia → sad → redakcja  (identyczna jak bazowa)
Kontrakty:   danaco-contract-[etap] — delegatura CZĘŚĆ II (delta) per etap
Wywołanie:   orchestrator nadaje "delta" KAŻDEMU agentowi
Zależności:  TWARDE (identycznie jak w biegu bazowym)
Moduły warunkowe (niezależne od re-runu): if/then per zdarzenie formalne
```

### Zapalnik — OTWARTY (nieenumeratywny)

> „COKOLWIEK nowego pojawi się w sprawie, wymagającego podjęcia czynności procesowej."

Orchestrator rozpoznaje zapalnik **szeroko** (nie klasyfikuje do zamkniętej listy).
Klasy A–E to **przykłady i parametry fokusu**, NIE taksonomia wyczerpująca:

| Klasa | Wyzwalacz | Cel adwersaryjny | Tryb wyniku |
|---|---|---|---|
| A | nowy materiał faktyczny/dowodowy | PRZECIWNIK | KORYGUJ / UZUPEŁNIJ |
| B | nowa argumentacja (bez dokumentu) | PRZECIWNIK | KORYGUJ / UZUPEŁNIJ |
| C | niekorzystne rozstrzygnięcie sądu | SĄD = nieformalny przeciwnik | DODATKOWY (zaskarżenie, wątek pionowy) |
| D | wątek równoległy (poziomy/pionowy) | PRZECIWNIK + zawisłość/res iudicata | DODATKOWY |
| E | stagnacja / bezczynność | SĄD / ORGAN = nieformalny przeciwnik | DODATKOWY (skarga na przewlekłość/bezczynność) |
| … | otwarte — per sytuacja | per sytuacja | per sytuacja |

**Determinizm odpowiedzi:** niezależnie od klasy, re-run jest **zawsze pełny** (wszystkie
etapy), o stałej strukturze. Klasa nie zawęża *które* etapy — przekazuje agentom jedynie
fokus adwersaryjny i tryb integracji wyniku.

### Twardy warunek powrotu do akt (R6 — kompetencja orchestratora, nie uznanie agenta)

```
v2 — TRÓJSTANOWY z domniemaniem FALSE:
  FALSE:     start od vault + streszczenia w danaco-index
  UNCERTAIN: shallow-scan akt → IF pokrycie OK: FALSE ; IF brak: → TRUE
  TRUE:      obligatoryjny powrót, gradacja:
               G1 skan nagłówkowy / G2 selektywne dokumenty / G3 pełna analiza akt
             klasa C (niekorzystny wyrok): ZAWSZE G3 — bez wyjątków
Filtr relacyjny PRZED testem: korelacja z danaco-index (shallow vs. full scan)
```

Szczegóły: `../stages/delta/twardy-warunek-akt.md`.

### Integracja wyników (per wynik agenta per etap)

```
UTRZYMAJ    → sekcja vault bez zmian; log("zweryfikowano, brak delty")
KORYGUJ     → sekcja zastąpiona; poprzednia archiwizowana
UZUPEŁNIJ   → sekcja powiększona (append) w tym samym wątku
DODATKOWY   → sekcja oryginalna nienaruszona + NOWA sekcja vault.[etap]_dodatkowy
WYCOFANIE   → oryginał UTRZYMAJ + sekcja wycofanie; STOP + eskalacja operatora (R5)
```

---

## 6. ŚCIEŻKA 3 — POJEDYNCZY ETAP

```
Identyfikacja: parametr "etap: [nazwa]" w prompcie
Wywołanie per wariant:
   IF vault/[etap] NIE istnieje → bazowe (pierwsza analiza etapu)
   IF vault/[etap] istnieje     → delta  (weryfikacja etapu)
Eksport: częściowy z adnotacją "etap pojedynczy — brak pipeline"
```

**Charakterystyka:** tryb serwisowy. Brak budowy całego pipeline; orchestrator inicjuje
jeden agent, ocenia go na **podzbiorze bramek właściwym dla tego etapu**, zapisuje wynik
i eksportuje częściowo. Zależności twarde nie obowiązują (nie ma łańcucha), ale orchestrator
**oznacza w logu**, że wynik jest cząstkowy i może być niespójny z resztą vault, jeśli
wcześniejsze etapy się zmieniły.

---

## 7. KROK 3 — Inicjacja agenta per etap

```
→ dobór:     danaco-agent-[etap]
→ kontrakt:  danaco-contract-[etap] + wywołanie: bazowe | delta
→ przekazanie parametrów:
     bazowe: { dane_sprawy, vault_sections_read }
     delta:  { opis_zapalnika, klasa, cel_adwersaryjny, sprawa_diff_output,
               vault_sections_read }
→ uprawnienia: READ vault/index/log  +  WRITE danaco-agent-vault
→ danaco-tool-orchestrator-log(START, agent, etap, wywołanie)
```

**Selekcja kontraktu (deterministyczna):**

| Wywołanie + podmiot | Kontrakt | Delegatura |
|---|---|---|
| bazowe + etap operacyjny | `danaco-contract-[etap]` | CZĘŚĆ I |
| delta + etap operacyjny | `danaco-contract-[etap]` | CZĘŚĆ II |
| kompetencje orchestratora | `danaco-contract-orchestrator` | (singleton, 6 sekcji) |

---

## 8. KROK 4 — Ocena agenta i propagacja

```
→ odczyt danaco-agent-vault po ukończeniu agenta
→ danaco-tool-gate-audyt (podzbiór bramek per etap — patrz gate-system.md)
→ PASS  → log → integracja do vault.[etap] → kolejny etap
→ FAIL  → retry max ×3 → po ×3: danaco-tool-orchestrator-takeover (STAN 2)
```

Propagacja porażki: szczegóły w `propagacja-porazki.md`.

```
TWARDA (B zależy od A) → STOP biegu → vault do punktu → log(STOP, przyczyna)
MIĘKKA / odroczenie    → CONTINUE → feralny etap = STAN 3, reszta normalna
                         IF wątpliwość: danaco-tool-orchestrator-checkpoint → operator
```

---

## 9. Schemat decyzyjny pełny (ASCII)

```
START
  │
  ▼ sprawa-projekcja + hash
  ├─ hash_mismatch ──────────────► STAN 3 (log ERROR)
  ├─ brak repo ──► sprawa-init ──► ŚCIEŻKA 1
  │
  ▼ rozpoznanie stanu wejścia
  ├─ "etap:" ──────────────────► ŚCIEŻKA 3 ─► [vault etapu?] ─► bazowe/delta etapu
  ├─ vault=null/etapy=0 ───────► ŚCIEŻKA 1 ─► pipeline bazowy
  └─ vault∧etapy≥1 ────────────► ŚCIEŻKA 2 ─► diff+zapalnik+R6 ─► pipeline delta
                                                    │
                                                    ▼
                          per etap: agent + kontrakt + wywołanie → Gate
                                                    │
                                  ┌─────────────────┼──────────────────┐
                                  ▼                 ▼                  ▼
                                PASS             FAIL ×3            sad PETL
                                  │                 │                  │
                          integracja vault    takeover (STAN 2)   BRONI/UPADA/PRZEBUDOWY
                                  │                 │                  │
                                  └────────► kolejny etap ◄───────────┘
                                                    │
                                                    ▼
                                            FINAŁ GATE 0–9
                                                    │
                                  ┌─────────────────┼──────────────────┐
                                  ▼                 ▼                  ▼
                            DOPUSZCZONE         DO POPRAWY         ZABLOKOWANE
                                  │                 │                  │
                              EKSPORT          wskazanie etapu     STOP (brak PDF)
                           KANAŁ 1 ║ KANAŁ 2    + ponowny finał
```

---

## 10. Reguły brzegowe routingu

| # | Reguła |
|---|---|
| RT-1 | Kolejność warunków jest sztywna: `etap:` > pusty vault > niepusty vault. |
| RT-2 | hash_mismatch zatrzymuje routing przed jakąkolwiek inicjacją agenta. |
| RT-3 | W delta KAŻDY agent dostaje wywołanie `delta` i opis zapalnika — nigdy mieszanka wywołań bazowe/delta w jednym przebiegu. |
| RT-4 | Determinizm jest w odpowiedzi (pełny re-run), nie w zapalniku (rozpoznanie szerokie). |
| RT-5 | ŚCIEŻKA 3 nie uruchamia łańcucha zależności twardych; eksport zawsze z adnotacją „etap pojedynczy". |
| RT-6 | Klasa C zawsze wymusza powrót do akt w gradacji G3 (pełna analiza) — bez wyjątków. |

---

## 11. Treść learningowa — jak myśleć o routingu

**Wzorzec 1 (bieg bazowy vs delta — pułapka „to ta sama sprawa, więc delta"):**
Jeśli vault istnieje, ale `ukończone_etapy = 0` (np. sprawa zainicjowana, lecz nigdy nie
analizowana), to **bieg bazowy**, nie delta. Delta wymaga *istniejącej, ukończonej analizy*, którą
można zróżnicować. Bez ukończonego etapu nie ma od czego liczyć delty.

**Wzorzec 2 (zapalnik klasy C):** Przyszło postanowienie odmowne sądu. Pokusą jest
potraktowanie tego jako „drobnej korekty". Błąd — to klasa C: SĄD staje się *nieformalnym
przeciwnikiem*, oryginalna linia (powód vs pozwany) zostaje UTRZYMANA jako zgodna, a system
buduje NOWĄ sekcję zaskarżeniową (wątek pionowy). I zawsze powrót do akt w G3.

**Kontrprzykład (czego NIE robić):** Operator pisze „etap: ratio" przy pustym vault.
Niepoprawne: uruchomić cały pipeline bazowy „bo brakuje case i akta". Poprawne: ŚCIEŻKA 3,
wariant bazowy etapu (vault/ratio nie istnieje), eksport częściowy z adnotacją i wpisem w
logu, że wynik jest cząstkowy i nieosadzony w pełnej analizie.

---

## 12. Powiązania

- `SKILL.md` — przegląd kompetencji orchestratora.
- `propagacja-porazki.md` — STOP vs CONTINUE (twarda/miękka zależność).
- `gate-system.md` — podzbiory bramek per etap.
- `takeover.md` — co po 3×FAIL.
- `../contracts/danaco-contract-orchestrator.md` — SEKCJA 1 (PIPELINE BAZOWY) i SEKCJA 4 (DELTA).
- `tools/danaco-tool-orchestrator-router.md` — implementacja narzędzia routingu.
- `learning/routing-logika.md` — rozszerzony materiał metodyczny.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
