---
name: gate-system
description: >-
  Specyfikacja systemu jakości DanacoGate: dziesięć bramek 0–9 kontrolujących
  dopuszczalność, terminy i koszty, pokrycie dowodowe, prowenancję i wierność
  cytatu z bazy LEX, formalia pisma, zarzuty zaskarżeniowe, warstwę językową,
  spójność grafu sprawy oraz syntezę-werdykt. Opisuje wagi bramek
  (KRYTYCZNA/BLOKUJĄCA/Wysoka), protokół statusu POMINIĘTA, podzbiory bramek
  wg etapu pipeline, mechanizm R-ARMATA-SALWA dla bramek 3 i 8 przed sądem
  oraz finałowy re-audyt po redakcji z regułami brzegowymi.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# DanacoGate · System Bramek Jakości 0–9

> Inwariant: bramki **PASS / FAIL (retry ×3) / POMINIĘTA** — POMINIĘTA NIGDY nie symuluje PASS.

---

## 1. Cel i rola

DanacoGate to **system kontroli jakości** — obiektywne progi, które każdy produkt agenta
musi przejść, zanim trafi do vault i ostatecznie do PDF. Bramki są **strażnikiem
wierności prawniczej**: zamieniają miękkie „wydaje się dobre" na twarde, audytowalne
kryteria (czy cytat ma prowenancję 1:1? czy termin jest policzony? czy graf sprawy jest
spójny?).

Bramki działają **dwupoziomowo**:
- **PER-MODUŁ** — w trakcie etapu agent/orchestrator stosuje *podzbiór* bramek przyrostowo (właściwy dla danego modułu), nie cały zestaw naraz.
- **FINALNY** — po module M5 redakcji orchestrator wykonuje **pełny re-audyt 0–9** całego pisma → DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE.

### Metodyka prawnicza

Każda bramka odwzorowuje realną oś kontroli pisma procesowego:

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
| synteza/werdykt | 9 | całościowa ocena linii |

---

## 2. Zasada POMINIĘTA — protokół

```
status = POMINIĘTA   (NIE PASS, NIE FAIL)
obligatoryjna adnotacja: "bramka [N] POMINIĘTA — brak danych: [przyczyna]"
POMINIĘTA nie blokuje pipeline (ale WIDOCZNA w finałowym raporcie)
POMINIĘTA × bramka KRYTYCZNA = flag dla operatora (nie blokada automatyczna)
```

**Dlaczego POMINIĘTA istnieje:** uczciwość systemu. Bramka bez danych (np. bramka 5
„zarzuty zaskarżeniowe" w piśmie wszczynającym, gdzie nie ma jeszcze rozstrzygnięcia do
zaskarżenia) **nie może udawać PASS** — to byłoby fałszowanie kontroli jakości. POMINIĘTA
jawnie deklaruje „nie dotyczy / brak danych" z przyczyną, pozostając widoczna w raporcie.
Gdy POMINIĘTA dotyka bramki KRYTYCZNEJ, system *nie blokuje automatycznie*, lecz **flaguje
operatorowi** do świadomej decyzji.

---

## 3. Tabela bramek 0–9

