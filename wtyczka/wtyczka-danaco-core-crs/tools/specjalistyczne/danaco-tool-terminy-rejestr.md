---
name: danaco-tool-terminy-rejestr
description: >-
  Specyfikacja narzędzia MCP danaco-tool-terminy-rejestr (alias terminy_zarejestruj,
  wariant terminy_manager_rejestruj_doreczenie), tryb RW. Rejestruje terminy i alerty
  sprawy: przyjmuje katalog sprawy, sygnaturę oraz dane terminu lub doręczenia, liczy
  realny upływ wg art. 165 §1 KPC z uwzględnieniem dni wolnych, poziom alertu
  (SPOKÓJ/ALERT/KRYTYCZNY/PO_TERMINIE) i proponuje kaskadę czynności następczych. Zapisuje
  wynik do sekcji terminy w .danaco-index oraz w danaco-log.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-terminy-rejestr — specyfikacja narzędzia

> Rejestracja **terminów i alertów** — magistrala czasu sprawy. Liczy realny upływ
> (art. 165 § 1 KPC + dni wolne), poziom alertu i kaskadę czynności następczych.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-terminy-rejestr` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `terminy_zarejestruj` (rdzeń) · `terminy_manager_rejestruj_doreczenie` (doręczenie→termin+kaskada) *(rodzina `terminy_`)* |
| **Rodzina** | SPECJALISTYCZNE (magistrala terminów; etap **case** M3 i **delta**) |
| **Tryb** | **RW** (dopis do `.danaco-index`, sekcja `terminy` + ślad w logu) |
| **Powiązany etap / komponent** | **case** (terminy materialne/procesowe) · **delta** (zarządzanie w czasie, stagnacja) · komponent `danaco-terminy` |
| **Bramki** | **1** (DEADLINE-GATE) · **7** |

---

## 2. Cel i rola (metodyka)

Termin to najczęstsza przyczyna przegranej z przyczyn formalnych. Magistrala
**autonomicznie pilnuje czasu**: rejestruje termin, liczy realną datę upływu i poziom
alertu. Skanowanie (`terminy-skanuj`) i agregacja portfela (`terminy-portfel`) to
funkcje odczytowe karmiące kokpit Hub — plugin dostarcza **dane, nie widok**.

### Podstawa prawna liczenia terminów

- **Art. 165 § 1 KPC** — terminy oblicza się wg KC; **art. 111–115 KC** — bieg, koniec,
  dni wolne (sobota / niedziela / święto przesuwa koniec na następny dzień roboczy).
- **Art. 112 KC** — termin oznaczony w tygodniach/miesiącach/latach kończy się z dniem
  odpowiadającym początkowemu.
- **Doręczenie jako zdarzenie startowe** — od doręczenia biegnie termin (apelacja 14 dni,
  zażalenie 7 dni itd.); manager proponuje kaskadę czynności następczych (alert
  NIEBLOKUJĄCY, C-2).

---

## 3. Parametry wejściowe

### Wariant A — `terminy_zarejestruj`

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `katalog_sprawy` | `string (path)` | **TAK** | Ścieżka repo sprawy. |
| `sygnatura` | `string` | **TAK** | Sygnatura sprawy. |
| `termin` | `object` | **TAK** | `{nazwa, profil, rezim, data_zdarzenia, termin_dni, podstawa}` **lub** `{..., data_uplywu}`. |
| `watek` | `string` | nie | Wątek (incydent / pismo) do segregacji. |

### Wariant B — `terminy_manager_rejestruj_doreczenie`

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `katalog_sprawy`, `sygnatura` | `string` | **TAK** | jw. |
| `doreczenie` | `object` | **TAK** | `{data_doreczenia, typ_dokumentu, rezim, kanal?, termin_dni_bieg?}`. `typ_dokumentu ∈ pozew\|nakaz_zaplaty\|wyrok_z_uzasadnieniem\|postanowienie\|decyzja\|decyzja_sko`. |
| `watek` | `string` | nie | jw. |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "zarejestrowano": true,
  "termin_id": "T-2024-031",
  "data_uplywu": "2024-07-15",
  "dni_pozostalo": 9,
  "poziom": "ALERT",
  "regula": "art. 165 §1 KPC + dni wolne (koniec sobota → poniedziałek)",
  "kaskada_zaproponowana": [
    {"czynnosc": "Apelacja", "termin_dni": 14, "data_uplywu": "2024-07-29"}
  ]
}}
```

`poziom ∈ SPOKÓJ | ALERT (≤30 dni) | KRYTYCZNY (≤7 dni) | PO_TERMINIE`.

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_TERMINY_001` | Termin bez `data_zdarzenia` ani `data_uplywu` | odmowa — brak punktu odniesienia. |
| `E_TERMINY_002` | Nieznany `typ_dokumentu` (kaskada) | rejestracja terminu bez kaskady (pusta lista) + ostrzeżenie. |
| `E_TERMINY_003` | `termin_dni` ujemny / niespójny z reżimem | walidacja reżimowa FAIL. |
| `BRAK_UPRAWNIEN_ZAPISU` | Token RO próbuje zapisu | odmowa (RW). |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | **CZĘŚCIOWA** (ten sam `termin_id` nie duplikuje; różne zdarzenia = nowe wpisy) |
| timeout | 10 000 ms |
| retry | NIE |
| efekty uboczne | dopis `.danaco-index` (sekcja `terminy`) + ślad w `danaco-log` |

---

## 7. Zależności

- **Repo:** zapis `.danaco-index` (sekcja `terminy`); odczyt przez `terminy-skanuj` /
  `terminy-portfel` (RO, feed Hub).
- **Hub:** kokpit portfela renderuje aplikacja-host z feedu (plugin dostarcza dane).
- **Delta:** `terminy_manager_stagnacja` — sprawy bez biegnącego terminu (kandydaci do
  czynności, NP-1).

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Dni wolne liczone realnie.** Koniec terminu w sobotę/niedzielę/święto → następny
  dzień roboczy (art. 115 KC). Nigdy nie licz „kalendarzowo na sztywno".
- **Kaskada jest NIEBLOKUJĄCA.** Propozycja czynności następczych to alert, nie bramka
  — operator decyduje (C-2).
- **Termin materialny ≠ procesowy.** Przedawnienie (materialny) liczy case M3 z innej
  podstawy niż termin na apelację (procesowy) — rozróżniaj w `profil`.

> **Jak myśleć jak prawnik:** zegar tyka od doręczenia. Najpierw policz, kiedy upływa
> termin — dopiero potem myśl, co napisać. Magistrala robi to za Ciebie, ale poziom
> alertu czytaj zawsze.

**Powiązania:** `../../stages/case/modules/danaco-mod-terminy-koszty.md` ·
`../../stages/case/learning/terminy-materialne.md` ·
`../../learning/semantyka-terminow.md` · `danaco-tool-doreczenia-rejestr.md` ·
`../../stages/delta/stagnacja-procesowa.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
