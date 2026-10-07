---
name: danaco-armata
user-invocable: false
description: >-
  Komponent ofensywny M2 etapu strategia: buduje jeden skupiony cios podważający najsilniejszy element narracji przeciwnika, w dwóch ścieżkach — klasyczny atak na punkt nośny albo hipoteza obalająca wiarygodność (P1) — z kalkulacją siły S (P8: 0.4·min + 0.6·geom-EV) i portfelem główny plus rezerwowy w innym ogniwie (R10 SALWA). Produkt armata jest wejściem A do pętli próbnego sądu; orchestrator waliduje go przed PETL bramkami 3 (prowenancja) i 8 (wierność), a brak prowenancji blokuje wejście.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-armata

> Inwariant: **R10 — ARMATA-SALWA** · **P1 — silnik obalania wiarygodności (cross-fact)** · **P8 — formuła siły S** · bramki **3** (prowenancja) + **8** (wierność), wykonuje **orchestrator** przed PETL

---

## Identyfikator kanonalny

`danaco-armata`

---

## Rola

Komponent ofensywny etapu strategia: buduje **jeden skupiony cios** podważający najsilniejszy element narracji przeciwnika — w dwóch ścieżkach (klasyczny atak na punkt nośny / hipoteza obalająca wiarygodność, P1) — z kalkulacją siły S (P8), portfelem ciosów główny + rezerwowy (R10 SALWA) i obligatoryjnym protokołem prowenancji przed wejściem do próbnego sądu.

> **Jedno zdanie roli** rozwinięte: `danaco-armata` to **serce oferty ofensywnej** Danaco. Jej produkt (`armata`) jest **jedynym wyjściem strategii czytanym przez `danaco-agent-sad`** jako WEJŚCIE A do pętli PETL. Komponent nie rozprasza siły na dziesięć drobnych zarzutów — koncentruje ją w jednym ognisku, którego upadek rozsadza całą narrację przeciwnika.

---

## Etap i moduł

Etap: `danaco-strategia` | Moduł: `danaco-mod-armata` (M2 z M5) | Bramka własna: **—** (S kalkulowane; R10 = bramki 3+8 wykonuje **orchestrator** przed PETL; bramka 7 spójności linii — weryfikowana przez M3 Trigger, NIE przez armatę — decyzja TBD-03 Wariant B)
Plik modułu: [`../../../stages/strategia/modules/danaco-mod-armata.md`](../../../stages/strategia/modules/danaco-mod-armata.md)

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy). W delcie: weryfikacja, czy zapalnik zmienia punkt nośny lub czy klasa C wymaga nowej armaty (zarzut zaskarżenia obalający podstawę wyroku).

| Ścieżka | Aktywacja | Zakres |
|---|---|---|
| **BIEG BAZOWY** | ZAWSZE (po M1 contra) | pełen cios główny + rezerwowy, obie ścieżki, kalkulacja S, prowenancja |
| **DELTA** | ZAWSZE | ponowne przeliczenie S przy zmianie ogniw; klasa C → armata = najsilniejszy zarzut zaskarżenia |

---

## Wywołanie

`danaco-armata` jest skillem domenowym wywoływanym przez `danaco-agent-strategia` jako **drugi** krok sekwencji (M2), po `danaco-contra` (ranking zagrożeń wskazuje najgroźniejszy front).

```
agent ── KROK M2 ──▶ danaco-armata
    READ  vault.akta.dekompozycja_narracji      (punkt nośny — ŚCIEŻKA 1)
    READ  vault.akta.hipotezy_niewiarygodnosci  (P1 — ŚCIEŻKA 2; akta M4 generuje, strategia WYBIERA)
    READ  vault.akta.mapa_dowodowa              (pinpointy faktów W2 → ogniwo FAKTY)
    READ  vault.ratio.subsumpcja                (kotwice → ogniwo NORMA)
    READ  vault.ratio.orzecznictwo              (autorytety → ogniwo ORZECZNICTWO)
    READ  ranking_zagrozen (z M1)               (najgroźniejszy front)
    CALC  danaco-tool-orchestrator-armata(OCENA_ARMATY) → {min, EV_geom, S, najslabsze_ogniwo_idx}
          dla OBU ścieżek → wybór ścieżki o wyższym S
    BUILD cios_glowny + cios_rezerwowy (1–2, INNE ogniwo) = R10 SALWA
    WRITE danaco-agent-vault(strategia).armata
─────────────────────────────────────────────────────────────────────
ORCHESTRATOR (przed pierwszym wywołaniem danaco-agent-sad) — R10 protokół:
    bramka 3 (prowenancja): każdy cytat armaty = wywołanie LEX 1:1   [KRYTYCZNY STOP]
    bramka 8 (wierność):    WSKAZUJE NORMĘ + POPIERA AUTORYTETEM       [KRYTYCZNY STOP]
    PASS → armata staje się WEJŚCIE A do PETL (READ przez danaco-agent-sad)
    FAIL → retry armaty (×2) → takeover CHIRURGICZNY (R2): orchestrator uzupełnia
           WYŁĄCZNIE brakujące prowenancje, NIE przepisuje ciosu
```

