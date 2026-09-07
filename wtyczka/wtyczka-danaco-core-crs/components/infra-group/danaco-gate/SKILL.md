---
name: danaco-gate
user-invocable: false
description: >-
  Warstwa audytu DanacoGate w pipeline Danaco Core CRS — system kontroli jakości złożony z dziesięciu niezależnych bramek (0–9), z których każda zamienia miękką ocenę pisma na twarde, audytowalne kryterium: dopuszczalność, terminy, ciężar dowodu, wierność prowenancji (3, 8), formalia, środki zaskarżenia, most argumentacyjny, spójność grafu i syntezę. Działa dwupoziomowo: na poziomie modułu (agent) i finalnie (pełny re-audyt 0–9 po M5, orchestrator). Ocenia gotowy wynik (PASS / FAIL / POMINIĘTA).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-gate

> Plik referencyjny komponentu (nie jest samodzielnym skillem) · Grupa: `infra-group` · Status: ✓ istniejący

---

## Identyfikator kanonalny

`danaco-gate`

Komponent infrastrukturalny typu **warstwa audytu**. **Nie jest etapem analizy** i **nie ma
własnego agenta merytorycznego** — jest siatką kontrolną wbudowaną w cały pipeline,
wywoływaną narzędziem `danaco-tool-gate-audyt`. Ocenia gotowy wynik (PASS / FAIL / POMINIĘTA);
nie tworzy treści. Pełną definicję progów i algorytmu zawiera
[`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md); ten plik jest
kartą komponentu.

> ### ⚠ Granice (przeczytaj najpierw)
> - DanacoGate **nie produkuje treści** — autorem artefaktu pozostaje orchestrator (synteza z przesianych wyników).
> - **UPRAWNIENIE:** orchestrator wywołuje **finał Gate 0–9** (po M5 redakcji); agent wywołuje `gate-audyt` **per-modułowo** (podzbiór bramek właściwy dla etapu).
> - Bramka **nie liczy za autora** — ocenia gotowy wynik, nie zastępuje pracy.

---

## Rola

`danaco-gate` to **system kontroli jakości** — dziesięć niezależnych bramek (0–9), z których
każda sprawdza jeden wymiar wierności pisma procesowego. Bramki zamieniają miękkie „wydaje
się dobre" na twarde, audytowalne kryteria: czy cytat ma prowenancję 1:1? czy termin jest
policzony? czy graf sprawy jest spójny? Działają **dwupoziomowo**: per-moduł (przyrostowy
podzbiór w trakcie etapu) i finalnie (pełny re-audyt 0–9 po redakcji).

### Metodyka prawnicza — każda bramka to oś kontroli pisma

| Oś kontroli | Bramka(i) | Podstawa |
|---|---|---|
| dopuszczalność i właściwość | 0 | art. 199, 1099 KPC; przepisy ustrojowe |
| terminy zawite i koszty | 1 | art. 130³, 168 KPC; UKSC |
| ciężar dowodu i pokrycie | 2 | art. 6 KC, 232 KPC |
| wierność autorytetu | 3, 8 | zakaz powoływania nieistniejących orzeczeń |
| formalia pisma | 4 | art. 126, 187 § 1 KPC |
| środki zaskarżenia | 5 | art. 368, 394 KPC |
| język i most argumentacyjny | 6 | komunikatywność + WSKAZUJE NORMĘ + POPIERA AUTORYTETEM |
| spójność stanu faktycznego | 7 | graf sprawy bez sprzeczności |
| synteza / werdykt | 9 | całościowa ocena linii |

Pismo procesowe może być przekonujące i **mimo to wadliwe**: oparte na nieaktualnym
przepisie, cytujące orzeczenie, którego baza nie zna, pominięte w terminie, niespójne z
grafem. DanacoGate to siatka, przez którą przechodzi każdy etap i procesowe pismo.

---

## Etap i moduł

Etap: `infra` (warstwa audytu wbudowana w cały pipeline) | Moduł: — (nie ma modułu
operacyjnego; jest *wywoływany* przez moduły agentów i przez orchestratora w finale).

Mapa stosowania (podzbiory per etap):

```
          0   1   2   3   4   5   6   7   8   9
case      ✓   ✓   ·   ·   ·   ·   ·   ✓   ·   ·
akta      ·   ✓   ✓   ·   ·   ·   ·   ✓   ·   ·
ratio     ✓   ·   ✓   ✓   ·   ·   ·   ✓   ✓   ·   (0/2: temporalne R1+P2; 3: prowenancja)
strategia ·   ·   ·   ·   ·   ·   ·   ✓   ·   ✓
sad       ·   ·   ·   ·   ·   ·   ·   ✓   ·   ✓   (per iteracja PETL)
redakcja  ✓   ✓   ✓   ✓   ✓   ✓   ✓   ✓   ✓   ✓   ◄── FINAŁ pełny 0–9
```

---

## Warunek aktywacji

**WARUNKOWY** — wywoływany na żądanie modułu agenta (podzbiór) lub orchestratora (finał).
Nie uruchamiaj wprost „w sprawie" — to narzędzie kontroli, nie etap.

| Wywołanie | Kto | Kiedy |
|---|---|---|
| **podzbiór bramek** | agent etapowy | po module (bieg bazowy i delta) — `gate-audyt(ktore=[N,...])` |
| **finał 0–9** | WYŁĄCZNIE orchestrator | po M5 redakcji — pełny re-audyt (bieg bazowy i delta) |
| **R-ARMATA-SALWA (R10)** | orchestrator | bramki 3 i 8 przed wejściem armaty do PETL |
| **pre-0** (recepcja) | wejście | konflikt interesów + RODO (poza domyślnym łańcuchem) |

---

## Wywołanie

```
danaco-tool-gate-audyt(katalog_sprawy, sygnatura, ktore=[N, ...])
  → per bramka: PASS / FAIL / POMINIĘTA + uzasadnienie
  → wynik trafia do danaco-index + danaco-log
  → (finał) agregacja 0–9 → DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE
```

Algorytm oceny (krok-po-kroku):

```
1. Identyfikacja podzbioru bramek właściwego dla modułu/etapu.
2. Per bramka:
   a. Są dane do oceny?  NIE → POMINIĘTA + obowiązkowa adnotacja przyczyny.
   b. TAK → ocena kryterium (np. prowenancja: czy cytat = wywołanie bazy 1:1?).
   c. Spełnione → PASS.  Niespełnione → FAIL.
3. Reakcja na FAIL wg wagi:
   KRYTYCZNA → retry agenta ×3 → takeover (STAN 2).
   BLOKUJĄCA → brak retry → blokada PDF (vault/index/log bez PDF).
   Wysoka    → retry ×3 → takeover.
4. Zapis wyniku per bramka (PASS/FAIL/POMINIĘTA + przyczyna) do logu/raportu.
5. (Finał) agregacja 0–9 → DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE.
```

---

## Wejście / Wyjście

**Wejście:** artefakt modułu (podzbiór) **lub** gotowe pismo + vault + brief (finał);
parametr `ktore=[N,...]`; `katalog_sprawy`, `sygnatura`.

**Wyjście:**
- per bramka: status (PASS / FAIL / POMINIĘTA) + uzasadnienie,
- (finał) werdykt zbiorczy: DOPUSZCZONE → KANAŁ 1+2 / DO POPRAWY → etap + korekty / ZABLOKOWANE → STOP bez PDF,
- wpis do `danaco-index` i `danaco-log`.

**Tabela wag (operacyjna):**

| Waga | Reakcja na FAIL |
|---|---|
| **KRYTYCZNA** | FAIL blokuje eksport; retry ×3 → takeover → eksport STAN 2 |
| **BLOKUJĄCA** | FAIL blokuje PDF (vault/index/log bez PDF); **brak retry** |
| **Wysoka** | FAIL → retry ×3 → takeover STAN 2 |
| **Średnia/BLOKUJĄCA** | mieszana — ocena orchestratora per kontekst (np. bramka 6 podnosi wagę przy nasyceniu hedgingu > 2× progu) |

**Zależności:** wywoływany przez agentów (podzbiór) i orchestratora (finał); wynik czytany
przez orchestratora przy rozstrzyganiu kanałów; korzysta z prowenancji LEX (bramki 3/8) i
grafu rejestru (bramka 7).

---

## Zasady specyficzne

| # | Reguła |
|---|---|
| **GS-1** | POMINIĘTA ≠ PASS i ≠ FAIL; zawsze z jawną przyczyną; widoczna w raporcie finałowym. POMINIĘTA × bramka KRYTYCZNA = flaga dla operatora (nie blokada automatyczna). |
| **GS-2** | Bramka 3 (BLOKUJĄCA) **nie ma retry** w trybie normalnym — prowenancja albo jest 1:1, albo PDF nie powstaje. |
| **GS-3** | Pełny re-audyt 0–9 wykonuje WYŁĄCZNIE orchestrator i WYŁĄCZNIE po M5 redakcji. |
| **GS-4** | Bramka 5 jest POMINIĘTA, gdy nie dotyczy (pismo bez elementu zaskarżeniowego). |
| **GS-5** | W trybie **takeover** bramki 3 i 8 = KRYTYCZNE STOP-bez-retry (zmiana wagi — `takeover.md`). |
| **GS-6** | DO POPRAWY wskazuje KONKRETNY etap + KONKRETNE korekty — nigdy „popraw ogólnie". |
| **GS-7 (R10)** | R-ARMATA-SALWA: armata przed PETL przechodzi bramki 3 i 8 (BLOKADA STOP); armata bez prowenancji NIE wchodzi do pętli sad. |

**Wzorzec rozumowania (learning) — przyrostowość.** Nie audytuj całego pisma po każdym
module — to marnotrawstwo i fałszywe poczucie kontroli. Bramka 0 (dopuszczalność) ma sens w
case M2, nie w ratio M3. Stosuj *właściwy podzbiór we właściwym miejscu*, pełny audyt zostaw
na finał.

**Pułapka „symulacji PASS".** Kuszące jest oznaczyć bramkę bez danych jako PASS, żeby „nie
blokować". To najgroźniejszy antywzorzec — fałszuje kontrolę i może przepuścić pismo z luką
(np. nieobliczony termin zawity). Zawsze POMINIĘTA z przyczyną.

**Prowenancja jako linia czerwona.** Bramka 3 nie negocjuje. Cytat orzeczenia bez wywołania
bazy 1:1 z pinpointem = potencjalna halucynacja = pismo z fałszywym autorytetem = wpadka na
rozprawie. Dlatego bramka 3 jest BLOKUJĄCA bez retry, a w takeover wręcz KRYTYCZNA STOP.

**Kontrprzykład.** Finał: bramka 8 (wierność cytatu) FAIL — jeden cytat różni się od źródła
o słowo. To nie „drobiazg do PASS" — to FAIL Wysoki → retry → jeśli nienaprawione, takeover
sekcji. Werdykt: DO POPRAWY (wskazanie: redakcja, sekcja orzecznictwo, cytat X — przywróć
brzmienie 1:1).

---

## Powiązania

- Karta wywołania komponentu: [`contract.md`](contract.md).
- Pełna definicja progów/algorytmu: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md).
- Takeover (eskalacja wag 3/8): [`../../../orchestrator/takeover.md`](../../../orchestrator/takeover.md).
- Routing (podzbiory per etap): [`../../../orchestrator/routing.md`](../../../orchestrator/routing.md).
- Stany wyjścia (DOPUSZCZONE→STAN 1, ZABLOKOWANE→STAN 3): [`../../../orchestrator/exit-states.md`](../../../orchestrator/exit-states.md).
- Orchestrator (wywołuje finał): [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md).
- Rejestr (bramka 7 — graf): [`../danaco-rejestr/SKILL.md`](../danaco-rejestr/SKILL.md).
- Kontrakt master: [`../../../contracts/danaco-contract-orchestrator.md`](../../../contracts/danaco-contract-orchestrator.md) — SEKCJA 2 (DANACOGATE), SEKCJA 3 (R-ARMATA-SALWA).
- Tool-doc: [`../../../tools/orchestrator/danaco-tool-gate-audyt.md`](../../../tools/orchestrator/danaco-tool-gate-audyt.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
