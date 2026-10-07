---
name: tbd-06-vault-json-schema
description: >-
  Kontrakt decyzyjny priorytetu krytycznego wymagający formalnych JSON Schema (draft-07 lub 2020-12) dla siedmiu sekcji danaco-vault (case, akta, ratio, strategia, redakcja, meta, delta) oraz plików agent-vault-sad/delta, z additionalProperties:false, required i polami cytatu pinpoint/zrodlo_lex chroniącymi bramkę 3. Blokuje produkcję parsera Hub (KANAŁ 2), zawiera szkic schematu vault.ratio i warunek zamknięcia: komplet schematów z trzema scenariuszami testowymi i akceptacją właściciela.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD-06 — Formalne JSON Schema per sekcja vault (KRYTYCZNY)

> **Priorytet: KRYTYCZNY.** Warstwa `vault/`. **Blokuje produkcję parsera Hub
> (KANAŁ 2).** Opisowe schematy vault wystarczają do projektowania; nie wystarczają
> do implementacji parsera Hub ani walidatorów serwerowych. Dopóki ten TBD jest
> otwarty — KANAŁ 2 (Hub) NIE wchodzi na produkcję.

---

## Problem

Schematy vault (`vault-schema` per etap) są dziś **opisowe** (prozą + tabele). To
wystarcza, by człowiek zrozumiał strukturę, ale:

1. Parser Hub potrzebuje **maszynowo walidowalnego** kontraktu — inaczej każde
   pole jest „mniej więcej".
2. Walidator serwerowy nie ma czego egzekwować — brak `required`, `type`,
   `additionalProperties: false`.
3. KANAŁ 2 (eksport vault+index+log do Hub) nie ma punktu kontroli integralności
   — uszkodzony vault przedostaje się do pulpitu.

> **Reguła brzegowa:** vault to **jedyne źródło prawdy** dla Hub (KANAŁ 2 obok
> KANAŁ 1 = PDF). Plik prawdy bez formalnego schematu = ryzyko cichej korupcji
> danych sprawy. Stąd status KRYTYCZNY i twarda blokada produkcji.

---

## Metodyka — dlaczego formalny schemat to wymóg, nie ozdoba

Vault niesie **stan prawny sprawy**: subsumpcję (kotwica 5-elementowa
norma/próg/fakt/dowód/skutek), werdykty SAD, prowenancję cytatów, model siły S.
Błąd typu (np. `siła` jako string zamiast number, brakujące `pinpoint` w cytacie)
nie jest kosmetyką — fałszuje materiał, na którym opiera się pismo procesowe.
Formalny schemat jest **bramką integralności** analogiczną do wymogów formalnych
pisma (art. 126 KPC): brak elementu obligatoryjnego = brak skutku.

```
   vault.* (dane sprawy)
        │
        ▼
   [JSON Schema draft-07 / 2020-12]  ── walidacja ──► PASS → KANAŁ 2 → Hub
        │                                              │
        │                                              FAIL → SCHEMA_INVALID /
        ▼                                                     REQUIRED_MISSING /
   additionalProperties:false                                TYPE_MISMATCH
   (żadne pole-przemytnik nie wejdzie)                 → blokada eksportu + log
```

---

## Scope

Per każda sekcja `danaco-vault`:

```
  vault.case       → JSON Schema   (3 wymiary + ocena: reżim/czas/koszt/powiązania)
  vault.akta       → JSON Schema   (harmonogram terminów + indeks dokumentów)
  vault.ratio      → JSON Schema   (subsumpcja: kotwica 5-el. norma/próg/fakt/dowód/skutek)
  vault.strategia  → JSON Schema   (linie + model siły S=0.4·min(ogniwa)+0.6·EV)
  vault.redakcja   → JSON Schema   (pismo + DanacoGate 0–9 + prowenancja)
  vault.meta       → JSON Schema   (wersja, etap bieżący, stan, autorzy)
  vault.delta_[N]  → JSON Schema   (per sesja delta: zapalnik + tryb + sekcje)
```

Per pliki pomocnicze:

```
  danaco-agent-vault-sad   → JSON Schema  (iteracje PETL×3, nienadpisywalne per iter.)
  danaco-agent-vault-delta → JSON Schema  (per sesja, NIE nadpisuje agent-vault)
```

---

## Format wymagany

- JSON Schema **draft-07** lub **2020-12** (decyzja właściciela — wskazana spójność
  jednej wersji w całym repo) — kompatybilny z OpenAPI 3.1 dla integracji REST.
- Definicje per schemat: `required` / `type` / `properties` /
  `additionalProperties: false`.
- Typy atomowe: `string` / `number` / `boolean` / `array` / `object` / `null`
  (z `nullable`/`["typ","null"]` gdzie pole opcjonalne).
