---
name: danaco-mod-zgodnosc
description: >-
  Moduł warunkowy M3 etapu ratio opisujący test zgodności podstawy
  normatywnej i praktyki jej stosowania z Konstytucją RP i EKPC,
  aktywowany przy kwestiach konstytucyjnych takich jak proporcjonalność,
  równość, prawo do sądu czy element prawa UE. Wyjaśnia trzyogniwowy test
  proporcjonalności, wzorce kontroli, ścieżkę proceduralną (sąd, TK,
  ETPC), zasadę jawnej adnotacji POMINIĘTA dla bramki 7 przy nieaktywnym
  module oraz skille bazowe i delta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Kontrola konstytucyjna i konwencyjna [WARUNKOWY]

## Przynależność

Etap: `danaco-ratio` | Sekwencja: **M3 z 6** | Aktywacja: **WARUNKOWY**

## Cel

Przeprowadzić test zgodności podstawy normatywnej / praktyki jej stosowania z
**Konstytucją RP** i **EKPC** — gdy reżim lub fakty wskazują kwestię konstytucyjną.
Wynik: `vault.ratio.zgodnosc_konst`.

## Warunek aktywacji

**WARUNKOWY.** Aktywny gdy w sprawie występuje kwestia konstytucyjna:
- ograniczenie praw lub wolności (test proporcjonalności),
- nierówność / dyskryminacja (art. 32 Konstytucji),
- naruszenie prawa do sądu / rzetelnego procesu (art. 45 Konstytucji; art. 6 EKPC),
- normę da się zaskarżyć do TK (pytanie prawne / skarga konstytucyjna),
- element prawa UE / EKPC.

> **Jeśli moduł NIEAKTYWNY → bramka 7 POMINIĘTA** z **jawną adnotacją** w vault
> (`status_bramki_7: POMINIĘTA`). POMINIĘTA ≠ PASS — system nie symuluje pozytywnego
> wyniku tam, gdzie kontroli nie wykonano.

## Metodyka prawnicza (learning)

**Wzorce kontroli (Konstytucja RP):** art. 32 (równość), art. 45 (prawo do sądu),
art. 64 (ochrona własności), art. 77 (prawo do wynagrodzenia szkody / droga sądowa),
art. 2 (zasada państwa prawa, ochrona zaufania, uzasadnione oczekiwania).

**Test proporcjonalności (art. 31 ust. 3 Konstytucji) — trzy ogniwa:**
```
1. CEL (przydatność):   czy ograniczenie służy realizacji uzasadnionego celu?
2. KONIECZNOŚĆ:         czy nie ma środka mniej dolegliwego osiągającego ten cel?
3. PROPORCJONALNOŚĆ      czy korzyść z ograniczenia przeważa nad ciężarem dla jednostki?
   SENSU STRICTO:
   Brak któregokolwiek ogniwa → norma/praktyka niezgodna z Konstytucją.
```

**Wymiar konwencyjny (EKPC):** art. 6 (rzetelny proces — orzecznictwo ETPC: równość
broni, rozsądny czas, jawność), art. 1 Protokołu nr 1 (ochrona własności). Wykładnia
prokonstytucyjna i proeuropejska — art. 91 Konstytucji (pierwszeństwo umowy
ratyfikowanej / prawa UE przed ustawą).

**Ścieżka proceduralna** (gdzie podnieść zarzut):
- sąd powszechny/administracyjny → bezpośrednie stosowanie Konstytucji (art. 8 ust. 2),
- TK → pytanie prawne (art. 193 Konstytucji) lub skarga konstytucyjna (art. 79),
- ETPC → po wyczerpaniu drogi krajowej; Komitet ONZ (np. MPPOiP) — gdy właściwe.

## Skille (bieg bazowy)

1. Ustal, czy warunek aktywacji spełniony. Jeśli NIE → adnotacja POMINIĘTA, koniec M3.
2. Dobierz wzorzec kontroli (art. 32/45/64/77/2 Konstytucji; art. 6 EKPC).
3. Przeprowadź test proporcjonalności (cel / konieczność / proporcjonalność sensu stricto).
4. Dobierz orzecznictwo TK/ETPC potwierdzające wzorzec (`danaco-tool-lex-szukaj`).
5. Wskaż ścieżkę proceduralną (sąd / TK / ETPC / Komitet ONZ).
6. Zapisz ocenę + ryzyko do `vault.ratio.zgodnosc_konst`.

## Skille (delta) — weryfikacja per moduł

- Czy nowe okoliczności otwierają kwestię konstytucyjną nieobecną w biegu bazowym (aktywacja M3)?
- Czy zmieniła się linia TK/ETPC (R9 aktualność)?
- Jeśli M3 był nieaktywny w biegu bazowym, a zapalnik go aktywuje → `DODATKOWY` (nowy byt zgodności).

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | TK/ETPC | orzecznictwo konstytucyjne/konwencyjne |
| `danaco-tool-lex-pakiet` | wzorce Konstytucji | komplet wzorców + komentarz |
| `danaco-tool-gate-audyt` | `ktore=[7]` | bramka 7 (POMINIĘTA jeśli nieaktywny) |

## Dane wejściowe modułu

`vault.case.rezim` + fakty (warunek aktywacji) · `vault.ratio.podstawy_prawne[]` (norma
testowana).

## Dane wyjściowe modułu

`vault.ratio.zgodnosc_konst`: `{aktywny, status_bramki_7, wzorce[], test_proporcjonalnosci{},
sciezka_proceduralna, ocena, ryzyko}`.

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 7 (spójność grafu) | spójność testu i wzorców | **POMINIĘTA** (jawna adnotacja) gdy moduł nieaktywny |

## Uwagi implementacyjne

- POMINIĘTA musi być *zapisana* (`status_bramki_7: POMINIĘTA`) — nie pozostawiana pustą.
- Test proporcjonalności jest koniunkcją trzech ogniw — brak jednego = niezgodność.
- M3 nie zastępuje subsumpcji (M4); dostarcza dodatkowy wzorzec/zarzut do kotwic i M5.

## Powiązania

- Poprzedni: [`danaco-mod-orzecznictwo-ratio.md`](danaco-mod-orzecznictwo-ratio.md) · Następny: [`danaco-mod-subsumpcja.md`](danaco-mod-subsumpcja.md)
- Learning: [`../learning/hierarchia-zrodel.md`](../learning/hierarchia-zrodel.md) · [`../learning/argumentacja-tworcza.md`](../learning/argumentacja-tworcza.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (M3)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
