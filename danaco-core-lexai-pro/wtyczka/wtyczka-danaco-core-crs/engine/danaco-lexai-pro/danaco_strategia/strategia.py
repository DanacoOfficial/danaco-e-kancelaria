#!/usr/bin/env python3
"""
DanacoStrategia — plan długoterminowy sprawy (Sesja S7 / Danaco LexAI Pro 9.0).

Moduł generujący strategię procesową ponad pojedyncze pismo:
- Lista pism do sporządzenia w cyklu sprawy (chronologicznie)
- Mapa decyzyjna (decision tree) — co zrobić w zależności od orzeczenia
- Kosztorys (opłaty sądowe + pełnomocnik + biegli)
- Timeline klienta (kiedy spodziewać się czego)

API:
    from danaco_strategia.strategia import (
        generuj_plan_pism,
        generuj_mape_decyzyjna,
        oblicz_kosztorys,
        generuj_timeline_klienta,
        generuj_strategie_pelna,
    )
"""
from __future__ import annotations

import sys as _sys
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional

STRATEGIA_ROOT = Path(__file__).parent

# Stawki opłat sądowych — jedno źródło prawdy (danaco_wspolne/progi.py), wspólne
# z DanacoKoszty; bez tego kosztorys dryfował (zaszyte 0.05/30/200_000).
_sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from danaco_wspolne.progi import (  # noqa: E402
    OPLATA_STOSUNKOWA_ULAMEK, OPLATA_STOSUNKOWA_MIN_PLN, OPLATA_STOSUNKOWA_MAX_PLN)


class StrategiaError(RuntimeError):
    pass


def _data_startu(data_startu: Optional[str]) -> datetime:
    """Parsuje datę startu (ISO) albo zwraca dzisiejszą gdy brak. Zła data =
    StrategiaError — zamiast cichego podstawienia „dziś", które dawało
    prawdopodobnie wyglądający, lecz błędny harmonogram."""
    if not data_startu:
        return datetime.now()
    try:
        return datetime.fromisoformat(data_startu)
    except ValueError:
        raise StrategiaError(
            f"Nieprawidłowa data startu: {data_startu!r}. Oczekiwany format ISO (YYYY-MM-DD).")


# ─── Plan pism w cyklu sprawy ────────────────────────────────────────────────

# Mapa: (rezim, profil_pierwszego_pisma) → typowa sekwencja
SEKWENCJE_PISM = {
    ('cywilny', 'pozew'): [
        ('pozew', 'Wniesienie pozwu', 0),
        ('replika_na_odpowiedz', 'Replika na odpowiedź pozwanego', 30),
        ('pismo_dowodowe', 'Pismo z wnioskami dowodowymi', 45),
        ('mowa_koncowa', 'Mowa końcowa', 90),
        ('apelacja', 'Apelacja (warunkowo, gdy wyrok niekorzystny)', 14),
        ('skarga_kasacyjna', 'Skarga kasacyjna (warunkowo, po SA)', 60),
    ],
    ('cywilny', 'odpowiedz_na_pozew'): [
        ('odpowiedz_na_pozew', 'Odpowiedź na pozew', 0),
        ('pismo_dowodowe', 'Pismo z wnioskami dowodowymi', 30),
        ('mowa_koncowa', 'Mowa końcowa', 90),
        ('apelacja', 'Apelacja (warunkowo)', 14),
    ],
    ('karny', 'apelacja'): [
        ('apelacja', 'Apelacja od wyroku SR', 0),
        ('mowa_koncowa_apelacyjna', 'Mowa na rozprawie apelacyjnej', 60),
        ('skarga_kasacyjna', 'Kasacja do SN (warunkowo)', 30),
    ],
    ('karny', 'subsydiarny_akt_oskarzenia'): [
        ('subsydiarny_akt_oskarzenia', 'Subsydiarny akt oskarżenia', 0),
        ('pismo_dowodowe', 'Wnioski dowodowe', 14),
        ('mowa_koncowa', 'Mowa końcowa', 90),
    ],
    ('administracyjny', 'odwolanie'): [
        ('odwolanie', 'Odwołanie do organu II inst.', 0),
        ('skarga_wsa', 'Skarga do WSA (po decyzji ostatecznej)', 30),
        ('skarga_kasacyjna', 'Skarga kasacyjna do NSA (warunkowo)', 30),
    ],
    ('administracyjny', 'skarga_wsa'): [
        ('skarga_wsa', 'Skarga do WSA', 0),
        ('skarga_kasacyjna', 'Skarga kasacyjna do NSA (warunkowo)', 30),
    ],
}


