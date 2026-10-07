---
name: danaco-mod-atak-analiza
description: >-
  Specyfikacja modułu M1 etapu sąd (atak-analiza), którego celem jest
  identyfikacja punktu nośnego linii wiodącej, czyli ogniwa, którego upadek
  rozsadza całą oś pisma, oraz zbudowanie wstępnego szkieletu
  czteroelementowego ciosu jako wejścia do modułu M2. Rozróżnia punkt nośny
  od ogniwa najsłabszego wskazywanego formułą siły strategii, opisuje
  warunek aktywacji zależny od przejścia armaty przez bramki 3 i 8, kroki
  metodyczne w biegu bazowym i delcie oraz narzędzia i dane wejścia i
  wyjścia modułu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Atak-Analiza (identyfikacja punktu nośnego)

## Przynależność

Etap: `danaco-sad` | Sekwencja: **M1 z M2** | Agent: `danaco-agent-sad`.

## Cel

Zidentyfikować **punkt nośny** linii wiodącej — jedno ogniwo, którego upadek **rozsadza całą oś** pisma — i zbudować wstępny szkielet 4-elementowy ciosu jako wejście do M2.

## Warunek aktywacji

**ZAWSZE** (pierwszy moduł każdej iteracji PETL). Wymaga, by orchestrator zakończył R10 ARMATA-SALWA (bramki 3+8 armaty) — w przeciwnym razie STOP przed M1.

---

## Metodyka prawnicza — punkt nośny ≠ ogniwo najsłabsze

To rozróżnienie jest **kluczowe i często mylone**:

| Pojęcie | Definicja | Dostępność agentowi sad |
|---|---|---|
| **Ogniwo najsłabsze** | Ogniwo o najniższej pewności — z formuły siły `S = 0.4·min(ogniwa) + 0.6·EV` (P8). | **Niedostępne wprost** — agent sad nie widzi obliczeń strategii. |
| **Punkt nośny** (ogniwo nośne) | Ogniwo, które **trzyma całą oś**: jeśli upadnie, linia traci spoistość procesową, nie tylko jedno twierdzenie. | Agent **identyfikuje je sam** z analizy łańcucha. |

Te dwa mogą się pokrywać, ale **nie muszą**. Linia może mieć słabe ogniwo peryferyjne (przeciwnik je obali, ale to nic nie zmieni) i mocne ogniwo nośne (trudne do obalenia, ale jego upadek kończy sprawę). **Sad celuje w nośne** — bo tam leży realna stawka procesowa.

> **Analogia procesowa.** Wyobraź sobie konstrukcję żądania jako most. Ogniwo najsłabsze to obluzowana barierka — brzydka, ale most stoi. Punkt nośny to filar — jeśli pęknie, most się wali. Sad nie strzela do barierki; mierzy w filar. Por. [`../learning/struktura-ciosu.md`](../learning/struktura-ciosu.md).

---

## Skille (bieg bazowy) — krok po kroku

```
KROK 1 — Odczyt linii i struktury:
    → danaco-tool-sprawa-odczytaj(danaco-vault, sekcja: strategia/linia_wiodaca)  (WYŁĄCZNIE)
    → danaco-tool-sprawa-odczytaj(danaco-vault, sekcja: strategia/armata)         (po R10)
    → analiza łańcucha argumentacyjnego: które ogniwa tworzą OŚ, które są PODPORAMI
      (oś = ciąg implikacji prowadzący do żądania; podpora = argument poboczny)

KROK 2 — Test identyfikacji punktu nośnego (per każde ogniwo osi):
    pytanie: "Gdyby TO ogniwo upadło — czy CAŁA linia wiodąca się zawali?"
        TAK → kandydat na punkt nośny (oznacz)
        NIE → ogniwo jest podporą, nie osią (pomiń jako cel ciosu)
    IF >1 kandydat → wybierz ten, którego obalenie jest NAJTAŃSZE dla przeciwnika
                     (najmniejszy nakład dowodowy/normatywny po stronie atakującego)

KROK 3 — Szkielet tezy obalającej (4 elementy — wstępny zarys, wejście do M2):
    → danaco-tool-sedzia-szkielet
    → produkt: {kontrteza, ognisko, podstawa_wstepna, skutek} → przekazanie do M2
```

## Skille (delta) — weryfikacja per moduł

```
IF linia_wiodaca = UTRZYMAJ (strategia-delta) AND zapalnik nie dotyka FUNDAMENTU:
    → punkt nośny poprzedniej iteracji aktualny → UTRZYMAJ (bez nowej identyfikacji)
IF linia ZMIENIONA / klasa C:
    → ponowna identyfikacja punktu nośnego dla NOWEJ/zmienionej linii
    → klasa C: punkt nośny = najsłabszy ZARZUT zaskarżenia (cel = symulacja sądu II inst.)
```

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-sprawa-odczytaj` | `(danaco-vault, sekcja: strategia/linia_wiodaca \| strategia/armata)` | READ — WYŁĄCZNIE dwie izolowane sekcje WEJŚCIA A |
| `danaco-tool-sedzia-szkielet` | `(linia, armata)` → `{kontrteza, ognisko, podstawa_wstepna, skutek}` | ANALIZA — szkielet 4-elementowy do M2 |

## Dane wejściowe modułu

- `danaco-vault/strategia/linia_wiodaca` (główna — izolacja WEJŚCIA A).
- `danaco-vault/strategia/armata` (po R10 ARMATA-SALWA).
- [delta] `danaco-vault-delta/strategia-delta` + opis zapalnika.

## Dane wyjściowe modułu

- `punkt_nosny`: `{ogniwo, uzasadnienie_nośności}` — wejście do M2.
- `szkielet_4elem`: `{kontrteza, ognisko, podstawa_wstepna, skutek}` (wstępny zarys, dopracowywany w M2).
- Zapis: **wstępny** — pełny APPEND do `danaco-agent-vault-sad` następuje dopiero po M2 (cios kompletny).

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| — | M1 to **analiza wstępna**; produktem jest szkielet do M2 — własnych bramek finalnych nie ma. | Nie dotyczy (bramki 7/9 audytuje M2 na kompletnym ciosie). |

> Jeśli M1 **nie znajdzie** punktu nośnego (linia nie ma osi, którą da się zaatakować jednym ciosem), agent sygnalizuje to orchestratorowi — może to oznaczać linię wyjątkowo spoistą (kandydat na BRONI SIĘ) lub linię rozproszoną (wymaga przebudowy). Decyzja: orchestrator.

## Uwagi implementacyjne

- **Jeden cios, jeden cel.** M1 wybiera **dokładnie jeden** punkt nośny. Rozpraszanie ciosu na wiele ognisk osłabia każde z nich i łamie izolację WEJŚCIA A (cios ma trafić w OŚ).
- **Nie ufaj etykietom strategii.** „Ogniwo najsłabsze" oznaczone przez strategię (gdyby było widoczne) NIE jest automatycznie punktem nośnym. Sad rozumuje **niezależnie** — to sens izolacji.
- **Pułapka peryferii.** Najczęstszy błąd: zaatakować argument, który „łatwo obalić", zamiast tego, który „trzyma wynik". Łatwy cel ≠ właściwy cel.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
