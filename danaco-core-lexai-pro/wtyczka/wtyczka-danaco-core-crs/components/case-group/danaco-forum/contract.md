---
name: danaco-forum-contract
description: >-
  Kontrakt wywołania komponentu danaco-forum — moduł M2 danaco-mod-wlasciwosc (drugi krok,
  po danaco-wszczecie) w etapie danaco-case. Ustala drogę sądową, reżim procesowy,
  właściwość rzeczową i miejscową, tryb postępowania, klasyfikację pisma wszczynającego
  oraz zdarzenie.data (R1) — fundament proceduralny pipeline'u zabezpieczony bramką 0
  (KRYTYCZNA); brak zdarzenie.data skutkuje automatycznym FAIL tej bramki.
  Agent wykonujący: danaco-agent-case.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-forum

---

## 2. Warunek aktywacji — bieg bazowy / delta

### BIEG BAZOWY
```
WARUNEK: ZAWSZE
AKCJA  : ustal drogę sądową, reżim, właściwość rzeczową+miejscową, tryb, R1 zdarzenie.data
EFEKT  : vault.case.rezim_procesowy zapełnione; bramka 0 oceniona
```

### DELTA
```
WARUNEK: ZAWSZE
AKCJA  : READ vault.case.rezim_procesowy → ocena, czy zapalnik zmienia reżim/sąd/instancję
WERDYKT: UTRZYMAJ | KORYGUJ (zmiana instancji/sądu/trybu) | WYCOFANIE (R5)
```

Mapowanie werdyktu:
| Sytuacja | Werdykt |
|---|---|
| Reżim/właściwość bez zmian | UTRZYMAJ |
| Środek zaskarżenia → inna instancja → inny sąd (klasa C) | KORYGUJ |
| Nowe okoliczności uruchamiają właściwość szczególną / zmieniają tryb | KORYGUJ |
| Odpadnięcie podstawy drogi sądowej | WYCOFANIE (R5) |

---

## 3. Kontrakt I/O

### Wejście
```
vault.case.strony            (z M1 — adres pozwanego)         (obowiązkowe)
prompt.rodzaj_sprawy         reżim wstępny                    (obowiązkowe)
akta.przedmiot_sporu         charakter roszczenia             (obowiązkowe)
vault.case.koszty.wps        (sprzężenie z M3 — próg art. 17) (jeśli dostępne)
vault.case.rezim_procesowy   (delta — READ)
```

### Wyjście
```
vault.case.rezim_procesowy {
  droga_sadowa, wlasciwosc_rzeczowa{sad,podstawa},
  wlasciwosc_miejscowa{okreg,typ,podstawa}, tryb, klasyfikacja_pisma,
  instancja, zdarzenie_data, podstawa_dopuszczalnosci
}
```

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | Zasada POMINIĘTA |
|---|---|---|
| **0** (KRYTYCZNA) | Reżim ustalony · droga sądowa DOPUSZCZALNA · właściwość (rzecz.+miejsc.) z podstawą cytowaną 1:1 · `zdarzenie.data` zarejestrowana | **NIE podlega pominięciu.** FAIL = STOP etapu. Retry ×3 → 3-strike → takeover |

Walidator: `danaco-tool-gate-audyt`. Brak `zdarzenie.data` = automatyczny FAIL bramki 0.

---

## 5. Zależności

```
NARZĘDZIA:
  danaco-tool-lex-szukaj    READ   normy o właściwości/dopuszczalności
  danaco-tool-lex-pakiet    READ   pakiet norm procesowych per reżim
  danaco-tool-lex-wiernosc  READ   weryfikacja cytatu 1:1 (prowenancja)
  danaco-tool-gate-audyt    GATE   bramka 0

KONSUMUJE:  vault.case.strony (M1)
SPRZĘŻENIE: danaco-koszty (M3) — WPS ↔ właściwość rzeczowa
PRODUKUJE:  vault.case.rezim_procesowy → danaco-korelacje (M4), etap ratio (R1)
```

---

## 6. Błędy i przypadki brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `E-FORUM-01` | Brak `zdarzenie.data` | FAIL bramki 0 — blokada przekazania do ratio |
| `E-FORUM-02` | Droga sądowa NIEDOPUSZCZALNA | FLAGA → STOP konsultacyjny (ryzyko odrzucenia art. 199) |
| `E-FORUM-03` | Sprzeczność właściwości miejscowej (wyłączna vs. wybrana ogólna) | KORYGUJ na wyłączną — wyłączna jest bezwzględna |
| `E-FORUM-04` | WPS z M3 przekracza próg 100 000 zł po ustaleniu SR | Sprzężenie zwrotne — rewizja właściwości rzeczowej na SO |
| `E-FORUM-05` | Cytat podstawy nie przechodzi `lex-wiernosc` | FAIL prowenancji → ponów z bazy LEX, NIE akceptuj cytatu z pamięci |

---

## Powiązania

- Skill komponentu: [`SKILL.md`](SKILL.md)
- Moduł: [`../../../stages/case/modules/danaco-mod-wlasciwosc.md`](../../../stages/case/modules/danaco-mod-wlasciwosc.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-case.md`](../../../contracts/danaco-contract-case.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
