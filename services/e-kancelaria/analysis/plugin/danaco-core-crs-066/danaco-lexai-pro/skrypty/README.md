<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# danaco-lexai-pro/skrypty

## Cel
Moduły silnika Danaco LexAI Pro wołane przez `workflow.py` na kolejnych etapach sprawy: kontrola przejść etapów, rejestry dokumentów i argumentów, walidatory pisma i orzecznictwa, generatory artefaktów (DOCX, HTML), stan i persystencja sprawy.

## Kto korzysta
`../workflow.py` (dodaje ten katalog do ścieżki importu: `sys.path.insert(0, ENGINE_ROOT / 'skrypty')`) i testy `../testy/` (np. `test_are.py`, `test_orzecznictwo.py`, `test_e2e.py`). Katalog zostaje płaski: moduły importuje się po samej nazwie (`import kontroler`), więc podział na podkatalogi wymagałby zmiany importów silnika.

## Wywołanie
Przez silnik: `python3 workflow.py …` z katalogu `danaco-lexai-pro`. Kontrola przejścia etapu: `python3 skrypty/kontroler.py` (model uruchamia go przy każdym przejściu i musi dostać PASS). Testy: `python3 -m pytest testy` z katalogu `danaco-lexai-pro`.

## Moduły według funkcji
| Funkcja | Moduły |
|---|---|
| sterowanie etapami i stan sprawy | `kontroler.py`, `router_sprawy.py`, `stan_sprawy.py`, `persystencja.py`, `relock_sesji.py`, `scalanie_delta.py` |
| rejestry i inwentarz | `inwentaryzacja.py`, `rejestr_dokumentow.py`, `rejestr_argumentow.py`, `macierz_argumentow.py`, `macierz_ryzyka.py` |
| walidatory i kontrole | `kontrola_jakosci.py`, `walidator_are.py`, `walidator_blokad.py`, `walidator_orzecznictwa.py`, `walidator_pisma.py`, `dopasowanie_twierdzen.py`, `kontrola_pisma.py`, `audytor_pisma.py` |
| pismo i rekonstrukcja | `wzmacnianie.py`, `kompilator_pisma.py` |
| artefakty i widoki | `generowanie_artefaktow.py`, `generowanie_docx.py`, `generator_dashboard.py`, `generator_historia.py` |

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | programista | tak |
| `__init__.py` | znacznik pakietu Pythona | programista | tak |
| `audytor_pisma.py` | audytor paczki sprawy: ślad audytu, rejestr sprzeczności, łańcuch powiązań | programista | tak |
| `kontrola_jakosci.py` | kontrole jakości inwentarza, analizy i pisma procesowego (wynikowość, nie tylko poprawność formalna) | programista | tak |
| `dopasowanie_twierdzen.py` | dopasowanie roszczenia do sprawy i wykrywanie przesady w twierdzeniach | programista | tak |
| `generator_dashboard.py` | generuje `dashboard.html` — wizualną mapę sprawy | programista | tak |
| `generator_historia.py` | generuje `historia.html` — historię sesji pracy nad sprawą | programista | tak |
| `generowanie_artefaktow.py` | artefakty konsolidacyjne `MAPA_SPRAWY` i `KARTA_KONTROLNA` | programista | tak |
| `generowanie_docx.py` | dokumenty DOCX (mapa sprawy, karta kontrolna); pismo procesowe powstaje wyłącznie w PDF | programista | tak |
| `inwentaryzacja.py` | normalizacja i walidacja inwentarza akt przygotowanego przez model językowy | programista | tak |
| `kompilator_pisma.py` | końcowy przekład tekstu pisma z języka roboczego na język perswazji procesowej | programista | tak |
| `kontrola_pisma.py` | walidator struktury paczki przed spakowaniem do archiwum | programista | tak |
| `kontroler.py` | twarde wymuszenie jakości: uruchamiany przy każdym przejściu etapu, wymaga PASS | programista | tak |
| `macierz_argumentow.py` | normalizacja i walidacja macierzy argumentacyjnej (PVP 2.0) | programista | tak |
| `macierz_ryzyka.py` | formalny model ryzyka procesowego (`LITIGATION_RISK_MATRIX`) | programista | tak |
| `persystencja.py` | struktura katalogów sprawy na dysku operatora, zapis i odczyt stanu, dzienniki sesji, wywołanie generatorów HTML | programista | tak |
| `rejestr_argumentow.py` | centralny rejestr argumentów sesji (`MASTER_ARGUMENT_REGISTER`) | programista | tak |
| `rejestr_dokumentow.py` | centralny rejestr dokumentów i załączników sesji (`MASTER_DOCUMENT_LEDGER`) | programista | tak |
| `relock_sesji.py` | odświeżenie reżimu silnika w długiej sesji | programista | tak |
| `router_sprawy.py` | router stanu z hierarchią konfliktów, blokadami, trybem awaryjnym i wycofaniem | programista | tak |
| `scalanie_delta.py` | scalanie dokumentów delta z istniejącym inwentarzem akt | programista | tak |
| `stan_sprawy.py` | zapis i odczyt pełnego stanu sprawy w JSON (wznowienie po przerwie) | programista | tak |
| `walidator_are.py` | zgodność wyniku modelu z `AUTONOMOUS_RESOLUTION_ENGINE`: frazy zakazane, warunki zawieszające, brak rekomendacji | programista | tak |
| `walidator_blokad.py` | raport stanu aktywnych blokad systemu bezpieczeństwa | programista | tak |
| `walidator_orzecznictwa.py` | blokuje pismo z sygnaturą spoza bazy LEX SN/SA | programista | tak |
| `walidator_pisma.py` | pogłębiony linting pisma procesowego: zakazy stylistyczne, pełność mostu argumentacyjnego | programista | tak |
| `wzmacnianie.py` | silnik rekonstrukcji — obowiązkowa warstwa między analizą a pismem | programista | tak |

## Sprzątanie
Moduły nic nie zapisują w repozytorium; dane spraw trafiają do katalogów sprawy operatora (`persystencja.py`).
