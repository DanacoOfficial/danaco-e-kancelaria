---
name: schema-kontraktow
description: >-
  Wzorzec strukturalny obowiązujący każdy kontrakt agenta etapu (danaco-contract-[etap].md):
  definiuje wymaganą strukturę dual-delegatura (bazowa/delta), konwencję statusu bramki
  DanacoGate, twardy warunek powrotu do akt (R6) i pięć kwalifikacji wyniku delty
  (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE). Zawiera też mapę, w którym
  kontrakcie każdy inwariant (R1–R10) i poprawka (P1–P9) jest operacyjnie zakodowany.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Wzorzec kontraktu dual-delegatura

> **Plik nadrzędny dla wszystkich kontraktów agentów w `contracts/`.** Definiuje
> obowiązkową strukturę, konwencję statusu bramki, twardy warunek powrotu do akt
> oraz katalog kwalifikacji wyniku delty. Każdy `danaco-contract-[etap].md` musi
> być z nim **strukturalnie zgodny w 100%**. Plik jest jednocześnie *learningowym*
> wprowadzeniem: tłumaczy DLACZEGO architektura jest dwudelegaturowa i jak agent
> ma rozumować, przechodząc między ścieżką BAZOWĄ a DELTA.

---

## 0. Po co istnieje ten wzorzec (warstwa metodyki)

System Danaco rozdziela **dwie rzeczywistości procesowe** jednej sprawy:

1. **BIEG BAZOWY** — sprawa świeża. Agent buduje stan od zera: ewidencjonuje, rekonstruuje,
   subsumuje, projektuje strategię. Nie ma się do czego odnieść poza aktami i prawem.
2. **DELTA** — sprawa w toku, do której wpadł **zapalnik** (nowy dokument, niekorzystny
   wyrok, stagnacja, zmiana prawa, decyzja klienta). Agent NIE pracuje od zera —
   pracuje **przyrostowo** względem zapisanego wcześniej wyniku, a jego zadaniem jest
   ocenić: czy poprzedni dorobek nadal **broni się**, czy wymaga korekty, uzupełnienia,
   rozszerzenia — albo czy linię trzeba **wycofać**.

To rozdzielenie nie jest kosmetyczne. W praktyce prawniczej **inaczej myśli się przy
sporządzaniu pozwu, a inaczej przy reakcji na pismo przeciwnika lub wyrok**. W biegu BAZOWYM
dominuje *konstrukcja* (zbudować spójną linię od normy do skutku). Przy DELTA dominuje
*rewizja* (sprawdzić, czy wpływ nowej okoliczności nie burzy fundamentu, i zareagować
chirurgicznie, nie przepisując całości). Jeden dokument kontraktu obejmuje oba tryby,
bo **to ten sam agent, ten sam etap, ta sama metodyka** — zmienia się tylko punkt
wyjścia i cel poznawczy.

**Zasada naczelna systemu (inwariant):**

```
1 KONTRAKT  =  1 AGENT  =  1 ETAP  =  1 DOKUMENT z 2 DELEGATURAMI
              ────────────────────────────────────────────────
              CZĘŚĆ I  — delegatura BAZOWA (nowa sprawa)
              CZĘŚĆ II — delegatura DELTA  (sprawa w toku, danaco-delta)
```

**Dwie ścieżki, jedna infrastruktura.** Bieg BAZOWY i DELTA korzystają z tych samych plików
prawdy (`danaco-vault`, `danaco-index`, `danaco-log`), tych samych narzędzi MCP, tych
samych bramek `DanacoGate 0–9`. Różni je wyłącznie *delegatura* — sekcja kontraktu,
którą orchestrator aktywuje, nadając wywołanie `bazowe` albo `delta`.

---

## 1. STRUKTURA OBOWIĄZKOWA KAŻDEGO KONTRAKTU DUAL

Diagram obrazuje wymagane sekcje i ich kolejność. Każdy `danaco-contract-[etap].md`
musi zawierać WSZYSTKIE bloki (jeśli blok nie ma zastosowania, podaje się jawnie:
„nie dotyczy — uzasadnienie”, nigdy się go nie pomija milcząco):

