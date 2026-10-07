---
name: danaco-tool-orchestrator-checkpoint
description: >-
  Kontrakt API narzędzia orchestrator_checkpoint (RW): rejestruje twardy punkt decyzji operatora — WIODACA_LINIA (ZATWIERDZ/ZMIEN_LINIE/ODRZUC), WERDYKT_SEDZIEGO (PRZYJMIJ/ARMATA_ZAPASOWA/PRZEBUDUJ/MIMO_TO_DALEJ), BRIEF (ZATWIERDZ/POPRAW) — każdy punkt ma WŁASNY zestaw decyzji, nie jeden uniwersalny. Błędy (nieznany punkt, niedozwolona decyzja, sprzeczność z werdyktem) wracają jako dane._blad przy ok:true, NIE jako ok:false+kod. Wejście: katalog_sprawy, sygnatura, punkt, opcjonalnie decyzja i uzasadnienie.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-checkpoint — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API twardego punktu decyzji operatora. Tok pipeline **staje** i czeka na człowieka.
Tu: parametry, koperta, błędy, kontrakt I/O. Dwa wywołania na cykl: bez `decyzja` (zapytanie „co
zatwierdzam") i z `decyzja` (rejestracja decyzji — akceptująca otwiera bramkę, inne zawracają tok).

> **Poprawka wobec wcześniejszej wersji:** nazwy pól wyjścia, wartości decyzji per punkt i
> konwencja błędów zostały skorygowane wobec `danaco_orchestrator.orchestrator.checkpoint()` —
> patrz §3–§4 i §8.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-orchestrator-checkpoint` |
| Alias engine | `orchestrator_checkpoint` → `danaco_orchestrator.orchestrator.checkpoint` |
| Rodzina | `orchestrator_` |
| Tryb | RW |
| Cel | Twardy checkpoint operatora — zawiesza pipeline w jednym z 3 punktów aż do decyzji człowieka. |
| Powiązany etap/komponent | `WIODACA_LINIA` (przed `DanacoSedzia`), `WERDYKT_SEDZIEGO` (przed `DanacoStudio`), `BRIEF` (przed redakcją pełnego pisma). |
| Zależności | repo VPS (sekcja `decyzje_operatora` w `.danaco-index`), pętla `orchestrator_petla`. |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `katalog_sprawy` | string (path) | **wymagany** | Ścieżka repo sprawy. | `"/srv/danaco/sprawy/II_K_1329-24"` |
| `sygnatura` | string | **wymagany** | Sygnatura akt. | `"II K 1329/24"` |
| `punkt` | enum | **wymagany** | Punkt kontrolny: `WIODACA_LINIA` \| `WERDYKT_SEDZIEGO` \| `BRIEF`. | `"BRIEF"` |
| `decyzja` | string | opcjonalny | Pusty/brak → tryb zapytania. **Każdy `punkt` ma WŁASNY zbiór decyzji** — nie ma uniwersalnej listy (patrz tabela niżej). | `"ZATWIERDZ"` |
| `uzasadnienie` | string | opcjonalny | Uzasadnienie decyzji (trafia do `.danaco-log`); **wymagane** dla `decyzja=MIMO_TO_DALEJ` po werdykcie obalającym. | `"Linia wiodąca zgodna z BATNA."` |

**Decyzje dozwolone per `punkt`** (realne wartości z `CHECKPOINTY`, nie jedna wspólna lista):

| `punkt` | Decyzje dozwolone | Przepuszczające (otwierają bramkę) |
|---|---|---|
| `WIODACA_LINIA` | `ZATWIERDZ`, `ZMIEN_LINIE`, `ODRZUC` | `ZATWIERDZ` |
| `WERDYKT_SEDZIEGO` | `PRZYJMIJ`, `ARMATA_ZAPASOWA`, `PRZEBUDUJ`, `MIMO_TO_DALEJ` | `PRZYJMIJ`, `MIMO_TO_DALEJ` |
| `BRIEF` | `ZATWIERDZ`, `POPRAW` | `ZATWIERDZ` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

**Tryb zapytania (bez `decyzja`):**
```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "punkt": "BRIEF", "status": "OCZEKUJE", "przepuszcza": false,
    "co": "Zatwierdzenie briefu pisma (11 elementow) przed redakcja pelnego pisma.",
    "zrodlo": "brief",
    "decyzje": ["ZATWIERDZ", "POPRAW"],
    "instrukcja": "Przejrzyj sekcje 'brief' i podejmij decyzje: orchestrator_checkpoint(..., 'BRIEF', decyzja=...) z jednej z: ['ZATWIERDZ', 'POPRAW']"
  },
  "ostrzezenia": []
}
```

**Tryb rejestracji (z `decyzja`):**
```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "punkt": "BRIEF", "status": "PODJETA", "decyzja": "ZATWIERDZ", "przepuszcza": true,
    "nastepny_krok": "tok moze ruszyc dalej (orchestrator_petla)"
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `punkt` | enum | Punkt kontrolny. |
| `status` | enum `OCZEKUJE\|PODJETA` | `OCZEKUJE` w trybie zapytania; `PODJETA` po rejestracji decyzji. |
| `przepuszcza` | bool | `true` tylko gdy decyzja jest w zbiorze przepuszczających dla danego `punkt` (patrz §2). |
| `co` / `zrodlo` / `decyzje` / `instrukcja` | string/string/string[]/string | TYLKO w trybie zapytania. |
| `decyzja` | string | TYLKO w trybie rejestracji — decyzja, którą zapisano. |
| `nastepny_krok` | string | Opisowy komunikat co dalej (NIE nazwa etapu) — różny wg `przepuszcza`. |

