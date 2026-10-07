---
name: danaco-update-contract
description: >-
  Kontrakt wywołania komponentu danaco-update — na podstawie rzeczywistej delty stanu i
  historii czynności wyznacza dla każdego etapu re-runu jeden z pięciu trybów wyniku
  (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE) oraz wykrywa stagnację procesową jako
  nieoczywisty zapalnik; operacje zapisu do vault są atomowe z protokołem rollback przy
  niepowodzeniu. Komponent rdzenia delty (sterowanie trybem wyniku) w etapie danaco-delta,
  grupa delta-group — kontrakt jakościowy, bez progu ilościowego.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-update

---

## 1. Warunek aktywacji (bieg bazowy / delta)

| Ścieżka | Aktywacja | Warunek |
|---|---|---|
| **bazowa** (nowa sprawa) | ❌ NIEAKTYWNY | Brak poprzedniego wyniku — delta niepoliczalna; logika trybów nie ma zastosowania. |
| **delta** | ✅ ZAWSZE | `vault ISTNIEJE AND ≥1 etap bazowy UKOŃCZONY AND wywołanie="delta" AND (opis_zapalnika≠∅ OR stagnacja=TRUE)` |

Brama wejścia: komponent uruchamiany WYŁĄCZNIE po delegacji orchestratora (router → projekcja → delegacja). Bezpośrednie wywołanie w sprawie zakazane.

---

## 2. Kontrakt I/O

### Wejście (od orchestratora)
```
opis_zapalnika : string          # nowe okoliczności
sprawa_diff    : JSON            # danaco-tool-sprawa-diff
stan_vault     : JSON            # danaco-tool-sprawa-projekcja
historia_log   : [wpis]          # danaco-tool-orchestrator-log (analiza temporalna)
prog_stagnacji : int (dni)       # konfiguracja per tryb postępowania
```

### Wyjście (do danaco-agent-vault-delta → scalenie do danaco-vault przez orchestratora)
```
delta_update.tryb_per_etap        : {case,akta,ratio,strategia,sad,redakcja} → tryb ∈ R-trybów
delta_update.stagnacja            : {wykryta, dni_bezczynnosci, podmiot}
delta_update.rekomendacje_rownolegle : [{czynnosc, podstawa(LEX), termin(obliczony)}]
delta_update.wersjonowanie        : {sekcje_nadpisane[], sekcje_dopisane[]}
```
Tryby wyniku: **UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE** (R5).

---

## 3. Bramki per-modułowe

| Bramka | Warunek PASS | Zasada POMINIĘTA |
|---|---|---|
| **1 — struktura** | Sekcje vault zgodne z kontraktem etapu; wersjonowanie zachowane | nie symuluje PASS; FAIL → retry ×3 |
| **9 — walidacja procesowa (R9)** | Każda rekomendacja dopuszczalna i terminowa | KRYTYCZNA dla rekomendacji czynności |
| **3 — prowenancja** | Każda podstawa cytowana 1:1 z LEX (pinpoint) | nie do pominięcia |

Brak progu ilościowego — kontrakt jakościowy (reguły + zakazy). Ocena struktury: `danaco-tool-etap-waliduj`.

---

## 4. Zależności

- **Narzędzia:** `danaco-tool-sprawa-diff`, `danaco-tool-sprawa-projekcja`, `danaco-tool-orchestrator-log`, `danaco-tool-sprawa-zapisz-sekcje`, `danaco-tool-orchestrator-checkpoint` (eskalacja WYCOFANIE).
- **Komponenty:** `danaco-terminy` (obliczenie terminów), `danaco-prognoza` (EV dla WYCOFANIE), `danaco-sedzia` (PETL×3 dla warunku (b) WYCOFANIA).
- **Moduł warunkowy:** `danaco-mod-delta-terminy` (test stagnacji / termin skargi na przewlekłość).
- **Konsumenci:** każdy etap delta odczytuje swój `tryb_per_etap`.

---

## 5. Błędy i obsługa (3-strike, R-serie)

| Sytuacja | Reakcja |
|---|---|
| Rekomendacja bez terminu/podstawy | FAIL bramki 9 → retry z jawnym przypomnieniem warunku |
| Nadpisanie zamiast append (utrata historii) | FAIL bramki 1 → retry; ochrona wersjonowania |
| Analiza od zera (zamiast delty) | FAIL — naruszenie zasady addytywności |
| 3× FAIL z tej samej przyczyny | **Takeover chirurgiczny orchestratora (R2)** → STAN 2 wyjścia |
| Warunki WYCOFANIA spełnione | Eskalacja `danaco-tool-orchestrator-checkpoint` (NIGDY automatycznie) |

---

## 5A. Atomowość operacji update (CRITICAL)

Każda operacja update jest **atomowa** — albo wszystkie sekcje vault wyznaczone dla danego trybu zostają zapisane w całości, albo żadna. Częściowy zapis jest zakazany.