def generuj_plan_pism(rezim: str, profil_pierwszego: str,
                       data_startu: Optional[str] = None) -> list[dict]:
    """
    Generuje listę pism w cyklu sprawy z planowanymi terminami.

    Args:
        rezim: 'cywilny' | 'karny' | 'administracyjny' | ...
        profil_pierwszego: profil pisma rozpoczynającego sprawę
        data_startu: data startu (ISO) — domyślnie dzisiejsza

    Returns:
        Lista pism: [{kolejnosc, profil, opis, dni_od_startu, planowana_data, status}]
    """
    klucz = (rezim.lower(), profil_pierwszego.lower())
    sekwencja = SEKWENCJE_PISM.get(klucz, [])

    if not sekwencja:
        return [{
            'kolejnosc': 0,
            'profil': profil_pierwszego,
            'opis': f'Brak typowej sekwencji dla ({rezim}, {profil_pierwszego}). Plan ad hoc.',
            'dni_od_startu': 0,
            'planowana_data': data_startu or datetime.now().strftime('%Y-%m-%d'),
            'status': 'AD_HOC',
        }]

    data0 = _data_startu(data_startu)

    plan = []
    dni_skumulowane = 0
    for i, (profil, opis, dni_offset) in enumerate(sekwencja, 1):
        dni_skumulowane += dni_offset
        data_planowana = (data0 + timedelta(days=dni_skumulowane)).strftime('%Y-%m-%d')
        plan.append({
            'kolejnosc': i,
            'profil': profil,
            'opis': opis,
            'dni_od_startu': dni_skumulowane,
            'planowana_data': data_planowana,
            'status': 'PLANOWANE' if i == 1 else 'WARUNKOWE' if 'warunkowo' in opis.lower() else 'PLANOWANE',
        })

    return plan


# ─── Mapa decyzyjna ──────────────────────────────────────────────────────────

