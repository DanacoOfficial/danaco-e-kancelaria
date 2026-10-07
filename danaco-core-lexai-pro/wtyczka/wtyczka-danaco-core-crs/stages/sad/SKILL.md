---
name: danaco-sad
description: >-
  Piąty etap pipeline (case → akta → ratio → strategia ⇄ sad → redakcja), uruchamiany po danaco-strategia — próbny sąd, red team własnej argumentacji. Testuje linię wiodącą na zniszczenie, zanim zrobi to prawdziwy sąd: agent buduje jeden cios 4-elementowy (kontrteza/ognisko/podstawa/skutek) w punkt nośny pisma, a orchestrator ocenia go binarnie w PETL×3 (≥80% przekonania = FAIL). Werdykt: BRONI SIĘ / UPADA / DO PRZEBUDOWY. Bramki: 7, 9. PASS otwiera redakcję, FAIL zawraca do strategii.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-SAD — Próbny Sąd (Pętla Ewaluacji Tezy Linii, PETL×3)

> Kontrakt źródłowy: [`../../contracts/danaco-contract-sad.md`](../../contracts/danaco-contract-sad.md)
> Master zarządzający pętlą: [`../../contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md) — SEKCJA 3.

---

## Cel etapu

Etap **sad** odgrywa rolę **adwersarza** — najgroźniejszego przeciwnika, sędziego sceptyka i strony przeciwnej w jednym — i próbuje **obalić linię wiodącą jednym celnym ciosem**, zanim zrobi to prawdziwy sąd na sali rozpraw. Produktem jest **werdykt konfrontacji** (BRONI SIĘ / UPADA / DO PRZEBUDOWY) zapisany w nienadpisywalnym `danaco-agent-vault-sad`, kierowany do orchestratora jako warunek przejścia do redakcji.

To jest **piąte ogniwo sekwencji bazowej** i jedyne, które **nie buduje** sprawy, lecz **testuje ją na zniszczenie**. Filozofia jest brutalnie pragmatyczna: lepiej, by linia upadła **tu**, w bezpiecznym środowisku, gdzie można ją wzmocnić, niż **tam**, w sądzie, gdzie przegrana jest ostateczna.

```
   strategia (buduje + uzbraja linię)
        │  linia_wiodaca + armata  (WEJŚCIE A)
        ▼
 ┌──────────────────────────────────────────────┐
 │  SAD — symulacja konfrontacyjna (red team)   │
 │  M1 punkt nośny → M2 cios 4-elem. → werdykt  │
 └──────────────────────────────────────────────┘
        │  PASS (BRONI SIĘ)        │  FAIL (UPADA / DO PRZEBUDOWY)
        ▼                          ▼
    redakcja            orchestrator UJAWNIA tezę → strategia wzmacnia
                        (iteracja N+1, max ×3 — pętla sad ⇄ strategia)
```

---

## Cztery cechy konstytutywne etapu

| Cecha | Treść | Dlaczego (metodyka) |
|---|---|---|
| **Izolacja agenta** | `danaco-agent-sad` widzi WYŁĄCZNIE `linia_wiodaca` (główna, NIE ewentualna) + `armata`. | Cios ma trafić w **OŚ** pisma, nie w peryferia. Agent, który „obalił" argument poboczny, niczego nie udowodnił o linii głównej. |
| **Cios 4-elementowy** | Teza obalająca ma sztywny format: KONTRTEZA / OGNISKO / PODSTAWA / SKUTEK. | Bez któregokolwiek elementu cios jest **procesowo bezbronny** — przeciwnik go zignoruje albo zbije bez wysiłku. |
| **Pętla PETL×3** | Zarządzana WYŁĄCZNIE przez orchestratora. Sad buduje tezę i czeka; orchestrator ocenia binarnie (≥80% = FAIL). | Agent nie może być sędzią własnego ciosu — ocena to **trzecia, niezależna pozycja** (arbiter). |
| **Vault nienadpisywalny** | `danaco-agent-vault-sad` = APPEND-ONLY: każda iteracja zachowana niezależnie. | Trzy iteracje to **ścieżka rozumowania** (dossier dla ewentualnego takeover R2), nie tylko wynik. |

> **Paradoks jakości:** im skuteczniej sad atakuje, tym lepsze pismo wyjdzie z redakcji — bo linia, która przetrwała brutalny test, jest naprawdę mocna. Sukcesem sadu jest **znalezienie słabości**, nie jej zatuszowanie.

---

## ⚠ Brama wejścia (obowiązkowa)

Jeśli istnieje kontekst sprawy (aktywny `danaco-index` / katalog sprawy), **nie wykonuj tego etapu bezpośrednio**: pracę kieruje tu **wyłącznie orchestrator** (`orchestrator_router → orchestrator_deleguj`). Etap sad jest **jedynym etapem z pętlą zarządzaną przez orchestratora** — agent sad nigdy nie steruje iteracjami sam. **Wyjątek:** pytanie poza sprawą → zwięzła odpowiedź w czacie, bez rejestru i audytu.

---

## Wywołanie bazowe — kiedy i co agent robi

**Warunek wejścia:** po ukończeniu `danaco-strategia`. **R10 ARMATA-SALWA** (protokół prowenancji armaty — bramki 3+8) musi być zakończony przez **orchestratora** PRZED pierwszym wywołaniem agenta sad. Armata bez prowenancji NIE wchodzi do PETL — BLOKADA STOP.

**Sekwencja modułów (M1 → M2), powtarzana per iteracja (max ×3):**

```
M1 — danaco-mod-atak-analiza   (punkt nośny linii — analiza wstępna)
        → odczyt linia_wiodaca + armata (WYŁĄCZNIE)
        → identyfikacja OGNIWA NOŚNEGO (którego upadek rozsadza CAŁĄ oś)
        → szkielet 4-elementowy (danaco-tool-sedzia-szkielet)

M2 — danaco-mod-atak-teza      (cios 4-elementowy — produkt do oceny)
        → KONTRTEZA / OGNISKO / PODSTAWA (1:1 z LEX) / SKUTEK
        → bramka 3 (prowenancja) + bramka 8 (wierność) podstawy
        → self-test koniunkcji (a)–(d) AND
        → APPEND do danaco-agent-vault-sad → przekazanie orchestratorowi

ORCHESTRATOR (poza agentem) — ocena binarna ≥80% → FAIL / <80% → PASS
        → werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY
        → PASS: redakcja  |  FAIL: ujawnienie tezy strategii → iteracja N+1
```

**Punkt nośny ≠ ogniwo najsłabsze.** Ogniwo najsłabsze wynika z formuły S (`min(ogniwa)`) i jest agentowi sad *niedostępne wprost*. Punkt nośny to ogniwo, które **trzyma całą oś** — jego upadek kończy sprawę. Sad celuje w **nośne**, bo tam leży realna stawka.

---

## Wywołanie delta — kiedy i co agent weryfikuje

**Warunek wejścia delta:** orchestrator wywołuje `delta`. Dostępne: `danaco-agent-vault-sad` (z sesji bazowej) + `danaco-vault-delta` (sekcja `strategia-delta`).

**KROK 0 DELTA — obligatoryjny (przed jakimkolwiek modułem):**
```
1. READ danaco-agent-vault-sad — poprzednia teza obalająca (per sesja bazowa)
2. READ danaco-vault-delta (sekcja: strategia-delta) — DELTA linia wiodąca
3. READ opis zapalnika + klasa_zapalnika z promptu orchestratora
4. Test twardego warunku powrotu do akt (R6 — binary; domniemanie FALSE)
```

**Zadania delta:**
- **ZAWSZE:** weryfikuj, czy nowe okoliczności zmieniają **WYNIK** poprzedniej konfrontacji. `IF linia_wiodaca = UTRZYMAJ (w strategia-delta) AND nowe okoliczności nie dotykają FUNDAMENTU linii → UTRZYMAJ` (konfrontacja poprzednia aktualna; próbny sąd NIE wymaga powtórzenia).
- **Linia ZMIENIONA** (KORYGUJ/UZUPEŁNIJ/DODATKOWY w strategia-delta): obligatoryjna NOWA konfrontacja → nowa seria `iteracja_delta_N` (APPEND).
- **Zapalnik klasy C** (niekorzystne rozstrzygnięcie sądu): teza obalająca = **REPLIKA SĄDU II INSTANCJI** — symulacja, jak sąd WYŻSZY będzie *bronił* wyroku, by wykryć słabe zarzuty zaskarżenia ZANIM trafią do apelacji/kasacji.

> **Twardy warunek powrotu do akt (R6):** sad zwykle NIE wymaga powrotu do akt (operuje na linii, nie na surowych dowodach). Jeśli nowy zapalnik wnosi fakt o **źródle w aktach** dotykający fundamentu testowanej linii (filtr relacyjny TRUE), decyzja o powrocie należy do **warunku twardego w kontrakcie strategii**, nie do agenta sad.

---

## Segregacja uprawnień

```
READ:  danaco-vault/strategia → WYŁĄCZNIE: linia_wiodaca + armata        (izolacja WEJŚCIA A)
       danaco-agent-vault-sad (sesja bazowa)                             (delta)
       danaco-vault-delta → sekcja strategia-delta                       (delta)
       danaco-index / danaco-log (READ ONLY — kontekst)

WRITE: danaco-agent-vault-sad → treść tezy per iteracja                  (APPEND-ONLY)
         [bazowe] seria iteracja_1..3
         [delta]  seria iteracja_delta_N
       (werdykt + przekonanie_% + timestamp APPEND-uje ORCHESTRATOR)

BRAK:  danaco-vault/strategia → linie_zapasowe / petitum_ewentualne /
       kontrargumentacja / prognoza / ugoda      (technicznie niedostępne — orchestrator izoluje)
       danaco-agent-vault (inne etapy)

studio_analiza_prawna:  NIE (wyłącznie danaco-agent-redakcja)
```

---

## Bramki jakości

| Bramka | Warunek (PASS) | Waga | Gdy FAIL |
|---|---|---|---|
| **3** (prowenancja — protokół wejścia armaty) | Każdy cytat armaty = wywołanie LEX 1:1 z pinpointem | KRYTYCZNA STOP | Armata NIE wchodzi do PETL → retry armaty (×2) → takeover chirurgiczny armaty. **Egzekwuje orchestrator PRZED PETL** (R10). |
| **8** (wierność — protokół wejścia armaty) | Most arg.: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM | KRYTYCZNA STOP | jw. — BLOKADA STOP przed przekazaniem agentowi sad. |
| **7** (cios w punkt nośny) | Cios trafia w OGNIWO NOŚNE osi, nie w peryferia | Wysoka | Cios nie liczy się jako test linii → retry M1/M2. |
| **9** (werdykt per iteracja) | Werdykt wystawiony (BRONI SIĘ/UPADA/DO PRZEBUDOWY) + zapis w vault-sad | Agregacyjna | Iteracja niezamknięta → brak proof_przejscia → STOP inicjacji redakcji. |

> **Uwaga:** bramki 3 i 8 dotyczą **armaty** (WEJŚCIE A) i są egzekwowane przez **orchestratora** zanim agent sad cokolwiek zobaczy (R10 ARMATA-SALWA). Bramki 7 i 9 dotyczą **ciosu** (WEJŚCIE B) i pracy agenta. Niezdanie 3 lub 8 = STOP przed pętlą; niezdanie 7 = cios nieważny; 9 = zamknięcie iteracji.

---

## Ocena binarna (kompetencja WYŁĄCZNA orchestratora)

```
≥ 80% przekonania orchestratora, że linia wiodąca PRZEGRA procesowo → FAIL
< 80% → PASS  (PASS = nie-FAIL; brak osobnego progu PASS)

80% = KONIUNKCJA kryteriów (a)–(d) — P7 — NIE ich średnia:
  (a) SPECYFICZNOŚĆ        — cios wskazuje KONKRETNE ogniwo osi (nie linię ogólnie)
  (b) PODSTAWA NORMATYWNA  — norma/orzeczenie ma zastosowanie per TEN stan faktyczny (bramki 3+8)
  (c) FAKTYCZNA TRAFNOŚĆ   — ognisko jest rzeczywiście słabym miejscem linii (nie peryferią)
  (d) SKUTECZNOŚĆ PROCES.  — sąd/strona mogłyby realistycznie zastosować ten cios

Każde kryterium SAMODZIELNIE = TRUE. Brak jednego = cios NIE przebija = BRONI SIĘ.
```

---

## Narzędzia (serwer danaco-core)

| Narzędzie | Rola na etapie |
|---|---|
| `danaco-tool-sprawa-odczytaj` | READ — sekcje `linia_wiodaca` + `armata` (WYŁĄCZNIE) |
| `danaco-tool-sedzia-szkielet` | ANALIZA — szkielet 4-elementowy (M1 + M2) |
| `danaco-tool-lex-szukaj` | READ — podstawa normatywna/orzecznicza ciosu (M2) |
| `danaco-tool-lex-wiernosc` | READ — cytat podstawy 1:1 z bazy (bramka 3, NIGDY z pamięci) |
| `danaco-tool-sedzia-werdykt` | WRITE — werdykt per iteracja (orchestrator) |
| `danaco-tool-gate-audyt` | Bramki 7, 9 (podzbiór) |
| `danaco-tool-orchestrator-checkpoint` | STOP KONSULTACYJNY (operator po werdykcie) |
| `danaco-tool-orchestrator-log` | Wpis do `danaco-log` (autor: orchestrator) |

---

## Powiązania

- **Poprzedni etap (dostawca WEJŚCIA A):** [`../strategia/SKILL.md`](../strategia/SKILL.md) — sekcje `linia_wiodaca` + `armata`.
- **Następny etap (po PASS):** [`../redakcja/SKILL.md`](../redakcja/SKILL.md).
- **Definicja agenta:** [`agent.md`](agent.md).
- **Logika pętli:** [`petla-konfrontacji.md`](petla-konfrontacji.md).
- **Moduły:** [`modules/danaco-mod-atak-analiza.md`](modules/danaco-mod-atak-analiza.md) · [`modules/danaco-mod-atak-teza.md`](modules/danaco-mod-atak-teza.md).
- **Schemat vault:** [`vault-schema.md`](vault-schema.md).
- **Learning:** [`learning/sad-overview.md`](learning/sad-overview.md) · [`learning/struktura-ciosu.md`](learning/struktura-ciosu.md) · [`learning/petla-konfrontacji.md`](learning/petla-konfrontacji.md) · [`learning/izolacja-linii.md`](learning/izolacja-linii.md).
- **Kontrakt:** [`../../contracts/danaco-contract-sad.md`](../../contracts/danaco-contract-sad.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
