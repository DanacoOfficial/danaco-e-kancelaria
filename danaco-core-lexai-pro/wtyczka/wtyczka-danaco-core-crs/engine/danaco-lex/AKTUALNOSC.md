---
name: danaco-lex-aktualnosc
description: >-
  Dokumentacja modułu lex_aktualnosc.py — nadzór nad aktualnością bazy i
  prowenancją nowego materiału, działający tylko do odczytu. Opisuje deklarację
  stanu prawnego korpusu (2026-06-12, przegląd co 180 dni), raport aktualności
  wg aktu (progi AKTUALNY/DO_PRZEGLADU/PRZESTARZALY), deterministyczny odcisk
  bazy (manifest_bazy), różnicę między synchronizacjami (diff_manifestow) oraz
  bramkę ingestu wymagającą pięciu pól źródłowych — orzeczenie bez pełnej
  prowenancji nie wchodzi do bazy.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — aktualność i kontrakt ingestu

Dokumentacja modułu `lex_aktualnosc.py` — warstwy nadzoru nad **aktualnością** statycznej bazy prawnej i nad **prowenancją** każdego nowego materiału, który miałby do niej kiedykolwiek trafić. Baza `lex.db` jest mocna, lecz z natury statyczna: jej stan prawny jest taki, jak korpus, z którego ją zbudowano. Program prowadzący sprawy potrzebuje kontrolowanego sygnału, **kiedy źródło się starzeje**, oraz twardej **bramki, przez którą nic nie wchodzi do rozumowania bez śladu źródła**. Tym zajmuje się ten moduł.

Zasada konstrukcyjna: moduł **niczego nie zmienia w bazie**. Łączy się z `lex.db` w trybie tylko-do-odczytu (`mode=ro` — fizycznie nie zapisze) i wyłącznie **odczytuje oraz raportuje**. Faktyczne dociąganie nowych orzeczeń jest świadomie poza jego zakresem (offline, w granicach licencji); moduł dostarcza **kontrakt**, który każda przyszła ścieżka zasilania musiałaby przejść — nie samo zasilanie.

---

## 0. Stan prawny korpusu — deklaracja (jawna)

> **Stan prawny zadeklarowany na dzień: 2026-06-12** (montaż korpusu; odcisk `MANIFEST.json`).
> **Kadencja przeglądu świeżości: co 180 dni** (półrocznie). Najbliższy przegląd: **do 2026-12-09**.

Deklaracja jest **asercją prowadzącego**, że na dzień odniesienia brzmienia 56 aktów odpowiadają znanemu stanowi prawnemu — odrębną od mierzonego wieku snapshotów. Zmierzony rozkład świeżości (na 2026-06-15, `lex_aktualnosc.raport_aktualnosci`):

| Status (wiek snapshotu od `wersja_od`) | Liczba aktów |
|---|---|
| `AKTUALNY` (≤ 180 dni) | 24 |
| `DO_PRZEGLADU` (180–365 dni) | 10 |
| `PRZESTARZALY` (> 365 dni) | 21 |
| `NIEUSTALONY` (brak `wersja_od`) | 1 |
| **Razem** | **56** |

**Zastrzeżenie (istotne):** wiek snapshotu (`wersja_od`) **nie jest** miarą nieaktualności brzmienia. Akt nienowelizowany od 2001 r. (najstarszy snapshot: `URPP`, `2001-10-01`) jest w pełni aktualny mimo „starego" znacznika; `PRZESTARZALY` to **sygnał do weryfikacji**, czy nie było nowelizacji — nie orzeczenie o nieaktualności. Wiążąca weryfikacja stanu prawnego pozostaje po stronie prowadzącego; pomiar na żywo: `python3 lex_aktualnosc.py`. Pełna lista luk treściowych: `GAPY_LEX.md`.

---

## 1. Po co osobna warstwa aktualności

Antyhalucynacyjny rdzeń bazy gwarantuje, że nic nie wejdzie do pisma bez pokrycia w `lex.db`. Ale to przesuwa pytanie o krok dalej: **czy to, co jest w bazie, jest aktualne?** Statyczna baza nie wie o nowelizacji, dopóki nie odbuduje się jej z zaktualizowanego korpusu. Moduł aktualności daje na to odpowiedź **mierzalną i jawną** — zamiast cichego założenia, że „baza jest świeża", prowadzący dostaje znacznik wieku każdego aktu i listę tych, które wymagają przeglądu. To dopełnienie zasady jawności braku: tak jak baza ujawnia brak komentarza, tak ta warstwa ujawnia **wiek źródła**.

---

## 2. Raport aktualności — `raport_aktualnosci`

Znacznik aktualności per akt: liczy wiek snapshotu aktu (`wersja_od`) względem daty bieżącej i klasyfikuje status. Progi (w dniach od `wersja_od`):

| Status | Warunek | Znaczenie |
|---|---|---|
| `AKTUALNY` | wiek ≤ 180 dni | snapshot świeży |
| `DO_PRZEGLADU` | 180–365 dni | czas zweryfikować, czy akt nie był nowelizowany |
| `PRZESTARZALY` | > 365 dni | wysokie ryzyko nieaktualnego brzmienia |
| `NIEUSTALONY` | brak `wersja_od` | wieku nie da się policzyć |

Progi (`prog_przeglad_dni = 180`, `prog_przestarzaly_dni = 365`) są parametrami — można je zaostrzyć dla spraw szczególnej wagi. Raport zwraca datę odniesienia, rozkład `wg_statusu`, listę `wymagaja_uwagi` (statusy inne niż `AKTUALNY`) oraz pełną listę aktów posortowaną **od najstarszych**. Każdy raport niesie zastrzeżenie: znacznik liczony z `wersja_od` **nie zastępuje** weryfikacji stanu prawnego przez prowadzącego — wskazuje, gdzie patrzeć, nie orzeka o nieaktualności.