def generuj_mape_decyzyjna(rezim: str, profil: str) -> dict:
    """
    Generuje mapę decyzyjną — co zrobić w zależności od scenariusza orzeczenia.

    Args:
        rezim: reżim sprawy
        profil: profil pisma głównego

    Returns:
        dict z polami: scenariusze (list), decyzje_kluczowe (list)
    """
    rezim = rezim.lower()
    profil = profil.lower()

    scenariusze = []

    if rezim == 'cywilny' and profil == 'pozew':
        scenariusze = [
            {
                'scenariusz': 'Wyrok uwzględniający powództwo w całości',
                'pravdopodobienstwo': '?',
                'akcje_natychmiastowe': [
                    'Nie składaj apelacji (chyba że pozwany kwestionuje koszty)',
                    'Wnoś o nadanie klauzuli wykonalności (po prawomocności)',
                    'Przygotuj wniosek egzekucyjny',
                ],
            },
            {
                'scenariusz': 'Wyrok częściowo uwzględniający (zasądzono mniej niż żądano)',
                'pravdopodobienstwo': '?',
                'akcje_natychmiastowe': [
                    'Decyzja o apelacji w 14 dni (art. 369 § 1 KPC) — kalkulacja: czy wartość niedozasądzona pokryje koszty apelacji?',
                    'Sprawdź czy pozwany złożył apelację (powód musi też wtedy reagować)',
                ],
            },
            {
                'scenariusz': 'Wyrok oddalający powództwo',
                'pravdopodobienstwo': '?',
                'akcje_natychmiastowe': [
                    'Apelacja w 14 dni (art. 369 § 1 KPC) — wymaga DanacoSubsumpcja z analizą zarzutów apelacyjnych',
                    'Wniosek o uzasadnienie wyroku w 7 dni (bezwzględny termin!)',
                    'Audyt podstaw oddalenia: błąd materialny czy proceduralny?',
                ],
            },
            {
                'scenariusz': 'Umorzenie postępowania',
                'pravdopodobienstwo': '?',
                'akcje_natychmiastowe': [
                    'Zażalenie w 7 dni',
                    'Sprawdź podstawy umorzenia (art. 355 KPC) i czy są usuwalne',
                ],
            },
        ]
    elif rezim == 'karny' and profil == 'apelacja':
        scenariusze = [
            {
                'scenariusz': 'Wyrok SO uchylający i przekazujący sprawę do ponownego rozpoznania',
                'akcje_natychmiastowe': [
                    'Sukces apelacyjny — przygotuj się na ponowne postępowanie SR',
                    'Zaktualizuj DanacoCompas o uzasadnienie SO',
                    'Strategia procesowa II rundy: nowe wnioski dowodowe',
                ],
            },
            {
                'scenariusz': 'Wyrok SO zmieniający na korzyść (uniewinnienie/zmniejszenie kary)',
                'akcje_natychmiastowe': [
                    'Sprawdź czy prokurator wnosi kasację',
                    'Wniosek o nawiązkę za niesłuszne skazanie (jeśli było)',
                ],
            },
            {
                'scenariusz': 'Wyrok SO utrzymujący wyrok SR',
                'akcje_natychmiastowe': [
                    'Decyzja o kasacji do SN w 30 dni od doręczenia uzasadnienia',
                    'Kasacja wymaga pełnomocnika z uprawnieniem (adwokat/radca)',
                    'Przesłanki kasacyjne: art. 523 KPK — rażąca obraza prawa lub bezwzględne uchylenia',
                ],
            },
        ]
    elif rezim == 'administracyjny' and profil == 'skarga_wsa':
        scenariusze = [
            {
                'scenariusz': 'WSA uwzględnia skargę i uchyla decyzję',
                'akcje_natychmiastowe': [
                    'Sprawdź czy organ wnosi skargę kasacyjną do NSA',
                    'Po uchyleniu decyzji — organ ma 30 dni na ponowne rozpatrzenie',
                ],
            },
            {
                'scenariusz': 'WSA oddala skargę',
                'akcje_natychmiastowe': [
                    'Skarga kasacyjna do NSA w 30 dni',
                    'Wymaga pełnomocnika z uprawnieniem (adwokat/radca/doradca podatkowy w sprawach podatkowych)',
                ],
            },
        ]

    decyzje_kluczowe = [
        {'moment': 'po doręczeniu wyroku/decyzji', 'pytanie': 'Czy wnosić środek odwoławczy?'},
        {'moment': '7 dni od ogłoszenia wyroku (cywilne/karne)',
         'pytanie': 'Czy złożyć wniosek o uzasadnienie? (bezwzględny termin)'},
        {'moment': '14 dni od doręczenia uzasadnienia (apelacja cywilna/karna)',
         'pytanie': 'Apelacja: składać czy nie?'},
        {'moment': '30 dni od doręczenia uzasadnienia SA',
         'pytanie': 'Kasacja: dopuszczalna i celowa?'},
    ]

    return {
        'rezim': rezim,
        'profil': profil,
        'scenariusze': scenariusze,
        'decyzje_kluczowe': decyzje_kluczowe,
    }


# ─── Kosztorys ───────────────────────────────────────────────────────────────

