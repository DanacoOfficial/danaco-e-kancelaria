---
name: danaco-tool-ugoda
description: >-
  Specyfikacja narzędzia MCP danaco-tool-ugoda (alias ugoda_analiza, wariant
  ugoda_zbiorcza), tryb RW, etap strategia M5. Liczy widełki ugodowe (dolna/rekomendowana/
  górna) na bazie BATNA z dyskontem czasowym oraz — dla podanej oferty — ocenia ją z
  perspektywy powoda lub pozwanego, zwracając rekomendację PRZYJMIJ, NEGOCJUJ albo ODRZUĆ.
  Wejście: katalog sprawy, sygnatura, opcjonalnie WPS, oferta, koszty, horyzont i stopa
  dyskontowa. Zapisuje sekcję ugoda w vault.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-ugoda — specyfikacja narzędzia

> Widełki **ugodowe**, BATNA, ocena oferty — analiza **spór vs ugoda** z rekomendacją
> PRZYJMIJ / NEGOCJUJ / ODRZUĆ.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-ugoda` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `ugoda_analiza` (+ `ugoda_zbiorcza` dla wariantu portfelowego) *(rodzina `ugoda_`)* |
| **Rodzina** | SPECJALISTYCZNE (silnik etapu **strategia**, M5) |
| **Tryb** | **RW** (zapisuje sekcję `ugoda` + ślad w logu) |
| **Powiązany etap / komponent** | **strategia** · `danaco-mod-ugoda` (M5) · komponent `danaco-ugoda` |
| **Bramki** | **7** · **9** |

---

## 2. Cel i rola (metodyka)

Ugoda liczy **prognozę ilościową sprawy** (BATNA = wartość oczekiwana sporu) i wyprowadza
z niej **widełki** `{dolna / rekomendowana / górna}` oraz — dla podanej oferty (>0) —
**rekomendację** z perspektywy `powod` / `pozwany`:

| Rekomendacja | Warunek (perspektywa powoda) |
|---|---|
| **PRZYJMIJ** | oferta ≥ górna widełka (≥ BATNA + bufor) |
| **NEGOCJUJ** | oferta w widełkach (dolna ≤ oferta < górna) |
| **ODRZUĆ** | oferta < dolna widełka (poniżej minimum racjonalnego) |

### Podstawa metodyczna

- **BATNA** — punkt odniesienia: poniżej BATNY ugoda jest gorsza niż spór; powyżej —
  lepsza (z uwzględnieniem czasu, ryzyka ogona R4, kosztów).
- **Wartość pieniądza w czasie** — `horyzont_miesiace` + `stopa_roczna`: ugoda dziś jest
  warta więcej niż wyrok za 2 lata (dyskonto).
- **Art. 10 KPC, art. 1831 i n. KPC** — sąd nakłania do ugody; mediacja. Ugoda to nie
  porażka, lecz racjonalny wybór, gdy bije BATNĘ.

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `katalog_sprawy` | `string (path)` | **TAK** | Ścieżka repo sprawy. |
| `sygnatura` | `string` | **TAK** | Sygnatura sprawy. |
| `katalog_portfela` | `string (path)` | nie | Portfolio (historia → BATNA). |
| `wps` | `number` | nie | WPS (override; domyślnie z metryki). |
| `oferta` | `number` | nie | Oceniana oferta ugodowa (>0 włącza rekomendację). |
| `perspektywa` | `string` | nie | `powod` \| `pozwany` (domyślnie `powod`). |
| `koszt_wlasny` | `number` | nie | Koszt własny. |
| `koszt_przeciwnika` | `number` | nie | Koszt przeciwnika. |
| `horyzont_miesiace` | `integer` | nie | Horyzont do wyroku (dyskonto). |
| `stopa_roczna` | `number` | nie | Stopa dyskontowa roczna. |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "batna": 128000.0,
  "widelki": {"dolna": 96000.0, "rekomendowana": 140000.0, "gorna": 168000.0},
  "ocena_oferty": {"oferta": 110000.0, "perspektywa": "powod",
                   "rekomendacja": "NEGOCJUJ",
                   "uzasadnienie": "Oferta w widełkach, poniżej rekomendowanej"},
  "spor_vs_ugoda": {"ev_sporu": 128000.0, "ev_ugody_zdyskontowana": 110000.0,
                    "roznica": -18000.0}
}}
```

Bez `oferta` → zwracane same widełki + BATNA (brak `ocena_oferty`).

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_UGODA_001` | Brak prognozy (BATNA niepoliczalna) | wymuszenie `danaco-tool-prognoza`. |
| `E_UGODA_002` | Brak WPS | wymuszenie ustalenia WPS (case M3). |
| `E_UGODA_003` | Nierozpoznana perspektywa | użyj `powod` \| `pozwany`. |
| `BRAK_UPRAWNIEN_ZAPISU` | Token RO próbuje zapisu | odmowa (RW). |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK (zapis nadpisuje sekcję `ugoda`) |
| timeout | 20 000 ms |
| retry | NIE |
| efekty uboczne | zapis `vault.strategia.ugoda` + ślad w `danaco-log` |

---

## 7. Zależności

- **Repo:** wejście `vault.strategia.prognoza` (BATNA); wyjście `vault.strategia.ugoda`.
- **Narzędzia:** zależy od `danaco-tool-prognoza`; wariant zbiorczy `ugoda_zbiorcza`
  (portfel) dla negocjacji pakietowych.
- **Hub:** brak bezpośredniej.

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Ugoda nie istnieje bez BATNY.** Najpierw prognoza, potem widełki — odwrotnie się nie
  da (E_UGODA_001).
- **Dyskonto bywa decydujące.** Przy długim horyzoncie ugoda poniżej BATNY nominalnej
  może bić spór po zdyskontowaniu — zawsze podawaj `horyzont_miesiace`.
- **Perspektywa odwraca logikę.** Dla pozwanego „górna" widełka to maksymalny rozsądny
  koszt ugody, nie minimum przychodu — narzędzie liczy to za Ciebie, ale interpretuj
  świadomie.

> **Jak myśleć jak prawnik:** ugoda to nie ustępstwo — to wybór lepszego z dwóch
> rozkładów. Pytanie brzmi: *„czy ta oferta bije to, co realnie wywalczę w sądzie,
> po koszcie, ryzyku i czasie?"*.

**Powiązania:** `../../stages/strategia/modules/danaco-mod-ugoda.md` ·
`../../stages/strategia/learning/batna-i-ugoda.md` · `danaco-tool-prognoza.md` ·
`../../stages/delta/conditional-modules/danaco-mod-delta-ugoda.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