```
┌──────────────────────────────────────────────────────────────────┐
│ NAGŁÓWEK                                                          │
│   Etap · Agent · Vault roboczy · Pipeline · Bramki · Zależność   │
├──────────────────────────────────────────────────────────────────┤
│ CZĘŚĆ I — DELEGATURA BAZOWA ETAPU                                │
│   ① Warunek wejścia (bazowe)                                     │
│   ② Specyfikacja wejścia (z promptu / z VPS / inicjacja)        │
│   ③ Moduły operacyjne M1…MN                                     │
│        per moduł:  Cel · Skille · Narzędzia · Bramki            │
│   ④ Specyfikacja wyjścia (danaco-agent-vault + index + PDF)     │
│   ⑤ Bramki finalne delegatury bazowej (nr/przedmiot/waga)       │
├──────────────────────────────────────────────────────────────────┤
│ CZĘŚĆ II — DELEGATURA DELTA ETAPU                               │
│   ① Warunek wejścia (delta)                                     │
│   ② KROK 0 (OBOWIĄZKOWY): READ poprzedniego wyniku + zapalnik   │
│   ③ TWARDY WARUNEK POWROTU DO AKT (if/then — nie uznanie agenta)│
│   ④ Zadania delta per moduł (weryfikacja, nie budowa od zera)   │
│   ⑤ Wyniki delta: UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE│
│   ⑥ Vault roboczy: danaco-agent-vault-delta (WRITE, per sesja)  │
│   ⑦ Bramki finalne delegatury delta (na sekcjach zmienionych)   │
├──────────────────────────────────────────────────────────────────┤
│ STOPKA (metryczka v1.0 + zasada + linki sąsiadów)               │
└──────────────────────────────────────────────────────────────────┘
```

### 1.1 NAGŁÓWEK — pola obowiązkowe

| Pole | Treść |
|---|---|
| Etap | nazwa kanoniczna `danaco-[etap]` |
| Agent | `danaco-agent-[etap]` |
| Vault roboczy | `danaco-agent-vault` (sekcja: `[etap]`) |
| Pipeline | SEKWENCYJNY / RÓWNOLEGŁY + liczba modułów |
| Bramki | numery `DanacoGate` weryfikowane na tym etapie |
| Pozycja w sekwencji | miejsce w pipeline bazowym `case→akta→ratio→strategia⇄sad→redakcja` |
| Zależność | TWARDA (czyta vault poprzednika) / BRAK |

---

## 2. KONWENCJA STATUSU BRAMKI (`DanacoGate 0–9`)

Każda bramka zwraca dokładnie jeden z trzech statusów. **Nie wolno symulować PASS.**

| Status | Znaczenie | Skutek |
|---|---|---|
| **PASS** | Warunek bramki spełniony | Etap kontynuuje; sekcja wchodzi do eksportu |
| **FAIL** | Warunek niespełniony | **Retry agenta (max ×3)** → po 3. FAIL: takeover chirurgiczny (R2) |
| **POMINIĘTA** | Brak danych do oceny (np. brak portfolio-indeksu, moduł warunkowy nieaktywny) | Etap kontynuuje, ale sekcja niesie **jawną adnotację z przyczyną**; NIGDY nie udaje PASS |

**Reguła brzegowa — bramka KRYTYCZNA vs. Wysoka:**

```
KRYTYCZNA  → FAIL = STOP etapu lub STOP eksportu (np. bramka 0 reżim, 1 terminy,
             2 pokrycie dowodowe, 3 prowenancja cytatu). Bez naprawy nie ma wyjścia.
Wysoka     → FAIL = retry agenta; po wyczerpaniu retry: flaga "[DO WERYFIKACJI]"
             (np. bramka 7 spójność grafu, 8 wierność cytatu).
```

