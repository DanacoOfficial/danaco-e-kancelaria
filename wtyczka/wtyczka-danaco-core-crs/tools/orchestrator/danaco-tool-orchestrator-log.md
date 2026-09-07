---
name: danaco-tool-orchestrator-log
description: >-
  Kontrakt API narzędzia dopisującego wpis do append-only danaco-log (alias engine sprawa_dopisz_log → DanacoRejestr.dopisz_log). Realne wejście to WYŁĄCZNIE katalog_sprawy, sygnatura, zdarzenie (string dowolny, nie zamknięty enum), opcjonalnie etap i szczegoly (dict). Realne wyjście to {zdarzenie, etap} — BEZ pól zapisano/wpis_id/timestamp/sekcja/hash_integ z wcześniejszej, fikcyjnej wersji dokumentu. Łańcuch integralności (seq/prev_hash/hash) istnieje w zapisanym wpisie w pliku, ale nie wraca do wywołującego.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-log — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API generowania wpisów do `danaco-log` — dziennika **append-only** (raz dopisany wpis nie
jest modyfikowany programowo — nie istnieje narzędzie do edycji/usunięcia wpisu). Tu: parametry,
koperta, błędy, kontrakt I/O.

> **Poprawka wobec wcześniejszej wersji:** realny kontrakt jest znacznie prostszy niż opisywano —
> patrz §2–§3. Konwencje typu `EKSPORT`/`PRZESIANIE` z §3 to sposoby UŻYCIA parametru `szczegoly`
> przyjęte w kodzie wywołującym, nie pola walidowane przez samo narzędzie.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-orchestrator-log` |
| Alias engine | `sprawa_dopisz_log` → `DanacoRejestr.dopisz_log` (rodzina `sprawa_`, nie ma osobnej funkcji `orchestrator_log`) |
| Rodzina | `sprawa_` |
| Tryb | RW (append-only) |
| Cel | Dopisanie wpisu dziennika sprawy — dowolne `zdarzenie` opisujące krok pipeline. |
| Powiązany etap/komponent | Cały pipeline — log jest przekrojowy. |
| Zależności | repo VPS (`.danaco-log`). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `katalog_sprawy` | string (path) | **wymagany** | Ścieżka repo sprawy. | `"/srv/danaco/sprawy/II_K_1329-24"` |
| `sygnatura` | string | **wymagany** | Sygnatura akt. | `"II K 1329/24"` |
| `zdarzenie` | string | **wymagany** | Dowolny string opisujący zdarzenie — **nie jest zamkniętym enumem**, nic go nie waliduje. Konwencyjnie: `START`, `GATE`, `TAKEOVER`, `ARMATA_WYBRANA`, `CHECKPOINT_OCZEKUJE`, `CHECKPOINT_DECYZJA`, `EKSPORT`, `ERROR`... | `"EKSPORT"` |
| `etap` | string | opcjonalny (domyślnie `"?"`) | Etap, którego dotyczy wpis. | `"redakcja"` |
| `szczegoly` | dict \| null | opcjonalny | Dowolna treść wpisu — kształt zależy w całości od konwencji przyjętej przez wywołującego, narzędzie jej nie egzekwuje. | `{"zakres": "...", "artefakty": [...]}` |

**Format wejścia:** JSON. Parametry `wywolanie`, `zapalnik`, `klasa_zapalnika`, `tresc` (jako
osobne pole) **NIE ISTNIEJĄ** w realnym kontrakcie — wcześniejsza wersja tego dokumentu je wymyśliła.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": { "zdarzenie": "EKSPORT", "etap": "redakcja" },
  "ostrzezenia": []
}
```

`dane` niesie **wyłącznie** `zdarzenie` i `etap` — echo tego, co przekazano. Nie ma pól
`zapisano`/`wpis_id`/`timestamp`/`sekcja`/`hash_integ` w odpowiedzi. Wewnątrz zapisanego wpisu w
pliku `.danaco-log` silnik faktycznie dolicza łańcuch integralności (`ts`, `seq`, `prev_hash`,
`hash`) — ale te pola **nie wracają** do wywołującego to narzędzie; są tylko na dysku.

Konwencja treści dla `zdarzenie="EKSPORT"` (w `szczegoly`, nieegzekwowana programowo): `zakres`,
`artefakty[]`, `wynik`, `wyniki_delta`, `wykonawca_per_etap`, `error_log` — to, co inne części
systemu faktycznie tam wpisują, nie kontrakt tego narzędzia.

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

Narzędzie nie waliduje treści `zdarzenie`/`szczegoly` (dowolna wartość jest przyjmowana):

| Kod | Opis | Zachowanie |
|---|---|---|
| `BRAK_UPRAWNIEN_ZAPISU` | RW bez kontekstu zapisu (token RO). | Eskaluj — wymagany scope `danaco.write`. |
| `BLAD_WEWNETRZNY` | Błąd zapisu do pliku (`.danaco-log` niedostępny/brak praw) lub inny wyjątek — brak dedykowanych kodów. | Eskaluj — bez logu nie ma audytu kroku; powtórz raz. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | NIE (każde wywołanie = nowy wpis z nowym `ts` wewnętrznym). Powtórka tworzy duplikat — to celowe (ślad każdej próby). |
| Timeout | 5 000 ms |
| Retry | TAK przy `BLAD_WEWNETRZNY` (utrata wpisu jest gorsza niż duplikat). |
| Efekty uboczne | Dopisanie wpisu do `.danaco-log` (nieodwracalne w sensie: brak narzędzia do usunięcia/edycji wpisu). |

---

## 6. Powiązania

- Silnik: [`../../danaco_rejestr/rejestr.py`](../../../engine/danaco-lexai-pro/danaco_rejestr/rejestr.py) (`DanacoRejestr.dopisz_log`), [`../../danaco_server/tools/sprawa.py`](../../../engine/danaco-lexai-pro/danaco_server/tools/sprawa.py) (`sprawa_dopisz_log`)
- Wywoływany przez: router, armata, checkpoint (każda decyzja sterująca dopisuje wpis wewnętrznie).
- Powiązane: `../sprawa/danaco-tool-sprawa-zapisz.md`
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Log jest **pamięcią proceduralną sprawy**: każde istotne zdarzenie (wybór armaty, decyzja
checkpointu, eksport) zostawia wpis append-only. Nie ma narzędzia, które modyfikuje lub usuwa
istniejący wpis — chcesz poprawić historię, dopisujesz nowy wpis korygujący, nie edytujesz
starego. Kontrakt tego narzędzia jest celowo minimalny (`zdarzenie`, `etap`, `szczegoly`
swobodne) — dyscyplina TREŚCI wpisu (co dokładnie ma zawierać `szczegoly` dla `EKSPORT` czy
innego zdarzenia) jest konwencją wywołującego kodu, nie czymś, co ten kontrakt wymusza.

## 8. Rozbieżności ze SPEC

- Brak — ten dokument opisuje wyłącznie zweryfikowane, realne zachowanie `sprawa_dopisz_log`/
  `DanacoRejestr.dopisz_log`. Wcześniejsza wersja wymyślała parametry (`typ` jako zamknięty enum,
  `wywolanie`, `zapalnik`, `klasa_zapalnika`, `tresc`) i pola wyjścia (`zapisano`, `wpis_id`,
  `timestamp`, `sekcja`, `hash_integ` w odpowiedzi) bez odpowiednika w kodzie; usunięto je w
  całości. Nazwa kanoniczna `danaco-tool-orchestrator-log` pozostaje (dobre miejsce w indeksie
  API), mimo że alias engine żyje w rodzinie `sprawa_`, nie `orchestrator_`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
