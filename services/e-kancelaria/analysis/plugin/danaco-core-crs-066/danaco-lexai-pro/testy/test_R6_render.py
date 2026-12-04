# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne R6 — DanacoRender (3 widoki).
"""

import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))

from danaco_render.render import (
    render_dla_kancelarii,
    render_dla_klienta,
    render_dla_sadu,
    ZAKAZANE_TERMINY_KLIENT,
    _filtruj_terminy,
)


def _przykladowy_raport(pewnosc=92, ocena='ZIELONY'):
    return {
        'sygnatura': 'II K 9999/26',
        'rezim': 'karny',
        'profil_pisma': 'apelacja',
        'data_audytu': '2026-05-01',
        'ocena_ogolna': ocena,
        'pewnosc_pct': pewnosc,
        'gates': [
            {'nazwa': 'Gate 0', 'status': 'PASS', 'uwagi': ''},
            {'nazwa': 'Gate 1', 'status': 'PASS', 'uwagi': ''},
            {'nazwa': 'Gate 2', 'status': 'PASS', 'uwagi': ''},
            {'nazwa': 'Gate 3', 'status': 'PASS', 'uwagi': ''},
            {'nazwa': 'Gate 4', 'status': 'PASS', 'uwagi': ''},
            {'nazwa': 'Gate 5', 'status': 'PASS', 'uwagi': ''},
        ],
        'lista_blokad': [],
        'ryzyka_nieblokujace': [
            {'priorytet': 'WYSOKI', 'opis': 'Ryzyko procesowe',
             'rekomendacja': 'Wzmocnić argumentację'},
        ],
        'co_poprawic_przed_wysylka': ['Sprawdź sygnaturę'],
        'co_wymaga_recznej_weryfikacji_pelnomocnika': [
            'Sprawdź daty doręczeń',
            'Zweryfikuj sygnaturę w PIS',
        ],
        'najmocniejszy_argument': {
            'tresc': 'Subsumpcja oszustwa wymaga PVP — zob. kontrargument przeciwnika.',
            'siła': 'WYSOKA',
            'znacznik_dokumentu': 'D-04',
        },
        'najbardziej_ryzykowny_akapit': {
            'sekcja': 'III',
            'fragment': '...',
            'ryzyko': 'kontrargument przeciwnika może być silny',
        },
        'najprawdopodobniejszy_kontrargument_przeciwnika': {
            'tresc': 'Kontrargument', 'siła': 'WYSOKA',
        },
        'lista_kontrolna': {'pass': 15, 'fail': 0, 'liczba_punktow': 15},
    }


# ─────────── Testy filtra terminów ───────────

def test_filtruj_terminy_zamienia_pvp():
    out = _filtruj_terminy('Wybrałem wariant PVP A', ZAKAZANE_TERMINY_KLIENT)
    assert 'PVP' not in out
    assert 'wariant strategiczny' in out


def test_filtruj_terminy_subsumpcja():
    out = _filtruj_terminy('Subsumpcja jest poprawna', ZAKAZANE_TERMINY_KLIENT)
    assert 'subsumpcj' not in out.lower() or 'analiz' in out.lower()


def test_filtruj_terminy_kontrargument():
    out = _filtruj_terminy('Mamy silny kontrargument', ZAKAZANE_TERMINY_KLIENT)
    assert 'kontrargument' in out.lower() and 'przeciwnika' in out.lower()


def test_filtruj_terminy_zachowuje_normalny_tekst():
    out = _filtruj_terminy('Sprawa procesowa o kradzież', ZAKAZANE_TERMINY_KLIENT)
    assert out == 'Sprawa procesowa o kradzież'


# ─────────── Render dla kancelarii — pełny ───────────

def test_kancelaria_zawiera_wszystkie_pola():
    raport = _przykladowy_raport()
    out = render_dla_kancelarii(raport)
    assert out['_audience'] == 'kancelaria'
    assert 'pewnosc_pct' in out
    assert 'najprawdopodobniejszy_kontrargument_przeciwnika' in out


def test_kancelaria_zachowuje_oryginalny_argument():
    raport = _przykladowy_raport()
    out = render_dla_kancelarii(raport)
    arg = out['najmocniejszy_argument']
    # Pełny widok zachowuje żargon
    assert 'PVP' in arg['tresc'] or 'kontrargument' in arg['tresc']


# ─────────── Render dla klienta — uproszczony ───────────

def test_klient_brak_pewnosc_pct():
    raport = _przykladowy_raport()
    out = render_dla_klienta(raport)
    assert 'pewnosc_pct' not in out
    assert 'komunikat_pewnosci' in out


def test_klient_komunikat_dla_wysokiej_pewnosci():
    raport = _przykladowy_raport(pewnosc=92)
    out = render_dla_klienta(raport)
    assert 'mocno' in out['komunikat_pewnosci'].lower()


def test_klient_komunikat_dla_niskiej_pewnosci():
    raport = _przykladowy_raport(pewnosc=45)
    out = render_dla_klienta(raport)
    assert 'trudna' in out['komunikat_pewnosci'].lower()


def test_klient_brak_kontrargumentow():
    """Pole najprawdopodobniejszy_kontrargument_przeciwnika nie powinno być w widoku klient."""
    raport = _przykladowy_raport()
    out = render_dla_klienta(raport)
    assert 'najprawdopodobniejszy_kontrargument_przeciwnika' not in out


def test_klient_filtruje_zargon_w_argumencie():
    raport = _przykladowy_raport()
    out = render_dla_klienta(raport)
    nm = out.get('najwazniejszy_argument_dla_klienta', {})
    if nm.get('tresc'):
        # Po filtracji nie powinno być słowa "PVP" ani "kontrargument" (jako żargon)
        assert 'PVP' not in nm['tresc']


def test_klient_z_blokada_pokazuje_ostrzezenie():
    raport = _przykladowy_raport()
    raport['lista_blokad'] = [{'priorytet': 'KRYTYCZNA', 'opis': 'BLOKADA'}]
    out = render_dla_klienta(raport)
    assert 'ostrzezenia' in out


def test_klient_brak_blokad_brak_ostrzezenia():
    raport = _przykladowy_raport()
    out = render_dla_klienta(raport)
    assert 'ostrzezenia' not in out


# ─────────── Render dla sądu — tylko fakty ───────────

def test_sad_brak_oceny_kolorystycznej():
    raport = _przykladowy_raport()
    out = render_dla_sadu(raport)
    assert 'ocena_ogolna' not in out
    assert 'pewnosc_pct' not in out


def test_sad_brak_ryzyk():
    raport = _przykladowy_raport()
    out = render_dla_sadu(raport)
    assert 'ryzyka_nieblokujace' not in out
    assert 'najprawdopodobniejszy_kontrargument_przeciwnika' not in out


def test_sad_zawiera_kontrole_jakosci():
    raport = _przykladowy_raport()
    out = render_dla_sadu(raport)
    assert 'kontrola_jakosci' in out
    assert out['kontrola_jakosci']['kontroli_lacznie'] == 6


def test_sad_oswiadczenie_pelnomocnika():
    raport = _przykladowy_raport()
    out = render_dla_sadu(raport)
    assert 'oswiadczenie_pelnomocnika' in out
    assert 'Danaco' in out['oswiadczenie_pelnomocnika']


# ─────────── Testy spójności audience ───────────

def test_audience_sa_rozne():
    raport = _przykladowy_raport()
    a1 = render_dla_kancelarii(raport)
    a2 = render_dla_klienta(raport)
    a3 = render_dla_sadu(raport)
    assert a1['_audience'] == 'kancelaria'
    assert a2['_audience'] == 'klient'
    assert a3['_audience'] == 'sad'


def test_klient_widok_jest_mniejszy_niz_kancelaria():
    raport = _przykladowy_raport()
    a_kanc = render_dla_kancelarii(raport)
    a_kli = render_dla_klienta(raport)
    # Klient ma mniej kluczy
    assert len(a_kli) < len(a_kanc)


def test_sad_widok_jest_najmniejszy():
    raport = _przykladowy_raport()
    a_sad = render_dla_sadu(raport)
    a_kanc = render_dla_kancelarii(raport)
    assert len(a_sad) < len(a_kanc)


if __name__ == '__main__':
    import inspect
    moduł = sys.modules[__name__]
    testy = [(n, fn) for n, fn in inspect.getmembers(moduł, inspect.isfunction)
             if n.startswith('test_')]
    print(f"=== R6 testy ({len(testy)}) ===")
    porażki = []
    for nazwa, fn in testy:
        try:
            fn()
            print(f"  ✓ {nazwa}")
        except AssertionError as e:
            porażki.append((nazwa, str(e)))
            print(f"  ✗ {nazwa}: {e}")
        except Exception as e:
            porażki.append((nazwa, f"BŁĄD: {type(e).__name__}: {e}"))
    print(f"\n{len(testy) - len(porażki)}/{len(testy)} PASS")
    sys.exit(0 if not porażki else 1)