**Błąd:** koperta `ok:false` (tylko dla `BRAK_UPRAWNIEN_ZAPISU`/`BLAD_WEWNETRZNY` — patrz §4).

---

## 4. Kody błędów

**Uwaga architektoniczna:** nieznany punkt, niedozwolona decyzja i sprzeczność z werdyktem NIE są
błędami koperty (`ok:false`) — silnik zwraca je jako pole `dane._blad` przy `ok:true`, bo nie rzuca
wyjątku (`DanacoError`). Sprawdzaj `dane._blad`, nie polegaj wyłącznie na `ok`:

| Sygnał | Opis | Zachowanie agenta/orchestratora |
|---|---|---|
| `dane._blad = "NIEZNANY_CHECKPOINT"` | `punkt` spoza zbioru {WIODACA_LINIA, WERDYKT_SEDZIEGO, BRIEF}. | Odrzuć; `dane.dozwolone` niesie listę punktów. |
| `dane._blad = "BRAK_SPRAWY"` | Sprawa nie ma jeszcze rejestru (`.danaco-index`). | Najpierw `sprawa-init`. |
| `dane._blad = "NIEDOZWOLONA_DECYZJA"` | `decyzja` spoza zbioru dla danego `punkt`. | Sprawdź `dane.dozwolone`, popraw decyzję. |
| `dane._blad = "DECYZJA_SPRZECZNA_Z_WERDYKTEM"` | Przy `punkt=WERDYKT_SEDZIEGO`: werdykt to `UPADA`/`DO_PRZEBUDOWY`, a decyzja to `PRZYJMIJ`. | Wybierz `ARMATA_ZAPASOWA`/`PRZEBUDUJ`/`MIMO_TO_DALEJ` (z uzasadnieniem). |
| `dane._blad = "MIMO_TO_DALEJ_WYMAGA_UZASADNIENIA"` | `decyzja=MIMO_TO_DALEJ` bez `uzasadnienie`. | Uzupełnij `uzasadnienie` — obowiązkowe dla tej ścieżki. |
| `BRAK_UPRAWNIEN_ZAPISU` (koperta `ok:false`) | RW bez kontekstu zapisu. | Eskaluj — wymagany scope `danaco.write`. |
| `BLAD_WEWNETRZNY` (koperta `ok:false`) | Nieobsłużony wyjątek. | Retry ×1. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK na poziomie skutku (powtórna ta sama decyzja = ten sam stan `przepuszcza`). |
| Timeout | 5 000 ms (samo wywołanie; *oczekiwanie* na operatora jest poza timeoutem — to twarda pauza pipeline). |
| Retry | TAK przy `BLAD_WEWNETRZNY` (max 1); NIE przy sygnałach `dane._blad` (nie są błędem koperty). |
| Efekty uboczne | Zapis do sekcji `decyzje_operatora[punkt]`; wpis `CHECKPOINT_OCZEKUJE`/`CHECKPOINT_DECYZJA` do `.danaco-log`. Bez decyzji przepuszczającej pętla NIE przekroczy punktu. |

---

## 6. Powiązania

- Silnik: [`../../danaco_orchestrator/orchestrator.py`](../../../engine/danaco-lexai-pro/danaco_orchestrator/orchestrator.py) (`checkpoint`, `stan_checkpointu`, słownik `CHECKPOINTY`)
- Następnik: `danaco-tool-orchestrator-log`
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Checkpoint to jedyne miejsce, gdzie autonomiczny pipeline oddaje decyzję człowiekowi — i robi to **twardo**:
bez decyzji przepuszczającej pętla nie przekroczy punktu, niezależnie od jakości wyników. Tryb zapytania (bez
`decyzja`) jest celowy: operator najpierw dostaje *co* zatwierdza i *gdzie zajrzeć* (`instrukcja`), dopiero
potem decyduje. Przy `WERDYKT_SEDZIEGO` silnik pilnuje spójności: werdykt `UPADA`/`DO_PRZEBUDOWY` blokuje
`PRZYJMIJ` wprost — trzeba świadomie wybrać `MIMO_TO_DALEJ` z uzasadnieniem albo faktycznie zmienić linię.

## 8. Rozbieżności ze SPEC

- Brak — ten dokument opisuje wyłącznie zweryfikowane, realne zachowanie `checkpoint()`. Wcześniejsza
  wersja miała błędne nazwy pól (`co_zatwierdzasz`/`gdzie_zajrzec`/`dozwolone_decyzje`/`bramka` zamiast
  realnych `co`/`zrodlo`/`decyzje`/`instrukcja`/`przepuszcza`), jedną uniwersalną listę decyzji zamiast
  odrębnej per `punkt`, fałszywą konwencję błędów (`E_CHECKPOINT_00x` + `ok:false`, gdy realnie to
  `dane._blad` przy `ok:true`) i kod `BRIEF_NIEAKTUALNY`, który nie istnieje w tej funkcji (żyje w
  osobnym mechanizmie akceptacji briefu po stronie Hub, `danaco_most/skrzynka.py`).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
