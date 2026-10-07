---
name: danaco-terminy-instrukcja
description: >-
  Instrukcja modułu DanacoTerminy — dwie warstwy czasu sprawy. `magistrala.py`
  (F3) zamienia termin w węzeł z datą bezwzględną i dniami pozostałymi, skanuje
  sprawę lub portfel i podnosi alerty progowe 30/14/7/3/1 dzień, licząc dni
  realnie przez `danaco_audit.terminy`. `manager.py` (N2) nadbudowuje kaskadę
  czynności następczych po doręczeniu pisma (np. wyrok → apelacja), alert
  kaskady jest nieblokujący. Osadzone jako narzędzia
  terminy_zarejestruj/terminy_skanuj/terminy_portfel/terminy_manager_*.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# DanacoTerminy — instrukcja modułu

**Rola:** autonomiczne pilnowanie czasu sprawy — magistrala terminów (F3) + manager doręczeń i kaskad (N2).

## Przeznaczenie

Program nie czeka, aż ktoś zapyta o termin — pilnuje go sam. Każdy obliczony termin (procesowy, materialny, przedawnienie) zamienia w **węzeł czasu** z datą bezwzględną i liczbą dni pozostałych względem daty bieżącej, a następnie skanuje sprawę lub cały portfel spraw i podnosi alerty progowe. Dni liczone są realnie (`danaco_audit.terminy`, z przesunięciem na najbliższy dzień roboczy wg art. 115 KC / art. 165 § 1 KPC), nigdy deklaratywnie — wynik to konkretna data i liczba dni, nigdy „należy zweryfikować termin".

## Moduł `magistrala.py` (F3)

```python
from danaco_terminy import magistrala as M

M.zarejestruj_termin(katalog, sygnatura, termin)   # wpis terminu do .danaco-index
M.skanuj_sprawe(katalog, sygnatura[, dzis])         # węzły czasu + alerty jednej sprawy
M.skanuj_portfel(katalog_portfela[, dzis])          # agregacja alertów całego portfela
```

Progi alertu: `(1, 3, 7, 14, 30)` dni — pierwszy spełniony wyznacza poziom (`KRYTYCZNY` … `ODLEGŁY`, `PO_TERMINIE`, `DZIŚ`, `NIEUSTALONY` przy braku dat). Gdy wpis terminu nie niesie własnej długości, `zarejestruj_termin` dociąga specyfikację ustawową po parze (profil, reżim) z tabeli `danaco_audit.terminy.termin_dla_profilu`.

## Moduł `manager.py` (N2)

Nadbudowa nad magistralą: po doręczeniu pisma jednym wywołaniem rejestruje termin biegnący **oraz** proponuje czynności następcze wg reguły kaskady (np. doręczenie wyroku z uzasadnieniem → apelacja 14 dni). Alert kaskady jest **nieblokujący** (kontrakt C-2) — doręczenie nie wprowadza sprawy w stan CZEKA_NA_DANE.

```python
from danaco_terminy import manager as N2

N2.rejestruj_doreczenie(katalog, sygnatura, doreczenie)   # -> {termin_id, data_uplywu, kaskada}
N2.kaskada(typ_dokumentu, rezim[, data_doreczenia])       # -> [{czynnosc, termin_dni, data_uplywu}]
N2.stagnacja(katalog_portfela[, prog_dni])                # -> sprawy bez biegnącego terminu
```

Tabela `KASKADY` pokrywa reżimy cywilny, karny, administracyjny i sądowoadministracyjny (pozew→odpowiedź, nakaz zapłaty→sprzeciw, wyrok→apelacja, postanowienie→zażalenie, decyzja→odwołanie, decyzja SKO→skarga do WSA).

## Osadzenie w serwerze

Oba moduły są wywoływane przez `danaco_server/tools/hub.py` jako narzędzia `terminy_zarejestruj`, `terminy_skanuj`, `terminy_portfel`, `terminy_manager_rejestruj_doreczenie`, `terminy_manager_kaskada`, `terminy_manager_stagnacja` — bezpośrednio dostępne z poziomu MCP, bez pośredniego wywołania CLI.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