> **Reguła brzegowa kluczowa:** bramki 3 i 8 (R10) wykonuje **orchestrator**, nie agent strategii i nie agent sad. Agent strategii **dostarcza** armatę do vault; orchestrator **waliduje** i dopiero PASS otwiera PETL. Armata bez prowenancji **nie wchodzi** do próbnego sądu — to blokada STOP, nie miękkie ostrzeżenie.

---

## Wejście / Wyjście

### Wejście (READ)

| Źródło | Klucz | Ścieżka / po co |
|---|---|---|
| `vault.akta` | `dekompozycja_narracji` | ŚCIEŻKA 1 — punkt nośny przeciwnika |
| `vault.akta` | `hipotezy_niewiarygodnosci` | ŚCIEŻKA 2 (P1) — `[{teza, dowody_pinpoint[], warunek_obalenia, sila_%}]`; **strategia NIE generuje od nowa — wybiera najsilniejszą** |
| `vault.akta` | `mapa_dowodowa` | pinpointy faktów (W2) → ogniwo FAKTY |
| `vault.ratio` | `subsumpcja` | kotwice 5-elementowe → ogniwo NORMA |
| `vault.ratio` | `orzecznictwo` | autorytety → ogniwo ORZECZNICTWO |
| `danaco-contra` (M1) | `ranking_zagrozen` | wskazanie najgroźniejszego frontu |

### Wyjście (WRITE → `danaco-agent-vault`, sekcja `strategia`, klucz `armata`)

```
armata:
    sciezka:                  1 | 2
    punkt_nosny_przeciwnika:  string
    cios_glowny:              { norma, orzecznictwo, fakty, skutek, S }
    cios_rezerwowy:           [ { ognisko, S } ]   # 1–2, INNE ogniwo, INNA podstawa
    S_glowna, S_rezerwowy
    [READ ONLY przez danaco-agent-sad — WEJŚCIE A do PETL]
```

### Zależności

- **W górę:** `danaco-contra` (ranking), akta (narracja + hipotezy + dowody), ratio (subsumpcja + orzecznictwo). Bez hipotez akta M4 — ŚCIEŻKA 2 niedostępna; system idzie ŚCIEŻKĄ 1.
- **W dół:** `armata` → orchestrator (R10) → `danaco-agent-sad` (PETL). Sprzężenie zwrotne PETL: po FAIL orchestrator ujawnia tezę obalającą, armata wzmacnia **zaatakowane ogniwo** (nie całość).

---

## Zasady specyficzne

### Metodyka — punkt nośny ≠ najsłabsze ogniwo

```
Punkt nośny = fundament PRZECIWNIKA: argument, którego upadek pociąga resztę.
Najsłabsze ogniwo = NASZE ryzyko (mierzone min w formule S).
Atakujemy fundament przeciwnika — nawet jeśli przeciwnik go dobrze broni.

TEST PUNKTU NOŚNEGO:
    „Gdyby TEN argument przeciwnika upadł, czy narracja przetrwa?"
    → NIE = punkt nośny (cel armaty)
    → TAK = peryferia (nie marnuj ciosu głównego)
```

### Dwie ścieżki ataku

**ŚCIEŻKA 1 — atak przez punkt nośny (armata klasyczna):** 4 ogniwa, każde z prowenancją — NORMA (przepis + wykładnia demolująca + metryka temporalna), ORZECZNICTWO (precedens 1:1 z LEX), FAKTY (materiał z W2 przeczący tezie), SKUTEK (co dzieje się z linią po obaleniu ogniwa).

**ŚCIEŻKA 2 — hipoteza obalająca wiarygodność (P1):** wejście = `vault.akta.hipotezy_niewiarygodnosci`. [H] hipoteza falsyfikowalna jako teza wiodąca → [D] ≥2 dowody obciążające z pinpointami → [E] wniosek procesowy: odrzucenie twierdzeń strony jako NIEWIARYGODNYCH.

```
PRIORYTET ŚCIEŻEK:
    IF hipoteza.sila_% > 60%  → ŚCIEŻKA 2 PRIORYTETOWA
    IF hipoteza.sila_% ≤ 60%  → kalkulacja S dla OBU → wybór wyższego S
```

> **Dlaczego ścieżka 2 bywa silniejsza (istota P1).** Sąd rzadko zmienia wykładnię prawa pod wpływem strony — ale **regularnie odrzuca twierdzenia świadka/strony**, gdy wykaże się ich sprzeczność z dokumentem (art. 233 § 1 KPC — swobodna ocena dowodów). Obalenie wiarygodności uderza w **fundament faktyczny** narracji, nie w nadbudowę prawną.

### Kalkulacja siły S (P8)

