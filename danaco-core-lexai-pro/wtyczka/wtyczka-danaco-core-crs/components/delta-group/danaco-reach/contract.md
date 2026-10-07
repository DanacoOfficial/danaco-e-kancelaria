---
name: danaco-reach-contract
description: >-
  Kontrakt wywołania komponentu danaco-reach — orkiestruje całą fazę wykonawczą i egzekucyjną:
  od klauzuli wykonalności (art. 776 KPC), przez wszczęcie egzekucji i kontrolę czynności
  organu (skarga 767 vs. powództwo przeciwegzekucyjne 840), po rozliczenie kosztów —
  spinając moduły klauzula i egzekucja bez duplikowania ich logiki. Etap analizy
  (orkiestracja fazy wykonawczej) w danaco-delta, grupa delta-group — kontrakt jakościowy,
  bramki audytu 0, 1, 3.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-reach

---

## 1. Warunek aktywacji (bieg bazowy / delta)

| Ścieżka | Aktywacja | Warunek |
|---|---|---|
| **bazowa** (nowa sprawa) | ❌ NIEAKTYWNY | Faza po rozstrzygnięciu — bieg bazowy jej nie obejmuje. |
| **delta** | ✅ WARUNKOWY | `IF rozstrzygniecie_korzystne AND (prawomocne OR natychmiast_wykonalne) AND zaspokojenie≠osiagniete THEN run` |

Brama wejścia: wyłącznie po delegacji orchestratora (router → projekcja → delegacja). W sprawie nie uruchamiać bezpośrednio.

---

## 2. Kontrakt I/O

### Wejście (od orchestratora)
```
tytul_egzekucyjny   : {typ, tresc, prawomocny}    (vault.redakcja)
status_klauzuli     : istnieje / brak
majatek_dluznika    : opis (opcjonalny)
wartosc_swiadczenia : kwota
```

### Wyjście (danaco-agent-vault-delta — sekcja delta-reach)
```
tytul_wykonawczy : {tytul_egzekucyjny, klauzula, status}   (art. 776 KPC)
egzekucja        : {sposoby[], komornik, wniosek}          (art. 758 i n. KPC)
kontrola         : {skarga_767:{przedmiot,termin}, rozgraniczenie_840}
koszty           : {oplaty_egzekucyjne, podstawa}
harmonogram      : [{czynnosc, termin}]
KANAŁ 1 (PDF): pisma egzekucyjne + Analiza prawna
KANAŁ 2: danaco-index + danaco-log
```

---

## 3. Bramki per-modułowe

| Bramka | Warunek PASS | Zasada POMINIĘTA |
|---|---|---|
| **0 — intake** | Kontekst fazy wczytany (tytuł, status klauzuli) | jawna adnotacja |
| **1 — struktura** | Pisma i sekcje vault zgodne z kontraktem etapu; terminy zarejestrowane | nie symuluje PASS |
| **3 — prowenancja** | Podstawy (KPC cz. III) i stawki opłat 1:1 z LEX | KRYTYCZNA, nie do pominięcia |

Ocena progowa: `danaco-tool-etap-waliduj` (PASS → DALEJ / FAIL → ZAWRÓĆ). Bez progu liczbowego — kontrakt jakościowy.

---

## 4. Zależności

- **Narzędzia:** `danaco-tool-lex-pakiet` ({akt:"KPC", art:"776,758,767,840,844,880,889,921,913"} + ustawa o kosztach komorniczych), `danaco-tool-studio-artefakt`, `danaco-tool-studio-analiza-prawna`, `danaco-tool-etap-waliduj`, `danaco-tool-sprawa-zapisz-sekcje`.
- **Komponenty:** `danaco-egzekucja` (silnik czynności — reach woła egzekucję), `danaco-koszty`, `danaco-terminy`, `danaco-studio`.
- **Moduły:** `danaco-mod-delta-klauzula`, `danaco-mod-delta-egzekucja`.

---

## 5. Błędy i obsługa (3-strike, R-serie)

| Sytuacja | Reakcja |
|---|---|
| Wszczęcie egzekucji bez tytułu wykonawczego | Cofnij → najpierw klauzula (`danaco-mod-delta-klauzula`, art. 776 KPC) |
| Skarga 767 po terminie / zły środek (767 vs 840) | FAIL → korekta doboru środka i terminu |
| Podstawy/stawki z pamięci, nie z LEX | FAIL bramki 3 → retry z prowenancją |
| Duplikacja logiki silnika egzekucyjnego | Deleguj czynności do `danaco-egzekucja` |
| 3× FAIL z tej samej przyczyny | Takeover chirurgiczny orchestratora (R2) → STAN 2 |

---

## 6. Plik spec

Pełna metodyka: [`SKILL.md`](SKILL.md). Moduły: `stages/delta/conditional-modules/danaco-mod-delta-klauzula.md` + `danaco-mod-delta-egzekucja.md`. Silnik czynności: `components/delta-group/danaco-egzekucja/`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
