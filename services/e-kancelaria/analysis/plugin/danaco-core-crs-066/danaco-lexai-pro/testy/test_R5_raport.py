# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne R5 — DanacoAudit Report.

Sprawdzamy 3 scenariusze: ZIELONY (wszystko OK), ŻÓŁTY (gate WARN), CZERWONY
(blokada krytyczna), plus rendering MD i HTML.
"""

import sys
import tempfile
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(ENGINE / 'skrypty'))

from danaco_audit.raport import (
    raport_audytowy,
    renderuj_md,
    renderuj_html,
    zapisz_raport_do_vault,
    _oblicz_pewnosc_pct,
    _kolor_dla_pewnosci,
    _najmocniejszy_argument,
    _normalizuj_liste,
)
from danaco_index.index import DanacoIndex


def _vault_pelny():
    """Zwraca przykładowy pełen vault — symuluje ukończony audyt."""
    return {
        'naglowek_sprawy': {
            'sygnatura': 'II K 9999/26',
            'rezim': 'karny',
            'rola_strony': 'oskarżony',
            'cel_procesowy': 'uchylenie wyroku w pkt 2',
        },
        'draft_pisma': {
            'profil_pisma': 'apelacja',
            'komparycja': {'sygnatura': 'II K 9999/26'},
            'petitum': [{'tresc': 'wnoszę o uniewinnienie'}],
            'uzasadnienie': [
                {'tytul': 'I. Stan faktyczny', 'tresc': 'Okoliczności sprawy są takie...' * 5},
                {'tytul': 'II. Zarzut materialny', 'tresc': 'Sąd nie ustalił...' * 5},
                {'tytul': 'III. Wnioski', 'tresc': 'Z powyższego wynika, że pokrzywdzony zeznawał z błędem...' * 3},
            ],
        },
        'rejestr_argumentow': {
            'lista': [
                {'kategoria': 'ATUT_WLASNY', 'tresc': 'Brak dowodów na zamiar...' * 3,
                 'znacznik_dokumentu': 'D-04', 'do_pisma': 'TAK'},
                {'kategoria': 'ATUT_WLASNY', 'tresc': 'Krótszy', 'znacznik_dokumentu': 'D-05', 'do_pisma': 'TAK'},
                {'kategoria': 'ATUT_WLASNY', 'tresc': 'Trzeci atut', 'znacznik_dokumentu': 'D-06', 'do_pisma': 'TAK'},
                {'kategoria': 'ATUT_PRZECIWNIKA', 'tresc': 'Pokrzywdzony',
                 'znacznik_dokumentu': 'D-04', 'do_pisma': 'TAK'},
            ],
            'liczba': 4,
        },
        'macierz_ryzyka': {
            'lista': [
                {'kategoria': 'PROCESOWE', 'profil': 'WYSOKI',
                 'opis': 'Ryzyko podzielenia oceny dowodów',
                 'mitigacja': 'Wzmocnić argumentację'},
                {'kategoria': 'KOSZTOWE', 'profil': 'NISKI',
                 'opis': 'Koszty postępowania',
                 'mitigacja': 'Wniosek o zwolnienie'},
            ],
            'liczba': 2,
        },
    }


def _gates_wszystkie_pass():
    return [
        {'ok': True, 'gate': 'GATE_0_REZIM'},
        {'ok': True, 'gate': 'GATE_1_DOPUSZCZALNOSC'},
        {'ok': True, 'gate': 'GATE_2_DOWODY'},
        {'ok': True, 'gate': 'GATE_3_PRAWO'},
        {'ok': True, 'gate': 'GATE_4_FORMALIA'},
    ]


def _lista_15_pass():
    return {'liczba_punktow': 15, 'pass': 15, 'fail': 0, 'wyniki': {}}


# ─────────── Testy heurystyk ───────────

def test_pewnosc_max_dla_pelnego_zestawu():
    vault = _vault_pelny()
    pewnosc = _oblicz_pewnosc_pct(_gates_wszystkie_pass(), _lista_15_pass(), vault)
    assert pewnosc >= 90, f"Oczekiwano ≥90%, otrzymano {pewnosc}%"


def test_pewnosc_zero_dla_pustego():
    vault = {'naglowek_sprawy': {}, 'draft_pisma': {}, 'rejestr_argumentow': {'lista': []}}
    pewnosc = _oblicz_pewnosc_pct([], {'liczba_punktow': 0, 'pass': 0}, vault)
    assert pewnosc == 0


def test_kolor_zielony_dla_wszystko_ok():
    kolor = _kolor_dla_pewnosci(_gates_wszystkie_pass(), 95, [])
    assert kolor == 'ZIELONY'


def test_kolor_zolty_dla_pewnosci_70():
    kolor = _kolor_dla_pewnosci(_gates_wszystkie_pass(), 70, [])
    assert kolor == 'ŻÓŁTY'


def test_kolor_czerwony_dla_pewnosci_50():
    kolor = _kolor_dla_pewnosci(_gates_wszystkie_pass(), 50, [])
    assert kolor == 'CZERWONY'


def test_kolor_czerwony_dla_blokady():
    kolor = _kolor_dla_pewnosci(_gates_wszystkie_pass(), 95,
                                 [{'priorytet': 'KRYTYCZNA', 'opis': 'x'}])
    assert kolor == 'CZERWONY'


def test_kolor_czerwony_gdy_gate_fail():
    gates = _gates_wszystkie_pass()
    gates[2]['ok'] = False
    kolor = _kolor_dla_pewnosci(gates, 95, [])
    assert kolor == 'CZERWONY'


def test_najmocniejszy_argument_wybiera_najdluzszy():
    vault = _vault_pelny()
    arg = _najmocniejszy_argument(vault)
    assert arg
    # Najdłuższy ATUT_WLASNY
    assert arg['znacznik_dokumentu'] == 'D-04'  # ten miał ponadto powiazanie
    assert arg['siła'] == 'WYSOKA'


def test_najmocniejszy_argument_pusty_dla_braku_atutow():
    vault = {'rejestr_argumentow': {'lista': [], 'liczba': 0}}
    arg = _najmocniejszy_argument(vault)
    assert arg == {}


def test_normalizuj_liste_z_dict():
    assert _normalizuj_liste({'lista': [1, 2, 3], 'liczba': 3}) == [1, 2, 3]


def test_normalizuj_liste_z_listy():
    assert _normalizuj_liste([1, 2]) == [1, 2]


def test_normalizuj_liste_z_None():
    assert _normalizuj_liste(None) == []


# ─────────── Testy renderowania ───────────

def test_renderuj_md_zawiera_oceny():
    raport = {
        'sygnatura': 'I C 100/24',
        'rezim': 'cywilny',
        'profil_pisma': 'apelacja',
        'data_audytu': '2026-05-01',
        'ocena_ogolna': 'ZIELONY',
        'pewnosc_pct': 92,
        'gates': [
            {'nazwa': 'Gate 0', 'status': 'PASS', 'uwagi': ''},
        ],
        'lista_blokad': [],
        'ryzyka_nieblokujace': [],
        'co_poprawic_przed_wysylka': [],
        'co_wymaga_recznej_weryfikacji_pelnomocnika': ['Sprawdź daty'],
        'najmocniejszy_argument': {},
        'najbardziej_ryzykowny_akapit': {},
        'najprawdopodobniejszy_kontrargument_przeciwnika': {'tresc': '', 'siła': '', 'odpowiedz': ''},
        'lista_kontrolna': {'pass': 15, 'fail': 0, 'liczba_punktow': 15},
    }
    md = renderuj_md(raport)
    assert '🟢' in md
    assert 'ZIELONY' in md
    assert '92%' in md
    assert 'I C 100/24' in md


def test_renderuj_html_jest_walidnym_html():
    raport = {
        'sygnatura': 'I C 100/24',
        'rezim': 'cywilny',
        'profil_pisma': 'apelacja',
        'data_audytu': '2026-05-01',
        'ocena_ogolna': 'CZERWONY',
        'pewnosc_pct': 45,
        'gates': [
            {'nazwa': 'Gate 0', 'status': 'FAIL', 'uwagi': 'Profil niezgodny'},
        ],
        'lista_blokad': [{'priorytet': 'KRYTYCZNA',
                          'opis': 'Profil pisma nie pasuje do reżimu',
                          'gate': 'GATE_0_REZIM'}],
        'ryzyka_nieblokujace': [],
        'co_poprawic_przed_wysylka': [],
        'co_wymaga_recznej_weryfikacji_pelnomocnika': [],
        'najmocniejszy_argument': {},
        'najbardziej_ryzykowny_akapit': {},
        'najprawdopodobniejszy_kontrargument_przeciwnika': {'tresc': '', 'siła': '', 'odpowiedz': ''},
        'lista_kontrolna': {'pass': 5, 'fail': 10, 'liczba_punktow': 15},
    }
    html_str = renderuj_html(raport)
    assert html_str.startswith('<!DOCTYPE html>')
    assert '<html' in html_str
    assert '🔴' in html_str
    assert 'CZERWONY' in html_str
    assert '<style>' in html_str  # CSS embedded
    assert 'I C 100/24' in html_str
    assert html_str.rstrip().endswith('</html>')


def test_renderuj_html_escapuje_xss():
    """Wartości muszą być zhtml-escaped — chronimy przed XSS w polach."""
    raport = {
        'sygnatura': '<script>alert(1)</script>',
        'rezim': 'cywilny',
        'profil_pisma': 'pozew',
        'data_audytu': '2026-05-01',
        'ocena_ogolna': 'ZIELONY',
        'pewnosc_pct': 90,
        'gates': [],
        'lista_blokad': [],
        'ryzyka_nieblokujace': [],
        'co_poprawic_przed_wysylka': [],
        'co_wymaga_recznej_weryfikacji_pelnomocnika': [],
        'najmocniejszy_argument': {},
        'najbardziej_ryzykowny_akapit': {},
        'najprawdopodobniejszy_kontrargument_przeciwnika': {'tresc': '', 'siła': '', 'odpowiedz': ''},
        'lista_kontrolna': {'pass': 15, 'fail': 0, 'liczba_punktow': 15},
    }
    html_str = renderuj_html(raport)
    assert '<script>' not in html_str  # zostało zamienione
    assert '&lt;script&gt;' in html_str  # ale w escaped formie tak


# ─────────── Testy raport_audytowy + zapisz_raport_do_vault ───────────

def test_raport_audytowy_zielony_e2e():
    """Pełen flow: vault gotowy, gates PASS → raport ZIELONY."""
    with tempfile.TemporaryDirectory() as tmp:
        idx = DanacoIndex(tmp, 'I C 1059/25')
        # Zapisz potrzebne pola w vault
        idx.save('naglowek_sprawy', _vault_pelny()['naglowek_sprawy'])
        idx.save('draft_pisma', _vault_pelny()['draft_pisma'])
        # rejestr i macierz są już w formacie {lista: [...], liczba: N}
        for klucz, val in _vault_pelny().items():
            if klucz in ('rejestr_argumentow', 'macierz_ryzyka'):
                idx.save(klucz, val.get('lista', []))

        gates = _gates_wszystkie_pass()
        lista = _lista_15_pass()
        raport = raport_audytowy(idx, gates, lista, [],
                                  _vault_pelny()['naglowek_sprawy'],
                                  _vault_pelny()['draft_pisma'])

        assert raport['ocena_ogolna'] == 'ZIELONY'
        assert raport['pewnosc_pct'] >= 85
        assert raport['rezim'] == 'karny'
        assert raport['profil_pisma'] == 'apelacja'
        assert len(raport['lista_blokad']) == 0


def test_raport_audytowy_czerwony_z_blokada():
    """Blokada krytyczna → raport CZERWONY."""
    with tempfile.TemporaryDirectory() as tmp:
        idx = DanacoIndex(tmp, 'I C 1059/25')
        idx.save('naglowek_sprawy', _vault_pelny()['naglowek_sprawy'])
        idx.save('draft_pisma', _vault_pelny()['draft_pisma'])

        gates = _gates_wszystkie_pass()
        gates[0] = {'ok': False, 'gate': 'GATE_0_REZIM',
                    'blokada': 'KRYTYCZNA',
                    'opis': 'Profil pisma niezgodny z reżimem'}
        lista = {'liczba_punktow': 15, 'pass': 14, 'fail': 1, 'wyniki': {}}

        blokady = [{'priorytet': 'KRYTYCZNA',
                    'opis': 'Profil pisma niezgodny z reżimem',
                    'gate': 'GATE_0_REZIM'}]

        raport = raport_audytowy(idx, gates, lista, blokady,
                                  _vault_pelny()['naglowek_sprawy'],
                                  _vault_pelny()['draft_pisma'])

        assert raport['ocena_ogolna'] == 'CZERWONY'
        assert len(raport['lista_blokad']) == 1


def test_zapisz_raport_do_vault_tworzy_pliki():
    """Sprawdza że zapisanie tworzy AUDIT_REPORT.md i .html."""
    with tempfile.TemporaryDirectory() as tmp:
        idx = DanacoIndex(tmp, 'I C 1059/25')
        idx.save('naglowek_sprawy', {'sygnatura': 'I C 1059/25',
                                      'rezim': 'cywilny'})
        idx.save('draft_pisma', {'profil_pisma': 'pozew'})

        raport = {
            'sygnatura': 'I C 1059/25',
            'rezim': 'cywilny', 'profil_pisma': 'pozew',
            'data_audytu': '2026-05-01',
            'ocena_ogolna': 'ZIELONY', 'pewnosc_pct': 90,
            'gates': [], 'lista_blokad': [], 'ryzyka_nieblokujace': [],
            'co_poprawic_przed_wysylka': [],
            'co_wymaga_recznej_weryfikacji_pelnomocnika': [],
            'najmocniejszy_argument': {},
            'najbardziej_ryzykowny_akapit': {},
            'najprawdopodobniejszy_kontrargument_przeciwnika': {'tresc': '', 'siła': '', 'odpowiedz': ''},
            'lista_kontrolna': {'pass': 15, 'fail': 0, 'liczba_punktow': 15},
        }
        sciezki = zapisz_raport_do_vault(idx, raport, tmp, 'I C 1059/25')

        assert Path(sciezki['raport_md_path']).exists()
        assert Path(sciezki['raport_html_path']).exists()

        md = Path(sciezki['raport_md_path']).read_text(encoding='utf-8')
        assert 'I C 1059/25' in md
        assert 'ZIELONY' in md


if __name__ == '__main__':
    import inspect
    moduł = sys.modules[__name__]
    testy = [(n, fn) for n, fn in inspect.getmembers(moduł, inspect.isfunction)
             if n.startswith('test_')]
    print(f"=== R5 testy regresyjne ({len(testy)}) ===")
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
            print(f"  ✗ {nazwa}: BŁĄD {type(e).__name__}: {e}")
    print(f"\n{len(testy) - len(porażki)}/{len(testy)} PASS")
    sys.exit(0 if not porażki else 1)
