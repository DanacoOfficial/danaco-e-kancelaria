---
name: danaco-terminy-contract
description: >-
  Kontrakt wywołania komponentu danaco-terminy — warstwa czasowa modułu M3
  danaco-mod-terminy-koszty w etapie danaco-case. Mapuje terminy materialne i procesowe
  z marżą bezpieczeństwa i alertem wyprzedzającym, uwzględniając zdarzenia
  przerywające/zawieszające bieg oraz przesunięcie na dni robocze. Współdzieli moduł
  z danaco-koszty (warstwa ekonomiczna) i wspólną bramkę 1 (KRYTYCZNA).
  Agent wykonujący: danaco-agent-case.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-terminy

---

## 2. Warunek aktywacji — bieg bazowy / delta

### BIEG BAZOWY
```
WARUNEK: ZAWSZE
AKCJA  : zmapuj terminy materialne (przedawnienie) + procesowe (prekluzja/zaskarżenie)
         z marżą bezpieczeństwa i alertem
WEJŚCIE KRYTYCZNE: zdarzenie.data (z M2) — bez niej brak punktu startu biegu
```

### DELTA
```
WARUNEK: ZAWSZE
AKCJA  : czy zapalnik generuje nowy termin?
WERDYKT: UTRZYMAJ | UZUPEŁNIJ (nowy termin na odpowiedź/zaskarżenie) | KORYGUJ
```

Mapowanie:
| Sytuacja | Werdykt |
|---|---|
| Brak nowych terminów | UTRZYMAJ |
| Nowe pismo → termin na odpowiedź/zaskarżenie | UZUPEŁNIJ |
| Środek zaskarżenia (klasa C) → nowy termin zaskarżeniowy | UZUPEŁNIJ/KORYGUJ |
| Skarga na przewlekłość (klasa E) → weryfikacja zachowania terminu | KORYGUJ |

---

## 3. Kontrakt I/O

### Wejście
```
vault.case.rezim_procesowy   (z M2)                           (obowiązkowe)
zdarzenie.data               (z M2 — start biegu)             (obowiązkowe)
akta.zdarzenia_procesowe     doręczenia/pisma                 (opcjonalne)
vault.case.terminy_wejsciowe (delta — READ)
```

### Wyjście
```
vault.case.terminy_wejsciowe {
  przedawnienie_typ, data_uplywu, zdarzenia_przerwane[],
  zdarzenia_zawieszajace[], prekluzja, harmonogram[]
}
```

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS (część terminowa) | Zasada POMINIĘTA |
|---|---|---|
| **1** (KRYTYCZNA, wspólna z `danaco-koszty`) | Terminy materialne i procesowe zmapowane · marża bezpieczeństwa obecna (NIE „na styk") · zdarzenia przerywające/zawieszające uwzględnione | **NIE podlega pominięciu.** FAIL = STOP eksportu |

Pełny PASS bramki 1 wymaga też części kosztowej (`danaco-koszty`): WPS+opłata+ryzyko.

---

## 5. Zależności

```
NARZĘDZIA:
  danaco-tool-lex-szukaj    READ  normy o terminach/przedawnieniu
  danaco-tool-lex-pakiet    READ  pakiet terminowy per reżim
  danaco-tool-lex-wiernosc  READ  cytat 1:1 (prowenancja)
  danaco-tool-gate-audyt    GATE  bramka 1 (współudział)

KONSUMUJE:    vault.case.rezim_procesowy, zdarzenie.data (M2)
WSPÓŁPRACUJE: danaco-koszty (wspólna bramka 1)
PRODUKUJE:    vault.case.terminy_wejsciowe → strategia/danaco-prognoza (ryzyko czasowe)
```

---

## 6. Błędy i przypadki brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `E-TERM-01` | Brak `zdarzenie.data` | Blokada — nie da się policzyć biegu przedawnienia |
| `E-TERM-02` | Termin „na styk" bez marży | FAIL bramki 1 — wymagany bufor + alert |
| `E-TERM-03` | Zdarzenie przerywające pominięte (uznanie roszczenia) | KORYGUJ datę upływu — bieg od nowa (art. 123 KC) |
| `E-TERM-04` | Mechaniczne zastosowanie „ostatni dzień roku" do terminu < 2 lata | Korekta — reguła art. 118 zd. 2 KC dotyczy wyłącznie terminów ≥ 2 lata |
| `E-TERM-05` | Koniec terminu w dzień wolny bez przesunięcia | KORYGUJ na następny dzień roboczy (art. 115 KC, 165 §1 KPC) |

---

## 6a. Stany wyjścia (exit states)

| Stan | Kod | Opis |
|---|---|---|
| **STAN 0** | `SUCCESS` | Terminy materialne i procesowe zmapowane z marżą bezpieczeństwa; zdarzenia przerywające/zawieszające uwzględnione; przesunięcia na dni robocze zastosowane; bramka 1 (część terminowa) PASS; `vault.case.terminy_wejsciowe` zapisane. |
| **STAN 1** | `BLOCKED_NO_DATE` | Brak `zdarzenie.data` z M2 — nie można uruchomić kalkulacji biegu przedawnienia; blokada do czasu dostarczenia daty zdarzenia. Kod: `E-TERM-01`. |
| **STAN 2** | `FAIL_GATE_1` | Bramka 1 FAIL (termin „na styk", brak marży, brak alertu) — STOP eksportu; wymagana korekta i ponowna walidacja. |
| **STAN 3** | `KORYGUJ` | Wykryto zdarzenie przerywające/zawieszające pominięte w poprzednim biegu (delta) lub błąd obliczeniowy — data upływu nadpisana w vault; poprzednia wersja zarchiwizowana. |
| **STAN 4** | `UTRZYMAJ` | Delta: zapalnik nie generuje nowego terminu; jawny wpis do log: „zweryfikowano terminy — brak delty". |

---

## Powiązania

- Skill komponentu: [`SKILL.md`](SKILL.md)
- Moduł: [`../../../stages/case/modules/danaco-mod-terminy-koszty.md`](../../../stages/case/modules/danaco-mod-terminy-koszty.md)
- Komponent siostrzany: [`../danaco-koszty/contract.md`](../danaco-koszty/contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
