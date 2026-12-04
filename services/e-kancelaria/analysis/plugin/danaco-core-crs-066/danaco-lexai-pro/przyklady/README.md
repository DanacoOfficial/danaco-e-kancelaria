<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Przykładowe JSON-y wejściowe — Danaco LexAI Pro

Realistyczne przykłady danych wejściowych dla każdego modułu silnika. Bazują na fikcyjnej sprawie karnej **II K 1329/24** (oszustwo z art. 286 § 1 k.k.).

## Pliki

| Plik | Moduł | Schemat |
|---|---|---|
| `brief_naglowek.json` | DanacoBrief | nagłówek sprawy (sygnatura, reżim, rola, cel, tryb) |
| `compas_dokumenty.json` | DanacoCompas | lista 5 dokumentów (RDZEŃ + TŁO + POMOCNICZE) |
| `ratio_analiza.json` | DanacoRatio | subsumpcje, argumenty, ryzyko, PVP A/B/C, rekomendacja |
| `draft_pismo.json` | DanacoDraft | apelacja karna z 5 sekcjami uzasadnienia |
| `contra_kontrargumenty.json` | DanacoContra | macierz argumentów drugiej strony |
| `zarzuty_apelacji.json` | DanacoZarzuty | zarzuty apelacyjne (obraza prawa materialnego, procesowego, błąd w ustaleniach faktycznych) |

DanacoProc (walidator procedury) działa wprost na nagłówku sprawy z `brief_naglowek.json` — nie potrzebuje osobnego pliku wejściowego. DanacoStrategia, DanacoMowa i DanacoEgzekucja przyjmują dane bezpośrednio przez API Pythona (nie CLI).

## Użycie

### Smoke test (cały pipeline)

```bash
make smoke
```

Wykonuje sekwencję: Brief → Proc → Compas → Ratio → Draft → Audit z tymi przykładami.

### Pojedynczy moduł

```bash
# Brief — używa argumentów CLI (zob. brief_naglowek.json sekcja _uzycie_cli)
python3 danaco_brief/brief.py --root /vault \
    --sygnatura "II K 1329/24" \
    --rezim karny --rola oskarzony \
    --cel "uchylenie wyroku z umorzeniem postępowania karnego" \
    --tryb BOOTSTRAP

# Proc — walidator procedury (NOWE w v0.6.0)
python3 -c "
from danaco_proc.proc import waliduj_proc_wstepny
from skrypty.persystencja import wczytaj_naglowek
naglowek = wczytaj_naglowek('/vault/II_K_1329_24/stan_sprawy.json')
problemy = waliduj_proc_wstepny(naglowek)
for p in problemy: print(p)
"

# Compas — przyjmuje JSON
python3 danaco_compas/compas.py --root /vault \
    --sygnatura "II K 1329/24" \
    --dokumenty-json przyklady/compas_dokumenty.json

# Ratio
python3 danaco_ratio/ratio.py --root /vault \
    --sygnatura "II K 1329/24" \
    --analiza-json przyklady/ratio_analiza.json \
    --auto-wzmocnij-z-lex

# Draft (struktura pisma w vault; plik PDF tworzy generator PDF e-kancelaria.app)
python3 danaco_draft/draft.py --root /vault \
    --sygnatura "II K 1329/24" \
    --draft-json przyklady/draft_pismo.json

# Audit (czyta vault, nie potrzebuje JSON)
python3 danaco_audit/audit.py --root /vault \
    --sygnatura "II K 1329/24"

# Zarzuty (apelacja)
python3 danaco_zarzuty/zarzuty.py --root /vault \
    --sygnatura "II K 1329/24" \
    --zarzuty-json przyklady/zarzuty_apelacji.json

# Contra (czerwony zespół)
python3 danaco_contra/contra.py --root /vault \
    --sygnatura "II K 1329/24" \
    --kontrargumenty-json przyklady/contra_kontrargumenty.json
```

### W kodzie Pythona

```python
import json
from pathlib import Path

# Przykład: wczytaj dokumenty Compas i przekaż do uruchom_compas
from danaco_compas.compas import uruchom_compas

with open('przyklady/compas_dokumenty.json') as f:
    dokumenty = json.load(f)

wynik = uruchom_compas(
    root='/vault',
    sygnatura='II K 1329/24',
    dokumenty=dokumenty,
)
```

### Strategia, Mowa, Egzekucja (API Pythona)

```python
# Plan długoterminowy sprawy + kosztorys
from danaco_strategia.strategia import zbuduj_plan_dlugoterminowy
plan = zbuduj_plan_dlugoterminowy(
    root='/vault',
    sygnatura='II K 1329/24',
)

# Plan przesłuchań własnego świadka
from danaco_mowa.mowa import zbuduj_plan_przesluchania
plan = zbuduj_plan_przesluchania(
    swiadek_imie='Jan Kowalski',
    rola_swiadka='własny',
    teza_dowodowa='okoliczności zawarcia umowy z 12.06.2023 r.',
)

# Wniosek egzekucyjny
from danaco_egzekucja.egzekucja import zbuduj_wniosek_egzekucyjny
wniosek = zbuduj_wniosek_egzekucyjny(
    tytul_wykonawczy='wyrok SR w Cieszynie z 15.03.2025 r., I C 100/24',
    wierzyciel={'imie_nazwisko': 'Anna Nowak', ...},
    dluznik={'imie_nazwisko': 'Jan Kowalski', ...},
    sposoby=['z rachunku bankowego', 'z wynagrodzenia za pracę'],
)
```

## Modyfikacja

Te przykłady są **immutable** — nie należy ich edytować dla własnych spraw. Skopiuj plik, zmień wartości, zachowaj strukturę:

```bash
cp przyklady/compas_dokumenty.json /tmp/moja_sprawa_dokumenty.json
# edytuj /tmp/moja_sprawa_dokumenty.json
python3 danaco_compas/compas.py --root /moj_vault \
    --sygnatura "I C 100/25" \
    --dokumenty-json /tmp/moja_sprawa_dokumenty.json
```
