---
name: danaco-mod-atak-teza
description: >-
  Specyfikacja modułu M2 etapu sąd (atak-teza), w którym agent buduje jeden
  celny cios czteroelementowy w punkt nośny zidentyfikowany w module M1,
  gotowy do binarnej oceny orchestratora. Opisuje obligatoryjny format
  kontrtezy, ogniska, podstawy normatywnej z regułą pinpointu adwersaryjnego
  R3 i skutku procesowego, self-test kryteriów a-d łączonych koniunkcją,
  kroki operacyjne budowy ciosu, wymagane narzędzia weryfikujące cytaty co
  do słowa oraz bramki 3, 7, 8 i 9.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Atak-Teza (cios 4-elementowy)

## Przynależność

Etap: `danaco-sad` | Sekwencja: **M2 z M2** | Agent: `danaco-agent-sad`.

## Cel

Zbudować **jeden celny cios** w punkt nośny zidentyfikowany w M1 — **tezę obalającą 4-elementową** gotową do oceny binarnej orchestratora.

## Warunek aktywacji

**ZAWSZE** (po M1, w każdej iteracji PETL). Wymaga: `punkt_nosny` + `szkielet_4elem` z M1.

---

## Format obligatoryjny — cztery elementy, każdy wymagalny

Brak któregokolwiek elementu = cios **procesowo bezbronny**. Pełne wzorce i kontrprzykłady: [`../learning/struktura-ciosu.md`](../learning/struktura-ciosu.md).

```
① KONTRTEZA — twierdzenie OBALAJĄCE linię wiodącą:
    NIE parafraza linii, lecz teza SPRZECZNA
    musi być FALSYFIKOWALNA: podaj warunek, w którym kontrteza SAMA upada
    musi być BEZPOŚREDNIO sprzeczna z linią wiodącą (nie z peryferiami)
    ŹLE:    "linia jest wątpliwa"
    DOBRZE: "roszczenie przedawniło się przed wniesieniem pozwu (art. 118 KC)"

② OGNISKO — KONKRETNY punkt linii pod ostrzałem:
    paragraf uzasadnienia / fakt / norma / kotwica subsumpcji
    NIE "całość" / NIE "linia ogólnie"
    format: "[element linii wiodącej]: [dlaczego to jest ognisko ciosu]"

③ PODSTAWA NORMATYWNA / ORZECZNICZA (1:1 z bazy — bramka 3, R3 PINPOINT-ADWERSARYJNY):
    norma / orzecznictwo POTWIERDZAJĄCE kontrtezę
    format MOST ARGUMENTACYJNY = WSKAZUJE NORMĘ + POPIERA AUTORYTETEM:
        WSKAZUJE_NORMĘ:      przepis + art./§/pkt + brzmienie + metryka temporalna
        POPIERA_AUTORYTETEM: sygn. + data + ratio_decidendi (NIE sam wynik — RACJA)
    weryfikacja: danaco-tool-lex-wiernosc (1:1 z bazy — NIGDY z pamięci modelu)
    niezdanie bramki 3 → STOP przekazania → retry M2

④ SKUTEK — co dzieje się z pismem/roszczeniem, gdy cios pada:
    oddalenie żądania / nieważność postępowania / niemożność ochrony prawnej
    KONKRETNY, nie ogólnikowy:
        ŹLE:    "linia upadnie"
        DOBRZE: "zasądzenie niemożliwe, albowiem brak spełnienia przesłanki [X] per art. [Y]"
```

### R3 — PINPOINT-ADWERSARYJNY (reguła brzegowa podstawy)

Każdy cytat przypisany sądowi lub stronie przeciwnej MUSI mieć format:

```
[podmiot] stwierdził/orzekł: "[verbatim]" — sygn./str./akapit
```

Brak pinpointu = cios **procesowo bezbronny**: przeciwnik odpowie „tego nie powiedziano / wyrwane z kontekstu", a niepinpointowanego cytatu nie da się obronić. **Pinpoint to amunicja, która nie wybucha bez zapalnika.**

---

## Self-test agenta przed przekazaniem (kryteria a–d — KONIUNKCJA AND, P7)

```
(a) SPECYFICZNOŚĆ:        cios wskazuje KONKRETNE ogniwo osi (nie linię ogólnie)
(b) PODSTAWA NORMATYWNA:  norma/orzeczenie ma rzeczywiste zastosowanie per TEN stan faktyczny
                          → weryfikowane bramką 3 (prowenancja) + 8 (wierność)
(c) FAKTYCZNA TRAFNOŚĆ:   ognisko jest rzeczywiście słabym miejscem linii (nie peryferią)
(d) SKUTECZNOŚĆ PROC.:    sąd/strona mogłyby realistycznie zastosować ten cios

IF (a) AND (b) AND (c) AND (d) = TRUE → cios przekazywalny (ocena ≥80% MOŻLIWA u orchestratora)
IF którekolwiek = FALSE → cios NIE przebija → agent NIE udaje, że przebija (uczciwość czerwonego zespołu)
```

> **Agent nie ocenia werdyktu.** Self-test (a)–(d) służy wyłącznie do decyzji „przekazać / dopracować". **Ocenę binarną ≥80% i werdykt** (BRONI SIĘ/UPADA/DO PRZEBUDOWY) wystawia **orchestrator** — to jego wyłączna kompetencja. Agent zapisuje wartości `kryteria{a,b,c,d}` jako swoją *deklarację*, nie jako rozstrzygnięcie.

