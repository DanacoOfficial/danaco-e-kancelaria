---
name: danaco-tool-sprawa-init
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-sprawa-init (alias sprawa_init), tryb RW,
  rodzina sprawa_. Inicjalizuje repozytorium sprawy na VPS: tworzy strukturę
  .danaco-rejestr/ z plikami danaco-index i nieusuwalnym danaco-log oraz osadza metrykę
  startową (strony, reżim, terminy, koszty). To zerowy krok ścieżki bazowej — bez
  niego żaden agent nie ma gdzie zapisać wyniku. Idempotentne: ponowne wywołanie nie
  nadpisuje istniejącego stanu, zwraca projekcję.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sprawa-init — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sprawa-init` |
| **Alias engine** | `sprawa_init` |
| **Rodzina** | SPRAWA (`sprawa_`) |
| **Tryb** | **RW** (read-write) |
| **Priorytet (TBD-07)** | **BLOKUJĄCE produkcję** (inicjacja repo) |
| **Idempotentność** | TAK (ponowne `init` nie nadpisuje istniejącego stanu — zwraca projekcję) |

---

## 1. Cel i rola metodyczna

`danaco-tool-sprawa-init` **inicjalizuje repozytorium sprawy na VPS**: tworzy strukturę
`.danaco-rejestr/` z trzema plikami prawdy — **`danaco-index`** (katalog akt / mapa stanu),
**`danaco-log`** (dziennik NIEUSUWALNY, append-only) — i osadza **metrykę** sprawy. To **zerowy
krok każdej ścieżki bazowej (nowa sprawa)**: bez zainicjowanego repo żaden agent nie ma gdzie zapisać wyniku, a
orchestrator nie ma czego eksportować (KANAŁ 2).

### Dlaczego inicjacja jest osobną, twardą operacją

Architektura Danaco opiera się na **rozdziale autorstwa od własności plików prawdy**: agenci piszą
do `danaco-agent-vault` (per etap), a `danaco-vault`/`index`/`log` są własnością orchestratora i
rejestru. `sprawa-init` ustanawia ten szkielet **raz**, zapewniając, że dziennik jest od początku
nieusuwalny (audytowalność całego cyklu życia sprawy) i że metryka (strony, reżim, sygnatura) jest
zakotwiczona przed jakąkolwiek treścią domenową.

### Miejsce w workflow

- **case** (`danaco-agent-case`, ścieżka bazowa) — pierwsza czynność po przyjęciu sprawy.
- **orchestrator / danaco-rejestr** — wywołuje init przy zakładaniu akt; potem jest właścicielem index/log.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `katalog_sprawy` | string (ścieżka) | **wymagany** | Ścieżka repo sprawy na VPS (korzeń `.danaco-rejestr/`). |
| `sygnatura` | string | **wymagany** | Sygnatura/identyfikator sprawy (klucz logiczny). |
| `metryka` | dict\|null | opcjonalny | Metryka startowa: strony, reżim, terminy, koszty, powiązania. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

Zwraca **projekcję** świeżo zainicjowanej sprawy (ten sam kształt co `sprawa-projekcja`):

```json
{
  "ok": true,
  "dane": {
    "sygnatura": "...",
    "metryka": { "strony": [], "rezim": "...", "terminy": [] },
    "sekcje": {},
    "graf": { "wezly": 0, "krawedzie": 0 },
    "log_wpisy": 1,
    "utworzono": "2026-..."
  },
  "wersja": "1.0"
}
```

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `BRAK_UPRAWNIEN_ZAPISU` | Token tylko-odczyt (scope `danaco.read`) wywołuje operację RW | Użyj kontekstu zapisu (`danaco.write`); operacja modyfikująca wymaga RW. |
| `SCIEZKA_NIEPRAWIDLOWA` | `katalog_sprawy` niedostępny/niezapisywalny | Sprawdź ścieżkę i uprawnienia FS na VPS. |
| `SYGNATURA_PUSTA` | Brak sygnatury | Uzupełnij `sygnatura`. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |

---

## 5. Zależności

- **Repo:** tworzy `.danaco-rejestr/` (`danaco-index`, `danaco-log`). Warstwa `rejestr.DanacoRejestr`.
- **Hub:** repo jest źródłem dla późniejszej synchronizacji vault → Hub. **LEX:** brak.

---

## 6. Powiązany etap / komponent

- Etap: **case** (bieg bazowy). Komponent: `infra-group/danaco-rejestr`.
- Bramki: **0** (preflight repo), **1** (kompletność wejścia case).

---

## 7. Uwagi metodyczne (learning)

**Idempotentność jako bezpiecznik:** ponowne `init` na istniejącym repo **nie kasuje** stanu —
zwraca aktualną projekcję. To chroni przed przypadkowym wyzerowaniem akt przy restarcie pipeline.
Nigdy nie używaj init do „resetu" — log jest nieusuwalny z założenia.

**Metryka to kontrakt tożsamości:** strony/reżim/sygnatura ustalone w init **propagują** do
wszystkich etapów. Błędny reżim (np. cywilny zamiast karnego) na starcie skrzywi dobór norm i
bramek w dół pipeline — zweryfikuj metrykę w case (M1) zanim ruszysz dalej.

**Rozdział własności:** po init **agent nie pisze** bezpośrednio do `index`/`log` treści domenowej
— pisze do `agent-vault` (przez `sprawa-zapisz`), a orchestrator syntetyzuje i eksportuje. Init
ustanawia tę granicę.

---

## 8. Powiązania

- [`danaco-tool-sprawa-zapisz`](danaco-tool-sprawa-zapisz.md) · [`danaco-tool-sprawa-projekcja`](danaco-tool-sprawa-projekcja.md) · [`danaco-tool-sprawa-podgraf`](danaco-tool-sprawa-podgraf.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
