---
name: danaco-mod-armata
description: >-
  Specyfikacja modułu M2 etapu strategia budującego ofensywny cios
  podważający najsilniejszy element narracji przeciwnika. Opisuje dwie
  ścieżki ataku (klasyczny punkt nośny oraz hipoteza obalająca
  wiarygodność z silnika cross-fact P1), kalkulację siły S formułą
  0,4·min + 0,6·geom-EV, portfel ciosów R10 armata-salwa (główny plus
  rezerwowy w inne ogniwo), obligatoryjny protokół prowenancji wykonywany
  przez orchestratora przed bramkami 3 i 8 oraz dane wejściowe, wyjściowe i
  zasady delty.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-armata (Armata — ofensywne podważenie linii przeciwnika)

> Inwariant: **R10 — ARMATA-SALWA** · **P1 — silnik obalania wiarygodności (cross-fact)** · **P8 — formuła siły S** · bramki **3** (prowenancja) + **8** (wierność) przed PETL

---

## Przynależność

Etap: `danaco-strategia` | Sekwencja: **M2 z M5** | Bramka własna: **—** (S kalkulowane; R10 — bramki 3+8 — wykonuje **orchestrator** przed PETL)

Drugi moduł strategii i **serce oferty ofensywnej**. M1 ustalił, czym przeciwnik atakuje; M2 buduje **nasz** cios — jeden skupiony, w punkt, którego upadek rozsadza całą narrację przeciwnika. Produkt M2 (`armata`) jest **jedynym wyjściem strategii czytanym przez `danaco-agent-sad`** (WEJŚCIE A do próbnego sądu PETL).

---

## Cel

Zbudować ofensywny cios podważający najsilniejszy element narracji przeciwnika — w dwóch ścieżkach (klasyczna / hipoteza obalająca wiarygodność), z kalkulacją siły S, portfelem ciosów (główny + rezerwowy = R10 SALWA) i obligatoryjnym protokołem prowenancji przed wejściem do PETL.

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy). W delta: weryfikacja, czy zapalnik zmienia punkt nośny lub czy klasa C wymaga nowej armaty (zarzut zaskarżenia).

---

## Metodyka — czym jest „armata"

Armata to nie suma argumentów, lecz **jeden skupiony cios w punkt nośny** narracji przeciwnika. Punkt nośny to ten jeden argument, którego obalenie **rozsadza całą resztę** — bo reszta na nim stoi. Zasada **jednego ogniska** (pojedynczy punkt krytyczny konstrukcji, odwrócony przeciw przeciwnikowi): zamiast rozpraszać siłę na dziesięć drobnych zarzutów, koncentrujemy ją na jednym, który wali fundament.

> **Punkt nośny ≠ najsłabsze ogniwo.** Najsłabsze ogniwo to nasze ryzyko (M3, formuła S). Punkt nośny to **fundament przeciwnika** — atakujemy tam, gdzie jego upadek pociąga resztę, nawet jeśli to ogniwo dobrze przez przeciwnika bronione.

### Test punktu nośnego

```
Dla każdego centralnego argumentu przeciwnika zadaj:
   „Gdyby TEN argument upadł, czy narracja przeciwnika przetrwa?"
   → NIE = punkt nośny (cel armaty)
   → TAK = peryferia (nie marnuj na to ciosu głównego)
```

---

## Skille (bieg bazowy) — dwie ścieżki ataku

### ŚCIEŻKA 1 — ATAK PRZEZ PUNKT NOŚNY (armata klasyczna)

```
KROK 1 — Identyfikacja punktu nośnego narracji przeciwnika:
    jeden argument, którego obalenie rozsadza CAŁĄ narrację (CENTRALNY, nie peryferyjny)
    test: "Gdyby ten argument upadł, czy narracja przetrwa?" → NIE = punkt nośny

KROK 2 — Budowa ciosu (4 ogniwa, KAŻDE z prowenancją):
    NORMA:        przepis + wykładnia demolująca narrację + metryka temporalna
    ORZECZNICTWO: precedens dokładnie na ten stan (pinpoint 1:1 z bazy LEX)
    FAKTY:        materiał dowodowy przeczący tezie punktu nośnego (pinpoint z W2 akta)
    SKUTEK:       co dzieje się z linią przeciwnika po obaleniu tego ogniwa
```

### ŚCIEŻKA 2 — ARMATA PRZEZ HIPOTEZĘ OBALAJĄCĄ WIARYGODNOŚĆ (P1 — silnik cross-fact)

