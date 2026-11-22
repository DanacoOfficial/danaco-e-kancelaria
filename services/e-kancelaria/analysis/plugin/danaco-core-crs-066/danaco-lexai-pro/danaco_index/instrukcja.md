<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# DanacoIndex — moduł persystencji stanu sprawy

Moduł odpowiedzialny za **zapamiętanie wszystkiego** co dzieje się w pracy nad sprawą. Każdy etap (Brief, Compas, Ratio, Draft, Audit) **kończy zapisem do vault** — bez tego workflow zablokuje przejście do kolejnego modułu.

## Kiedy używać

DanacoIndex **nie jest etapem pracy** — to **infrastruktura** używana przez wszystkie inne moduły. Nie wywołujesz go bezpośrednio jako "tryb" — używasz jego API z poziomu pozostałych modułów.

## API

```python
from danaco_index.index import DanacoIndex

idx = DanacoIndex(root='/mnt/user-data/dane', sygnatura='II K 1329/24')
idx.init()                                 # zakładka katalogów (Brief)
idx.save('naglowek_sprawy', dict_z_meta)   # zapis komponentu (każdy moduł)
idx.save('dokumenty', tabela_coverage)     # Compas po BOOTSTRAP
state = idx.load_all()                     # odczyt całego stanu
idx.checkpoint('po-bootstrap')             # punkt kontrolny (przed PVP)
ok, problemy = idx.verify()                # walidacja przed Draftem
```

## Komponenty stanu (27 pól z `schematy/stan-sprawy.schema.json`)

Trzy grupy:

**1. Meta** — `wersja`, `znacznik_czasu`, `numer_punktu_kontrolnego`, `etap`, `rezim`, `profil`, `tryb_autonomiczny`, `blokady_aktywne`

**2. Sprawa** — `naglowek_sprawy`, `dokumenty`, `macierz_twardych_danych`, `os_chronologiczna`, `rejestr_niespojnosci`, `mapa_sprawy_wersja`, `mapa_sprawy_plik`, `dekonstrukcja_przeciwnika`, `fakty`

**3. Analiza i wynik** — `rejestr_argumentow`, `diagnostyka_warstwy`, `sciezki_wygrywajace`, `rekomendacja_strategiczna`, `strategia_zatwierdzona`, `lista_kontrolna`, `konsolidacja_pass`, `material_do_pisma`, `metryki`, `nastepny_krok`

## Twarde wymuszenia

- **Każdy `save()` waliduje schemat** (`schematy/stan-sprawy.schema.json`) — odrzuca dane niezgodne
- **`checkpoint()` jest wymagany** po BOOTSTRAP, przed PVP, przed Draftem, przed Auditem
- **`verify()` musi zwrócić `True`** zanim DanacoDraft zacznie kompilację pisma
- **Sesja musi być zamknięta** (`end_session`) przed zakończeniem pracy z konkretną sprawą

## Uruchomienie z linii poleceń

```bash
python3 danaco_index/index.py --root /mnt/user-data/dane --sygnatura "II K 1329/24" status
python3 danaco_index/index.py --root /mnt/user-data/dane --sygnatura "II K 1329/24" verify
python3 danaco_index/index.py --root /mnt/user-data/dane --sygnatura "II K 1329/24" history
```

## Pliki w katalogu sprawy

```
<root>/<znormalizowana-sygnatura>/
├── stan_sprawy.json              ← główny vault
├── _checkpoint_po-bootstrap.json ← snapshoty stanu
├── _checkpoint_przed-pvp.json
├── findings/                     ← auto-zapisy odkryć (Compas, Ratio)
└── sesje/                        ← historia sesji pracy
    ├── 2026-05-01_14-30.json
    └── ...
```

## Implementacja pod spodem

`index.py` korzysta ze skryptów `skrypty/persystencja.py` i `skrypty/stan_sprawy.py` jako warstwy infrastruktury egzekwującej dyscyplinę checkpointów.

## Następny krok

DanacoIndex sam w sobie nic nie produkuje — to API. Po wczytaniu **wracasz do `workflow.py`** który wskaże właściwy moduł pracy (Brief, Compas, Ratio, Draft, Audit).
