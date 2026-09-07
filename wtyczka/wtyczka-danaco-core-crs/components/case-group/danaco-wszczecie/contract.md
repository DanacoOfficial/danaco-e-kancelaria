---
name: danaco-wszczecie-contract
description: >-
  Kontrakt wywołania komponentu danaco-wszczecie — moduł M1 danaco-mod-inicjacja
  (pierwszy krok etapu danaco-case, przed forum/terminy/koszty/korelacje). Identyfikuje
  strony i ich zdolność sądową/procesową, przypisuje sygnaturę i sąd, inicjuje pliki
  prawdy (vault/index/log) i ewidencjonuje dokumenty wejściowe z sumami kontrolnymi.
  To kontrakt WYWOŁANIA komponentu (nie kontrakt agenta — ten żyje w
  contracts/danaco-contract-case.md). Agent wykonujący: danaco-agent-case.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-wszczecie

---

## 2. Warunek aktywacji — bieg bazowy / delta

### BIEG BAZOWY
```
WARUNEK: ZAWSZE (pierwszy akt każdej nowej sprawy)
AKCJA  : inicjacja plików prawdy + pełna ewidencja stron i dokumentów
EFEKT  : powstają vault.case.{strony,sygnatura,meta} + wpisy danaco-index
```

### DELTA (KROK 0)
```
WARUNEK: ZAWSZE — każdy zapalnik delty przechodzi przez weryfikację ewidencyjną
AKCJA  : READ poprzedniego wyniku → ocena, czy zapalnik zmienia ewidencję
ZAKAZ  : NIE wywoływać danaco-tool-sprawa-init (pliki prawdy istnieją)
WERDYKT: UTRZYMAJ | KORYGUJ | UZUPEŁNIJ | DODATKOWY | WYCOFANIE (R5)
```

Mapowanie werdyktu delty:
| Sytuacja zapalnika | Werdykt |
|---|---|
| Brak zmian w stronach/dokumentach | UTRZYMAJ |
| Zmiana danych strony / pełnomocnika / następstwo procesowe (art. 174 KPC) | KORYGUJ |
| Nowy dokument wejściowy | UZUPEŁNIJ (nowy wpis index z hashem) |
| Powstaje równoległy byt procesowy | DODATKOWY |
| Cofnięcie pisma / odpadnięcie strony | WYCOFANIE (R5) |

---

## 3. Kontrakt I/O

### Wejście
```
prompt.dane_stron        [{rola, identyfikacja}]            (obowiązkowe)
prompt.rodzaj_sprawy     cywilna|administracyjna|karna|...  (obowiązkowe)
prompt.cel_procesowy     string                             (obowiązkowe)
prompt.akta[]            ścieżki VPS                         (opcjonalne — mogą dojść w akta)
vault.case.*             (delta — READ poprzedniego wyniku)
```

### Wyjście
```
vault.case.strony        [{rola, nazwa, adres, nip|pesel, krs, pelnomocnik,
                          zdolnosc_sadowa:bool, zdolnosc_procesowa:bool,
                          przedstawiciel_ustawowy?}]
vault.case.sygnatura     {sad, sygnatura|null, instancja, data_wszczecia}
vault.case.meta          {timestamp, agent, wywolanie, hash}
danaco-index[]           {id_dokumentu, nazwa, data, typ, tresc_kluczowa, hash, status}
```

Właściciel zapisu: **orchestrator** (po przesianiu wyniku agenta). Agent pisze do
`danaco-agent-vault` (case); orchestrator promuje do `danaco-vault`.

---

## 4. Bramki per-modułowe

| Bramka | Dotyczy | Status |
|---|---|---|
| — | M1 nie ma własnej bramki | dane dopiero powstają — brak przedmiotu weryfikacji |

Walidacja danych M1 następuje pośrednio na **bramce 0** (forum/M2 — czy strony mają
zdolność i właściwy sąd) i **bramce 1** (terminy-koszty/M3). Komponent NIE symuluje PASS
ani nie deklaruje POMINIĘTA — po prostu nie ma bramki na tym kroku.

---

## 5. Zależności