**Reguła 3-strike → TAKEOVER CHIRURGICZNY (R2):** po 3 statusach FAIL na bramce
krytycznej **orchestrator przejmuje rolę agenta wyłącznie w zakresie wadliwej sekcji**
(nie całego etapu), wykonuje ją wg kontraktu i oznacza wynik jako **STAN 2**
(orchestrator-za-agenta, flaga UX). Takeover NIGDY nie jest całościowy.

```
 agent  ──FAIL①──▶ retry ──FAIL②──▶ retry ──FAIL③──▶  ORCHESTRATOR
                                                       (tylko wadliwa sekcja)
                                                       → STAN 2 (flaga UX)
```

---

## 3. TWARDY WARUNEK POWROTU DO AKT (R6 — v2 + filtr relacyjny)

To jest **serce delegatury delta** i jeden z nienaruszalnych inwariantów. Decyzja,
czy agent musi wrócić do surowych akt, **NIE należy do agenta** — jest *twarda*,
zakodowana w kontrakcie jako reguła if/then. Powód metodyczny: agent działający „na
skróty” z samego vault i streszczeń utrwala wcześniejsze błędy i przeoczenia. Akta to
jedyne źródło prawdy faktów; vault to jego *projekcja*, która może być niepełna.

```
DOMYŚLNIE (domniemanie FALSE):
    agent startuje od bieżącego stanu danaco-vault + streszczeń z danaco-index

FILTR RELACYJNY (PRZED testem twardego warunku):
    korelacja zapalnika z danaco-index → czy okoliczność dotyka dokumentów,
    których streszczenia są płytkie / brakujące? (shallow vs. full scan)

TEST TRÓJSTANOWY (v2 — z domniemaniem FALSE):
    FALSE      → start od vault + streszczenia danaco-index (brak powrotu)
    UNCERTAIN  → shallow-scan akt → IF pokrycie OK: FALSE ; IF brak: → TRUE
    TRUE       → OBLIGATORYJNY powrót do akt, z gradacją:
                   G1: skan nagłówkowy dokumentów
                   G2: selektywne dokumenty wskazane przez zapalnik
                   G3: pełna analiza akt
                 klasa C (niekorzystny wyrok): ZAWSZE G3 — bez wyjątków

GDY TRUE (procedura powrotu — pełna głębia):
    → danaco-tool-pdf-tekst + danaco-tool-ocr-pdf → pełne akta
    → deep analyze (danaco-tool-compas + danaco-tool-diagnostic)
    → 3-krotne warstwowe filtrowanie każdego zdania każdego wątku
    → dekonstrukcja do pojedynczego przecinka
    → CEL: wyciągnięcie wszystkiego, co może OBALIĆ negatywny skutek procesowy

DECYZJA NIE NALEŻY DO AGENTA — jest twarda w kontrakcie (if/then).
Szczegóły operacyjne: ../stages/delta/twardy-warunek-akt.md
```

**Dlaczego trójstanowy, a nie binarny (learning):** binarny test (powrót / brak
powrotu) prowadzi do dwóch patologii — albo agent zawsze wraca (kosztowne, wolne,
zbędne przy drobnym zapalniku), albo nigdy nie wraca (ryzyko utrwalenia luki). Stan
`UNCERTAIN` wprowadza tani *shallow-scan* jako rozstrzygający: jeśli płytki skan
potwierdza, że streszczenia pokrywają zapalnik — zostajemy przy FALSE; jeśli pokazuje
lukę — eskalujemy do TRUE. To realizuje regułę „minimalnej wystarczającej głębi”.

---

## 4. KWALIFIKACJE WYNIKU DELTY (5 trybów — R5 dodaje WYCOFANIE)

Każdy agent w delegaturze delta kończy pracę, przypisując każdej dotkniętej sekcji
vault **dokładnie jedną** z pięciu kwalifikacji. Orchestrator integruje wynik wg
reguł merge:

