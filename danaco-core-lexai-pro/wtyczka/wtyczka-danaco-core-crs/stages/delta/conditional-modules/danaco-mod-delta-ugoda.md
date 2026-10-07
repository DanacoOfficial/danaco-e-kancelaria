---
name: danaco-mod-delta-ugoda
description: >-
  Specyfikacja modułu warunkowego delty realizującego analizę ugodową: ocenę oferty ugodowej,
  wyznaczenie widełek akceptowalnego rozstrzygnięcia (dolna granica, cel, aspiracja) oraz porównanie
  z BATNA liczoną z EV linii wiodącej strategii, kosztów procesu i ryzyka ogona R4. Opisuje warunek
  aktywacji if/then, czynności punktowe, narzędzia (ugoda-analiza, ugoda-zbiorcza, prognoza-ilosciowa,
  lex-pakiet), dane wejściowe/wyjściowe, bramkę 8 oraz eskalację rekomendacji do klienta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-delta-ugoda

> Powiązania: [`README.md`](README.md) · [`../zasada-delta.md`](../zasada-delta.md) · [`../SKILL.md`](../SKILL.md)

## Przynależność
Etap: danaco-delta (moduł warunkowy) | Kategoria: OSOBNA (nie część re-runu) | Sekwencja: korzysta z vault.strategia

## Cel
Analiza ugodowa — ocena oferty ugodowej, wyznaczenie widełek akceptowalnego rozstrzygnięcia i porównanie
z BATNA (najlepszą alternatywą wobec ugody), aby dostarczyć operatorowi/klientowi rekomendację.

## Warunek aktywacji
```
IF gotowosc_ugody.obu_stron = TRUE
   OR decyzja_operatora = "ugoda"
THEN run danaco-mod-delta-ugoda
```
WARUNKOWY — punktowy if/then; korzysta z wyników strategii (EV linii) bez pełnego re-runu.

## Skille (bieg bazowy)
— (moduł delta-only)

## Skille (delta) — czynności punktowe
```
1. Odczyt EV linii wiodącej i zapasowych z vault.strategia (model S = 0.4·min(ogniwa)+0.6·EV).
2. Wyznaczenie BATNA: oczekiwany wynik procesu (zasądzenie × prawdopodobieństwo − koszty − czas − ryzyko ogona R4).
3. Wyznaczenie WIDEŁEK ugody: dolna granica (= BATNA), górna (cel), punkt aspiracji.
4. Ocena KONKRETNEJ oferty wobec widełek: AKCEPTUJ / NEGOCJUJ / ODRZUĆ.
5. Analiza skutków: ugoda sądowa (art. 223 KPC) — tytuł egzekucyjny; res iudicata (art. 366 KPC).
6. Eskalacja rekomendacji do klienta (decyzja należy do mocodawcy) — danaco-tool-orchestrator-checkpoint.
```

## Narzędzia
| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| danaco-tool-ugoda-analiza | {oferta, batna, widelki} | ocena oferty wobec widełek |
| danaco-tool-ugoda-zbiorcza | {wątki} | analiza ugody obejmującej wiele wątków |
| danaco-tool-prognoza-ilosciowa | {linia} | EV procesu (do BATNA) |
| danaco-tool-lex-pakiet | {akt:"KPC", art:"223,203,366"} | brzmienie 1:1 (bramka 3) |

## Dane wejściowe modułu
```
vault.strategia (EV linii) · oferta_ugodowa (kwota/warunki) · koszty_procesu · profil_ryzyka (R4)
```

## Dane wyjściowe modułu
```
danaco-agent-vault-delta: sekcja delta-mod-ugoda
  { batna, widelki: {dol, cel, aspiracja}, ocena_oferty: "AKCEPTUJ|NEGOCJUJ|ODRZUĆ", skutki_res_iudicata }
ESKALACJA: rekomendacja → klient (checkpoint)
```

## Bramki per-modułowe
| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 8 kalibracja | EV/BATNA spójne z prognozą strategii | KRYTYCZNA (ocena ilościowa) |

## Uwagi implementacyjne
- Ugoda to decyzja KLIENTA — moduł dostarcza analizę, nie zawiera ugody. Eskalacja obligatoryjna.
- BATNA musi uwzględniać ryzyko ogona (R4) — pomijanie scenariuszy skrajnych zawyża wartość procesu.
- Relacja do WYCOFANIA: jeśli ugoda nieosiągalna, a EV<0 i linie upadły → rozważ tryb WYCOFANIE
  (zasada-delta.md §1, R5) — to inna ścieżka (cofnięcie, nie ugoda).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
