---
name: danaco-tool-sedzia-szkielet
description: >-
  Narzędzie MCP sedzia_szkielet (RO): przygotowuje materiał jednego rozstrzygającego ciosu w wiodącą linię dla próbnego sądu. Wejście: katalog_sprawy, sygnatura. Wyjście realne: wiodaca_linia (obiekt armata_glowna z orchestrator_armata: sciezka, sila, min_ogniwa, pulap, wartosc_oczekiwana), najslabsze_ogniwo (id/typ/pewnosc węzła, BEZ pinpointu), przeciecia_przeciwnika (lista), podpowiedz. Brak wybranej linii → dane._brak_wiodacej_linii=true z ok:true, nie błąd. Bez dedykowanych kodów błędu z wcześniejszej wersji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sedzia-szkielet — specyfikacja narzędzia

> Szkielet **jednego rozstrzygającego ciosu** w wiodącą linię (nie macierz). Materiał
> wejściowy próbnego sądu (SAD) — celuje w **punkt nośny**, nie w objętość.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sedzia-szkielet` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `sedzia_szkielet` *(rodzina `sedzia_`)* |
| **Rodzina** | SPECJALISTYCZNE (silnik etapu **sad**) |
| **Tryb** | **RO** |
| **Powiązany etap / komponent** | **sad** · `danaco-mod-atak-analiza` (M1) · komponent `danaco-sedzia` (sad-group) |
| **Bramki** | **7** (spójność) · **9** (gotowość konfrontacji) |

---

## 2. Cel i rola (metodyka)

Po wyborze armaty głównej (strategia → DanacoTrigger) niezależny agent SAD próbuje
**OBALIĆ** wybraną linię jednym ciosem. `sedzia-szkielet` przygotowuje materiał do tego
ciosu: wskazuje **wybraną armatę główną, jej najsłabsze ogniwo oraz oręż przeciwnika**
przecinający linię.

**Zasada izolacji (R7 / izolacja linii):** agent SAD dostaje TYLKO linię wiodącą — nie
widzi linii zapasowych. Dzięki temu konfrontacja jest uczciwa: jeśli linia wiodąca
upada, nie „ratuje się" zapasową w trakcie testu (to robi dopiero orchestrator po
werdykcie). Bramką jest **celność ciosu, nie liczba kontrargumentów** — brak progu
ilościowego.

### Model siły jako tło (P8)

Najsłabsze ogniwo NIE jest wyliczane z formuły siły linii (`sila = min_ogniwa + wartosc_oczekiwana`,
patrz `../orchestrator/danaco-tool-orchestrator-armata.md`) — to osobna funkcja grafu
(`najslabsze_ogniwo`), która szuka węzła o najniższej pewności spośród węzłów uczestniczących
w argumentacji. Cios celuje w ten węzeł, bo to on determinuje dolny pułap wytrzymałości linii.

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `katalog_sprawy` | `string (path)` | **TAK** | Ścieżka repo sprawy (`.danaco-rejestr`). |
| `sygnatura` | `string` | **TAK** | Sygnatura sprawy (klucz w index). |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

Pola realne z `sedzia.szkielet_proby()` — inne nazwy i kształt niż wcześniejsza wersja:

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "wiodaca_linia": {
    "sciezka": ["F-01", "D-03", "T-02"], "sila": 0.71, "min_ogniwa": 0.42,
    "pulap": 0.90, "prawdopodobienstwo": 0.64, "wartosc_oczekiwana": 0.58,
    "ogniw": 3, "zrodlo": "graf"
  },
  "najslabsze_ogniwo": { "id": "D-03", "typ": "dowod", "pewnosc": 0.42, "pewnosc_num": 0.42 },
  "przeciecia_przeciwnika": [ { "...norma/orzeczenie z relacją podważa/wyklucza..." } ],
  "podpowiedz": "Wymierz JEDEN cios w punkt nośny linii (najsłabsze ogniwo lub oręż przeciwnika z przecięć). Obal go normą/orzeczeniem z prowenancją. Wydaj werdykt: BRONI SIĘ / UPADA / DO PRZEBUDOWY. Nie buduj macierzy — to robi DanacoContra."
}}
```

`wiodaca_linia` to dokładnie obiekt `armata_glowna` zwracany przez `orchestrator_armata`
(patrz `../orchestrator/danaco-tool-orchestrator-armata.md`) — nie ma osobnego pola `sila_S`.
`najslabsze_ogniwo` NIE niesie pinpointu — to węzeł grafu (`id`/`typ`/`pewnosc`), nie dokument;
pinpoint doszukujesz osobno w mapie dowodowej. `przeciecia_przeciwnika` jest listą (max 5), nie
pojedynczym obiektem `oren_przeciwnika`.

Brak wybranej wiodącej linii (strategia niezamknięta) **nie jest błędem koperty** — to
normalny wynik z `ok:true`:
```json
{ "ok": true, "wersja": "1.0", "dane": { "_brak_wiodacej_linii": true, "powod": "brak wybranej wiodacej linii — najpierw DanacoTrigger (selekcja armaty)" } }
```

---

## 5. Kody błędów

Narzędzie nie ma dedykowanych kodów błędu — brak wiodącej linii jest sygnalizowany w
`dane._brak_wiodacej_linii` (patrz §4), nie przez `ok:false`:

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BLAD_WEWNETRZNY` | Indeks sprawy uszkodzony lub inny wyjątek silnika. | Sprawdź inicjalizację sprawy, powtórz raz. |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK |
| timeout | 15 000 ms |
| retry | NIE |
| efekty uboczne | brak (RO) |

---

## 7. Zależności

- **Repo:** `vault.strategia.linia_wiodaca`, `vault.strategia.armata`; pinpointy z `vault.akta`.
- **Narzędzia:** poprzedza `danaco-tool-sedzia-werdykt`; korzysta z wyniku
  `danaco-tool-orchestrator-armata` (siła S).
- **Hub:** brak bezpośredniej.

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Jeden cios, nie kanonada.** Szkielet przygotowuje JEDEN rozstrzygający cios.
  Mnożenie kontrargumentów rozmywa konfrontację — bramką jest celność.
- **Izolacja świadoma.** Nie wstrzykuj linii zapasowych do szkieletu — to złamałoby
  uczciwość próbnego sądu (patrz `stages/sad/learning/izolacja-linii.md`).
- **Punkt nośny = `min(ogniwa)`.** Atakuj najsłabsze ogniwo, nie najefektowniejsze.

> **Jak myśleć jak prawnik:** wciel się w **najlepszego przeciwnika**, jakiego możesz
> mieć. Gdzie on uderzy? Tam, gdzie najtaniej obali całość — w najsłabsze ogniwo.

**Powiązania:** `../../stages/sad/modules/danaco-mod-atak-analiza.md` ·
`../../stages/sad/learning/struktura-ciosu.md` · `danaco-tool-sedzia-werdykt.md` ·
`../orchestrator/danaco-tool-orchestrator-armata.md` *(jeśli obecny)*.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
