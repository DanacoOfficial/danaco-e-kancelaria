<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Danaco LexAI Pro

**Silnik analizy prawnej i kompilacji pism procesowych — komponent ekosystemu Danaco Core CRS.**

Wersja **8.3.15** · komponent ekosystemu Danaco Core CRS v0.6.5

---

## Czym jest Danaco LexAI Pro

Silnik prowadzenia polskiej sprawy procesowej z architekturą **workflow-driven**. Czternaście modułów operacyjnych egzekwuje dyscyplinę pracy poprzez twarde wymuszenia w kodzie — nie sugestie tekstowe.

```
START → Brief → Proc → Compas → Ratio → Draft → Audit → GOTOWE
                                                      ↑
                         Strategia + Mowa + Egzekucja (warstwy uzupełniające)
                                                      ↑
                         Index + Styl + LexNavigator (infrastruktura)
                                                      ↑
                         Contra + Zarzuty + Render + Koszty + Intake (operacyjne)
```

## Czternaście modułów

| Moduł | Rola | Wprowadzony |
|---|---|---|
| **DanacoBrief** | Wywiad o sprawie — sygnatura, reżim, rola, cel procesowy, tryb pracy | v8.3.1 |
| **DanacoProc** | Walidator procedury — właściwość rzeczowa/miejscowa, dopuszczalność środka, mapa forum (11 SA + 46 SO + 16 WSA + NSA + SN) | v8.3.5 |
| **DanacoCompas** | Mapowanie akt — tabela COVERAGE, oś chronologiczna, korelacja krossdok (entity tracking, timeline, cross-statement), argumenty nieoczywiste N-1..N-7 | v8.3.6 |
| **DanacoRatio** | Analiza prawna — subsumpcja (5-elementowa kotwica), PVP A/B/C, macierz ryzyka, auto-wzmocnienia z LEX, 7-warstwowa diagnostyka | v8.3.3 |
| **DanacoDraft** | Kompilacja pisma (komparycja → petitum → uzasadnienie → DOCX) z walidatorem placeholderów i obowiązkową bibliografią | v8.3.3 |
| **DanacoAudit** | Kontrole Gate 0–4 + 15-pkt lista kontrolna + walidacja LEX_TRACE + automatyczna walidacja terminów | v8.3.4 |
| **DanacoStyl** | Linguistic linter — 39 zwrotów zakazanych, 5 wzorców narracyjnych SN, most argumentacyjny, skala siły zarzutu 1–5, lista kontrolna 8 pkt | v8.3.7 |
| **DanacoStrategia** | Plan długoterminowy sprawy — lista pism w cyklu, mapa decyzyjna, kosztorys (UKSC + taksy adwokackie + biegli), timeline klienta | v8.3.8 |
| **DanacoMowa** | Plan przesłuchań (własny ↔ obcy świadek), mowa końcowa (5 sekcji), anti-cross własnego świadka (briefing + przewidywane pytania) | v8.3.9 |
| **DanacoEgzekucja** | Wniosek o klauzulę wykonalności, wniosek egzekucyjny do komornika (6 sposobów), skarga 767 KPC, kalkulator opłaty komorniczej | v8.3.11 |
| **DanacoIndex** | Vault, checkpointy, wersjonowanie pism (`save_pismo_versioned` → v1, v2, ...) | v8.3.12 |
| **DanacoContra** | Czerwony zespół — argumenty drugiej strony, macierz kontrargumentów | v8.3.1 |
| **DanacoZarzuty** | Generator zarzutów apelacyjnych dla profili zaskarżeniowych | v8.3.1 |
| **DanacoRender** | Renderer pism do HTML/PDF — trzy tryby audience: pełny / klient / sąd | v8.3.1 |

Plus **LexNavigator** (`danaco_lex/navigator.py`) — nawigator po bazach LEX z **LEX_TRACE**: każde wywołanie metody (`pokaz_artykul`, `wzmocnij`, `znajdz_orzeczenia_dla_przepisu`, `pokaz_linie_orzecznicza`) jest logowane w `nav.trace[]`. DanacoAudit Gate 3 weryfikuje, że pismo cytuje tylko to, co rzeczywiście zostało pobrane z bazy — cytowanie sygnatury z pamięci modelu jest sygnalizowane jako prawdopodobna halucynacja.

## Pipeline operacyjny

```bash
python3 workflow.py status --sygnatura "<sygnatura>"
```

Workflow zwraca aktualny etap i nazwę następnego modułu. Stany pipeline:

| Stan | Następny moduł |
|---|---|
| START | DanacoBrief |
| BRIEF_OK | **DanacoProc** (NOWE) |
| PROC_OK | DanacoCompas |
| COMPAS_OK | DanacoRatio |
| RATIO_OK | DanacoDraft |
| DRAFT_OK | DanacoAudit |
| AUDIT_OK | GOTOWE |
| EMERGENCY | fast-path (skrócona ścieżka) |

