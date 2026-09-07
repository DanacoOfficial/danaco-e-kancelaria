---
name: danaco-rejestr-contract
description: >-
  Kontrakt wywołania komponentu danaco-rejestr — warstwa stanu sprawy, strażnik integralności.
  Gwarantuje, że sprawa prowadzona przez wiele kompetencji ma jeden spójny stan (danaco-index
  — katalog dokumentów, metadane, streszczenia; nieusuwalny danaco-log APPEND-only), a każda
  czynność zostaje trwale odnotowana. Obsługuje projekcję stanu, deltę, wersjonowanie,
  wątki wpadkowe i rejestr eksportów. Wspiera bramkę 7 przez sprawa-graf-waliduj; zapis
  do vault należy do orchestratora.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-rejestr

## 1. Rola w pipeline

Warstwa stanu sprawy — **strażnik integralności**. Utrzymuje `danaco-index` (katalog
dokumentów + metadane + streszczenia) i nieusuwalny `danaco-log`; obsługuje projekcję
stanu, deltę, wersjonowanie (1 zadanie = 1 wersja), wątki wpadkowe (podgrafy) i rejestr
eksportów. Pracuje przez cały cykl sprawy — każdy etap zapisuje wynik przez rejestr, każdy
odczyt idzie przez jego projekcję. Zapis do `danaco-vault` należy do orchestratora; rejestr
prowadzi katalog akt i dziennik.

## 2. Warunek aktywacji (bieg bazowy / delta)

**ZAWSZE** (cały cykl). Operacje:

| Operacja | Bieg bazowy | Delta |
|---|---|---|
| `sprawa-init` (założenie repo) | ✓ (nowa sprawa) | — (repo istnieje) |
| `sprawa-projekcja` (odczyt) | ✓ | ✓ |
| `sprawa-zapisz-sekcje` (zapis) | ✓ | ✓ |
| `sprawa-diff` (delta) | — | ✓ (zakres nowego materiału) |
| `sprawa-dodaj-podgraf` (wątek) | ✓ | ✓ |
| `sprawa-graf-waliduj` (bramka 7) | ✓ | ✓ |

## 3. Kontrakt I/O

**Wejście:** żądanie operacji + `katalog_sprawy` + `sygnatura`; dane sekcji (ewidencyjne +
poznawcze); nowe dokumenty do katalogu.

**Narzędzia MCP:** `sprawa-init`, `sprawa-projekcja`, `sprawa-zapisz-sekcje`, `sprawa-diff`,
`sprawa-dodaj-podgraf`, `sprawa-graf-waliduj`, `tools-diff`.
Koperta zwrotki: `{ok, dane|blad{kod, opis, szczegoly}, wersja, ostrzezenia?}`.

**Wyjście:** spójny stan w `danaco-index` + wpis `danaco-log` (APPEND) + projekcja/delta na
żądanie + rejestracja eksportów (wersja + suma kontrolna).

**READ/WRITE:** index = WRITE (właściciel) · log = READ (rejestr czyta); APPEND wyłącznie przez `danaco-orchestrator` · vault = READ/projekcja (zapis: orchestrator) · podgrafy = WRITE izolowany.

## 4. Bramki

Rejestr nie ocenia merytorycznie. Wspiera **bramkę 7** (spójność grafu sprawy) przez
`sprawa-graf-waliduj` — wynik FAIL = graf ze sprzecznością → retry agenta.

## 5. Zależności

- `danaco-orchestrator` — jedyny WRITE do vault; wywołuje rejestr do zapisu sekcji/odczytu.
- agenci `danaco-agent-[etap]` — czytają stan przez projekcję rejestru (nie z pamięci).
- `danaco-gate` — bramka 7 korzysta z walidacji grafu.
- `danaco-streszczenia` (akta) — zasila sekcję `streszczenie` w index.
- Schematy: `vault/danaco-index-schema.md`, `vault/danaco-log-schema.md`.