```
Wejście: vault.akta.hipotezy_niewiarygodnosci (produkt akta M4 — silnik korelacji faktów)
         Strategia NIE generuje hipotez od nowa — ODCZYTUJE i wybiera najsilniejszą.

Wybór hipotezy o NAJWYŻSZEJ sile dowodowej jako broni ofensywnej:
    [H] HIPOTEZA: falsyfikowalna hipoteza z akta M4 jako TEZA WIODĄCA ataku
                  (np. "świadek zeznał nieprawdę co do daty, bo dokument X przeczy")
    [D] DOWODY:   zestaw sprzeczności + pinpointy (≥ 2 dowody obciążające z W2)
    [E] WNIOSEK:  procesowy — odrzucenie twierdzeń strony jako NIEWIARYGODNYCH

Priorytet (wzorzec systemowy):
    IF hipoteza.sila_% > 60%  → ŚCIEŻKA 2 PRIORYTETOWA (wiarygodność łatwiejsza do obalenia niż prawo)
    IF hipoteza.sila_% ≤ 60%  → kalkulacja S dla OBU ścieżek → wybór wyższego S
```

> **Dlaczego ścieżka 2 bywa silniejsza (istota P1).** Sąd rzadko zmienia wykładnię prawa pod wpływem strony — ale **regularnie odrzuca twierdzenia świadka/strony**, gdy wykaże się ich sprzeczność z dowodem z dokumentu (art. 233 § 1 KPC — swobodna ocena dowodów). Obalenie wiarygodności (cross-fact) uderza w **fundament faktyczny** narracji, nie w jej nadbudowę prawną. Gdy hipoteza jest mocna, jest bronią skuteczniejszą.

---

## KALKULACJA SIŁY ARMATY (P8 — formuła S)

```
S = 0.4 × min(ogniwa) + 0.6 × geom-EV(pewności_węzłów)

    danaco-tool-orchestrator-armata(OCENA_ARMATY) → {min, EV_geom, S, najslabsze_ogniwo_idx}
    Liczona dla OBU ścieżek → wybierana ścieżka o wyższym S.

    min(ogniwa):  siła najsłabszego ogniwa ciosu — odsłania Achillesa (NIE ukrywaj)
    geom-EV:      geometryczna wartość oczekiwana pewności węzłów (kara za słaby węzeł)
    wagi:         min = 0.4, EV = 0.6 (suma = 1.0 → S ∈ [0,1])
    NIE średnia arytmetyczna — arytmetyka maskuje słabe ogniwo, geometria je obnaża
```

---

## PORTFEL CIOSÓW — R10 ARMATA-SALWA (główny + rezerwowy)

```
GŁÓWNY CIOS:
    jeden punkt nośny — pełna siła skupiona w JEDNYM ognisku
    cios trafia w OŚ pisma (zasada jednego ogniska → izolacja WEJŚCIA A do sad)

REZERWOWY CIOS (1–2 niezależne):
    celuje w INNE ogniwo linii (różne ogniska, różne podstawy normatywne)
    gotowy dla PETL WARIANT A (gdy główny 3×FAIL — staje się linią zapasową)
    rozwijany RÓWNOLEGLE, nie substytutywnie — NIE osłabia głównego

ZAKAZ ROZPRASZANIA:
    ciosy zbieżne tematycznie → SCALIĆ w jeden mocniejszy
    rezerwowy ≠ dywersja — uderza w INNE ogniwo, nie duplikuje głównego (nie rozmywa natarcia)

NAPIĘCIE Z ZASADĄ JEDNEGO PUNKTU NOŚNEGO:
    główny cios = JEDEN punkt; rezerwowy istnieje, ale nie rozprasza ognia głównego
```

---

## R10 — PROTOKÓŁ PROWENANCJI PRZED PETL (wykonuje ORCHESTRATOR)

```
Armata MUSI przejść bramki 3 i 8 ZANIM orchestrator przekaże ją do danaco-agent-sad:

  Bramka 3 (prowenancja):  KAŻDY cytat w armacie = wywołanie bazy LEX 1:1
                           Armata bez prowenancji NIE wchodzi do PETL — BLOKADA STOP
  Bramka 8 (wierność):     WSKAZUJE NORMĘ + POPIERA AUTORYTETEM — oba weryfikowane
                           Format: {norma: przepis+brzmienie, autorytet: sygn+teza+ratio_decidendi}

  Niezdanie → retry armaty (max ×2) → po ×2: takeover CHIRURGICZNY (R2):
      orchestrator uzupełnia WYŁĄCZNIE brakujące prowenancje
      NIE przepisuje całej armaty (twórczy dorobek agenta zachowany)
```

> **Reguła brzegowa:** R10 wykonuje **orchestrator** PRZED pierwszym wywołaniem agenta sad — nie agent strategii i nie agent sad. Agent strategii **dostarcza** armatę do vault; orchestrator **waliduje** ją bramkami 3+8 i dopiero PASS otwiera PETL.

---

## Skille (delta) — weryfikacja per moduł