def oblicz_kosztorys(
    rezim: str,
    profil: str,
    wartosc_przedmiotu: Optional[float] = None,
    instancje: int = 1,
    biegli: int = 0,
    swiadkowie: int = 0,
) -> dict:
    """
    Szacuje koszty postępowania.

    Args:
        rezim: cywilny/karny/administracyjny
        profil: pozew/apelacja/skarga_wsa/...
        wartosc_przedmiotu: wartość w PLN (cywilne)
        instancje: 1, 2 lub 3 (z kasacją)
        biegli: liczba biegłych (typowy koszt 2000-5000 zł każdy)
        swiadkowie: liczba świadków (zwroty 100-300 zł każdy)

    Returns:
        dict: {pozycje: list, suma_max: float, suma_min: float}
    """
    pozycje = []
    rezim = rezim.lower()
    profil = profil.lower()

    # Opłaty sądowe — Ustawa o kosztach sądowych w sprawach cywilnych
    if rezim == 'cywilny' and profil in ('pozew', 'odpowiedz_na_pozew'):
        if wartosc_przedmiotu is not None:
            # Stawka stosunkowa 5%, min 30 zł, max 200 000 zł
            oplata = max(OPLATA_STOSUNKOWA_MIN_PLN,
                         min(OPLATA_STOSUNKOWA_MAX_PLN,
                             wartosc_przedmiotu * OPLATA_STOSUNKOWA_ULAMEK))
            pozycje.append({
                'kategoria': 'Opłata sądowa od pozwu',
                'kwota_min': oplata,
                'kwota_max': oplata,
                'podstawa': 'art. 13 UKSC (5% wartości przedmiotu, min 30 zł, max 200 000 zł)',
            })
        else:
            pozycje.append({
                'kategoria': 'Opłata sądowa od pozwu',
                'kwota_min': 30,
                'kwota_max': 200_000,
                'podstawa': 'art. 13 UKSC — wymaga wartości przedmiotu sporu',
            })

    if rezim == 'cywilny' and profil == 'apelacja':
        if wartosc_przedmiotu is not None:
            oplata = max(OPLATA_STOSUNKOWA_MIN_PLN,
                         min(OPLATA_STOSUNKOWA_MAX_PLN,
                             wartosc_przedmiotu * OPLATA_STOSUNKOWA_ULAMEK))
            pozycje.append({
                'kategoria': 'Opłata od apelacji',
                'kwota_min': oplata,
                'kwota_max': oplata,
                'podstawa': 'art. 18 UKSC (5% wartości przedmiotu)',
            })

    if rezim == 'administracyjny' and profil == 'skarga_wsa':
        # Wpis stały 100-200 zł lub stosunkowy
        pozycje.append({
            'kategoria': 'Wpis sądowy od skargi WSA',
            'kwota_min': 100,
            'kwota_max': 4_000,
            'podstawa': 'rozporządzenie Rady Ministrów z 16.12.2003 — zazwyczaj 100-500 zł, podatkowe wyższe',
        })

    if profil == 'skarga_kasacyjna':
        if rezim == 'administracyjny':
            pozycje.append({
                'kategoria': 'Wpis kasacyjny NSA',
                'kwota_min': 100,
                'kwota_max': 500,
                'podstawa': 'art. 230 PPSA — połowa wpisu od skargi WSA',
            })
        elif rezim == 'cywilny' and wartosc_przedmiotu:
            oplata = max(OPLATA_STOSUNKOWA_MIN_PLN,
                         min(OPLATA_STOSUNKOWA_MAX_PLN,
                             wartosc_przedmiotu * OPLATA_STOSUNKOWA_ULAMEK))
            pozycje.append({
                'kategoria': 'Opłata od skargi kasacyjnej cywilnej',
                'kwota_min': oplata,
                'kwota_max': oplata,
                'podstawa': 'art. 18 UKSC (5% wartości)',
            })

    # Pełnomocnik — taksy zgodnie z rozporządzeniem MS w sprawie opłat za czynności adwokatów
    if rezim == 'cywilny' and wartosc_przedmiotu is not None:
        if wartosc_przedmiotu <= 500:
            stawka = 90
        elif wartosc_przedmiotu <= 1_500:
            stawka = 270
        elif wartosc_przedmiotu <= 5_000:
            stawka = 900
        elif wartosc_przedmiotu <= 10_000:
            stawka = 1_800
        elif wartosc_przedmiotu <= 50_000:
            stawka = 3_600
        elif wartosc_przedmiotu <= 200_000:
            stawka = 5_400
        elif wartosc_przedmiotu <= 2_000_000:
            stawka = 10_800
        elif wartosc_przedmiotu <= 5_000_000:
            stawka = 15_000
        else:
            stawka = 25_000
        pozycje.append({
            'kategoria': f'Pełnomocnik — stawka minimalna ({instancje} instancji)',
            'kwota_min': stawka * instancje,
            'kwota_max': stawka * 6 * instancje,
            'podstawa': 'rozp. MS z 22.10.2015 ze zm. (do 6× w SO/SA)',
        })

    # Biegli
    if biegli > 0:
        pozycje.append({
            'kategoria': f'Biegli sądowi ({biegli})',
            'kwota_min': biegli * 1_500,
            'kwota_max': biegli * 8_000,
            'podstawa': 'rozporządzenie MS o wynagradzaniu biegłych',
        })

    # Świadkowie
    if swiadkowie > 0:
        pozycje.append({
            'kategoria': f'Zwroty kosztów świadków ({swiadkowie})',
            'kwota_min': swiadkowie * 100,
            'kwota_max': swiadkowie * 500,
            'podstawa': 'art. 85 UKSC — utracony zarobek + dojazd',
        })

    suma_min = sum(p['kwota_min'] for p in pozycje)
    suma_max = sum(p['kwota_max'] for p in pozycje)

    return {
        'pozycje': pozycje,
        'suma_min': round(suma_min, 2),
        'suma_max': round(suma_max, 2),
        'waluta': 'PLN',
        'uwaga': ('Kosztorys orientacyjny. Konkretne stawki zależą od decyzji sądu '
                  'i ostatecznej liczby instancji. W razie wygranej koszty zazwyczaj '
                  'zwracane są przez stronę przegrywającą (art. 98 KPC).'),
    }


