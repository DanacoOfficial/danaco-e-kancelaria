---
name: danaco-mod-delta-egzekucja
description: >-
  Warunkowy moduł delty obsługujący wszczęcie i prowadzenie egzekucji
  świadczenia stwierdzonego prawomocnym tytułem wykonawczym. Obejmuje
  weryfikację klauzuli wykonalności (art. 776 KPC), dobór sposobu egzekucji
  spośród ruchomości, wynagrodzenia, rachunku bankowego, nieruchomości lub
  innych praw majątkowych (art. 758 i n. KPC), sporządzenie wniosku
  egzekucyjnego do komornika, kalkulację opłat wedle ustawy o kosztach
  komorniczych oraz warunkową skargę na czynność komornika (art. 767 KPC).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-delta-egzekucja

> Powiązania: [`README.md`](README.md) · [`danaco-mod-delta-klauzula.md`](danaco-mod-delta-klauzula.md) · [`../SKILL.md`](../SKILL.md)

## Przynależność
Etap: danaco-delta (moduł warunkowy) | Kategoria: OSOBNA (nie część re-runu) | Sekwencja: niezależna

## Cel
Wszczęcie i prowadzenie egzekucji świadczenia stwierdzonego prawomocnym tytułem wykonawczym — od doboru
sposobu egzekucji po wniosek do komornika i kalkulację opłat.

## Warunek aktywacji
```
IF tytul_wykonawczy.prawomocny = TRUE
   AND wniosek_egzekucyjny.zlozony = FALSE
THEN run danaco-mod-delta-egzekucja
```
WARUNKOWY — uruchamiany OBOK re-runu (jeśli równolegle biegnie inny zapalnik), nigdy zamiast.

## Skille (bieg bazowy)
— (moduł delta-only — brak delegatury bazowej)

## Skille (delta) — czynności punktowe
```
1. Weryfikacja tytułu wykonawczego (wyrok/nakaz + klauzula wykonalności — art. 776 KPC).
   IF brak klauzuli → przekieruj do danaco-mod-delta-klauzula (najpierw klauzula).
2. Dobór SPOSOBU egzekucji (art. 758 i n. KPC):
   z ruchomości / z wynagrodzenia (art. 880 KPC) / z rachunku bankowego (art. 889 KPC) /
   z nieruchomości (art. 921 KPC) / z innych praw majątkowych.
3. Sporządzenie WNIOSKU egzekucyjnego do komornika (art. 796–797 KPC) — wskazanie sposobu, majątku.
4. Kalkulacja OPŁAT egzekucyjnych: ustawa o kosztach komorniczych (u.k.k. — opłaty stosunkowe).
5. (Warunkowo) SKARGA na czynność komornika — art. 767 KPC (termin tygodniowy).
```

## Narzędzia
| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| danaco-tool-egzekucja-oplata-komornicza | {wartosc_swiadczenia, sposob} | kalkulacja opłaty egzekucyjnej |
| danaco-tool-lex-pakiet | {akt:"KPC", art:"758,776,796,889,921,767"} | brzmienie przepisów 1:1 (bramka 3) |
| danaco-tool-studio-draft | {typ:"wniosek_egzekucyjny"} | redakcja wniosku do komornika |
| danaco-tool-terminy-rejestr | {termin:"skarga_767", dni:7} | rejestracja terminu skargi |

## Dane wejściowe modułu
```
vault.case (sygn., strony, sąd) · vault.redakcja (treść tytułu) · tytul_wykonawczy (prawomocny)
wartosc_swiadczenia · majatek_dluznika (jeśli znany)
```

## Dane wyjściowe modułu
```
danaco-agent-vault-delta: sekcja delta-mod-egzekucja
  { sposob_egzekucji, wniosek_egzekucyjny, oplaty: {kwota, podstawa}, skarga_767?: {...} }
PDF (KANAŁ 1): wniosek egzekucyjny do komornika
```

## Bramki per-modułowe
| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 1 terminy | termin skargi 767 zarejestrowany (jeśli dotyczy) | POMINIĘTA = jawna adnotacja, gdy brak czynności komornika |
| 3 prowenancja | przepisy egzekucyjne cytowane 1:1 z LEX | nie do pominięcia (KRYTYCZNA) |

## Uwagi implementacyjne
- Kolejność: KLAUZULA przed EGZEKUCJĄ — bez tytułu wykonawczego (wyrok + klauzula) egzekucja niedopuszczalna.
- Wybór sposobu egzekucji to decyzja celowościowa (skuteczność vs. koszt) — przy wielu opcjach eskalacja
  `danaco-tool-orchestrator-checkpoint`.
- Moduł NIE zastępuje re-runu: nowy wyrok merytoryczny biegnie osobno jako zapalnik klasy A/C.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