```
ZAWSZE: czy zapalnik zmienia punkt nośny przeciwnika lub osłabia ogniwa armaty (ponowna kalkulacja S).
Po FAIL w sad (sprzężenie PETL): orchestrator ujawnia tezę obalającą →
    armata wzmacnia zaatakowane OGNIWO (nie całość) → ponowna iteracja (max ×3).
Klasa C: armata = najsilniejszy zarzut zaskarżenia (obalający podstawę wyroku).
Wynik: KORYGUJ (ponowna kalkulacja S / nowy cios) lub UTRZYMAJ.
```

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-orchestrator-armata` | ANALIZA — `OCENA_ARMATY` | S = 0.4·min + 0.6·geom-EV + najsłabsze ogniwo |
| `danaco-tool-lex-szukaj` | READ | norma demolująca punkt nośny |
| `danaco-tool-lex-pakiet` | READ | pakiet orzeczniczy (pinpoint do ciosu) |
| `danaco-tool-lex-wiernosc` | READ | wierność cytatu 1:1 (przygotowanie bramki 8) |
| `danaco-tool-sprawa-zapisz` | WRITE — `armata` → vault | przekazanie ciosu do vault (READ przez sad) |

---

## Dane wejściowe modułu

```
vault.akta.dekompozycja_narracji     — punkt nośny przeciwnika (ŚCIEŻKA 1)
vault.akta.hipotezy_niewiarygodnosci — [{teza, dowody_pinpoint[], warunek_obalenia, sila_%}] (ŚCIEŻKA 2, P1)
vault.akta.mapa_dowodowa             — pinpointy faktów (W2) do ogniwa FAKTY
vault.ratio.subsumpcja               — kotwice 5-elementowe (ogniwo NORMA)
vault.ratio.orzecznictwo             — autorytety (ogniwo ORZECZNICTWO)
ranking_zagrozen (z M1)              — wskazanie najgroźniejszego frontu
```

---

## Dane wyjściowe modułu

```
danaco-agent-vault (strategia).armata:
    sciezka:               1 | 2
    punkt_nosny_przeciwnika: string
    cios_glowny:           {norma, orzecznictwo, fakty, skutek, S}
    cios_rezerwowy:        [{ognisko, S}]   (1–2, INNE ogniwo)
    S_glowna, S_rezerwowy
    [READ ONLY przez danaco-agent-sad — WEJŚCIE A do PETL]
```

---

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **—** (M2 brak własnej) | S kalkulowane dla obu ścieżek; wybór wyższego S | — |
| **3** (orchestrator, przed PETL) | każdy cytat armaty = wywołanie LEX 1:1 | **NIGDY POMINIĘTA** — KRYTYCZNY STOP; brak prowenancji = blokada PETL |
| **8** (orchestrator, przed PETL) | WSKAZUJE NORMĘ + POPIERA AUTORYTETEM | **NIGDY POMINIĘTA** — KRYTYCZNY STOP |

---

## Uwagi implementacyjne

- **Odsłaniaj najsłabsze ogniwo, nie ukrywaj.** `min(ogniwa)` ma być raportowane jawnie — to cel wzmocnienia po FAIL w sad, nie wstydliwa luka.
- **Ścieżka 2 wymaga ≥ 2 dowodów obciążających** (pinpoint). Pojedyncza sprzeczność = za słaba podstawa do zarzutu niewiarygodności (sąd ją zbagatelizuje).
- **Rezerwowy w INNE ogniwo.** Jeśli rezerwowy atakuje to samo ogniwo co główny — to nie salwa, to dublet. Scal je lub przesuń rezerwowy na inną podstawę normatywną.
- **Prowenancja to nie formalność.** Cytat „z pamięci" w armacie obala całą wiarygodność pisma przed sądem — dlatego bramka 3 jest KRYTYCZNYM STOP, a nie miękkim ostrzeżeniem.

---

## Powiązania

- Etap: [`../SKILL.md`](../SKILL.md) · Kontrakt M2: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M2)
- Poprzedni moduł: [`danaco-mod-contra.md`](danaco-mod-contra.md) (ranking zagrożeń) · Następny: [`danaco-mod-trigger.md`](danaco-mod-trigger.md)
- Narzędzie S: [`../../../orchestrator/tools/danaco-tool-orchestrator-armata.md`](../../../orchestrator/tools/danaco-tool-orchestrator-armata.md)
- R10 / takeover: [`../../../orchestrator/takeover.md`](../../../orchestrator/takeover.md) · Gate: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md)
- Learning: [`../learning/armata-metodyka.md`](../learning/armata-metodyka.md) · [`../learning/model-sily-linii.md`](../learning/model-sily-linii.md)
- Odbiorca: [`../../sad/`](../../sad/) (PETL — WEJŚCIE A)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
