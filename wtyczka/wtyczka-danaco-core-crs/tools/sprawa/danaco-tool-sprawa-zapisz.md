---
name: danaco-tool-sprawa-zapisz
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-sprawa-zapisz (alias sprawa_zapisz_sekcje),
  tryb RW, rodzina sprawa_. Zapisuje sekcję artefaktu agenta/modułu do .danaco-index w
  warstwie agent-vault — podstawowa droga, którą wynik etapu trafia do trwałego stanu
  sprawy przed przesianiem przez orchestratora. Wejście: katalog sprawy, sygnatura, nazwa
  sekcji, dane, opcjonalnie etap i wersja_oczekiwana (optymistyczna kontrola współbieżności,
  kod KONFLIKT_WERSJI chroni przed utraconą aktualizacją).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sprawa-zapisz — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sprawa-zapisz` |
| **Alias engine** | `sprawa_zapisz_sekcje` |
| **Rodzina** | SPRAWA (`sprawa_`) |
| **Tryb** | **RW** (read-write) |
| **Priorytet (TBD-07)** | **BLOKUJĄCE produkcję** (WRITE agent-vault) |
| **Idempotentność** | TAK z kontrolą wersji (B-04: `wersja_oczekiwana`) |

---

## 1. Cel i rola metodyczna

`danaco-tool-sprawa-zapisz` **zapisuje sekcję artefaktu agenta/modułu** do `.danaco-index` sprawy
(warstwa `danaco-agent-vault` — przestrzeń zapisu agenta, per etap). To **podstawowa droga, którą
wynik etapu trafia do trwałego stanu sprawy** przed przesianiem i syntezą orchestratora.

### Dlaczego agent pisze do agent-vault, nie do vault

Inwariant architektury: **`danaco-vault` zapisuje WYŁĄCZNIE orchestrator**; agenci piszą do swojej
przestrzeni (`agent-vault`, sekcje w `index`). Ten rozdział gwarantuje, że plik prawdy
(`danaco-vault`) jest produktem **przesiania i syntezy** (orchestrator wybiera, kalibruje, zatwierdza),
a nie surowym zlepkiem wyników agentów. `sprawa-zapisz` to interfejs **wejścia surowego wyniku** do
tej maszynerii.

### Kontrola współbieżności (B-04)

Przy `wersja_oczekiwana >= 0` włącza się **optymistyczna kontrola wersji**: jeśli sekcja została w
międzyczasie zmieniona, zapis zostaje odrzucony kodem `KONFLIKT_WERSJI` — ochrona przed „utraconą
aktualizacją" (lost update) przy równoległej pracy w etapie. Domyślnie (`-1`) bez kontroli.

### Miejsce w workflow

- **Wszystkie etapy** (case→redakcja) — każdy moduł zapisuje swoją sekcję wyniku.
- Sprzężenie: później orchestrator czyta sekcje (`sprawa-odczytaj`/`projekcja`) → przesiewa → `danaco-vault`.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `katalog_sprawy` | string | **wymagany** | Ścieżka repo sprawy. |
| `sygnatura` | string | **wymagany** | Sygnatura sprawy. |
| `nazwa` | string | **wymagany** | Nazwa sekcji (slug kanoniczny, np. `subsumpcje`, `mapa_dowodowa`). |
| `dane` | object | **wymagany** | Zawartość sekcji (struktura wg schematu sekcji). |
| `etap` | string | opcjonalny | Etap-autor (np. `ratio`); domyślnie `"?"`. |
| `wersja_oczekiwana` | int | opcjonalny | `>=0` włącza kontrolę wersji (odrzut `KONFLIKT_WERSJI`); `-1` = bez. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{ "ok": true, "dane": { "sekcja": "subsumpcje", "etap": "ratio" }, "wersja": "1.0" }
```

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `BRAK_UPRAWNIEN_ZAPISU` | Token tylko-odczyt na operacji RW | Wymagany scope `danaco.write`. |
| `KONFLIKT_WERSJI` | Sekcja zmieniona od `wersja_oczekiwana` | Odczytaj aktualną wersję (`sprawa-odczytaj`), scal, zapisz ponownie. |
| `SEKCJA_NAZWA_PUSTA` | Brak `nazwa` | Uzupełnij slug sekcji. |
| `SPRAWA_NIEZNANA` | Repo niezainicjowane | Najpierw `sprawa-init`. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |

---

## 5. Zależności

- **Repo:** zapis do `.danaco-index` (warstwa `agent-vault`). **Hub:** sekcje są źródłem syncu vault→Hub.

---

## 6. Powiązany etap / komponent

- Etapy: **wszystkie** (case→redakcja). Komponent: `infra-group/danaco-rejestr`.
- Bramki: **7** (kompletność wyjścia etapu — czy zapisano wymagane sekcje).

---

## 7. Uwagi metodyczne (learning)

**Slug sekcji = kanon:** używaj **kanonicznych nazw sekcji** (zgodnych ze schematem vault, sekcja 10
SPEC: `vault.case`, `vault.akta`, `vault.ratio`…). Wymyślona nazwa nie zostanie przesiana przez
orchestratora i „zniknie" z syntezy. Spójność nazewnictwa = warunek widoczności wyniku.

**Wzorzec antykolizyjny:** w etapie z równoległymi modułami **zawsze** podawaj `wersja_oczekiwana`
(odczyt → modyfikacja → zapis z wersją). Inaczej dwa moduły piszące tę samą sekcję nadpiszą się
po cichu (lost update).

**Granica autorstwa:** to jest zapis **agenta**, nie eksport. Zapis do `agent-vault` ≠ obecność w
`danaco-vault`. Dopiero orchestrator (po przesianiu, kalibracji, bramkach) promuje treść do pliku
prawdy i eksportuje (KANAŁ 1 PDF / KANAŁ 2 Hub).

---

## 8. Powiązania

- [`danaco-tool-sprawa-odczytaj`](danaco-tool-sprawa-odczytaj.md) · [`danaco-tool-sprawa-projekcja`](danaco-tool-sprawa-projekcja.md) · [`danaco-tool-sprawa-diff`](danaco-tool-sprawa-diff.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
