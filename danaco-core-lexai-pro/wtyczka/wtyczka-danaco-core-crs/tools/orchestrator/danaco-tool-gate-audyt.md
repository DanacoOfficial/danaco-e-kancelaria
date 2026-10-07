---
name: danaco-tool-gate-audyt
description: >-
  Kontrakt API narzędzia gate_audyt (RW): uruchamia bramki DanacoGate 0-9 (lub podzbiór) nad .danaco-index, zapisuje raport do sekcji audyt (NIE do osobnego pliku). Realne scoring to int 0-100 (procent), nie float [0,1]; bramki to LISTA obiektów {gate,nazwa,status:PASS/FAIL/POMINIETY,blokada,uwagi,metryki} w kolejności uruchomienia, nie słownik keyed po numerze; brak pól raport_zapisany/pominiete z wcześniejszej wersji. Nieznane numery bramek wracają jako dane._blad, nie ok:false. Wejście: katalog_sprawy, sygnatura, opcjonalnie ktore.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-gate-audyt — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API uruchomienia DanacoGate 0–9 (lub podzbioru) nad indeksem sprawy. Tu: parametry,
koperta, błędy, kontrakt I/O. **Inwariant:** status bramki ∈ `{PASS, FAIL, POMINIETY}`;
`POMINIETY` jest jawną adnotacją i **NIE symuluje PASS**.

> **Poprawka wobec wcześniejszej wersji:** `scoring` jest liczbą całkowitą 0–100 (procent), nie
> ułamkiem [0,1]; `bramki` to LISTA (kolejność uruchomienia), nie słownik keyed po numerze
> bramki; nie ma pola `raport_zapisany` (raport trafia do sekcji `audyt` w `.danaco-index`, nie
> do osobnego pliku) ani `pominiete` (status per bramka jest wewnątrz każdego elementu listy).

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-gate-audyt` |
| Alias engine | `gate_audyt` → `danaco_audit.gate.uruchom` |
| Rodzina | `gate_` |
| Tryb | RW |
| Cel | Uruchomienie bramek jakości DanacoGate 0–9 (lub podzbioru `ktore`) nad `.danaco-index`; werdykt + scoring; zapis raportu do sekcji `audyt`. |
| Powiązany etap/komponent | Każdy etap ma swój podzbiór bramek. |
| Zależności | repo VPS (`.danaco-index`), `wiernosc_fn` dla bramki 8 (wierność cytatu, dostarczana przez wywołującego). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `katalog_sprawy` | string (path) | **wymagany** | Ścieżka repo sprawy. | `"/srv/danaco/sprawy/II_K_1329-24"` |
| `sygnatura` | string | **wymagany** | Sygnatura akt. | `"II K 1329/24"` |
| `ktore` | int[] \| null | opcjonalny | Lista numerów bramek do uruchomienia (`null` = wszystkie 0–9). Numer spoza zbioru znanych bramek → `dane._blad`, patrz §4. | `[3,7,8]` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "sygnatura": "II K 1329/24",
    "wersja": 3,
    "werdykt": "DOPUSZCZONE",
    "zakres": "pelny",
    "wersja_sekcji_wejsc": { "akta": 2, "ratio": 1 },
    "scoring": 91,
    "ocenialne": 9,
    "fail": 0,
    "blokady_krytyczne": 0,
    "bramki": [
      { "gate": 3, "nazwa": "prowenancja cytatu", "status": "PASS", "blokada": "BLOK", "uwagi": [], "metryki": {} },
      { "gate": 7, "nazwa": "spojnosc wewnetrzna", "status": "PASS", "blokada": "OSTRZ", "uwagi": [], "metryki": {} },
      { "gate": 8, "nazwa": "wiernosc cytatu", "status": "PASS", "blokada": "BLOK", "uwagi": [], "metryki": {} }
    ]
  },
  "ostrzezenia": []
}
```