- Kody błędów walidacji (enum): `SCHEMA_INVALID` / `REQUIRED_MISSING` /
  `TYPE_MISMATCH`.
- Wersjonowanie: pole `$schema` + pole `version` per plik (spójne z
  [`../vault/versioning.md`](../vault/versioning.md)).

### Szkic ilustracyjny (NIE finalny — przykład kształtu vault.ratio)

```json
{
  "$schema": "https://json-schema.org/draft-07/schema#",
  "$id": "danaco/vault.ratio/v1",
  "version": "1.0",
  "type": "object",
  "additionalProperties": false,
  "required": ["subsumpcje", "etap", "hash"],
  "properties": {
    "etap": { "const": "ratio" },
    "subsumpcje": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["norma", "prog", "fakt", "dowod", "skutek", "cytat"],
        "properties": {
          "norma":  { "type": "string", "description": "art. + akt prawny" },
          "prog":   { "type": "string", "description": "przesłanka/próg normy" },
          "fakt":   { "type": "string" },
          "dowod":  { "type": "string" },
          "skutek": { "type": "string" },
          "cytat":  {
            "type": "object",
            "required": ["tekst", "pinpoint", "zrodlo_lex"],
            "additionalProperties": false,
            "properties": {
              "tekst":     { "type": "string" },
              "pinpoint":  { "type": "string" },
              "zrodlo_lex":{ "type": "string", "description": "wywołanie bazy LEX (bramka 3)" }
            }
          }
        }
      }
    },
    "hash": { "type": "string" }
  }
}
```

> Powyższe to **ilustracja kształtu**, nie zatwierdzony schemat. Finalne pola
> zależą od zamknięcia TBD-01 (streszczenia → pole w index) i TBD-04 (granularność
> korelacji → pole w `vault.case`).

---

## Powiązania (zależności)

```
   BLOKUJE:  produkcję parsera Hub (danaco-most) → KANAŁ 2
   ZALEŻY OD: TBD-01 (streszczenia — pole w danaco-index)
   ZALEŻY OD: TBD-04 (granularność korelacji — pole w vault.case)
   KARMI:    TBD-07 (typy I/O narzędzi muszą zgadzać się ze schematami vault)
   KARMI:    TBD-08 (expected vault output w testach = walidacja tym schematem)
```

---

## Lista kontrolna implementacji

- [ ] Wybrana jedna wersja JSON Schema (draft-07 lub 2020-12) dla całego repo.
- [ ] Schemat dla każdej z 7 sekcji vault + 2 plików pomocniczych.
- [ ] `additionalProperties: false` wszędzie (brak pól-przemytników).
- [ ] `required` kompletne i zgodne z bramkami etapu.
- [ ] Pola cytatu wymuszają `pinpoint` + `zrodlo_lex` (bramka 3).
- [ ] `$schema` + `version` per plik (spójne z versioning.md).
- [ ] Kody błędów: SCHEMA_INVALID / REQUIRED_MISSING / TYPE_MISMATCH.
- [ ] Testy: ≥3 scenariusze per schemat (PASS / FAIL-REQUIRED / FAIL-TYPE).
- [ ] Pola zależne od TBD-01 i TBD-04 wprowadzone po ich zamknięciu.

---

## Pułapki

- **`additionalProperties` domyślnie `true`** — bez jawnego `false` schemat
  przepuszcza pola-przemytniki; to najczęstszy błąd i właśnie ten, który koroduje
  vault niezauważenie.
- **Cytat bez `pinpoint`/`zrodlo_lex`** — schemat, który tego nie wymusza, omija
  bramkę 3 (prowenancja). Twardo `required`.
- **Rozjazd wersji** draft-07 vs. 2020-12 między plikami — walidator może
  zachowywać się różnie (`nullable`, `$ref`). Jedna wersja w całym repo.

---

## Warunek zamknięcia TBD

> Kompletny zestaw JSON Schema dla 7 sekcji vault + `agent-vault-sad` +
> `agent-vault-delta`. Testy walidacyjne: **≥3 scenariusze per schemat**
> (PASS / FAIL-REQUIRED / FAIL-TYPE) przechodzą. Pola zależne od TBD-01 i TBD-04
> wprowadzone. **Parser Hub zaakceptowany przez właściciela integracji.** Dopiero
> wtedy KANAŁ 2 może wejść na produkcję.

---

## Powiązania (linki)

- Master schemat vault: [`../vault/_vault-master-schema.md`](../vault/_vault-master-schema.md)
- Schematy agent-vault: [`../vault/agent-vault-schemas/`](../vault/agent-vault-schemas/)
- Wersjonowanie: [`../vault/versioning.md`](../vault/versioning.md)
- Zależności: [`tbd-01-streszczenia-impl.md`](tbd-01-streszczenia-impl.md), [`tbd-04-korelacje-granularnosc.md`](tbd-04-korelacje-granularnosc.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