| Kwalifikacja | Kiedy | Operacja na vault | Eskalacja |
|---|---|---|---|
| **UTRZYMAJ** | Sekcja nadal aktualna; zapalnik bez wpływu | Bez zmian; tylko wpis log „zweryfikowano, brak delty” | — |
| **KORYGUJ** | Konkretna sekcja stała się nieaktualna | Sekcja zastąpiona; poprzednia → archiwum | — |
| **UZUPEŁNIJ** | Nowe dane *additive* (nowe terminy, nowy dokument) | Append w tym samym wątku | — |
| **DODATKOWY** | Powstaje NOWY byt obok istniejącego | Sekcja oryginalna nietknięta + nowa `vault.[etap]_dodatkowy` | — |
| **WYCOFANIE** (R5) | Linia upadła i nie ma zapasowej | Oryginał **UTRZYMAJ** + nowa sekcja `wycofanie`; **STOP** | **Obligatoryjna**: `danaco-tool-orchestrator-checkpoint` → decyzja klienta |

**WYCOFANIE — warunki kumulatywne (wszystkie naraz):**

```
EV < 0  (ujemna wartość oczekiwana linii — model siły, P8)
   ∧  3× FAIL w pętli PETL sad bez dostępnej linii zapasowej
   ∧  res iudicata zarządzalna (przeszkoda formalna, której nie da się obejść)
   ⇒  WYCOFANIE = 5. tryb delty
       → oryginał zachowany (UTRZYMAJ), nowa sekcja wycofanie z uzasadnieniem
       → STOP pipeline + eskalacja operatora (decyzja należy do klienta, nie systemu)
```

WYCOFANIE NIE jest „przegraną” systemu — to **uczciwa rekomendacja prawnicza**, że
dalsze prowadzenie linii naraża klienta na koszty bez perspektywy wyniku. Lepiej
zarekomendować ugodę/odstąpienie niż generować pismo skazane na oddalenie.

---

## 5. KROK 0 delegatury delta (obowiązkowy, przed każdym modułem)

```
1. READ danaco-vault (sekcja: [etap]) — poprzedni wynik agenta
2. READ opis_zapalnika z promptu orchestratora
3. READ klasa_zapalnika (A–E lub otwarta) + cel_adwersaryjny (PRZECIWNIK/SĄD/ORGAN)
4. TEST twardego warunku powrotu do akt (§3) → FALSE / UNCERTAIN / TRUE
5. (etapy z LEX — np. ratio) Sentinel M0: GO/NO-GO przed jakąkolwiek pracą
```

**Zapalnik jest OTWARTY (inwariant).** Klasy A–E to *przykłady fokusu*, nie zamknięta
taksonomia. Agent musi obsłużyć także zapalnik spoza klas — wówczas `cel_adwersaryjny`
i `opis_zapalnika` z promptu orchestratora są jedynym parametrem ukierunkowania.

---

## 6. R-SERIE i P-POPRAWKI — gdzie wybrzmiewają w kontraktach (mapa)

Wzorzec wskazuje, w którym kontrakcie dana reguła musi być zakodowana operacyjnie
(nie tylko wzmiankowana):

| Reguła | Pełna nazwa | Gdzie zakodowana |
|---|---|---|
| R1 | SENTINEL-TEMPORALNY | ratio M0/M1/M4 (tempus regit actum, twarda FAIL) |
| R2 | TAKEOVER-CHIRURGICZNY | każdy kontrakt (§2 — po 3× FAIL) |
| R3 | PINPOINT-ADWERSARYJNY | akta M4 (każda hipoteza), ratio M2 (cytaty) |
| R4 | RYZYKO-OGONA | strategia (EV); odbicie w WYCOFANIE |
| R5 | WYCOFANIE (5. tryb delty) | każdy kontrakt (§4) |
| R6 | TWARDY-WARUNEK-v2 + FILTR-RELACYJNY | każdy kontrakt (§3) |
| R7 | RANKING-SIŁY-KONTEKSTOWY | ratio M2 (hierarchia orzecznictwa per reżim) |
| R8 | PRZESIANIE-DWUTOROWE + DZIENNIK | orchestrator (synteza artefaktu) |
| R9 | WALIDACJA-PROCESOWA | ratio M0 (gate aktualności + DEADLINE-GATE) |
| R10 | ARMATA-SALWA | strategia (produkcja armaty — akta M4 BLOK C) · **sad** (bramki 3+8 armaty weryfikowane przez orchestratora PRZED PETL — BLOKADA STOP; zakodowane w `danaco-contract-sad.md` §2 i §4) |
| P1 | Silnik hipotezy obalającej wiarygodność | **akta M4 BLOK B** (`danaco-tool-korelacje`) |
| P2 | Progi ilościowe egzekwowane | akta M3 (≥30/15/5/18/3), ratio M1/M2/M4 |
| P3 | OCENA case M4 | **case M4** (osąd, nie inwentaryzacja) |
| P4 | Pary adwersaryjne v7 | akta M4 BLOK A (6 wymiarów × para) |
| P5 | Most argumentacyjny | ratio M2 (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM) |
| P6 | Macierz reżim×podstawa | ratio M1/M2 |
| P7 | PETL koniunkcja (a)–(d) | sad (pętla konfrontacji) |
| P8 | Formuła S = 0.4·min(ogniwa) + 0.6·EV | strategia (ranking linii) |
| P9 | Macierz etap×artefakt | orchestrator + redakcja |