Gdy żadna bramka nie miała danych do oceny, `dane` zyskuje dodatkowe pole `uwaga:
"BRAK_DANYCH: żadna bramka nie miała danych do oceny — werdykt DO_POPRAWY z zasady uczciwości
pomiaru"` — pusta sprawa NIGDY nie dostaje `DOPUSZCZONE` przez brak danych.

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `werdykt` | enum `DOPUSZCZONE\|DO_POPRAWY\|ZABLOKOWANE` | Werdykt zbiorczy audytu. |
| `zakres` | `"pelny"` \| int[] | `"pelny"` dla pełnego audytu 0–9; lista numerów gdy `ktore` był podany — audyt cząstkowy jest jawnie oznaczony. |
| `wersja` | int | Numer porządkowy TEGO audytu w historii sprawy (1, 2, 3...) — NIE ścieżka pliku. |
| `wersja_sekcji_wejsc` | object | Migawka wersji sekcji, na których oparto werdykt (audyt zaczepiony o konkretny stan danych). |
| `scoring` | int [0,100] | Procent bramek `PASS` spośród ocenialnych (`PASS`+`FAIL`), zaokrąglony. |
| `ocenialne` / `fail` / `blokady_krytyczne` | int | Liczniki pomocnicze użyte do wyliczenia werdyktu. |
| `bramki` | array | Lista wyników w kolejności uruchomienia: `{gate, nazwa, status: PASS\|FAIL\|POMINIETY, blokada, uwagi[], metryki{}}`. |

**Błąd:** koperta `ok:false`.

> Rozróżnij: `werdykt: ZABLOKOWANE` z `ok:true` to **decyzja bramki** (treść nie przeszła), nie błąd techniczny.

---

## 4. Kody błędów

Nieznane numery bramek NIE są błędem koperty — silnik zwraca sygnał w `dane._blad`, bez rzucania wyjątku:

| Sygnał/Kod | Opis | Zachowanie agenta/orchestratora |
|---|---|---|
| `dane._blad = "NIEZNANE_BRAMKI"` | `ktore` zawiera numer spoza znanego zbioru. | Sprawdź `dane.nieznane` i `dane.dozwolone`, popraw listę. |
| `BRAK_UPRAWNIEN_ZAPISU` (koperta `ok:false`) | RW bez kontekstu zapisu. | Eskaluj — wymagany scope `danaco.write`. |
| `BLAD_WEWNETRZNY` (koperta `ok:false`) | `.danaco-index` brak/uszkodzony lub inny wyjątek silnika. | Sprawdź inicjalizację sprawy, powtórz raz. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK na poziomie werdyktu dla niezmienionego indeksu, ale każde wywołanie zwiększa `wersja` (licznik audytów w historii sprawy) i dopisuje log — nie jest to więc RO. |
| Timeout | 15 000 ms (bramka 8 wywołuje LEX przez `wiernosc_fn` — może wydłużać). |
| Retry | TAK przy `BLAD_WEWNETRZNY` (max 1). |
| Efekty uboczne | Zapis raportu do sekcji `audyt` w `.danaco-index` (nadpisuje poprzedni raport, `wersja` rośnie); wpis `AUDYT` do `.danaco-log`. Zapis raportu jest tolerancyjny na błąd (nie unieważnia zwróconego werdyktu, jeśli sam zapis zawiedzie). |

---

## 6. Powiązania

- Silnik: [`../../danaco_audit/gate.py`](../../../engine/danaco-lexai-pro/danaco_audit/gate.py) (`uruchom`)
- Bramka 8: [`../lex/danaco-tool-lex-wiernosc.md`](../lex/danaco-tool-lex-wiernosc.md)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Bramki to **strażnicy jakości na granicach etapów** — pismo nie wychodzi, dopóki nie przejdzie podzbioru bramek
właściwego etapowi. Trzy statusy są nieredukowalne: `POMINIETY` **nigdy** nie udaje `PASS` — to jawna adnotacja,
że bramki świadomie nie uruchomiono (np. brak materiału do jej oceny), widoczna w audycie. Symulowanie PASS byłoby
fałszowaniem kontroli jakości. Uczciwość pomiaru idzie dalej: gdy WSZYSTKIE bramki są `POMINIETY` (`ocenialne=0`,
np. pusta sprawa), werdykt to `DO_POPRAWY`, nigdy `DOPUSZCZONE` — brak danych nie jest dowodem jakości.

## 8. Rozbieżności ze SPEC

- Brak — ten dokument opisuje wyłącznie zweryfikowane, realne zachowanie `gate.uruchom()`. Wcześniejsza
  wersja opisywała `scoring` jako ułamek [0,1] (realnie: int 0–100), `bramki` jako słownik keyed po
  numerze (realnie: lista w kolejności uruchomienia), pole `raport_zapisany` ze ścieżką pliku (realnie:
  sekcja `audyt` w `.danaco-index` + licznik `wersja`), pole `pominiete` osobno (realnie: status per
  bramka w każdym elemencie listy) i status `POMINIĘTA` (realna stała to `POMINIETY`, bez diakrytyków).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
