<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# DanacoKoszty — instrukcja modułu

**Rola:** kalkulator opłat sądowych + ocena szans na zwolnienie od kosztów postępowania.
**Status:** v0.1.0 (stan na 1 maja 2026)

## Przeznaczenie

Realizuje obietnicę z `SKILL.md` ekosystemu: *"kalkulacja kosztów postępowania"* oraz zapewnia komplementarne dla DanacoRatio i DanacoDraft dane finansowe sprawy.

## API

### Kalkulatory podstawowe

```python
from danaco_koszty import oblicz_oplate_cywilna, oblicz_oplate_karna, oblicz_oplate_administracyjna

# Cywilne — opłata stosunkowa
oblicz_oplate_cywilna(wartosc_pln=100_000, rodzaj='pozew')
# → {oplata_pln: 5000.0, podstawa: '5% wartości...', regulacja: 'art. 13 KSC'}

oblicz_oplate_cywilna(wartosc_pln=50_000, rodzaj='apelacja')
# → {oplata_pln: 2500.0, ...}

oblicz_oplate_cywilna(wartosc_pln=10_000, rodzaj='zazalenie')
# → {oplata_pln: 100.0, podstawa: '1% wartości (1/5 wpisu od pozwu)'}

# Karne — grzywna jako stawki dzienne (art. 33 § 1-3 KK)
oblicz_oplate_karna(liczba_stawek=300, kwota_stawki_pln=15.0)
# → {grzywna_pln: 4500.0, ...}

# Administracyjne — wpisy stałe w PPSA
oblicz_oplate_administracyjna(typ='skarga_wsa_decyzja')
# → {oplata_pln: 200, ...}
oblicz_oplate_administracyjna(typ='skarga_kasacyjna_nsa')
# → {oplata_pln: 100, ...}
```

### Ocena zwolnienia od kosztów

Heurystyka ze sprawdzeniem dwóch wskaźników:

1. **Dochód per capita < minimum socjalne** (1500 PLN/osoba/m-c)
2. **Koszty sprawy > 50% dochodu miesięcznego**

```python
from danaco_koszty import ocen_zwolnienie

ocen_zwolnienie(
    dochod_miesieczny_pln=3000,
    osoby_na_utrzymaniu=4,    # czworo na utrzymaniu z dochodu 3000 PLN
    koszty_sprawy_pln=5000,
)
# → {rekomendacja: 'WNIOSKOWAĆ', szanse: 'WYSOKIE',
#    przeslanki_spelnione: 2,
#    uzasadnienie: 'dochód per capita 750 PLN < min. socjalne; koszty > 166% dochodu'}
```

Wynik kierunkowy — operator zobowiązany do weryfikacji aktualnej wysokości minimum socjalnego (IPiSS) oraz kompletności argumentacji we wniosku z art. 102 KSC. **Linia orzecznicza zwolnień od kosztów** dostępna w `danaco-tools/danaco-lex/bazy/linie_orzecznicze/`.

### Integracja z vault — `oblicz_dla_sprawy()`

Główne API integracji z silnikiem. Wczytuje vault, wybiera kalkulator na podstawie reżimu i profilu pisma, zapisuje wynik do `kalkulacja_kosztow`:

```python
from danaco_koszty import oblicz_dla_sprawy

# Po DanacoBrief (mamy reżim) i DanacoDraft (mamy profil_pisma)
wynik = oblicz_dla_sprawy(
    root='/mnt/user-data/dane',
    sygnatura='I C 100/26',
    wartosc_zaskarzenia_pln=80_000,
)
# → {ok: True, oplata_pln: 4000.0, profil_pisma: 'pozew',
#    rezim: 'cywilny', zapisano_w_vault: 'kalkulacja_kosztow'}
```

## Mapowanie profil → kalkulator

| Profil DanacoDraft | Reżim | Typ kalkulacji | Uwagi |
|---|---|---|---|
| `pozew` | cywilny | 5% wartości | min 30, max 200 000 PLN |
| `apelacja` | cywilny | 5% wartości zaskarżenia | art. 18 KSC |
| `apelacja` | karny | 0 PLN | brak opłaty stosunkowej w sprawach karnych |
| `zazalenie` | cywilny | 1% wartości | min 30, max 40 000 PLN |
| `skarga_kasacyjna` | cywilny | 5% wartości | art. 18 KSC |
| `skarga_kasacyjna` | administracyjny | 100 PLN | wpis stały NSA |
| `sprzeciw` | cywilny | 0 PLN | zwolniony ustawowo (art. 19 ust. 4 KSC) |
| `skarga_wsa` | administracyjny | 200 PLN | wpis stały (decyzja) |
| `odpowiedz_na_pozew` | cywilny | 0 PLN | bez opłaty |
| `wniosek` | dowolny | 0 PLN | typowo bez opłaty |
| `subsydiarny_akt_oskarzenia` | karny | wg KPK | obliczane po skazaniu |
| `oswiadczenie` | dowolny | — | bez opłaty |

## CLI

```bash
# Cywilna
python3 danaco_koszty/koszty.py cywilna --wartosc 100000 --rodzaj pozew

# Karna
python3 danaco_koszty/koszty.py karna --liczba-stawek 300 --kwota-stawki 15

# Administracyjna
python3 danaco_koszty/koszty.py admin --typ skarga_wsa_decyzja

# Ocena zwolnienia
python3 danaco_koszty/koszty.py zwolnienie --dochod 3000 --osoby 4 --koszty 5000

# Pełna kalkulacja dla zapisanej sprawy
python3 danaco_koszty/koszty.py sprawa \
    --root /mnt/user-data/dane \
    --sygnatura "I C 100/26" \
    --wartosc 80000
```

## Ograniczenia

1. **Wartości na 2026 r.** — operator zobowiązany do weryfikacji aktualności kwot maksymalnych/minimalnych w razie zmian KSC (zob. `LICENCJA.md` § 4 — należyta staranność).
2. **Wpisy stałe** — tabela `WPISY_STALE_CYWILNE` zawiera typowe pozycje, ale nie wszystkie z art. 26–39 KSC. Pełna lista wymaga dodatkowej walidacji.
3. **Heurystyka zwolnienia** — wynik kierunkowy. Sąd może oddalić wniosek mimo spełnienia obu wskaźników (np. gdy ocenia, że wnioskodawca może zaciągnąć kredyt) — albo uwzględnić mimo niespełnienia (sytuacje życiowe).
4. **Kalkulator karnej grzywny** zwraca matematyczny wynik — nie ocenia adekwatności wymiaru kary w stosunku do czynu (to domena DanacoRatio).
5. **Brak walidacji terminów** — kalkulator obliczy opłatę nawet gdy termin zaskarżenia minął; weryfikacja terminów jest w `DanacoAudit` (`terminy.py`).