```
NARZĘDZIA (tools/):
  danaco-tool-sprawa-init    WRITE  jednorazowo (bieg bazowy) — inicjacja vault/index/log
  danaco-tool-sprawa-zapisz  WRITE  vault.case.strony/.sygnatura/.meta
                             READ   (delta — poprzedni wynik)
  danaco-tool-hash           READ   SHA-256 per dokument → danaco-index

PRODUKUJE DLA:
  danaco-forum (M2)       ← strony (zdolność, właściwość)
  danaco-korelacje (M4)   ← strony (test res iudicata)
  etap akta               ← danaco-index (cytowanie z hashem, R3)

PLIKI PRAWDY:
  danaco-vault   (właściciel zapisu: orchestrator)
  danaco-index   (właściciel: danaco-rejestr; M1 dopisuje wpisy dokumentów)
  danaco-log     (NIEUSUWALNY — inicjowany raz w biegu bazowym)
```

---

## 6. Błędy i przypadki brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `E-WSZCZ-01` | Próba `sprawa-init` w delcie (pliki prawdy istnieją) | ODRZUĆ — zwróć błąd, NIE nadpisuj |
| `E-WSZCZ-02` | Strona bez zdolności sądowej/procesowej, brak przedstawiciela | FLAGA → przekaż do M2 (bramka 0); nie blokuj M1 |
| `E-WSZCZ-03` | Dokument bez możliwości policzenia hasha (uszkodzony/brak pliku) | Wpis index ze `status: blad_hash`; eskalacja do orchestratora |
| `E-WSZCZ-04` | Brak danych identyfikacyjnych osoby prawnej (KRS/NIP) | FLAGA braku → uzupełnienie wymagane przed doręczeniem |
| `E-WSZCZ-05` | Sprawa niezawisła — brak sygnatury | `sygnatura: null` (NIE błąd) — uzupełnienie w delcie klasy C |

3-strike: jeśli agent 3× nie domknie ewidencji wg kontraktu → takeover chirurgiczny
orchestratora (R2) → STAN 2 (orchestrator-za-agenta, flaga UX).

---

## 6a. Stany wyjścia (exit states)

| Stan | Kod | Opis |
|---|---|---|
| **STAN 0** | `SUCCESS_BAZOWY` | Bieg bazowy: pliki prawdy zainicjowane jednorazowo; wszystkie strony zewidencjonowane z oceną zdolności sądowej/procesowej (art. 64–65 KPC); każdy dokument opatrzony SHA-256 w `danaco-index`; vault.case.strony / .sygnatura / .meta zapisane. |
| **STAN 1** | `SUCCESS_DELTA_UTRZYMAJ` | Delta: zapalnik nie zmienia stron, sygnatury ani dokumentów; jawny wpis do log: „zweryfikowano wszczęcie — brak delty". |
| **STAN 2** | `TAKEOVER` | 3× FAIL domknięcia ewidencji — takeover chirurgiczny orchestratora (R2); flaga UX. |
| **STAN 3** | `SUCCESS_DELTA_ZMIANA` | Delta: orzeczono KORYGUJ / UZUPEŁNIJ / DODATKOWY — vault zaktualizowany zgodnie z trybem; poprzednia wersja zarchiwizowana (KORYGUJ) lub append (UZUPEŁNIJ) lub nowa sekcja (DODATKOWY). |
| **STAN 4** | `BLOCKED_REINIT` | Próba ponownej inicjacji w delta — zablokowane natychmiast; eskalacja do orchestratora. Kod: `E-WSZCZ-01`. |
| **STAN 5** | `PENDING_DANE` | Brak danych uniemożliwiających ocenę zdolności (brak KRS/NIP/adresu osoby prawnej) — flaga przekazana do M2 / eskalacja operatora; M1 finalnie wykonany z adnotacją o niekompletności. |

---

## Powiązania

- Skill komponentu: [`SKILL.md`](SKILL.md)
- Moduł: [`../../../stages/case/modules/danaco-mod-inicjacja.md`](../../../stages/case/modules/danaco-mod-inicjacja.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-case.md`](../../../contracts/danaco-contract-case.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