| Nr | Przedmiot kontroli | Waga | Stosowana w | Przy FAIL |
|---|---|---|---|---|
| **0** | Reżim i dopuszczalność (w ratio: TEMPORALNY FAIL — R1) | KRYTYCZNA | case M2, ratio M1+M4 (temporalna), redakcja M1 + finał | STOP etapu |
| **1** | Terminy i koszty | KRYTYCZNA | case M3, akta M5, redakcja M4+M6 + finał | STOP eksportu |
| **2** | Pokrycie dowodowe + pinpoint | KRYTYCZNA | akta M3+M6, ratio M4, redakcja M4 + finał | STOP eksportu |
| **3** | Prowenancja cytatu (LEX) | BLOKUJĄCA | ratio M1+M2, redakcja finał | BLOKADA PDF |
| **4** | Formalia i brief | Wysoka | redakcja M1+M5 + finał | Retry agenta |
| **5** | Zarzuty zaskarżeniowe | KRYTYCZNA/Wysoka | redakcja M3 + finał [POMINIĘTA jeśli N/A] | Retry / STOP |
| **6** | Warstwa językowa — most arg. | Średnia/BLOKUJĄCA | redakcja M2+M5 + finał | Retry / blokada |
| **7** | Spójność grafu sprawy | Wysoka | case M4, akta M3+M4, ratio M3–M5, strategia M1+M3, sad M2 + finał | Retry agenta |
| **8** | Wierność cytatu | Wysoka | ratio M2+M4+M5, redakcja M5 + finał | Retry agenta |
| **9** | Synteza — werdykt zbiorczy | — | strategia M3+M4, sad per-iter., finał | — |

---

## 4. Wagi — definicje operacyjne

```
KRYTYCZNA:          FAIL blokuje eksport; retry ×3 → takeover → eksport STAN 2
BLOKUJĄCA:          FAIL blokuje PDF (vault/index/log bez PDF); NIE MA retry
Wysoka:             FAIL → retry ×3 → takeover STAN 2
Średnia/BLOKUJĄCA:  mieszana — ocena orchestratora per kontekst pisma
```

**Różnica KRYTYCZNA vs BLOKUJĄCA — kluczowa:**
- **KRYTYCZNA** daje agentowi szansę poprawy (retry ×3), a po wyczerpaniu — takeover (STAN 2).
- **BLOKUJĄCA** (bramka 3 — prowenancja) **nie ma retry** w trybie normalnym: albo cytat ma prowenancję 1:1, albo PDF nie powstaje. Halucynacja autorytetu jest błędem, którego nie „poprawia się próbami" — wymaga prawidłowego wywołania bazy.

> **Zmiana wag w trybie takeover:** bramki 3 i 8 stają się KRYTYCZNE typu STOP-bez-retry
> (jak bramka 0). Patrz `takeover.md` §5.

---

## 5. Podzbiory bramek per etap (mapa stosowania)

```
case      :  0 · 1 · 7                         (dopuszczalność, terminy, spójność)
akta      :  1 · 2 · 7                         (terminy/koszty, pokrycie dowodowe, graf)
ratio     :  0 · 2 · 3 · 7 · 8                (temporalny R1 + P2 + prowenancja + graf + wierność)
strategia :  7 · 9                             (spójność grafu, werdykt syntetyczny)
sad       :  7 · 9   (per iteracja PETL)       (spójność, werdykt konfrontacji)
redakcja  :  1 · 2 · 4 · 5 · 6 · 8  →  FINAŁ 0–9
```

```
          0   1   2   3   4   5   6   7   8   9
case      ✓   ✓   ·   ·   ·   ·   ·   ✓   ·   ·
akta      ·   ✓   ✓   ·   ·   ·   ·   ✓   ·   ·
ratio     ✓   ·   ✓   ✓   ·   ·   ·   ✓   ✓   ·   (0/2: temporalne R1+P2; 3: prowenancja)
strategia ·   ·   ·   ·   ·   ·   ·   ✓   ·   ✓
sad       ·   ·   ·   ·   ·   ·   ·   ✓   ·   ✓
redakcja  ✓   ✓   ✓   ✓   ✓   ✓   ✓   ✓   ✓   ✓  ◄── FINAŁ pełny 0–9
```

**Uprawnienia:** agent wywołuje `danaco-tool-gate-audyt` per-modułowo (podzbiór);
finał Gate 0–9 wywołuje **wyłącznie orchestrator** po M5 redakcji.

---

## 6. R-ARMATA-SALWA — bramki 3 i 8 przed wejściem do pętli sad

