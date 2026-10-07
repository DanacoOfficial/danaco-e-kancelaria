---
name: danaco-tool-orchestrator-armata
description: >-
  Kontrakt API narzędzia orchestrator_armata (RW): wybiera najsilniejszą linię argumentacyjną z grafu sprawy (siła = min_ogniwa + wartość_oczekiwana, nie średnia) i zapisuje wynik do sekcji armata. Realny kontrakt NIE ma pól S/skladowe/najslabsze_ogniwo_idx/ranking/wariant A-B/uwaga_kontekstowa — to fikcja wcześniejszej wersji. Wejście: katalog_sprawy, sygnatura. Wyjście: armata_glowna, armata_zapasowa (ta sama struktura), kandydaci (do 3), zrodla_kandydatow, model_selekcji — albo {armata: null, powod} gdy graf pusty.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-armata — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API narzędzia selekcji armaty głównej. Tutaj: parametry, koperta, błędy, kontrakt I/O.

> **Poprawka wobec wcześniejszej wersji:** dokument opisywał wcześniej formułę „S = 0,4·min +
> 0,6·EV_geom", pola `skladowe`/`najslabsze_ogniwo_idx`/`ranking`/`wariant A\|B`/`uwaga_kontekstowa`
> i tryb `RANKING_ZAPASOWE\|OCENA_ARMATY` — żaden z tych elementów nie istnieje w realnym silniku
> (`danaco_strategia.strateg.selekcja_armaty`). Poniżej jest wyłącznie zweryfikowane zachowanie.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-orchestrator-armata` |
| Alias engine | `orchestrator_armata` → `danaco_strategia.strateg.selekcja_armaty` (orchestrator deleguje 1:1, nie rozstrzyga merytorycznie) |
| Rodzina | `orchestrator_` |
| Tryb | RW |
| Cel | Wybór najsilniejszej ścieżki argumentacyjnej z grafu sprawy (scalonej z kandydatami PVP z Ratio) i zapis do sekcji `armata`. |
| Powiązany etap/komponent | Etap `strategia`/`sad` — ocena armaty przed konfrontacją PETL. |
| Zależności | repo VPS (graf sprawy w `.danaco-index`, sekcje `kandydaci_armaty`/`sciezki_wygrywajace`/`rekomendacja_strategiczna`). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `katalog_sprawy` | string (path) | **wymagany** | Ścieżka repo sprawy (źródło grafu i kandydatów). | `"/srv/danaco/sprawy/II_K_1329-24"` |
| `sygnatura` | string | **wymagany** | Sygnatura akt. | `"II K 1329/24"` |

**Format wejścia:** JSON. Nie istnieje parametr `tryb` — silnik zawsze liczy ten sam wynik
(główna + zapasowa + pełna lista kandydatów), bez rozróżniania „tryb rankingu" vs „tryb oceny".

---

## 3. Format wyjścia (koperta envelope v1.0)

**Sukces (są łańcuchy argumentacyjne w grafie/kandydatach):**
```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "armata_glowna": {
      "sciezka": ["F-01", "D-03", "T-02"],
      "sila": 0.62, "min_ogniwa": 0.45, "pulap": 0.90,
      "prawdopodobienstwo": 0.64, "wartosc_oczekiwana": 0.58,
      "ogniw": 3, "zrodlo": "graf"
    },
    "armata_zapasowa": { "sciezka": ["F-02", "D-01"], "sila": 0.51, "...": "..." },
    "kandydaci": [ "... do 3 ścieżek jak wyżej, malejąco po sila ..." ],
    "zrodla_kandydatow": { "graf": 2, "ratio": 1 },
    "model_selekcji": "min_ogniwa + wartosc_oczekiwana (pulap x sr. geometryczna), scalone z kandydaci_armaty Ratio (z PVP gdy brak jawnej sekcji kandydatow); wagi: progi.ARMATA_SELEKCJA"
  },
  "ostrzezenia": []
}
```

**Brak łańcuchów w grafie/kandydatach:**
```json
{ "ok": true, "wersja": "1.0", "dane": { "armata": null, "powod": "graf nie zawiera lancuchow argumentacyjnych" }, "ostrzezenia": [] }
```
To NIE jest błąd koperty (`ok:true`) — to prawidłowy wynik selekcji na pustym grafie.

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `armata_glowna` | object\|null | Zwycięska ścieżka: `sciezka` (id węzłów), `sila`, `min_ogniwa`, `pulap`, `prawdopodobienstwo`, `wartosc_oczekiwana`, `ogniw`, `zrodlo` (`graf`\|`ratio`), opcjonalnie `ratio_ref`. |
| `armata_zapasowa` | object\|null | Druga najsilniejsza ścieżka (ta sama struktura) lub `null`, gdy tylko jedna. |
| `kandydaci` | array | Do 3 ścieżek malejąco po `sila` (graf ma pierwszeństwo nad Ratio przy remisie). |
| `zrodla_kandydatow` | object | Liczba kandydatów wg pochodzenia: `{graf, ratio}`. |
| `model_selekcji` | string | Opis formuły w prostym tekście (nie stała nazwa wzoru). |
| `armata` / `powod` | null / string | TYLKO gdy brak łańcuchów — `armata` zawsze `null` w tym przypadku. |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie agenta/orchestratora |
|---|---|---|
| `BRAK_UPRAWNIEN_ZAPISU` | Wywołanie RW bez kontekstu zapisu (token RO). | Eskaluj — wymagany scope `danaco.write`. |
| `BLAD_WEWNETRZNY` | Sprawa niezainicjowana / indeks uszkodzony / inny wyjątek silnika (brak dedykowanych kodów dla „brak linii" — to normalny wynik, patrz §3). | Sprawdź inicjalizację sprawy (`sprawa-init`), powtórz raz. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK (powtórna selekcja dla niezmienionego grafu/kandydatów daje ten sam wynik i nadpisuje tę samą sekcję). |
| Timeout | 8 000 ms |
| Retry | TAK przy `BLAD_WEWNETRZNY` (max 1). |
| Efekty uboczne | Zapis wyniku do sekcji `armata` w `.danaco-index` (RW); wpis `ARMATA_WYBRANA` do `.danaco-log`. |

---

## 6. Powiązania

- Silnik: [`../../danaco_strategia/strateg.py`](../../../engine/danaco-lexai-pro/danaco_strategia/strateg.py) (`selekcja_armaty`), [`../../danaco_graf/graf.py`](../../../engine/danaco-lexai-pro/danaco_graf/graf.py) (`sciezka_armaty`, `scal_kandydatow_armaty`, `kandydaci_z_pvp`)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Wynik **musi** nieść jawne składowe (`min_ogniwa`, `pulap`, `prawdopodobienstwo`, `wartosc_oczekiwana`),
nie samą `sila` — bo decyzja „przerzuć się na zapasową" wymaga audytu *dlaczego* jedna ścieżka bije
drugą na checkpoincie zatwierdzenia wiodącej linii. Kandydaci z grafu (topologia policzalna) mają
pierwszeństwo nad kandydatami z Ratio (PVP, deklarowani) przy remisie siły — policzalne bije
deklarowane. Brak łańcuchów w grafie to normalny, nieblokujący wynik (`armata: null`) — decyzję,
co dalej (zawrócić do strategii, uzupełnić graf), podejmuje agent, nie to narzędzie.

## 8. Rozbieżności ze SPEC

- Brak — ten dokument opisuje wyłącznie zweryfikowane, realne zachowanie `selekcja_armaty()`.
  Wcześniejsza wersja opisywała fikcyjną formułę P8 (`S = 0,4·min + 0,6·EV_geom`), tryb
  `RANKING_ZAPASOWE|OCENA_ARMATY` i pola `skladowe`/`ranking`/`wariant A|B`/`uwaga_kontekstowa` bez
  odpowiednika w kodzie; usunięto je w całości zamiast oznaczać jako „model logiczny".

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
