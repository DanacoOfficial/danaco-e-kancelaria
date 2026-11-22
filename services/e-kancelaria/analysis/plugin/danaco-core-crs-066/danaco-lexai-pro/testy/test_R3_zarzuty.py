# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne R3 — DanacoZarzuty.

Pokrycie: 6 reżimów × walidacja typów + duplikaty + integracja z vault.
"""

import sys
import tempfile
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(ENGINE / 'skrypty'))

from danaco_zarzuty.zarzuty import (
    TYPY_ZARZUTOW,
    PROFILE_ZASKARZENIOWE,
    MIN_FRAGMENT_WYROKU,
    MIN_WPLYW_NA_WYNIK,
    ZarzutyError,
    waliduj_zarzut,
    waliduj_liste_zarzutow,
    uruchom_zarzuty,
    _waliduj_format_przepisu,
    _norm_typ,
    _podobienstwo_ratio,
)
from danaco_index.index import DanacoIndex


# ─────────── Testy katalogu typów ───────────

def test_karny_ma_5_typow():
    """art. 438 KPK ma 5 podstaw odwoławczych."""
    assert len(TYPY_ZARZUTOW['karny']) == 5


def test_cywilny_ma_4_typy():
    """art. 368 § 1 KPC ma 4 podstawy."""
    assert len(TYPY_ZARZUTOW['cywilny']) == 4


def test_administracyjny_ma_2_typy():
    """art. 174 PPSA ma 2 podstawy."""
    assert len(TYPY_ZARZUTOW['administracyjny']) == 2


def test_wszystkie_rezimy_obsluzone():
    for rez in ('cywilny', 'karny', 'administracyjny',
                 'pracowniczy', 'ubezpieczeniowy', 'podatkowy'):
        assert rez in TYPY_ZARZUTOW, f"Brak typów dla reżimu {rez}"


def test_kazdy_typ_ma_podstawe():
    for rez, typy in TYPY_ZARZUTOW.items():
        for typ_id, typ_def in typy.items():
            assert typ_def.get('podstawa'), (
                f"Brak podstawy prawnej dla {rez}/{typ_id}"
            )


# ─────────── Testy walidacji formatu przepisu ───────────

def test_format_przepisu_kk_ok():
    assert _waliduj_format_przepisu('art. 286 § 1 KK')


def test_format_przepisu_kpk_ok():
    assert _waliduj_format_przepisu('art. 410 KPK')


def test_format_przepisu_z_pkt_ok():
    assert _waliduj_format_przepisu('art. 438 pkt 2 KPK')


def test_format_przepisu_ppsa_ok():
    assert _waliduj_format_przepisu('art. 174 pkt 1 PPSA')


def test_format_przepisu_konstytucja_ok():
    assert _waliduj_format_przepisu('art. 45 ust. 1 Konstytucja RP')


def test_format_przepisu_zly_brak_aktu():
    assert not _waliduj_format_przepisu('art. 286 § 1')


def test_format_przepisu_zly_brak_numeru():
    assert not _waliduj_format_przepisu('art. KK')


def test_format_przepisu_pusty():
    assert not _waliduj_format_przepisu('')


# ─────────── Testy walidacji pojedynczego zarzutu ───────────

def _zarzut_karny_poprawny():
    return {
        'typ': 'OBRAZA_PRAWA_PROCESOWEGO',
        'przepis': 'art. 410 KPK',
        'fragment_wyroku': (
            'Sąd I instancji nie wziął pod uwagę treści korespondencji '
            'e-mailowej z dnia 15.03.2024 r., na której obwiniony przedstawiał '
            'realne plany realizacji umowy.'
        ),
        'wplyw_na_wynik': (
            'Pominięcie tej korespondencji miało wpływ na ustalenie zamiaru '
            'oszukania pokrzywdzonego — gdyby sąd uwzględnił treść mailowych '
            'planów realizacji umowy, ustalenie o świadomości obwinionego co '
            'do niemożności wykonania zobowiązania nie mogłoby zostać poczynione.'
        ),
        'dowod_lub_argument': 'D-05 — zestawienie korespondencji e-mailowej',
    }


def test_zarzut_poprawny_brak_problemow():
    z = _zarzut_karny_poprawny()
    problemy = waliduj_zarzut(z, 'karny', 1)
    assert problemy == [], f"Oczekiwano OK, otrzymano: {problemy}"


def test_zarzut_brak_typu():
    z = _zarzut_karny_poprawny()
    z.pop('typ')
    problemy = waliduj_zarzut(z, 'karny', 1)
    assert any('typ' in p.lower() for p in problemy)


def test_zarzut_zly_typ_dla_rezimu():
    z = _zarzut_karny_poprawny()
    z['typ'] = 'NARUSZENIE_PRAWA_MATERIALNEGO'  # to jest cywilny
    # w karny mamy OBRAZA_PRAWA_MATERIALNEGO (nie NARUSZENIE)
    problemy = waliduj_zarzut(z, 'karny', 1)
    assert any('niedopuszczalny' in p.lower() for p in problemy)


def test_zarzut_fragment_za_krotki():
    z = _zarzut_karny_poprawny()
    z['fragment_wyroku'] = 'Krótki cytat.'  # < 50 znaków
    problemy = waliduj_zarzut(z, 'karny', 1)
    assert any('fragment' in p.lower() for p in problemy)


def test_zarzut_brak_wplywu_dla_procesowego():
    z = _zarzut_karny_poprawny()
    z['wplyw_na_wynik'] = 'Krótkie.'  # < 100 znaków, ale typ procesowy
    problemy = waliduj_zarzut(z, 'karny', 1)
    assert any('wplyw' in p.lower() or 'wpływ' in p.lower() for p in problemy)


def test_zarzut_materialny_nie_wymaga_wplywu():
    """OBRAZA_PRAWA_MATERIALNEGO (438 pkt 1 KPK) nie wymaga wykazania wpływu."""
    z = _zarzut_karny_poprawny()
    z['typ'] = 'OBRAZA_PRAWA_MATERIALNEGO'
    z['przepis'] = 'art. 286 § 1 KK'
    z['wplyw_na_wynik'] = ''  # nie wymagany
    z['dowod_lub_argument'] = 'Brak znamion oszustwa — szczegóły w D-04'
    problemy = waliduj_zarzut(z, 'karny', 1)
    assert problemy == [], f"Oczekiwano OK (mat. nie wymaga wpływu), otrzymano: {problemy}"


def test_zarzut_zly_format_przepisu():
    z = _zarzut_karny_poprawny()
    z['przepis'] = '286 KK'  # brak "art."
    problemy = waliduj_zarzut(z, 'karny', 1)
    assert any('przepis' in p.lower() for p in problemy)


def test_zarzut_brak_dowodu():
    z = _zarzut_karny_poprawny()
    z['dowod_lub_argument'] = ''
    problemy = waliduj_zarzut(z, 'karny', 1)
    assert any('dow' in p.lower() for p in problemy)


# ─────────── Testy reżimu cywilnego ───────────

def test_zarzut_cywilny_naruszenie_proceduralne():
    z = {
        'typ': 'NARUSZENIE_PRAWA_PROCESOWEGO',
        'przepis': 'art. 233 § 1 KPC',
        'fragment_wyroku': (
            'Sąd dokonał oceny zeznań świadka X bez uwzględnienia '
            'sprzeczności z dokumentami wskazanymi przez stronę.'
        ),
        'wplyw_na_wynik': (
            'Naruszenie zasady swobodnej oceny dowodów miało istotny wpływ '
            'na wynik sprawy — gdyby sąd skonfrontował zeznania z dokumentami '
            'D-04 i D-07, ustalenie o niewiedzy pozwanego nie mogłoby zostać '
            'poczynione.'
        ),
        'dowod_lub_argument': 'Dokumenty D-04, D-07 oraz protokół posiedzenia z 12.03.2024 r.',
    }
    assert waliduj_zarzut(z, 'cywilny', 1) == []


# ─────────── Testy reżimu administracyjnego ───────────

def test_zarzut_administracyjny_174_ppsa():
    z = {
        'typ': 'NARUSZENIE_PRZEPISOW_POSTEPOWANIA',
        'przepis': 'art. 174 pkt 2 PPSA',
        'fragment_wyroku': (
            'WSA pominął zarzut skarżącego co do braku zawiadomienia o terminie '
            'rozprawy na adres pełnomocnika.'
        ),
        'wplyw_na_wynik': (
            'Pominięcie tego zarzutu mogło istotnie wpłynąć na wynik sprawy — '
            'pełnomocnik nie miał możliwości przedstawienia argumentów '
            'merytorycznych, co naruszyło prawo do obrony i zasadę '
            'kontradyktoryjności postępowania administracyjnosądowego.'
        ),
        'dowod_lub_argument': 'Pełnomocnictwo z dnia 03.01.2024 r. + brak ZPO w aktach.',
    }
    assert waliduj_zarzut(z, 'administracyjny', 1) == []


# ─────────── Testy duplikatów ───────────

def test_duplikat_zarzutow_blokowany():
    z1 = _zarzut_karny_poprawny()
    z2 = _zarzut_karny_poprawny()  # identyczny
    problemy = waliduj_liste_zarzutow([z1, z2], 'karny')
    assert any('niemal identyczne' in p or 'duplikat' in p.lower() or '>80' in p
                for p in problemy)


def test_rozne_zarzuty_nie_duplikaty():
    z1 = _zarzut_karny_poprawny()
    z2 = _zarzut_karny_poprawny()
    z2['fragment_wyroku'] = (
        'Zupełnie inny cytat o pominięciu zeznań świadka i braku weryfikacji '
        'twierdzeń pokrzywdzonego — to inny zarzut materialny dotyczący '
        'innego elementu wyroku.'
    )
    problemy = waliduj_liste_zarzutow([z1, z2], 'karny')
    # Nie powinno być błędu o duplikacie
    assert not any('niemal identyczne' in p or '>80' in p for p in problemy)


def test_pusta_lista_zarzutow_blokowana():
    problemy = waliduj_liste_zarzutow([], 'karny')
    assert any('brak' in p.lower() and 'zarzut' in p.lower() for p in problemy)


# ─────────── Testy normalizacji ───────────

def test_norm_typ_z_spacjami():
    assert _norm_typ('obraza prawa materialnego') == 'OBRAZA_PRAWA_MATERIALNEGO'


def test_norm_typ_z_myslnikami():
    assert _norm_typ('Obraza-Prawa-Procesowego') == 'OBRAZA_PRAWA_PROCESOWEGO'


def test_norm_typ_juz_kanoniczny():
    assert _norm_typ('OBRAZA_PRAWA_MATERIALNEGO') == 'OBRAZA_PRAWA_MATERIALNEGO'


# ─────────── Testy uruchom_zarzuty (integracja z vault) ───────────

def test_uruchom_zarzuty_aktywuje_dla_apelacji():
    with tempfile.TemporaryDirectory() as tmp:
        idx = DanacoIndex(tmp, 'II K 9999/26')
        idx.save('naglowek_sprawy', {
            'sygnatura': 'II K 9999/26', 'rezim': 'karny',
            'rola_strony': 'oskarżony', 'cel_procesowy': 'uchylenie',
            'tryb_pracy': 'BOOTSTRAP',
        })
        idx.save('draft_pisma', {'profil_pisma': 'apelacja'})

        wynik = uruchom_zarzuty(tmp, 'II K 9999/26',
                                  zarzuty=[_zarzut_karny_poprawny()])
        assert wynik['ok'] is True
        assert wynik['aktywny'] is True
        assert wynik['liczba_zarzutow'] == 1


def test_uruchom_zarzuty_pomija_dla_pozwu():
    """Pozew nie aktywuje DanacoZarzuty."""
    with tempfile.TemporaryDirectory() as tmp:
        idx = DanacoIndex(tmp, 'I C 100/26')
        idx.save('naglowek_sprawy', {
            'sygnatura': 'I C 100/26', 'rezim': 'cywilny',
            'rola_strony': 'powód', 'cel_procesowy': 'zasądzenie',
            'tryb_pracy': 'BOOTSTRAP',
        })
        idx.save('draft_pisma', {'profil_pisma': 'pozew'})

        wynik = uruchom_zarzuty(tmp, 'I C 100/26',
                                  zarzuty=[_zarzut_karny_poprawny()])
        assert wynik['ok'] is True
        assert wynik['aktywny'] is False


def test_uruchom_zarzuty_zlapanie_problemu():
    """Zarzut z błędami → ZarzutyError."""
    with tempfile.TemporaryDirectory() as tmp:
        idx = DanacoIndex(tmp, 'II K 9999/26')
        idx.save('naglowek_sprawy', {
            'sygnatura': 'II K 9999/26', 'rezim': 'karny',
            'rola_strony': 'oskarżony', 'cel_procesowy': 'uchylenie',
            'tryb_pracy': 'BOOTSTRAP',
        })
        idx.save('draft_pisma', {'profil_pisma': 'apelacja'})

        zly = _zarzut_karny_poprawny()
        zly['fragment_wyroku'] = 'krótkie'  # < 50 znaków

        try:
            uruchom_zarzuty(tmp, 'II K 9999/26', zarzuty=[zly])
            assert False, "Powinno rzucić ZarzutyError"
        except ZarzutyError as e:
            assert 'fragment' in str(e).lower()


def test_uruchom_zarzuty_zlicza_typy():
    with tempfile.TemporaryDirectory() as tmp:
        idx = DanacoIndex(tmp, 'II K 9999/26')
        idx.save('naglowek_sprawy', {
            'sygnatura': 'II K 9999/26', 'rezim': 'karny',
            'rola_strony': 'oskarżony', 'cel_procesowy': 'uchylenie',
            'tryb_pracy': 'BOOTSTRAP',
        })
        idx.save('draft_pisma', {'profil_pisma': 'apelacja'})

        z_proc = _zarzut_karny_poprawny()  # OBRAZA_PRAWA_PROCESOWEGO
        z_mat = _zarzut_karny_poprawny()
        z_mat['typ'] = 'OBRAZA_PRAWA_MATERIALNEGO'
        z_mat['przepis'] = 'art. 286 § 1 KK'
        z_mat['fragment_wyroku'] = 'Sąd przyjął kwalifikację oszustwa, mimo braku znamion w postaci zamiaru wprowadzenia w błąd.'
        z_mat['wplyw_na_wynik'] = ''
        z_mat['dowod_lub_argument'] = 'Brak dowodu na świadomość niemożności realizacji'

        wynik = uruchom_zarzuty(tmp, 'II K 9999/26', zarzuty=[z_proc, z_mat])
        assert wynik['liczba_zarzutow'] == 2
        assert wynik['liczba_materialnych'] == 1
        assert wynik['liczba_procesowych'] == 1


if __name__ == '__main__':
    import inspect
    moduł = sys.modules[__name__]
    testy = [(n, fn) for n, fn in inspect.getmembers(moduł, inspect.isfunction)
             if n.startswith('test_')]
    print(f"=== R3 testy ({len(testy)}) ===")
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