```
Armata z linii bronionej (WEJŚCIE A) MUSI przejść bramki 3 i 8
PRZED przekazaniem do danaco-agent-sad:
  bramka 3 (prowenancja): każdy cytat armaty = wywołanie bazy 1:1 — BLOKADA STOP
  bramka 8 (wierność):    WSKAZUJE NORMĘ + POPIERA AUTORYTETEM — BLOKADA STOP
Niezdanie → retry ARMATY (max ×2) → po ×2: takeover chirurgiczny armaty (R2)
Armata bez prowenancji NIE wchodzi do PETL — STOP przed przekazaniem.
```

> **Wyjaśnienie sprzeczności pozornej (BG-05):** GS-2 mówi, że bramka 3 **nie ma retry**
> — dotyczy to trybu normalnego oceny pisma, gdzie FAIL bramki 3 jest wadą nienaprawialną
> (cytat albo pochodzi z bazy 1:1, albo nie). R-ARMATA-SALWA (R10) to **inny tryb**:
> retry dotyczy tu **przebudowania armaty** (agent ratio/strategia ponownie wywołuje bazę
> i konstruuje cytat od nowa), nie ponownego oceniania tego samego cytatu przez bramkę.
> Bramka 3 nadal działa bez retry dla **konkretnego cytatu** — jeśli cytat po przebudowie
> armaty znowu nie ma prowenancji 1:1, wchodzi takeover chirurgiczny (R2), nie kolejna
> próba. Zasada: **retry armaty ≠ retry bramki**. GS-2 pozostaje niezmienione.

**Dlaczego:** nie ma sensu konfrontować linii, której autorytet jest niezweryfikowany —
przeciwnik (agent sad) obaliłby ją cytatem, który i tak był halucynacją. Bramki 3 i 8 są
*warunkiem wstępnym* uczciwej konfrontacji (R10 — ARMATA-SALWA).

---

## 7. Finał DanacoGate 0–9 (po M5 redakcji — jedyne miejsce pełnego re-audytu)

```
INPUT:  gotowe pismo + vault + brief (zatwierdzony)

WYNIKI:
  DOPUSZCZONE  → eksport KANAŁ 1 (PDF) + KANAŁ 2 (vault/index/log)
  DO POPRAWY   → orchestrator wskazuje ETAP + KONKRETNE korekty → ponowny finał
  ZABLOKOWANE  → STOP; brak PDF; paczka: vault/index/log z error_log;
                 danaco-log(ZABLOKOWANE, przyczyna)
```

```
       gotowe pismo + vault + brief
                  │
                  ▼
        ┌─────────────────────┐
        │  PEŁNY RE-AUDYT 0–9  │
        └──────────┬──────────┘
       ┌───────────┼────────────┐
       ▼           ▼            ▼
  wszystko PASS  jakaś bramka  KRYTYCZNA/BLOKUJ.
  (lub POMINIĘTA  Wysoka FAIL   FAIL nieusuwalne
   nieblokujące)      │              │
       │              ▼              ▼
  DOPUSZCZONE     DO POPRAWY     ZABLOKOWANE
       │              │              │
   EKSPORT        wskazanie       STOP, brak PDF
 KANAŁ 1 ║ 2    etapu + korekt   paczka z error_log
                + ponowny finał
```

---

## 8. Algorytm oceny bramki (krok-po-kroku)

```
1. Identyfikacja podzbioru: który zestaw bramek stosuje się do tego modułu/etapu (§5).
2. Per bramka:
   a. Czy są dane do oceny?  NIE → POMINIĘTA + adnotacja przyczyny.
   b. TAK → ocena kryterium bramki (np. prowenancja: czy cytat = wywołanie bazy 1:1?).
   c. Spełnione → PASS.  Niespełnione → FAIL.
3. Reakcja na FAIL wg wagi:
   KRYTYCZNA → retry agenta ×3 → takeover (STAN 2).
   BLOKUJĄCA → brak retry → blokada PDF (vault/index/log bez PDF).
   Wysoka    → retry ×3 → takeover.
4. Zapis wyniku per bramka (PASS/FAIL/POMINIĘTA + przyczyna) — wejście do logu/raportu.
5. (Finał) agregacja 0–9 → DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE.
```