Protokół atomowy:
```
1. PRE-WALIDACJA wersji (patrz §5C) — przed jakimkolwiek zapisem
2. ZAPIS DO danaco-log: wpis PRE-UPDATE (timestamp, id_sprawy, wersja_bazowa, tryb_per_etap)
3. ZAPIS SEKCJI — wszystkie sekcje objęte trybem naraz (transakcja logiczna)
4. WERYFIKACJA — hash_sekcji przeliczony po zapisie vs. oczekiwany
5. ZAPIS DO danaco-log: wpis POST-UPDATE (timestamp, nowa_wersja, hash_vault, status=OK)
```

Jeśli krok 3 lub 4 zawiedzie → uruchom procedurę rollback (§5B). Nigdy nie pozostawiaj vault w stanie częściowym.

---

## 5B. Rollback przy nieudanym update (CRITICAL)

Jeśli operacja update nie zakończyła się sukcesem (błąd zapisu, hash niezgodny, przerwanie):

```
ROLLBACK PROCEDURE:
1. ZATRZYMAJ wszelkie dalsze zapisy do vault
2. PRZYWRÓĆ vault_current → symlink na wersję przed updatem (wersja_bazowa)
3. ZAPISZ do danaco-log: wpis ROLLBACK (timestamp, przyczyna, wersja_przywrócona)
4. POWIADOM orchestratora: status=ROLLBACK, przyczyna, wersja_aktywna
5. Orchestrator decyduje: retry update (max 3×) lub STAN 2 (takeover chirurgiczny)
```

Rollback jest **operacją bezpieczną** — poprzednia wersja jest zawsze dostępna w archiwum (zasada niemutowalności z `versioning.md`). Rollback nigdy nie kasuje archiwum.

---

## 5C. Pre-condition check — walidacja wersji przed update (HIGH)

Przed każdą operacją zapisu do vault danaco-update MUSI wykonać:

```
PRE-UPDATE CHECK:
1. Odczytaj meta.wersja z vault_current        → wersja_aktualna
2. Odczytaj sprawa_diff.wersja_bazowa          → wersja_oczekiwana
3. ASSERT wersja_aktualna == wersja_oczekiwana
   → jeśli NIE: CONFLICT (patrz §5D), nie kontynuuj update
4. ASSERT hash_vault przeliczony == hash_vault zapisany
   → jeśli NIE: STOP — naruszenie integralności, escalate do orchestratora
```

Brak tej walidacji = ryzyko nadpisania zmian z równoległego update.

---

## 5D. Rozwiązywanie konfliktów wersji (conflict resolution) (CRITICAL)

Konflikt wersji zachodzi gdy `wersja_aktualna ≠ wersja_oczekiwana` — vault zmienił się między odczytem a zapisem (równoległy update).

Protokół rozwiązania:
```
CONFLICT RESOLUTION:
1. ZATRZYMAJ bieżący update — nie nadpisuj
2. ZAPISZ do danaco-log: wpis CONFLICT (timestamp, wersja_oczekiwana, wersja_aktualna)
3. PONOWNIE odczytaj aktualny stan vault (danaco-tool-sprawa-projekcja)
4. PONOWNIE oblicz sprawa_diff względem nowej wersja_aktualna
5. Ustal, które sekcje uległy zmianie w konflikcie:
   a. Sekcje bez nakładania → merge automatyczny (obie zmiany zachowane)
   b. Sekcje z nakładaniem → eskalacja do orchestratora z diff obu zmian
6. Orchestrator zatwierdza merge lub wybiera wersję dominującą
7. Kontynuuj update z zatwierdzoną rozdzielczością konfliktu
```

Zasada: **żadna zmiana nie ginie bez jawnej decyzji** (operatora lub orchestratora).

---

## 5E. Audit trail dla update (HIGH)

Każda operacja update MUSI wygenerować dwa obowiązkowe wpisy do `danaco-log`:

**Wpis PRE-UPDATE** (przed jakimkolwiek zapisem do vault):
```json
{
  "typ": "PRE-UPDATE",
  "timestamp": "<ISO-8601>",
  "id_sprawy": "<id>",
  "wersja_bazowa": <N>,
  "wywolanie": "delta",
  "tryb_per_etap": { ... },
  "zapalnik": "<opis_zapalnika>"
}
```

**Wpis POST-UPDATE** (po pomyślnym zapisie i weryfikacji hash):
```json
{
  "typ": "POST-UPDATE",
  "timestamp": "<ISO-8601>",
  "id_sprawy": "<id>",
  "wersja_nowa": <N+1>,
  "wersja_bazowa": <N>,
  "hash_vault": "<sha256:...>",
  "sekcje_nadpisane": [...],
  "sekcje_dopisane": [...],
  "status": "OK"
}
```

Brak wpisu PRE-UPDATE lub POST-UPDATE = FAIL bramki 1 → retry. Wpisy są niemutowalne (append-only do danaco-log).

---

## 6. Plik spec

Pełna metodyka: [`SKILL.md`](SKILL.md). Kontekst etapu: `stages/delta/zasada-delta.md`, `stages/delta/stagnacja-procesowa.md`, `stages/delta/twardy-warunek-akt.md`. Kontrakt nadrzędny: `contracts/danaco-contract-orchestrator.md` (zapalnik otwarty).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