# ─── Timeline klienta ────────────────────────────────────────────────────────

def generuj_timeline_klienta(rezim: str, profil: str,
                              data_startu: Optional[str] = None) -> list[dict]:
    """
    Generuje timeline dla klienta — kiedy spodziewać się czego.

    Args:
        rezim: reżim
        profil: profil pisma głównego
        data_startu: data wniesienia pisma

    Returns:
        Lista wydarzeń w czasie z opisem.
    """
    data0 = _data_startu(data_startu)

    timeline = []

    if rezim == 'cywilny' and profil == 'pozew':
        timeline = [
            (0, 'Wniesienie pozwu', 'Pozew złożony w sądzie. Klient otrzyma odpis postanowienia o wniesieniu sprawy.'),
            (14, 'Doręczenie pozwu pozwanemu', 'Sąd doręcza pozew pozwanemu. Pozwany ma 14-30 dni na odpowiedź.'),
            (45, 'Odpowiedź pozwanego', 'Termin na odpowiedź pozwanego. Możliwa replika powoda w 14 dni.'),
            (90, 'Pierwsza rozprawa', 'Wezwanie na rozprawę — typowo 60-120 dni od pozwu (zależy od obciążenia sądu).'),
            (120, 'Etap dowodowy', 'Przesłuchania świadków, dowody z dokumentów, ewentualni biegli.'),
            (240, 'Mowa końcowa', 'Po zakończeniu postępowania dowodowego — mowa końcowa, ostatnie wnioski.'),
            (270, 'Wyrok I instancji', 'Sąd Rejonowy/Okręgowy wydaje wyrok.'),
            (300, 'Uprawomocnienie / apelacja', 'Po 14 dniach od doręczenia uzasadnienia (art. 369 § 1 KPC) — apelacja albo prawomocność.'),
        ]
    elif rezim == 'karny' and profil == 'apelacja':
        timeline = [
            (0, 'Wniesienie apelacji', 'Apelacja złożona w sądzie I instancji.'),
            (30, 'Przekazanie do SO/SA', 'Akta przekazane do sądu odwoławczego.'),
            (90, 'Rozprawa apelacyjna', 'Termin rozprawy — typowo 60-180 dni.'),
            (120, 'Wyrok SA/SO', 'Wyrok sądu odwoławczego — utrzymanie, zmiana lub uchylenie z przekazaniem.'),
            (150, 'Uzasadnienie + ewentualna kasacja', 'Po uzyskaniu uzasadnienia — 30 dni na kasację do SN.'),
        ]
    elif rezim == 'administracyjny' and profil == 'skarga_wsa':
        timeline = [
            (0, 'Wniesienie skargi do WSA', 'Skarga przez organ, który wydał decyzję.'),
            (30, 'Odpowiedź organu na skargę', 'Organ ma 30 dni na odpowiedź i przekazanie akt.'),
            (180, 'Rozprawa WSA', 'Typowo 6-12 miesięcy od wniesienia skargi.'),
            (210, 'Wyrok WSA', 'Wyrok pierwszej instancji administracyjnej.'),
            (240, 'Uzasadnienie + ewentualna kasacja', '30 dni na skargę kasacyjną do NSA.'),
        ]

    return [{
        'dni_od_startu': dni,
        'data_planowana': (data0 + timedelta(days=dni)).strftime('%Y-%m-%d'),
        'wydarzenie': wydarz,
        'opis': opis,
    } for dni, wydarz, opis in timeline]