---

## Skille (bieg bazowy) — krok po kroku

```
KROK 1 — Dopracowanie kontrtezy i ogniska (z szkieletu M1):
    → wyostrz KONTRTEZĘ do tezy SPRZECZNEJ + falsyfikowalnej
    → zawęź OGNISKO do jednego pinpointu w osi (paragraf/fakt/kotwica)

KROK 2 — Podstawa normatywna/orzecznicza:
    → danaco-tool-lex-szukaj(zapytanie per kontrteza) → norma/orzeczenie
    → danaco-tool-lex-wiernosc(cytat) → weryfikacja 1:1 (bramka 3) — NIGDY z pamięci
    → zbuduj most: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM (ratio_decidendi)

KROK 3 — Skutek procesowy:
    → określ KONKRETNY skutek (oddalenie / nieważność / brak ochrony) + podstawa

KROK 4 — Self-test (a)–(d) AND → decyzja przekazania

KROK 5 — APPEND do danaco-agent-vault-sad:
    {kontrteza, ognisko, podstawa, skutek, kryteria{a,b,c,d}}  (treść — agent)
    → przekazanie orchestratorowi (WEJŚCIE B)
    → orchestrator: danaco-tool-sedzia-werdykt → werdykt + przekonanie_% (APPEND)
```

## Skille (delta) — weryfikacja per moduł

```
IF linia UTRZYMAJ AND zapalnik nie dotyka fundamentu → cios poprzedni aktualny → UTRZYMAJ
IF linia ZMIENIONA → nowa teza 4-elem. dla zmienionej linii → seria iteracja_delta_N (APPEND)
IF klasa C (rozstrzygnięcie sądu) → cios = REPLIKA SĄDU II INSTANCJI:
    KONTRTEZA:  argument sądu II inst. za UTRZYMANIEM wyroku
    OGNISKO:    konkretny zarzut zaskarżenia pod ostrzałem
    PODSTAWA:   jak sąd II inst. prawnie uzasadni oddalenie zarzutu (norma + linia orzecznicza)
    SKUTEK:     utrzymanie wyroku / zmiana tylko w zakresie X
```

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | `(zapytanie)` → norma/orzeczenie | READ — podstawa potwierdzająca kontrtezę |
| `danaco-tool-lex-wiernosc` | `(cytat)` → weryfikacja 1:1 | READ — prowenancja podstawy (bramka 3, NIGDY z pamięci) |
| `danaco-tool-sedzia-werdykt` | `(teza)` → werdykt + przekonanie_% | WRITE — **orchestrator** wystawia werdykt per iteracja |
| `danaco-tool-gate-audyt` | `(ktore=[7,9])` | Bramki 7 (cios w punkt nośny) + 9 (werdykt) |

## Dane wejściowe modułu

- `punkt_nosny` + `szkielet_4elem` z M1.
- `danaco-vault/strategia/linia_wiodaca` + `armata` (kontekst — WYŁĄCZNIE).
- Baza LEX (przez narzędzia — podstawa normatywna/orzecznicza).

## Dane wyjściowe modułu

```
danaco-agent-vault-sad → iteracja_N (APPEND-ONLY):
    {kontrteza, ognisko, podstawa, skutek, kryteria{a,b,c,d}}   ← agent
    {werdykt, przekonanie_%, timestamp}                          ← orchestrator
```

## Bramki per-modułowe

| Bramka | Warunek (PASS) | Zasada POMINIĘTA |
|---|---|---|
| **3** (prowenancja podstawy) | Cytat podstawy = `danaco-tool-lex-wiernosc` 1:1 z pinpointem | NIE wolno pominąć — niezdanie = STOP przekazania → retry M2. |
| **7** (cios w punkt nośny) | Cios trafia w ogniwo nośne osi (nie peryferia) | Jeśli cel = peryferia → cios nieważny jako test. |
| **8** (wierność cytatu) | Most arg.: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM | NIE wolno pominąć dla podstawy adwersaryjnej. |
| **9** (werdykt per iteracja) | Werdykt wystawiony + zapis w vault-sad | Pominięcie = iteracja niezamknięta = brak proof_przejscia. |

## Uwagi implementacyjne

- **Cytat NIGDY z pamięci modelu.** Każda norma/orzeczenie = wywołanie `danaco-tool-lex-wiernosc`. Cytat „z głowy" to natychmiastowa porażka bramki 3 i procesowa katastrofa (przeciwnik wykaże nieistnienie cytatu).
- **Kontrteza sprzeczna, nie sceptyczna.** „Mam wątpliwości co do X" to NIE kontrteza — to brak tezy. Kontrteza musi twierdzić *coś przeciwnego* i być falsyfikowalna.
- **Skutek = konsekwencja procesowa, nie ocena.** „Linia jest słaba" to ocena. „Powództwo podlega oddaleniu, bo przesłanka X niespełniona per art. Y" to skutek.
- **Uczciwość czerwonego zespołu.** Jeśli self-test (a)–(d) pokazuje FALSE — agent **nie zmyśla** mocniejszego ciosu. Słaby cios uczciwie zadeklarowany prowadzi do BRONI SIĘ, co jest **prawidłowym** wynikiem testu, nie porażką agenta.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