---

## 9. Reguły brzegowe

| # | Reguła |
|---|---|
| GS-1 | POMINIĘTA ≠ PASS i ≠ FAIL; zawsze z jawną przyczyną; widoczna w raporcie finałowym. |
| GS-2 | Bramka 3 (BLOKUJĄCA) nie ma retry w trybie normalnym — prowenancja albo jest 1:1, albo PDF nie powstaje. |
| GS-3 | Pełny re-audyt 0–9 wykonuje WYŁĄCZNIE orchestrator i WYŁĄCZNIE po M5 redakcji. |
| GS-4 | Bramka 5 jest POMINIĘTA, gdy nie dotyczy (pismo bez elementu zaskarżeniowego). |
| GS-5 | W trybie takeover bramki 3 i 8 = KRYTYCZNE STOP-bez-retry (zmiana wagi — patrz takeover.md). |
| GS-6 | DO POPRAWY wskazuje KONKRETNY etap + KONKRETNE korekty — nigdy „popraw ogólnie". |
| GS-7 (R10) | R-ARMATA-SALWA: armata przed PETL przechodzi bramki 3 i 8 (BLOKADA STOP); **retry armaty (max ×2) ≠ retry bramki** — GS-2 pozostaje niezmienione; armata bez prowenancji NIE wchodzi do PETL. |

---

## 10. Treść learningowa — jak myśleć bramkami

**Wzorzec (przyrostowość):** nie audytuj całego pisma po każdym module — to marnotrawstwo
i fałszywe poczucie kontroli. Bramka 0 (dopuszczalność) ma sens w case M2, nie w ratio M3.
Stosuj *właściwy podzbiór we właściwym miejscu*, a pełny audyt zostaw na finał.

**Pułapka „symulacji PASS":** kuszące jest oznaczyć bramkę bez danych jako PASS, żeby
„nie blokować". To najgroźniejszy antywzorzec — fałszuje kontrolę jakości i może
przepuścić pismo z luką (np. nieobliczony termin). Zawsze POMINIĘTA z przyczyną.

**Wzorzec (prowenancja jako linia czerwona):** bramka 3 nie negocjuje. Cytat orzeczenia
bez wywołania bazy 1:1 z pinpointem = potencjalna halucynacja = pismo z fałszywym
autorytetem = wpadka na rozprawie. To dlatego bramka 3 jest BLOKUJĄCA bez retry, a w
takeover wręcz KRYTYCZNA STOP.

**Kontrprzykład:** redakcja kończy M5, orchestrator robi finał. Bramka 8 (wierność cytatu)
FAIL — jeden cytat w piśmie różni się od źródła o słowo. To nie jest „drobiazg do PASS" —
to FAIL Wysoki → retry → jeśli nie naprawione, takeover sekcji. Werdykt finałowy: DO
POPRAWY (wskazanie: redakcja, sekcja orzecznictwo, cytat X — przywróć brzmienie 1:1).

---

## 11. Powiązania

- `SKILL.md` — kompetencja #3 (Gate).
- `takeover.md` — eskalacja wag 3/8 i ścieżka po 3× FAIL.
- `routing.md` — podzbiory bramek per etap w pipeline.
- `exit-states.md` — DOPUSZCZONE → STAN 1, ZABLOKOWANE → STAN 3.
- `../contracts/danaco-contract-orchestrator.md` — SEKCJA 2 (DANACOGATE), SEKCJA 3 (R-ARMATA-SALWA).
- Narzędzie audytu: `mcp danaco-tool-gate-audyt` (per-moduł, wywoływane przez agenta).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
