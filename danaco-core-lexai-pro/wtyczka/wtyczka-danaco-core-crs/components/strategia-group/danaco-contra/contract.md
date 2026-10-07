---
name: danaco-contra-contract
description: >-
  Kontrakt wywołania komponentu danaco-contra — moduł M1 (z M5) etapu danaco-strategia.
  Dla każdej linii strony przeciwnej buduje kontrargument w sześciu wymiarach (faktyczny,
  prawny, dowodowy, proceduralny, konstytucyjny, strategiczny) z ripostą, oceną ryzyka
  i mapowaniem w grafie. Wywołujący: danaco-agent-strategia (krok M1). Bramka własna:
  7 (spójność grafu + kompletność macierzy). Inwariant: P6 (macierz reżim×podstawa),
  R8/R9 (spójność grafu).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu `danaco-contra`

> Kontrakt **WYWOŁANIA komponentu** (nie kontrakt etapu). Etapowy: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md).

---

## 2. Warunek aktywacji — BIEG BAZOWY i DELTA

```
BIEG BAZOWY:
    AKTYWACJA: ZAWSZE (pierwszy moduł strategii, bezwarunkowo).
    WARUNEK WEJŚCIA (twardy, dziedziczony z etapu):
        vault.ratio.subsumpcja      != null
        vault.ratio.orzecznictwo    != null
        vault.akta.dekompozycja_narracji != null   (linie przeciwnika)
        IF dekompozycja_narracji == null:
            bramka 7 → POMINIĘTA (jawna adnotacja) — NIE symuluje PASS
            agent eskaluje brak do orchestratora (powrót do akta / STOP)

DELTA:
    AKTYWACJA: ZAWSZE.
    KROK 0 (dziedziczony): READ poprzedniej kontrargumentacji z vault.strategia (baza odniesienia).
    TEST R6 (twardy warunek powrotu do akt) — domyślnie FALSE; TRUE tylko gdy zapalnik
        odsyła do faktu o źródle w aktach nieobecnego w vault AND zachodzi relacja do istniejącej linii.
    ZADANIE: czy zapalnik (a) dodaje wymiar ataku, (b) zmienia ripostę/ryzyko, (c) przestawia ranking.
```

---

## 3. Kontrakt I/O

### WEJŚCIE (READ — uprawnienia tylko do odczytu)

| Źródło | Klucz | Wymagalność |
|---|---|---|
| `vault.akta` | `dekompozycja_narracji` | **wymagane** (bez niego POMINIĘTA) |
| `vault.akta` | `mapa_dowodowa` | wymagane do riposty dowodowej |
| `vault.ratio` | `subsumpcja` | wymagane (mapowanie ripost → kotwice) |
| `vault.ratio` | `orzecznictwo` | wymagane do riposty prawnej |

### WYJŚCIE (WRITE → `danaco-agent-vault`, sekcja `strategia`, klucz `kontrargumentacja`)

```
kontrargumentacja: {
    macierz_6w: { <wymiar>: { atak_przeciwnika, riposta, ryzyko_pct } | { N/D, uzasadnienie } } ×6,
    mapowanie:  [ { riposta_id, id_kotwicy, id_wezla } ],
    ranking_zagrozen: [ { wymiar, linia_id, waga, ryzyko_pct } ]   # sort malejąco (ryzyko × waga)
}
```

> Segregacja uprawnień: BRAK zapisu do `danaco-vault` (główny — wyłącznie orchestrator) i do sekcji innych etapów. Zapis WYŁĄCZNIE do `danaco-agent-vault(strategia)` (bieg bazowy) / `danaco-agent-vault-delta(strategia)` (delta).

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | Status przy niespełnieniu |
|---|---|---|
| **7** | macierz kompletna (6 wymiarów; każde `N/D` z uzasadnieniem); każda riposta ma podstawę + pinpoint; graf spójny (brak węzła-sieroty) | **FAIL** → retry agenta ×3 → takeover CHIRURGICZNY (STAN 2) |
| **7** (brak danych) | dekompozycja narracji przeciwnika niedostępna | **POMINIĘTA** (jawna adnotacja), NIE symuluje PASS |

Narzędzie bramki: `danaco-tool-gate-audyt`. Konwencja statusu: PASS / FAIL (retry ×3) / POMINIĘTA.

---

## 5. Narzędzia (wywołania)

| Narzędzie | Tryb | Cel |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | właściwa norma do riposty prawnej |
| `danaco-tool-lex-wiernosc` | READ | weryfikacja brzmienia cytatu 1:1 (przygotowanie bramki 8 w M2) |
| `danaco-tool-sprawa-podgraf` | WRITE | mapowanie kontrargumentów (węzły + krawędzie) |
| `danaco-tool-gate-audyt` | bramka 7 | spójność grafu kontrargumentów |

---

## 6. Zależności

```
W GÓRĘ (wymaga):   ratio (subsumpcja, orzecznictwo) + akta (dekompozycja_narracji, mapa_dowodowa)
W DÓŁ (zasila):    danaco-armata   (ranking_zagrozen → wybór punktu nośnego)
                   danaco-prognoza (najgroźniejszy kontrargument → scenariusz pesymistyczny)
                   danaco-trigger  (ryzyka ripost → ocena ogniw obronnych linii)
RÓWNOLEGŁOŚĆ:       brak — M1 jest pierwszy, sekwencyjny przed M2.
```

---

## 7. Błędy i przypadki brzegowe

| Sytuacja | Reakcja |
|---|---|
| Brak `dekompozycja_narracji` | bramka 7 → POMINIĘTA + adnotacja; eskalacja do orchestratora |
| Wymiar bez zastosowania | `N/D` + jednozdaniowe uzasadnienie (NIGDY puste pole) |
| Riposta bez podstawy/pinpointu | FAIL bramki 7 (retoryka, nie kontrargument) |
| Węzeł-sierota w grafie | FAIL bramki 7 (R8/R9 — niespójność) |
| Riposta „brak dowodu" przy ciężarze po naszej stronie | błąd metodyczny — riposta nieskuteczna; korekta przed PASS |
| 3× FAIL bramki 7 | takeover CHIRURGICZNY — orchestrator uzupełnia WYŁĄCZNIE brakujące komórki, nie przepisuje macierzy (STAN 2) |

---

## 8. Powiązania

- SKILL komponentu: [`SKILL.md`](SKILL.md) · Moduł: [`../../../stages/strategia/modules/danaco-mod-contra.md`](../../../stages/strategia/modules/danaco-mod-contra.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md)
- Gate: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md) · Takeover: [`../../../orchestrator/takeover.md`](../../../orchestrator/takeover.md)
- Następny: [`../danaco-armata/contract.md`](../danaco-armata/contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