## Tryby pracy (6)

| Tryb | Zastosowanie |
|---|---|
| **BOOTSTRAP** | Pierwsza analiza akt — pełny pipeline |
| **DELTA** | Aktualizacja po nowych dokumentach |
| **ANALIZA** | Mapa akt aktualna, subsumpcja PVP |
| **PISMO** | Strategia zamknięta, kompilacja pisma |
| **INTAKE** | Wczytanie i normalizacja dokumentów |
| **EMERGENCY** | Termin <48h — fast-path pomijający Strategia/Mowa, okrojony Compas/Audit |

Tryb wybiera operator w DanacoBrief. Dla EMERGENCY workflow.py automatycznie wyświetla baner ostrzegawczy 🚨.

## Dane prawa — Danaco LEX

Bazy poza silnikiem (`../danaco-tools/danaco-lex/`):

- **53 ustawy** (16 635 artykułów) — front-matter z `publikator`, `wersja_od`, `data_konwersji`, `status`. Stan na luty 2026.
- **34 komentarze doktrynalne**
- **34 wzory pism**
- **2163 tezy orzecznictwa SN/SA** (struktura: SA/karne/, SA/cywilne/, SN/)
- **21 linii orzeczniczych**

DanacoRatio wymusza użycie tych baz przy każdej analizie zarzutu. Wszystkie wywołania logowane w LEX_TRACE.

## Reżimy prawne

Cywilny (KPC, KC) · karny (KPK, KK, KW) · administracyjny (KPA, PPSA) · podatkowy (OP) · pracowniczy (KP) · ubezpieczeniowy.

Każdy reżim ma własne przepisy procesowe, terminy i środki zaskarżenia. Reżim ustala DanacoBrief, DanacoProc weryfikuje dopuszczalność profilu pisma w reżimie.

## Profile pism (11)

`pozew` · `apelacja` · `zazalenie` · `skarga_kasacyjna` · `skarga_wsa` · `odpowiedz_na_pozew` · `sprzeciw` · `wniosek` · `odwolanie` · `subsydiarny_akt_oskarzenia` · `oswiadczenie`

DanacoProc wstępnie waliduje dopuszczalność profilu w reżimie. DanacoAudit Gate 0 powtarza walidację.

## Twarde wymuszenia

- Sygnatura, reżim, rola strony, cel procesowy, tryb pracy — pole **musi** być sensownie wypełnione przed startem
- DanacoProc weryfikuje właściwość przed analizą merytoryczną — bezsensownie analizować zarzuty, gdy pismo idzie do złego sądu
- Każdy dokument w COVERAGE musi mieć `kluczowe_fakty` ≥ 20 znaków
- Każda sprawa musi mieć ≥ 1 dokument o roli `RDZEŃ`
- DanacoIndex.checkpoint() po każdym module — bez tego workflow nie pozwala dalej
- LEX_TRACE: każde cytowanie w piśmie musi być poprzedzone wywołaniem nawigatora — Audit Gate 3 to weryfikuje
- Bibliografia obowiązkowa w każdym piśmie — minimum 1 przepis + 1 orzeczenie z LEX_ORZ z tezą verbatim (zwolniony tylko profil `oswiadczenie`)

## Komendy CLI workflow.py

```bash
workflow.py status --sygnatura "..."      # status sprawy + następny moduł
workflow.py next --sygnatura "..."        # JSON dla automatyzacji
workflow.py dashboard                      # zbiorczy widok wszystkich spraw
workflow.py versions --sygnatura "..."     # historia wersji pism (v1, v2, ...)
workflow.py list-projects                  # lista spraw w vault
```

## Testy regresyjne

```bash
python3 -m pytest testy/ -q --tb=no
```

**894 testy PASS** (1 skipped). Run time: ~17 s.

## Dokumentacja

- `ENGINE.md` — entry-point silnika z pełnym opisem architektury
- `ZNANE_OGRANICZENIA.md` — świadome ograniczenia obecnej wersji
- `CHANGELOG.md` — historia 12 sesji wdrożeniowych v8.4.0-dev → v0.6.0
- `przyklady/README.md` — przykładowe JSON-y wejściowe dla wszystkich modułów
- `danaco_*/instrukcja.md` — instrukcja każdego modułu (wczytywana dopiero gdy moduł aktywny)

## Wymagania techniczne

```bash
pip install -r ../requirements.txt
```

Python 3.10+. Pakiety: `pyyaml`, `python-docx`, `pytest`. Brak innych obowiązkowych zależności — moduły mają graceful degradation.

## Operator

**Adw. Dariusz Naharnowicz**

---

© 2026 Danaco Holding Group sp. z o.o. — grupa kapitałowa Danaco Group. Wszelkie prawa zastrzeżone.
