<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# DanacoBrief — wywiad o sprawie, ustalenie reżimu i trybu pracy

**Pierwszy moduł** każdej sesji. Bez Brief'a żaden inny moduł nie zadziała — to warunek wejścia. Wywoływany przez `workflow.py` jako pierwszy krok.

## Cel modułu

Przeprowadzić **operacyjny wywiad** który ustala 5 absolutnie krytycznych pól nagłówka sprawy:

| Pole | Opis | Przykład |
|---|---|---|
| `sygnatura` | Sygnatura akt sądowych | `II K 1329/24` |
| `rezim` | Reżim prawny | `karny` |
| `rola_strony` | Rola operatora w postępowaniu | `oskarzony` |
| `cel_procesowy` | Operacyjny, konkretny cel | `uchylenie wyroku skazującego z umorzeniem postępowania (ne bis in idem); ewentualnie uniewinnienie` |
| `tryb_pracy` | Co robimy w tej sesji | `BOOTSTRAP` |

Plus opcjonalnie:
- `sad_lub_organ` (np. „Sąd Okręgowy w Bielsku-Białej, VII Wydz. Karny Odwoławczy")
- `akt_lub_czyn` (np. „art. 300 §2 k.k. w zw. z art. 12 §1 k.k.")
- `daty_krytyczne` (data wyroku, termin apelacji, termin rozprawy)

## TWARDE wymuszenia — `--force` NIE pomaga

Skrypt `brief.py` zwraca `BriefError` gdy:

- ❌ Sygnatura pusta lub bez cyfr/ukośnika (musi być realna sygnatura sądowa)
- ❌ Reżim spoza listy `{cywilny, karny, administracyjny, podatkowy, pracowniczy, ubezpieczeniowy}`
- ❌ Tryb pracy spoza listy `{BOOTSTRAP, DELTA, ANALIZA, PISMO, INTAKE}`
- ❌ Rola strony spoza listy `{powod, pozwany, oskarzony, obronca, pelnomocnik, wnioskodawca, uczestnik, skarzacy, pokrzywdzony}`
- ❌ Cel procesowy krótszy niż 15 znaków (musi być **operacyjny**, nie „wygrana")

Jeśli operator nie podaje któregoś pola — **skrypt blokuje i pyta**. Nie zgadujemy.

## Pięć trybów pracy → routing do następnego modułu

| Tryb | Co robi | Następny moduł |
|---|---|---|
| **BOOTSTRAP** | Pierwsza analiza akt od zera — pełna mapa sprawy | DanacoCompas |
| **DELTA** | Aktualizacja istniejącej mapy o nowe dokumenty | DanacoCompas |
| **ANALIZA** | Subsumpcja, weryfikacja, PVP, macierz ryzyka | DanacoRatio |
| **PISMO** | Kompilacja pisma procesowego (zakłada gotową analizę) | DanacoDraft |
| **INTAKE** | Forensyczny wywiad pogłębiony (gdy operator nie wie wszystkiego) | DanacoBrief (rozszerzony) |

## Po Brief'ie zapisane w vault

```python
naglowek_sprawy:    { sygnatura, rezim, rola_strony, cel_procesowy, tryb_pracy, ... }
_meta_rezim:        { rezim }
_meta_etap:         { etap: "BRIEF_OK → BOOTSTRAP" }
_meta_znacznik_czasu, _meta_numer_punktu_kontrolnego: 1
sesja:              uruchomiona
checkpoint:         "po-brief"
```

## Łańcuch wywołań

```
workflow.py
  └─ wywołuje DanacoBrief
       └─ brief.py uruchamia uruchom_brief(root, naglowek)
            ├─ waliduj_naglowek(naglowek)         # twarde wymuszenia
            ├─ DanacoIndex.init()                 # zakładka katalogów
            ├─ DanacoIndex.save('naglowek_sprawy', ...)
            ├─ DanacoIndex.start_session()
            ├─ DanacoIndex.checkpoint('po-brief')
            └─ zwraca: nastepny_modul → DanacoCompas
```

## Uruchomienie z linii poleceń

```bash
python3 danaco_brief/brief.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24" \
  --rezim karny \
  --rola oskarzony \
  --cel "uchylenie wyroku z umorzeniem (ne bis in idem); ewentualnie uniewinnienie" \
  --tryb BOOTSTRAP \
  --sad "Sąd Okręgowy w Bielsku-Białej, VII Wydz. Karny Odwoławczy" \
  --akt-czyn "art. 300 §2 k.k. w zw. z art. 12 §1 k.k."
```

## Materiał historyczny

Implementacja korzysta ze skryptów `skrypty/router_sprawy.py` i `skrypty/kontroler.py` egzekwujących dyscyplinę przez kod (a nie przez sugestie tekstowe).

## Następny krok

Po pomyślnym wykonaniu Brief — **wracaj do `workflow.py`** lub bezpośrednio przeczytaj instrukcję wskazaną w polu `nastepny_modul.instrukcja` (zwykle `danaco_compas/instrukcja.md`).
