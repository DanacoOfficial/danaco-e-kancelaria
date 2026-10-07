---
name: danaco-koszty-contract
description: >-
  Oblicza wartość przedmiotu sporu, opłatę sądową, wynagrodzenie pełnomocnika, ryzyko
  kosztowe (art. 98 KPC) i podstawy zwolnienia od kosztów. Warstwa ekonomiczna modułu M3
  (danaco-mod-terminy-koszty) w etapie danaco-case, wykonywana przez danaco-agent-case;
  współdzieli moduł z danaco-terminy (warstwa czasowa) i wspólną bramkę 1 (KRYTYCZNA).
  vault.case.koszty jest jedynym źródłem prawdy kosztowej dla EV strategii (P8).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-koszty

---

## 2. Warunek aktywacji — bieg bazowy / delta

### BIEG BAZOWY
```
WARUNEK: ZAWSZE
AKCJA  : oblicz WPS, opłatę, wynagrodzenie, ryzyko kosztowe, zwolnienie
EFEKT  : vault.case.koszty = jedyne źródło prawdy kosztowej (czytane przez strategię)
```

### DELTA
```
WARUNEK: ZAWSZE
AKCJA  : czy zapalnik generuje nowy koszt?
WERDYKT: UTRZYMAJ | UZUPEŁNIJ (opłata od zaskarżenia) | KORYGUJ (zmiana WPS)
```

Mapowanie:
| Sytuacja | Werdykt |
|---|---|
| Koszty bez zmian | UTRZYMAJ |
| Środek zaskarżenia → nowa opłata | UZUPEŁNIJ |
| Zmiana WPS (rozszerzenie/cofnięcie żądania) | KORYGUJ + sygnał do forum (próg art. 17) |

---

## 3. Kontrakt I/O

### Wejście
```
vault.case.rezim_procesowy   (z M2)                                 (obowiązkowe)
akta.przedmiot_sporu         kwota roszczenia → WPS                  (obowiązkowe)
akta.waluta                  waluta roszczenia (domyślnie: PLN)       (opcjonalne)
vault.case.koszty            (delta — READ)
```

### Wyjście
```
vault.case.koszty {
  wps{kwota: decimal≥0, waluta, kwota_pln: decimal≥0, podstawa, typ},
  oplata{kwota: decimal≥0, typ, podstawa},         ← 30 zł ≤ kwota ≤ 200 000 zł
  wynagrodzenie_peln{kwota: decimal≥0, podstawa},
  ryzyko_kosztowe{opis, podstawa, scenariusz_przegranej},
  zwolnienie{podstawa, dostepne: bool}
}
```

### Walidacja kwot (reguły inline)

| Reguła | Wyrażenie | Kod błędu |
|---|---|---|
| WPS nieujemne | `wps.kwota_pln ≥ 0` | E-KOSZT-01 |
| Opłata min. 30 zł | `oplata.kwota ≥ 30` | E-KOSZT-07 |
| Opłata max. 200 000 zł | `oplata.kwota ≤ 200_000` | E-KOSZT-07 |
| Waluta obca | `waluta ≠ PLN → kurs NBP tabela A` | E-KOSZT-06 |
| Próg SO | `wps.kwota_pln > 100_000 → sygnał forum` | E-KOSZT-02 |

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS (część kosztowa) | Zasada POMINIĘTA |
|---|---|---|
| **1** (KRYTYCZNA, wspólna z `danaco-terminy`) | WPS + opłata + wynagrodzenie + ryzyko kosztowe wyliczone z podstawą cytowaną | **NIE podlega pominięciu.** FAIL = STOP eksportu |

Pełny PASS bramki 1 wymaga też części czasowej (`danaco-terminy`): terminy z marżą.

---

## 5. Zależności

```
NARZĘDZIA:
  danaco-tool-lex-szukaj    READ   normy WPS/opłaty/wynagrodzenia
  danaco-tool-lex-pakiet    READ   pakiet kosztowy per reżim
  danaco-tool-lex-wiernosc  READ   cytat stawek 1:1 (prowenancja)
  danaco-tool-gate-audyt    GATE   bramka 1 (współudział)
  danaco-tool-sprawa-zapisz WRITE  zapis vault.case.koszty po kalkulacji

KONSUMUJE:    vault.case.rezim_procesowy (M2)
SPRZĘŻENIE:   danaco-forum (M2) — WPS > 100 000 zł → rewizja właściwości rzeczowej
WSPÓŁPRACUJE: danaco-terminy (wspólna bramka 1)
PRODUKUJE:    vault.case.koszty → strategia/danaco-prognoza (formuła S, P8)
```

---

## 6. Błędy i przypadki brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `E-KOSZT-01` | WPS niepoliczalna (brak kwoty roszczenia, świadczenie niepieniężne) | Zastosuj art. 22–24 KPC; jeśli niemożliwe — eskalacja |
| `E-KOSZT-02` | WPS przekracza 100 000 zł po ustaleniu SR | Sygnał do forum — rewizja na SO (art. 17 pkt 4) |
| `E-KOSZT-03` | Ryzyko kosztowe (art. 98) pominięte | FAIL — niepełne EV; uzupełnij scenariusz przegranej |
| `E-KOSZT-04` | Próba ponownej kalkulacji kosztów w strategii | ODRZUĆ — case jest jedynym źródłem |
| `E-KOSZT-05` | Stawka opłaty/wynagrodzenia z pamięci (bez `lex-wiernosc`) | FAIL prowenancji — ponów z bazy LEX |
| `E-KOSZT-06` | Waluta obca bez przeliczenia na PLN (brak kursu NBP tabela A) | Pobierz kurs NBP z ostatniego dnia roboczego przed pismem wszczynającym; jeśli brak — eskalacja |
| `E-KOSZT-07` | Opłata sądowa poza dozwolonym przedziałem (< 30 zł lub > 200 000 zł) | Zweryfikuj WPS i podstawę art. 13 UKSC; skoryguj kwotę do granicy ustawowej |

---

## Powiązania

- Skill komponentu: [`SKILL.md`](SKILL.md)
- Moduł: [`../../../stages/case/modules/danaco-mod-terminy-koszty.md`](../../../stages/case/modules/danaco-mod-terminy-koszty.md)
- Komponent siostrzany: [`../danaco-terminy/contract.md`](../danaco-terminy/contract.md)
- Konsument: `../../../stages/strategia/modules/danaco-mod-prognoza.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