## 6. Błędy i reguły brzegowe

- **Zakaz nadpisania historii:** modyfikacja/usunięcie wpisu `danaco-log` = naruszenie
  integralności (APPEND-only). Tylko dopisywanie.
- **Praca z pamięci zamiast z rejestru** = zakaz (każdy stan czytany przez projekcję).
- **Pominięcie wpisu wyniku etapu** = złamanie integralności sprawy.
- **`danaco-index` zmieniany tylko przy nowych dokumentach** — nie per etap.
- **Wątek wpadkowy:** dziedziczenie kontekstu + izolacja zapisu; ustalenia wątku nie
  zanieczyszczają projekcji głównej.
- **Wersjonowanie:** 1 zadanie = 1 wersja; eksport bez wersji+hash = błąd.
- **Walidacja hash przed zapisem (pre-write):** każda wartość pola `hash` (w `danaco-index`)
  oraz `hash_integ` (w `danaco-log`) MUSI być sprawdzona przed zapisem pod kątem formatu
  `sha256:[64 hex]` (wzorzec: `^sha256:[0-9a-f]{64}$`). Wartość niespełniająca wzorca =
  odrzucenie operacji zapisu + `error_log` z kodem `ERR_HASH_FORMAT`. Zapis z nieprawidłowym
  hashem jest równoznaczny z naruszeniem integralności i jest bezwzględnie zakazany.

## 6a. Izolacja zapisu (ochrona przed race condition)

Przy równoległym zapisie (np. kilka agentów etapowych kończy pracę jednocześnie i inicjują
wpis przez orchestratora) obowiązuje następujący model izolacji:

1. **Jeden punkt autoryzacji:** rejestr przyjmuje żądania zapisu do `danaco-index` i
   `danaco-log` **wyłącznie przez orchestratora** — żaden agent etapowy nie pisze bezpośrednio.
   Eliminuje to kolizje na poziomie agentów.
2. **Kolejkowanie po stronie orchestratora:** orchestrator przetwarza żądania zapisu do
   `danaco-log` **sekwencyjnie** (FIFO). Równoległa praca agentów jest dozwolona; zapis wyniku
   do logu musi przejść przez kolejkę orchestratora.
3. **Atomowość wpisu:** operacja `sprawa-zapisz-sekcje` traktuje zapis do `danaco-index`
   (jeśli nowy dokument) i wpis do `danaco-log` jako **parę atomową** — obie akcje albo
   kończą się sukcesem, albo obie są wycofywane (brak wpisu logu bez zapis indeksu i odwrotnie).
4. **Detekcja kolizji:** przed zapisem nowego wpisu do `danaco-log` orchestrator weryfikuje
   monotoniczność `timestamp` — nowy `timestamp` musi być ≥ ostatniego wpisu. Naruszenie =
   opóźnienie zapisu o 1 ms i ponowna próba (max 3 razy); po 3 niepowodzeniach → `error_log`
   z kodem `ERR_TIMESTAMP_COLLISION`.
5. **Wątki wpadkowe:** podgraf (wątek wpadkowy) posiada własny, izolowany `danaco-log`
   (plik `danaco-log-[id_watku]`) — zapis do wątku nie blokuje i nie miesza się z dziennikiem
   sprawy głównej.

## 7. Wyjście kontraktu (proof)

Komponent sterowania — **bez progu ilościowego i bez własnego artefaktu domenowego**.
Proof = spójny stan w `danaco-index` + nieusuwalny ślad w `danaco-log` + (przy eksporcie)
zarejestrowana wersja z sumą kontrolną.

## Plik spec
Pełny opis: [`SKILL.md`](SKILL.md). Schematy: [`../../../vault/danaco-index-schema.md`](../../../vault/danaco-index-schema.md), [`../../../vault/danaco-log-schema.md`](../../../vault/danaco-log-schema.md). Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
