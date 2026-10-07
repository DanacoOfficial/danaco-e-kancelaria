---
name: danaco-dissect
user-invocable: false
description: >-
  Cienki komponent infrastrukturalny (warstwa poprzeczna) w pipeline Danaco Core CRS. Nie działa dziś jako osobny, samodzielnie wywoływany komponent — logika toru pełnego przeniesiona do orchestratora (delegatura bazowa, ŚCIEŻKA 1). Plik zachowano jako dokumentację scenariusza pełnego prowadzenia sprawy procesowej od akt do gotowego pisma: sekwencja case → akta → ratio → strategia ⇄ sad → redakcja → FINAŁ GATE 0–9, z pokryciem bramek, checkpointami operatora i pętlą PETL×3.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-dissect

> Plik referencyjny komponentu (nie jest samodzielnym skillem) · Grupa: `infra-group` · Status: ✓¹ — **NIEAKTYWNY jako osobny komponent (logika w `danaco-orchestrator`)**

---

## ⚠ Adnotacja statusu — komponent nieaktywny

> **`danaco-dissect` nie działa dziś jako osobny komponent — logika toru pełnego (NOWA SPRAWA
> = pełny pipeline) została przeniesiona do SKILL.md orchestratora.** Komponent **nie ma własnego
> slug-a kanonicznego w rejestrze** (kolumna „Slug kanonalny" = —) i **nie jest osobnym
> agentem operacyjnym**. Ten plik zachowano jako **dokumentację toru pełnego**: opisuje
> sekwencję etapów, pokrycie bramek i checkpointy, które dziś realizuje orchestrator przez
> delegację agentów etapowych. Cel — nie zgubić wiedzy metodycznej o pełnym torze przy
> konsolidacji.
>
> Realizacja na żywo: [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md)
> (pętla życia sprawy) + [`../../../orchestrator/routing.md`](../../../orchestrator/routing.md)
> (ŚCIEŻKA 1 — bieg bazowy) + kontrakty `contracts/danaco-contract-[etap].md`.

---

## Identyfikator kanonalny

`danaco-dissect` (nieaktywny jako osobny komponent; slug rejestru = —). Funkcjonalnie = **scenariusz pełnego
prowadzenia sprawy** (akta → pismo), realizowany dziś przez orchestratora jako ŚCIEŻKA 1
(bieg bazowy).

---

## Rola

`danaco-dissect` realizuje **pełne prowadzenie polskiej sprawy procesowej od akt do gotowego
pisma** w jednym toku: wszystkie etapy — od ramowania i diagnostyki, przez prawo,
subsumpcję, kontrę i strategię, po pismo procesowe i audyt 0–9. To najobszerniejszy
scenariusz systemu; w v1.0 = pipeline bazowy (nowa sprawa) prowadzony przez orchestratora przez delegację
agentów etapowych.

### Metodyka prawnicza — dlaczego tor jest sekwencją zależną

Sprawa nie powstaje skokiem: najpierw trzeba ustalić reżim i rolę (case), potem
zrekonstruować fakty z akt (akta), dobrać podstawy i prowenancję (ratio), wybrać linię
wiodącą (strategia), skonfrontować ją z tezą obalającą (sad) i dopiero zredagować pismo
(redakcja). Każdy etap **dopisuje swoją część** do grafu sprawy i kończy się artefaktem;
przejście dalej następuje wyłącznie po pozytywnej walidacji progów i przy braku otwartej
blokady krytycznej. Zależności są **TWARDE** — etap B wymaga ukończonego A.

---

## Etap i moduł

Etap: `infra` (logika przeniesiona do `danaco-orchestrator`) | Moduł: — (tor pełny = sekwencja delegacji
etapów, nie osobny `danaco-mod-*`).

Mapa toru (= pipeline bazowy) z pokryciem bramek i checkpointami:

```
case ──▶ akta ──▶ ratio ──▶ strategia ⇄ sad ──▶ redakcja ──▶ FINAŁ GATE 0–9
[0·1·7]  [1·2·7]  [3·7·8]    [7·9]    [7·9]      [1·2·4·5·6·8]
                              │  PETL×3 (BRONI SIĘ / UPADA / DO PRZEBUDOWY)
                              │
         ◄ CHECKPOINT WIODĄCA_LINIA (po strategii, przed sad)
         ◄ CHECKPOINT WERDYKT_SĘDZIEGO (po sad)
         ◄ CHECKPOINT BRIEF (przed redakcją pełnego pisma)
         ◄ [DS-BUG-06] tryb WYCOFANIE: dostępny z każdego etapu — patrz tabela trybów poniżej
```

> **[DS-BUG-06] Tryb WYCOFANIE** — jeżeli operator wyda polecenie wycofania w trakcie toru,
> orchestrator przerywa bieżący etap, zapisuje stan częściowy do `danaco-log` z adnotacją
> `WYCOFANIE`, a tor nie przechodzi do kolejnego etapu. Artefakty zrealizowanych etapów
> pozostają w vault. Tryb WYCOFANIE nie niszczy ukończonych etapów — umożliwia wznowienie
> przez ŚCIEŻKĘ 2 (delta).

> **[DS-BUG-07] Bramka 3 a etap `case`** — bramka 3 (prowenancja LEX 1:1, pinpoint) jest
> BLOKUJĄCA dla etapu `ratio`, ale jej reguła cytowania obowiązuje jawnie już od etapu `case`
> dla każdego powołanego przepisu lub orzeczenia. Przy braku pinpointu w etapie `case`
> bramka 3 może wstrzymać przejście do `ratio`. Adnotacja: bramka 3 stosuje się do KAŻDEGO
> etapu zawierającego cytaty prawne, niezależnie od przypisania kolumnowego w tabeli pokrycia.

Mapowanie historycznych etapów dissect na kanon v1.0:

| Tor dissect (historycznie) | Etap v1.0 | Bramki |
|---|---|---|
| Wszczęcie i ramowanie | case | 0 · 1 · 7 |
| Diagnostyka akt | akta | 1 · 2 · 7 |
| Praca z prawem (LEX) | ratio | 3 · 7 · 8 |
| Subsumpcja ‖ argumentacja nieoczywista + kontra + synteza | ratio/strategia | 7 · 9 |
| Próbny sąd (Iudex probationis) | sad | 7 · 9 (PETL×3) |
| Pakiet + brief + pismo A–G | redakcja | 1·2·4·5·6·8 + finał 0–9 |
| Etap wykonawczy/egzekucyjny (na żądanie) | delta (egzekucja) | 0 · 1 |
| **[DS-BUG-06] WYCOFANIE** | dowolny etap (przerwanie) | — (brak przejścia do kolejnego) |

---

## Warunek aktywacji

**WARUNKOWY** — tor pełny aktywuje się dla **nowej sprawy z aktami na wejściu** (ŚCIEŻKA 1
— bieg bazowy). Realizowany przez orchestratora, nie jako osobny komponent. Dla sprawy w
toku stosuje się deltę (ŚCIEŻKA 2); dla wątku incydentalnego — wątek wpadkowy.

---

## Wywołanie

Dawniej osobny scenariusz; dziś = pętla życia sprawy orchestratora (ŚCIEŻKA 1):

```
[DS-BUG-04] KROK 0 — PRE-WALIDACJA WEJŚCIA (przed inicjacją agenta):
  0a. sprawdź obecność i parsowalność akt wejściowych (materiał do procesowania)
  0b. zweryfikuj istnienie lub możliwość założenia `sprawa-init` (identyfikator sprawy)
  0c. sprawdź, czy vault dla tej sprawy nie zawiera już ukończonych etapów (→ delta, nie bieg bazowy)
  0d. potwierdź, że żaden inny tor nie jest aktywny per ta sprawa (reguła wyłączności — DS-BUG-08)
  → WYNIK: OK → przejdź do kroku 1 | FAIL → zgłoś błąd pre-walidacji, zatrzymaj tor

per etap (case → akta → ratio → strategia ⇄ sad → redakcja):
  1. inicjacja agenta danaco-agent-[etap] z kontraktem danaco-contract-[etap] (delegatura bazowa, CZĘŚĆ I)
  2. wykonanie modułów etapu (M1…MN)
  3. ocena DanacoGate (podzbiór per moduł) → PASS / FAIL(retry×3) / POMINIĘTA
  4. FAIL ×3 → takeover chirurgiczny (STAN 2)
  5. (sad) PETL×3: konfrontacja linii wiodącej z tezą obalającą
  6. checkpoint operatora (WIODĄCA_LINIA / WERDYKT_SĘDZIEGO / BRIEF)
  [DS-BUG-10] wynik POMINIĘTA: zapisz adnotację do vault.meta (sekcja: pominięte_etapy[])
              z polem {etap, przyczyna, timestamp} — BRAK zapisu = naruszenie integralności
po redakcji M5: FINAŁ GATE 0–9 → DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE → eksport
```

---

## Wejście / Wyjście

**Wejście:** sprawa z aktami na wejściu (materiał do pełnego procesowania); założona sprawa
(`sprawa-init`) lub zgoda na założenie.

**Wyjście (artefakt końcowy):** pakiet brandowany (mapa sprawy, karta sprawy, analiza
prawna, memorandum) + brief (11 elementów konstytutywnych) + pismo procesowe A–G + raport
audytu 0–9. Eksport dwoma kanałami (KANAŁ 1 PDF / KANAŁ 2 vault).

**Zależności:** `danaco-orchestrator` (przejął logikę — prowadzi tor); wszystkie agenci
etapowi (case/akta/ratio/strategia/sad/redakcja); `danaco-gate` (bramki skumulowane + finał);
`danaco-rejestr` (stan/graf); LEX (prowenancja).

---

## Zasady specyficzne

| # | Reguła |
|---|---|
| **DS-1** | Sekwencja `case → akta → ratio → strategia ⇄ sad → redakcja` z zależnościami TWARDYMI (etap B wymaga ukończonego A). |
| **DS-2** | Bramki 0–9 stosowane skumulowanie przez etapy; finał 0–9 wyłącznie po M5 redakcji. |
| **DS-3** | Każdy cytat z prowenancją (LEX 1:1, pinpoint) — bramka 3 BLOKUJĄCA; pismo w kanonicznym wzorcu A–G. Bramka 3 obowiązuje dla KAŻDEGO etapu zawierającego cytaty prawne (w tym `case` — DS-BUG-07). |
| **DS-4** | Trzy twarde checkpointy operatora (`orchestrator-checkpoint`): WIODĄCA_LINIA → WERDYKT_SĘDZIEGO → BRIEF; bez decyzji człowieka tok nie przekracza checkpointu. |
| **DS-5** | Pełne pismo wyłącznie po akceptacji briefu; bramka 4 weryfikuje, że pismo realizuje wszystkie elementy zatwierdzonego briefu. |
| **DS-6** | Brak przejścia do pisma przy otwartej blokadzie krytycznej/blokującej którejkolwiek bramki. |
| **DS-7** | Pominięcie etapu analitycznego skracające tor poniżej wymaganego pokrycia bramek = zakaz. |
| **DS-8 (P8)** | Wybór wiodącej linii: siła `S = 0.4·min(ogniwa) + 0.6·EV` (geom-EV), nie średnia arytmetyczna; max 1–2 linie wiodące (więcej = rozmycie). |
| **DS-9 [DS-BUG-01]** | `vault.sad` NIE jest sekcją `hash_sekcji` w `_vault-master-schema.md` — jest plikiem osobnym (`agent-vault-schemas/av-sad.md`). Sekcje hash_sekcji: `case · akta · ratio · strategia · redakcja`. Nie należy traktować vault.sad jako sekcji hashowanej w polach `vault.meta.hash_sekcji`. |
| **DS-10 [DS-BUG-08]** | Reguła wyłączności toru: dla jednej sprawy (id_sprawy) może być aktywny co najwyżej jeden tor w danym momencie. Próba równoległego uruchomienia drugiego toru dla tej samej sprawy = BLOKADA (weryfikacja w pre-walidacji, krok 0). |

**Wzorzec rozumowania (learning) — checkpoint to krok, nie zdanie.** Najgroźniejszą pokusą
toru pełnego jest „przepuścić" sprawę przez checkpointy automatycznie, bo „wszystko wygląda
dobrze". Trzy checkpointy operatora (wiodąca linia, werdykt sądu, brief) są twarde:
maszyna staje i czeka na osąd człowieka. To chroni przed opracowaniem wielostronicowego
pisma niezgodnego z zamierzeniem klienta i przed wysłaniem do sądu linii, której operator
nie zatwierdził.

**Pułapka — pominięcie próbnego sądu.** Kuszące jest przejść od strategii prosto do
redakcji, bo linia „wydaje się mocna". Próbny sąd (sad, PETL×3) zadaje jeden cios w najczulsze
miejsce wybranej osi — to inny ruch niż kontrargumentacja (macierz ≥6 kontrargumentów dla
pokrycia ryzyk). Pominięcie go oznacza, że pierwszą osobą, która obali linię, będzie
przeciwnik na rozprawie — za późno.

---

## Powiązania

> **[DS-BUG-11] Weryfikacja ścieżek:** wszystkie ścieżki relatywne poniżej zweryfikowane
> względem lokalizacji `components/infra-group/danaco-dissect/SKILL.md`. Status: poprawne.

- Karta wywołania komponentu: [`contract.md`](contract.md).
- **Komponent przejmujący logikę:** [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md) (danaco-orchestrator / pętla życia sprawy).
- Realizacja na żywo: [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md), [`../../../orchestrator/routing.md`](../../../orchestrator/routing.md) (ŚCIEŻKA 1 — bieg bazowy).
- Drugi nieaktywny komponent tego typu (rozpoznanie wejścia): [`../danaco-entry/SKILL.md`](../danaco-entry/SKILL.md).
- Kontrakty etapów: [`../../../contracts/`](../../../contracts/) (`danaco-contract-case…redakcja`).
- Bramki: [`../danaco-gate/SKILL.md`](../danaco-gate/SKILL.md) · Stan/graf: [`../danaco-rejestr/SKILL.md`](../danaco-rejestr/SKILL.md).
- Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
