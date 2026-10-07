---
name: danaco-zgodnosc-contract
description: >-
  Kontrakt wywołania komponentu danaco-zgodnosc — moduł M3 (WARUNKOWY) etapu danaco-ratio.
  Bada zgodność normy/praktyki z wzorcami konstytucyjnymi (Konstytucja RP) i konwencyjnymi
  (EKPC) przez test proporcjonalności i wykładnię prokonstytucyjną/proeuropejską,
  wskazując ścieżkę proceduralną zarzutu. Aktywacja: bieg bazowy WARUNKOWY (kwestia
  konstytucyjna — prawa/wolności, art. 32, art. 45/6 EKPC, TK, prawo UE), delta WARUNKOWY
  (R9). Zasila bramkę 7 — jawnie POMINIĘTA (nie PASS), gdy nieaktywny.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-zgodnosc

## Rola
Test zgodności normy/praktyki z Konstytucją RP i EKPC (test proporcjonalności, wykładnia
prokonstytucyjna/proeuropejska) oraz wskazanie ścieżki proceduralnej. **Komponent WARUNKOWY.**

## Etap i moduł
Etap: `danaco-ratio` · Moduł: `danaco-mod-zgodnosc` (**M3 — WARUNKOWY**).

## Warunek aktywacji (bieg bazowy / delta)
- **bieg bazowy:** **WARUNKOWY** — aktywny tylko gdy występuje kwestia konstytucyjna (ograniczenie
  praw/wolności, art. 32 nierówność, art. 45 prawo do sądu / art. 6 EKPC, zaskarżalność
  do TK, element prawa UE/EKPC). W przeciwnym razie → `status_bramki_7: POMINIĘTA`.
- **delta:** **WARUNKOWY** — zapalnik otwiera kwestię konstytucyjną nieobecną w biegu bazowym
  (`DODATKOWY`) lub zmiana linii TK/ETPC (R9 → `KORYGUJ`).

## Wywołanie
Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`, po M2.
Pierwsza czynność: **ustalenie warunku aktywacji**. Jeśli NIE → adnotacja POMINIĘTA, koniec.

## Kontrakt I/O

**Wejście:**
- `vault.case.rezim` + fakty (warunek aktywacji).
- `vault.ratio.podstawy_prawne[]` (norma testowana — M1).
- `vault.ratio.orzecznictwo[]` (linie TK/ETPC — M2).

**Wyjście (WRITE → `vault.ratio.zgodnosc_konst`):**
- `{ aktywny, status_bramki_7: OK | POMINIĘTA, wzorce[], test_proporcjonalnosci{ cel,
  koniecznosc, proporcjonalnosc_sensu_stricto }, sciezka_proceduralna, ocena, ryzyko }`.
- `danaco-log` — wpis czynności (lub adnotacja POMINIĘTA).

## Bramki per-modułowe
| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 7 (spójność grafu) | spójność testu i wzorców z grafem sprawy | **POMINIĘTA** (jawna adnotacja) gdy nieaktywny |

> `status_bramki_7: POMINIĘTA` **musi być zapisany** — POMINIĘTA ≠ PASS.

## Narzędzia (kontrakt wywołania)
`kontrakt_etap`, `danaco-tool-lex-szukaj`, `danaco-tool-lex-pakiet`,
`danaco-tool-lex-wiernosc`, `danaco-tool-gate-audyt`, `etap_waliduj`, `sprawa_zapisz_sekcje`.

**Koperta zwrotki:** `{ ok, dane | blad{kod, opis, szczegoly}, wersja, ostrzezenia? }`.

## Zależności
- **Wymaga:** `vault.case` (warunek aktywacji); `vault.ratio.podstawy_prawne[]` (M1);
  `vault.ratio.orzecznictwo[]` (M2).
- **Zasila:** M4 `danaco-subsumpcja` (wzorzec/zarzut konstytucyjny) · M5 `danaco-flow`
  (argument prokonstytucyjny).

## Błędy i obsługa
| Sytuacja | Kod (przykł.) | Reakcja |
|---|---|---|
| moduł nieaktywny | — | zapis `status_bramki_7: POMINIĘTA` (NIE PASS) |
| brak ogniwa testu proporcjonalności (Konstytucja RP) | `NIEZGODNA_KONSTYTUCJA` | norma/praktyka niezgodna z Konstytucją RP (art. 31 ust. 3); zapisz `ocena: NIEZGODNA`, wskaż brakujące ogniwo; wskaż ścieżkę proceduralną (TK / bezpośrednie stosowanie art. 8 ust. 2) |
| brak ogniwa testu proporcjonalności (EKPC) | `NIEZGODNA_EKPC` | norma/praktyka niezgodna z EKPC (art. 6 lub art. 1 Protokołu nr 1); zapisz `ocena: NIEZGODNA_EKPC`, wskaż brakujące ogniwo; ścieżka: ETPC po wyczerpaniu krajowej |
| ogniwo proporcjonalności brak (ogólne — gdy podstawa wzorca nieustalona) | `PROPORCJONALNOSC_FAIL` | ustal podstawę wzorca, przekwalifikuj na `NIEZGODNA_KONSTYTUCJA` lub `NIEZGODNA_EKPC` |
| linia TK/ETPC zmieniona | `AKTUALNOSC_R9` | `KORYGUJ` (delta) |
| cytat wzorca bez prowenancji | `PROWENANCJA_BRAK` | bramka 3 BLOK |

## Ocena progowa
`etap_waliduj(katalog_sprawy, sygnatura, "danaco-ratio:M3", rezim)` → DALEJ / ZAWRÓĆ
(lub POMINIĘTA, gdy nieaktywny).

## Zasady specyficzne
- POMINIĘTA jest stanem jawnym (zapisanym, audytowalnym) — nie pustką, nie PASS.
- Test proporcjonalności = koniunkcja trzech ogniw; brak jednego = niezgodność.
- M3 nie zastępuje subsumpcji (M4); dostarcza wzorzec/zarzut.
- Wykładnia prokonstytucyjna/proeuropejska ma pierwszeństwo przed podważaniem normy.

## Zakazy
- Symulowanie PASS bramki 7 przy nieaktywnym module.
- Uznanie zgodności mimo braku ogniwa proporcjonalności.
- Cytat wzorca/orzeczenia bez prowenancji (bramka 3) i wierności (bramka 8).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
