---
name: danaco-tool-sprawa-diff
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-sprawa-diff (alias sprawa_diff), tryb RO,
  rodzina sprawa_. Zwraca deltę zdarzeń sprawy od wskazanego znacznika czasu (ISO),
  czytając append-only danaco-log: nowe doręczenia, dokumenty, zmiany terminów i wpisy.
  To silnik ścieżki DELTA — dostarcza materiał do twardego warunku powrotu do akt (R6) i
  klasyfikacji zmiany przez delegaturę delta. Wejście: katalog sprawy, sygnatura, znacznik
  od. Pusta lista zdarzeń oznacza UTRZYMAJ.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sprawa-diff — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sprawa-diff` |
| **Alias engine** | `sprawa_diff` |
| **Rodzina** | SPRAWA (`sprawa_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | POZOSTAŁE (wymagane przed wdrożeniem delta) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-sprawa-diff` zwraca **deltę zdarzeń sprawy od wskazanego znacznika czasu** (`od`, ISO).
To **silnik ścieżki DELTA**: pokazuje, **co zmieniło się w sprawie od ostatniego przetworzenia** —
nowe doręczenia, nowe dokumenty, zmiany terminów, dopisy do logu. Na jego podstawie delegatura
delta decyduje, **które sekcje wymagają rewizji** (KORYGUJ/UZUPEŁNIJ) a które pozostają (UTRZYMAJ).

### Dlaczego diff jest sercem delty

Architektura Danaco rozróżnia dwa biegi na jednej infrastrukturze: **BIEG BAZOWY** (nowa sprawa od zera)
i **DELTA** (sprawa w toku — przetwarzaj **tylko zmianę**, nie całość od nowa). Diff dostarcza
materiał wejściowy do **twardego warunku powrotu do akt** (R6): jeśli zmiana dotyka faktów/dowodów
(filtr relacyjny), trzeba wrócić do akt; jeśli nie — można pominąć wcześniejsze etapy. Bez diffa
delta byłaby ślepa i musiałaby liczyć wszystko od nowa (kosztownie i z ryzykiem regresji).

### Miejsce w workflow

- **delta** (`danaco-update`, `danaco-event`) — wykrycie i klasyfikacja zmiany. **orchestrator** — routing delty.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `katalog_sprawy` | string | **wymagany** | Ścieżka repo sprawy. |
| `sygnatura` | string | **wymagany** | Sygnatura sprawy. |
| `od` | string (ISO) | **wymagany** | Znacznik czasu, od którego liczona jest delta zdarzeń. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": {
    "od": "2026-06-01T00:00:00",
    "zdarzenia": [
      { "ts": "2026-06-12...", "typ": "DORECZENIE", "etap": "case", "szczegoly": {} },
      { "ts": "2026-06-20...", "typ": "ZAPIS_SEKCJI", "etap": "ratio", "sekcja": "subsumpcje" }
    ],
    "liczba": 2
  },
  "wersja": "1.0"
}
```

Pusta lista zdarzeń = brak zmian od znacznika → delegatura delta orzeka **UTRZYMAJ** (nic do rewizji).

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `ZNACZNIK_NIEPRAWIDLOWY` | `od` nie jest poprawnym ISO | Podaj `od` w formacie ISO 8601. |
| `SPRAWA_NIEZNANA` | Repo niezainicjowane | Najpierw `sprawa-init`. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |

---

## 5. Zależności

- **Repo:** czyta `.danaco-log` (append-only) od znacznika. **Hub:** zdarzenia bywają źródłem zapalnika delta.

---

## 6. Powiązany etap / komponent

- Etapy: **delta** (główny), **orchestrator**. Komponenty: `delta-group/danaco-update`, `delta-group/danaco-event`.
- Reguła: **R6 TWARDY-WARUNEK-v2 + FILTR-RELACYJNY**.

---

## 7. Uwagi metodyczne (learning)

**Zapalnik DELTA jest OTWARTY:** klasy zdarzeń (doręczenie, nowy dokument, zmiana terminu, decyzja
przeciwnika…) to **przykłady, nie zamknięta taksonomia**. Diff zwraca surowe zdarzenia — klasyfikację
„czy to zapalnik istotny" robi delegatura delta wg twardego warunku, nie diff.

**Twardy warunek powrotu do akt (R6):** to decyzja **if/then**, nie uznaniowa. Reguła: jeśli zmiana
dotyka **faktu lub dowodu powiązanego relacyjnie** z tezą (filtr relacyjny) → POWRÓT do akt (rewizja
od `akta` w dół). Jeśli zmiana czysto proceduralna/kosmetyczna → lokalna korekta bez powrotu.

**Wynik delty (5 trybów):** UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / **WYCOFANIE** (R5).
Diff jest wejściem do tej oceny — pokazuje materiał, nie wydaje werdyktu. Werdykt = kontrakt etapu (CZĘŚĆ II delta).

---

## 8. Powiązania

- [`danaco-tool-sprawa-projekcja`](danaco-tool-sprawa-projekcja.md) · [`danaco-tool-sprawa-odczytaj`](danaco-tool-sprawa-odczytaj.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