```python
from lex_aktualnosc import raport_aktualnosci
r = raport_aktualnosci("lex.db", dzis="2026-06-05")
print(r["wg_statusu"])            # {'AKTUALNY': …, 'DO_PRZEGLADU': …, …}
for a in r["wymagaja_uwagi"]:
    print(a["skrot"], a["wiek_dni"], a["status_aktualnosci"])
```

---

## 3. Odcisk stanu bazy — `manifest_bazy`

Deterministyczny **odcisk** (sha256) stanu bazy: per akt `wersja_od` + liczba jednostek, plus zbiorcze liczby (akty, artykuły, orzeczenia, komentarze, linie). Służy jako **znacznik synchronizacji** zapisywany przez hosta (np. danacoHUB) — moduł sam nie stempluje czasu, etykietę `znacznik` (ISO) nadaje wywołujący. Dwa odciski o tej samej wartości oznaczają identyczny stan treściowy bazy; różnica sygnalizuje, że coś się zmieniło — a co dokładnie, mówi `diff_manifestow`.

Odcisk jest deterministyczny (sha256 z posortowanych krotek `(skrot, wersja_od, n_jednostek)` i liczb zbiorczych), więc ta sama baza zawsze daje ten sam odcisk — niezależnie od czasu i hosta. To czyni go wiarygodnym punktem odniesienia synchronizacji.

---

## 4. Różnica między synchronizacjami — `diff_manifestow`

Odpowiada na pytanie **„co się zmieniło od ostatniej synchronizacji"**: akty dodane, usunięte i te o zmienionym `wersja_od` (z deltą liczby jednostek), oraz delty liczb zbiorczych. Gdy odciski równe — zwraca `bez_zmian: True`. Gdy brak poprzedniego manifestu — sygnalizuje pierwszą synchronizację. To narzędzie nadzoru nad rozwojem bazy w czasie: pozwala hostowi wykryć i opisać każdą zmianę korpusu między wydaniami, zamiast przyjmować ją na wiarę.

---

## 5. Bramka ingestu — `waliduj_prowenancje_orzeczenia`

Najważniejsza część modułu w sensie zasady. To **kontrakt ingestu**: orzeczenie nie wchodzi do bazy bez kompletnego śladu prowenancji. Wymaga pięciu pól — **sygnatura, sąd, data wyroku, źródło** (nr LEX / ścieżka / URL) i **teza**; brak któregokolwiek oznacza odrzucenie (`przyjete: False`, lista `braki`). Moduł **nie dociąga ani nie zapisuje** orzeczeń — sprawdza wyłącznie, czy zgłoszony materiał spełnia warunek wejścia.

Sens jest ustrojowy: zasada antyhalucynacyjna nie może mieć tylnych drzwi. Gdyby kiedykolwiek powstała ścieżka zasilania bazy nowymi orzeczeniami, **musiałaby przejść przez tę bramkę** — inaczej do rozumowania trafiłby materiał bez sprawdzalnego źródła, co bramka 3 i tak by później zablokowała. Lepiej odrzucić materiał na wejściu niż wykryć jego bezźródłowość w piśmie.

```python
from lex_aktualnosc import waliduj_prowenancje_orzeczenia
w = waliduj_prowenancje_orzeczenia({"sygnatura": "II CSK 1/20", "sad": "SN",
                                    "data_wyroku": "2020-01-01", "teza": "…"})
print(w["przyjete"], w["braki"])     # False ['zrodlo'] — brak źródła = odrzucenie
```

---

## 6. Miejsce w systemie

Moduł działa **poza zwykłą ścieżką zapytań per sprawa** — to warstwa nadzorcza, odczytująca bazę niezależnie, koncepcyjnie odrębna od `lex_szukaj`/`lex_pakiet`/`lex_wiernosc_cytatu` używanych w codziennej pracy prawnej. **Aktualizacja (stan na 01.07.2026):** te cztery funkcje SĄ dziś dodatkowo owinięte jako realne narzędzia MCP `lex_*` (`lex_aktualnosc`, `lex_manifest`, `lex_synchronizacja_diff`, `lex_prowenancja_orzeczenia` — zob. `danaco_server/tools/lex.py`), więc zdanie „nie jest jednym z narzędzi `lex_*`" jest częściowo nieaktualne technicznie, choć poprawne co do ISTOTY: to narzędzia poziomu CAŁEGO KORPUSU (wiek aktu, odcisk bazy, ingest), NIE poziomu pojedynczej normy/sprawy — nie wywołuje się ich w toku analizy konkretnej sprawy.

Jego trzy raporty (aktualność, odcisk, różnica) zasilają nadzór hosta nad świeżością i rozwojem bazy; jego bramka ingestu chroni zasadę antyhalucynacyjną u źródła, spójnie z bramką 3 (prowenancja) po stronie audytu pisma. Razem domykają obraz: bramka 3 pilnuje, by **z bazy** nie wyszło nic bez śladu; bramka ingestu pilnowałaby, by **do bazy** nie weszło nic bez śladu; raport aktualności pilnuje, by to, co w bazie, nie zestarzało się niezauważenie — **na poziomie całego aktu, nie pojedynczego artykułu** (`raport_aktualnosci` nie przyjmuje parametru normy). Kontrola „per norma na dzień zdarzenia" (R1 sentinel-temporalny), opisywana w niektórych plikach `components/ratio-group/`, nie ma dziś odpowiednika w żadnym narzędziu tego modułu — zob. ostrzeżenie w `README.md`.

Uruchomienie diagnostyczne: `python3 lex_aktualnosc.py` (raport aktualności na dzień bieżący, odcisk bazy i przykład bramki prowenancji).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