---

## 7. Reguły brzegowe i pułapki (learning)

1. **Bramka POMINIĘTA ≠ PASS.** Najczęstszy błąd: agent „przechodzi” bramkę 7 przy
   braku portfolio-indeksu, oznaczając PASS. To fałsz — status musi brzmieć POMINIĘTA
   z przyczyną. Audyt orchestratora wyłapuje udawane PASS.
2. **Delta nie buduje od zera.** Jeśli agent w delegaturze delta odtwarza cały bieg
   bazowy, łamie zasadę przyrostowości i marnuje konfrontację z poprzednim dorobkiem.
3. **Twardy warunek to nie sugestia.** Agent nie ma kompetencji „uznać”, że powrót do
   akt jest zbędny — gdy test daje TRUE (lub klasa C), powrót jest obligatoryjny.
4. **Jeden autor merytoryczny.** Pole `wykonał:` (agent / orchestrator) wskazuje, kto
   *wykonał etap*. Autorem **artefaktu** zawsze jest orchestrator (synteza przesianych
   wyników — R8). Nie mylić ról.
5. **Vault roboczy delta jest osobny.** `danaco-agent-vault-delta` (WRITE, nowy per
   sesja) NIE nadpisuje wyniku bazowego. Integracja do `danaco-vault` to kompetencja
   orchestratora (poprzednia wersja + delta wg reguł merge).
6. **Sekcja vault-sad nienadpisywalna per iteracja.** W pętli PETL każda iteracja
   pisze nowy rekord (`iteracja_N`), nigdy nie kasuje poprzedniej — to materiał audytu.
   Dotyczy zarówno serii `iteracja_N` (bieg bazowy) jak `iteracja_delta_N` (delta); poprzednie
   iteracje bazowe pozostają nienaruszalne przy nowych iteracjach delta (APPEND-ONLY).

---

## 8. Powiązania

- Master: [`danaco-contract-orchestrator.md`](danaco-contract-orchestrator.md) — arbiter, właściciel plików prawdy, jedyny eksporter.
- Kontrakty agentów (zgodne z tym wzorcem):
  [`danaco-contract-case.md`](danaco-contract-case.md) ·
  [`danaco-contract-akta.md`](danaco-contract-akta.md) ·
  [`danaco-contract-ratio.md`](danaco-contract-ratio.md) ·
  [`danaco-contract-strategia.md`](danaco-contract-strategia.md) ·
  [`danaco-contract-sad.md`](danaco-contract-sad.md) ·
  [`danaco-contract-redakcja.md`](danaco-contract-redakcja.md)
- Delta: [`../stages/delta/twardy-warunek-akt.md`](../stages/delta/twardy-warunek-akt.md) · [`../stages/delta/zapalnik.md`](../stages/delta/zapalnik.md) · [`../stages/delta/zasada-delta.md`](../stages/delta/zasada-delta.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
