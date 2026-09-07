---
name: most-hub-prompt-07-ewidencja-z-akt
description: >-
  Recepta presetu HUB `ewidencja`: z akt budujemy kompletny, automatycznie ładowalny zestaw ewidencyjny sprawy (baner vault.cases[]) wyłącznie z treści dokumentów. Opisuje pełną listę dozwolonych pól hub_metadane_zapisz (17 płaskich + 7 analitycznych w sprawa_dane), rozbicie reprezentacja/reprezentacja_przeciw, prowadzacy/sedzia, przedmiot/rodzaj, termin_posiedzenia na osobne pola zamiast wrzucania do klient/sad, oraz zasadę: pole nieustalone z akt pomijamy, nie zgadujemy.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 07 · Ewidencja z akt → preset `ewidencja`

**Przycisk:** „Ewidencja z akt" · **Preset:** `ewidencja` · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB

## Cel
Na podstawie akt przygotować **kompletny, automatycznie ładowalny zestaw ewidencyjny** sprawy — baner rekordu `vault.cases[]` (ekran rejestracji sprawy w HUB). Wartości ustalane **wyłącznie z treści dokumentów**, nigdy z domysłu; pole nieustalone jest pomijane (nie nadpisuje danych operatora).

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T0930_IIKp20426_ewid", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 204/26", "preset": "ewidencja", "parametry": {}, "status": "NOWE" }
```

## Sekwencja narzędzi
`tools_pdf_analiza` → `tools_pdf_tekst` (natywne) / `tools_ocr_pdf` (skany) → `hub_metadane_zapisz`

## Prompt inicjujący (recepta wykonania)
> Zewidencjonuj sprawę **{sygnatura}** (`{case_folder}`) z akt. Pracuj narzędziami `danaco-core`. Zasada twarda: **każde pole tylko z treści dokumentu**; czego akta nie potwierdzają — pomiń.
>
> 1. `tools_pdf_analiza` na dokumentach z `sprawy/{case_folder}/` — ustal, które są natywne, a które skanami.
> 2. Odczytaj treść: `tools_pdf_tekst` (natywne), `tools_ocr_pdf` (skany, model polski). Z postanowień/pism wydobądź dane rejestrowe.
> 3. Złóż zestaw ewidencyjny i zapisz: `hub_metadane_zapisz(case_folder, metadane={...})`. Dozwolone pola płaskie: `sygnatura, klient, rola, strona_przeciw, sad, rodzaj, wps, data_poczatkowa, etap, termin, termin_label, opis_naglowka, reprezentacja, reprezentacja_przeciw, prowadzacy, przedmiot, termin_posiedzenia, termin_posiedzenia_label`. Pola analityczne (dopiero po analizie sprawy, zagnieżdżone w `sprawa_dane` albo jako płaskie klucze): `podstawa_prawna, status_dowodow, ocena_ryzyka, sedzia, wydzial, pelnomocnik_przeciw, rezultat`.
> 4. **Rozbijaj na osobne pola** (nie wrzucaj wszystkiego do `klient`/`sad`):
>    - `reprezentacja` = pełnomocnik NASZEJ strony; `reprezentacja_przeciw` = pełnomocnik strony przeciwnej — wyodrębnij z akt do osobnych pól.
>    - `prowadzacy` / `sedzia` = skład orzekający / sędzia-referent — osobne pole, nie tylko wzmianka w `sad`.
>    - `przedmiot` (i `rodzaj`) = realny przedmiot sprawy (np. „Zażalenie na postanowienie o odmowie wszczęcia śledztwa"), nie ogólne „Inna".
>    - `termin_posiedzenia` = data najbliższego posiedzenia/rozprawy (+ `termin_posiedzenia_label` — opis).
>    Czego akta nie potwierdzają — pomiń; pole nieustalone nie nadpisuje danych operatora.
> 5. `opis_naglowka` — jedno zdanie publikacyjne, rzeczowe (kto, przeciw komu, o co, etap).

### Mapowanie pól (przykład z ekranu sprawy)
| Pole `vault` | Wartość z akt (przykład) | Źródło |
|---|---|---|
| `sygnatura` | II Kp 204/26 (4084‑4.Ds.229.2026) | nagłówek postanowienia / zażalenia |
| `klient` | Dariusz Naharnowicz | strona wnosząca |
| `rola` | pokrzywdzony | tryb i charakter pisma |
| `strona_przeciw` | Patrycja Mita (sprawca) | treść zawiadomienia/postanowienia |
| `sad` | Sąd Rejonowy w Cieszynie, Wydział II Karny | organ rozpoznający zażalenie |
| `prowadzacy` | SSR Małgorzata Srokol | skład orzekający — pole osobne, nie tylko w `sad` |
| `reprezentacja` | adw. Jakub Nieślanik, z urzędu | pełnomocnik naszej strony |
| `rodzaj` / `przedmiot` | Zażalenie na postanowienie o odmowie wszczęcia śledztwa | przedmiot pisma |
| `data_poczatkowa` | 2026‑05‑08 | data wniesienia |
| `termin` / `termin_label` | 2026‑06‑17 / „posiedzenie — godz. 13:30 sala 56" | zawiadomienie o terminie |
| `termin_posiedzenia` / `termin_posiedzenia_label` | 2026‑06‑17 / „posiedzenie 13:30 sala 56" | zawiadomienie o terminie posiedzenia |
| `etap` | Zażalenie — posiedzenie | stan procesowy |
| `opis_naglowka` | „Reprezentujemy pokrzywdzonego w zażaleniu na odmowę wszczęcia śledztwa — posiedzenie 17.06.2026." | synteza |
| `wps` | — (reżim karny — pomiń) | — |

## Wynik (outbox)
```json
{ "status": "OK", "etap": "ewidencja",
  "artefakty": [{"typ":"ewidencja_rozszerzona","dane":{"reprezentacja":"adw. Jakub Nieślanik","prowadzacy":"SSR Małgorzata Srokol"}}],
  "log": ["odczyt: 3 dok. natywne, 1 skan (OCR)", "metadane: 10 pol zapisane, wps pominiete"] }
```

## Auto-load do HUB
`hub_metadane_zapisz` wpisuje pola wprost do banera `vault.cases[]` — ekran rejestracji uzupełnia się sam.

## Punkty kontrolne
Brak (operacja na klik operatora — autoryzowany wyjątek od rozdziału autorytetu).

## Historia
**Domknięte (2026-06-16):** `reprezentacja` i `prowadzacy` (a od tego domknięcia także `reprezentacja_przeciw`, `przedmiot`, `termin_posiedzenia`, `termin_posiedzenia_label`) są w dozwolonej liście `hub_metadane_zapisz` — ustalane z akt i ładowane automatycznie do banera bez ścieżki operatora.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
