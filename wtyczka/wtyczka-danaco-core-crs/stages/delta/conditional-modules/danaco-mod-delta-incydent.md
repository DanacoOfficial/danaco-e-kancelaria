---
name: danaco-mod-delta-incydent
description: >-
  Warunkowy moduł delty obsługujący wątek incydentalny (wpadkowy) — zdarzenie
  poboczne wymagające własnej, lekkiej analizy i pisma, lecz niewchodzące w
  główną linię sprawy. Realizowany jako mini-pipeline z sub-vault
  dziedziczącym kontekst sprawy głównej: izolacja przedmiotu incydentu
  (zażalenie, wniosek o wyłączenie sędziego, spór o właściwość), mini-ratio,
  mini-strategia oceniająca opłacalność podniesienia incydentu oraz
  mini-redakcja pisma wpadkowego, bez ingerencji w vault sprawy głównej.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-delta-incydent

> Powiązania: [`README.md`](README.md) · [`danaco-mod-delta-zabezpieczenie.md`](danaco-mod-delta-zabezpieczenie.md) · [`../pipeline-delta.md`](../pipeline-delta.md) · [`../SKILL.md`](../SKILL.md)

## Przynależność
Etap: danaco-delta (moduł warunkowy) | Kategoria: OSOBNA (nie część re-runu) | Sekwencja: mini-pipeline

## Cel
Obsługa wątku incydentalnego (wpadkowego) — zdarzenia pobocznego, które wymaga własnej, lekkiej analizy
i pisma, lecz nie ingeruje w główną linię sprawy. Realizowany jako MINI-PIPELINE z sub-vault.

## Warunek aktywacji
```
IF wątek_incydentalny = TRUE
   (zażalenie incydentalne / wniosek wpadkowy / skarga formalna / spór o właściwość / wyłączenie sędziego)
THEN run danaco-mod-delta-incydent
```
WARUNKOWY — punktowy; mini-pipeline NIE zastępuje pełnego re-runu sprawy głównej.

## Skille (bieg bazowy)
— (moduł delta-only)

## Skille (delta) — mini-pipeline
```
1. Izolacja wątku: ustalenie przedmiotu incydentu (np. zażalenie na postanowienie art. 394 KPC,
   wniosek o wyłączenie sędziego art. 49 KPC, spór o właściwość art. 200 KPC).
2. Mini-ratio: podstawa prawna incydentu + kotwica skrócona (norma/fakt/skutek).
3. Mini-strategia: czy incydent warto podnosić (koszt/korzyść; ryzyko zwłoki głównej sprawy).
4. Mini-redakcja: pismo wpadkowe (zażalenie / wniosek / skarga formalna).
5. Zapis do SUB-VAULT (pod-sprawa dziedzicząca kontekst sprawy głównej, ale osobna).
```

## Narzędzia
| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| danaco-tool-lex-pakiet | {akt:"KPC", art:"49,200,394"} | brzmienie 1:1 (bramka 3) |
| danaco-tool-studio-draft | {typ:"pismo_wpadkowe"} | redakcja pisma incydentalnego |
| danaco-tool-sprawa-dodaj-podgraf | {sub_sprawa} | utworzenie pod-grafu wątku |

## Dane wejściowe modułu
```
vault (kontekst sprawy głównej — READ) · zdarzenie_incydentalne (opis) · termin (jeśli zażalenie)
```

## Dane wyjściowe modułu
```
SUB-VAULT (pod-sprawa dziedzicząca kontekst):  danaco-agent-vault-watpliwosc
  { przedmiot_incydentu, podstawa, mini_strategia, pismo_wpadkowe }
PDF (KANAŁ 1): pismo wpadkowe
```

## Bramki per-modułowe
| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 1 terminy | termin zażalenia (tydzień — art. 394 §2 KPC) zarejestrowany | nie do pominięcia |
| 3 prowenancja | przepisy incydentu cytowane 1:1 z LEX | KRYTYCZNA |

## Uwagi implementacyjne
- Mini-pipeline jest LEKKI: skrócona kotwica i strategia — incydent nie wymaga pełnej maszynerii sprawy głównej.
- Sub-vault DZIEDZICZY kontekst (strony, sygn.), ale jest ODRĘBNY — incydent nie nadpisuje vault sprawy głównej.
- Jeśli wątek incydentalny „usamodzielnia się" (urasta do równoległego postępowania) → przekwalifikuj na
  zapalnik klasy D (re-run delta, tryb DODATKOWY poziomy), nie moduł.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