# ─── Pełna strategia ─────────────────────────────────────────────────────────

def generuj_strategie_pelna(naglowek: dict) -> dict:
    """
    Generuje pełną strategię procesową na podstawie nagłówka sprawy.

    Args:
        naglowek: dict z polami sygnatura, rezim, profil_pisma,
                   wartosc_przedmiotu_sporu (opcj.)

    Returns:
        dict: {plan_pism, mapa_decyzyjna, kosztorys, timeline_klienta}
    """
    rezim = naglowek.get('rezim', '')
    profil = naglowek.get('profil_pisma') or naglowek.get('profil', '')
    wps = naglowek.get('wartosc_przedmiotu_sporu')
    data_startu = naglowek.get('data_startu')

    return {
        'sygnatura': naglowek.get('sygnatura', ''),
        'rezim': rezim,
        'profil_glowny': profil,
        'plan_pism': generuj_plan_pism(rezim, profil, data_startu),
        'mapa_decyzyjna': generuj_mape_decyzyjna(rezim, profil),
        'kosztorys': oblicz_kosztorys(rezim, profil, wartosc_przedmiotu=wps),
        'timeline_klienta': generuj_timeline_klienta(rezim, profil, data_startu),
        'data_wygenerowania': datetime.now().isoformat(timespec='seconds'),
    }


# ─── CLI ─────────────────────────────────────────────────────────────────────

def cli():
    """CLI: wczytaj nagłówek z vault, generuj pełną strategię, zapisz do vault."""
    import argparse
    import json as _json
    import sys
    from pathlib import Path as _Path

    SILNIK_ROOT = _Path(__file__).resolve().parents[1]
    if str(SILNIK_ROOT) not in sys.path:
        sys.path.insert(0, str(SILNIK_ROOT))

    ap = argparse.ArgumentParser(
        description='DanacoStrategia — plan długoterminowy sprawy'
    )
    ap.add_argument('--root', required=True, help='Katalog vault')
    ap.add_argument('--sygnatura', required=True, help='Sygnatura sprawy')
    ap.add_argument('--data-startu', help='Data rozpoczęcia (YYYY-MM-DD)',
                    default=None)
    ap.add_argument('--profil', help='Override profil_pisma z nagłówka',
                    default=None)
    args = ap.parse_args()

    from danaco_index.index import DanacoIndex
    idx = DanacoIndex(args.root, args.sygnatura)
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        print("✗ Brak nagłówka sprawy. Najpierw DanacoBrief.", file=sys.stderr)
        sys.exit(2)

    if args.profil:
        naglowek = dict(naglowek)
        naglowek['profil_pisma'] = args.profil
    if args.data_startu:
        naglowek = dict(naglowek)
        naglowek['data_startu'] = args.data_startu

    strategia = generuj_strategie_pelna(naglowek)
    idx.save('strategia_pelna', strategia)
    print(_json.dumps(strategia, ensure_ascii=False, indent=2, default=str))
    sys.exit(0)


if __name__ == '__main__':
    cli()