```
S = 0.4 × min(ogniwa) + 0.6 × geom-EV(pewności_węzłów)

    min(ogniwa):  siła najsłabszego ogniwa — ODSŁANIAJ, nie ukrywaj (cel wzmocnienia po FAIL)
    geom-EV:      geometryczna wartość oczekiwana — KARA za słaby węzeł
    wagi:         min=0.4, EV=0.6 → S ∈ [0,1]
    NIE arytmetyka — arytmetyka maskuje słabe ogniwo, geometria je obnaża
    Liczone dla OBU ścieżek → wybierana ścieżka o wyższym S
```

### Portfel ciosów — R10 ARMATA-SALWA

```
GŁÓWNY:    jeden punkt nośny — pełna siła w JEDNYM ognisku; cios trafia w OŚ pisma
REZERWOWY: 1–2 niezależne — INNE ogniwo, INNA podstawa normatywna; rozwijany RÓWNOLEGLE
           gotowy dla PETL WARIANT A (gdy główny 3×FAIL)
ZAKAZ ROZPRASZANIA: ciosy zbieżne → SCAL; rezerwowy ≠ dublet ≠ dywersja
NAPIĘCIE: główny = JEDEN punkt; rezerwowy istnieje, ale NIE rozprasza ognia głównego
```

### Reguły brzegowe

1. **Odsłaniaj najsłabsze ogniwo.** `min(ogniwa)` raportowane jawnie — to cel wzmocnienia po FAIL w sad, nie wstydliwa luka.
2. **Ścieżka 2 wymaga ≥2 dowodów obciążających** (pinpoint). Pojedyncza sprzeczność = za słaba podstawa zarzutu niewiarygodności (sąd ją zbagatelizuje).
3. **Rezerwowy w INNE ogniwo.** Jeśli atakuje to samo ogniwo co główny — to dublet, nie salwa. Scal lub przesuń na inną podstawę.
4. **Prowenancja to nie formalność.** Cytat „z pamięci" obala wiarygodność całego pisma przed sądem — dlatego bramka 3 jest KRYTYCZNYM STOP.

---

## Metodyka (learning) — jak myśleć jak prawnik na tym etapie

> **Zasada jednego ogniska (single point of failure odwrócony przeciw przeciwnikowi).** Amator pisze dziesięć zarzutów licząc, że któryś trafi. Praktyk znajduje **ten jeden** punkt, na którym stoi reszta, i wali w niego całą siłą. Dziesięć słabych ciosów rozprasza uwagę sądu; jeden mocny w fundament — burzy konstrukcję.

**Wzorzec rozumowania (wybór ścieżki).** Sprawa o zapłatę z umowy. Punkt nośny przeciwnika: „strony zawarły umowę o treści X". Mamy dwie drogi:
- ŚCIEŻKA 1 (prawna): wykazać, że umowa nieważna (art. 58 KC) — wymaga przekonania sądu do wykładni.
- ŚCIEŻKA 2 (wiarygodność): świadek przeciwnika zeznał, że umowę podpisano 5 marca, ale e-mail z 10 marca (k. 31) mówi „jeszcze nie podpisaliśmy" — sprzeczność z dokumentem. `sila_% = 75%`.

→ ŚCIEŻKA 2 priorytetowa: sąd łatwiej odrzuci zeznanie sprzeczne z dokumentem niż przyjmie nieważność. Ale rezerwowy cios = ŚCIEŻKA 1 (inne ogniwo, inna podstawa) — gdyby sąd uznał zeznanie mimo sprzeczności.

**Kontrprzykład.** Zbudować armatę z jednym ogniwem o `min = 0.3` i ukryć to, raportując uśrednione S = 0.7. Po FAIL w sad orchestrator i tak ujawni Achillesa — a zmarnowana iteracja PETL to koszt. **Geometria formuły S istnieje po to, by słabe ogniwo wyszło na jaw zanim uderzy w nie przeciwnik.**

---

## Powiązania

- Moduł: [`../../../stages/strategia/modules/danaco-mod-armata.md`](../../../stages/strategia/modules/danaco-mod-armata.md)
- Kontrakt wywołania: [`contract.md`](contract.md)
- Etap: [`../../../stages/strategia/SKILL.md`](../../../stages/strategia/SKILL.md) · Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M2)
- Poprzedni: [`../danaco-contra/SKILL.md`](../danaco-contra/SKILL.md) (ranking zagrożeń) · Następny: [`../danaco-trigger/SKILL.md`](../danaco-trigger/SKILL.md)
- Narzędzie S: [`../../../orchestrator/tools/danaco-tool-orchestrator-armata.md`](../../../orchestrator/tools/danaco-tool-orchestrator-armata.md) (P8)
- R10 / takeover: [`../../../orchestrator/takeover.md`](../../../orchestrator/takeover.md) · Gate: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md) (bramki 3, 8)
- Odbiorca: [`../../sad-group/danaco-sedzia/SKILL.md`](../../sad-group/danaco-sedzia/SKILL.md) (PETL — WEJŚCIE A)
- Learning: [`../../../stages/strategia/learning/armata-metodyka.md`](../../../stages/strategia/learning/armata-metodyka.md) · [`../../../stages/strategia/learning/model-sily-linii.md`](../../../stages/strategia/learning/model-sily-linii.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
