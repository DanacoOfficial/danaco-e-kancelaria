# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne przeglądu modułów z 10.10.2026: opłaty UKSC, opłata komornicza i terminy
miesięczne. Wartości oczekiwane pochodzą z brzmień w bazie Danaco LEX (art. 13, 19, 21 UKSC,
art. 27 ustawy o kosztach komorniczych, art. 112 KC, art. 398⁵, 407, 480² KPC, art. 55 KPK).
"""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from danaco_audit.audit import gate1_dopuszczalnosc  # noqa: E402
from danaco_audit.terminy import TERMINY_USTAWOWE, sprawdz_termin  # noqa: E402
from danaco_egzekucja.egzekucja import oblicz_oplate_komornicza  # noqa: E402
from danaco_koszty.koszty import oblicz_oplate_cywilna  # noqa: E402


@pytest.mark.parametrize('wartosc, oplata', [
    (500, 30), (500.01, 100), (1_500, 100), (3_000, 200), (4_000, 200), (5_000, 400),
    (7_500, 400), (9_000, 500), (12_000, 750), (20_000, 1_000), (20_001, 1_001),
    (100_000, 5_000), (10_000_000, 200_000),
])
def test_oplata_od_pozwu_wedlug_art_13(wartosc, oplata):
    assert oblicz_oplate_cywilna(wartosc, 'pozew')['oplata_pln'] == oplata


def test_oplata_stosunkowa_zaokraglona_w_gore_do_zlotego():
    assert oblicz_oplate_cywilna(20_010.30, 'pozew')['oplata_pln'] == 1_001


def test_zazalenie_piata_czesc_oplaty_takze_dla_malych_wartosci():
    assert oblicz_oplate_cywilna(3_000, 'zazalenie')['oplata_pln'] == 40
    assert oblicz_oplate_cywilna(400, 'zazalenie')['oplata_pln'] == 6
    assert oblicz_oplate_cywilna(20_003, 'zazalenie')['oplata_pln'] == 201


def test_sprzeciw_od_wyroku_zaocznego_polowa_oplaty():
    assert oblicz_oplate_cywilna(3_000, 'sprzeciw_zaoczny')['oplata_pln'] == 100


def test_gate1_nie_zglasza_niezgodnosci_dla_prawidlowej_oplaty_stalej():
    naglowek = {'rezim': 'cywilny', 'wartosc_przedmiotu_sporu': 3_000, 'oplata_uiszczona': 200}
    draft = {'profil_pisma': 'pozew', 'komparycja': {'oznaczenie_sadu': 'SR'}}
    wynik = gate1_dopuszczalnosc(naglowek, draft)
    assert not any('OPLATA_NIEZGODNA' in o for o in wynik.get('ostrzezenia_oplaty', []))


def test_kosztorys_strategii_uzywa_oplaty_stalej_do_20000():
    from danaco_strategia.strategia import oblicz_kosztorys
    ks = oblicz_kosztorys('cywilny', 'pozew', wartosc_przedmiotu=3_000)
    oplata = next(p for p in ks['pozycje'] if p['kategoria'] == 'Opłata sądowa od pozwu')
    assert oplata['kwota_min'] == 200
    apel = oblicz_kosztorys('cywilny', 'apelacja', wartosc_przedmiotu=1_000)
    assert next(p for p in apel['pozycje'] if p['kategoria'] == 'Opłata od apelacji')['kwota_min'] == 100


def test_oplata_komornicza_bez_minimum_i_maksimum():
    assert oblicz_oplate_komornicza(1_000)['oplata_szacowana'] == 100
    assert oblicz_oplate_komornicza(2_000_000)['oplata_szacowana'] == 200_000
    with pytest.raises(Exception):
        oblicz_oplate_komornicza(-1)


@pytest.mark.parametrize('profil, rezim, zdarzenie, uplyw', [
    ('skarga_kasacyjna', 'cywilny', '2026-12-31', '2027-02-28'),
    ('skarga_kasacyjna', 'cywilny', '2026-12-01', '2027-02-01'),
    ('odwolanie', 'ubezpieczeniowy', '2026-01-31', '2026-02-28'),
    ('subsydiarny_akt_oskarzenia', 'karny', '2026-03-31', '2026-04-30'),
    ('zarzuty_nakaz', 'cywilny', '2026-05-15', '2026-06-15'),
    ('skarga_o_wznowienie', 'cywilny', '2026-11-30', '2027-02-28'),
])
def test_termin_miesieczny_wedlug_art_112_kc(profil, rezim, zdarzenie, uplyw):
    wynik = sprawdz_termin(profil, rezim, data_zdarzenia=zdarzenie, dzis='2026-01-01')
    assert wynik['uplywa_dnia'] == uplyw


def test_skarga_kasacyjna_wniesiona_w_ostatnim_dniu_dwoch_miesiecy_nie_jest_spozniona():
    wynik = sprawdz_termin('skarga_kasacyjna', 'cywilny',
                           data_zdarzenia='2026-12-01', data_wniesienia='2027-02-01')
    assert wynik['ok'] and not wynik['przekroczony']


@pytest.mark.parametrize('profil, rezim', [
    (p, r) for (p, r), spec in TERMINY_USTAWOWE.items() if not spec.get('dni') and not spec.get('miesiace')
])
def test_termin_nieoznaczony_nie_konczy_sie_wyjatkiem(profil, rezim):
    wynik = sprawdz_termin(profil, rezim, data_zdarzenia='2026-03-02', data_wniesienia='2027-03-02')
    assert wynik['ok'] and 'uplywa_dnia' not in wynik


def test_gate1_z_terminem_nieoznaczonym_nie_przerywa_audytu():
    naglowek = {'rezim': 'cywilny', 'data_zdarzenia_terminowego': '2026-03-02'}
    draft = {'profil_pisma': 'zarzuty_egzekucyjne', 'komparycja': {'oznaczenie_sadu': 'SR'}}
    assert gate1_dopuszczalnosc(naglowek, draft)['ok']


def test_wigilia_dniem_wolnym_od_2025():
    from datetime import date
    from danaco_audit.terminy import _swieta_polska
    assert date(2026, 12, 24) in _swieta_polska(2026)
    assert date(2024, 12, 24) not in _swieta_polska(2024)


def test_gate1_odwolanie_administracyjne_bez_oplaty():
    naglowek = {'rezim': 'administracyjny'}
    draft = {'profil_pisma': 'odwolanie', 'komparycja': {'oznaczenie_sadu': 'SKO'}}
    wynik = gate1_dopuszczalnosc(naglowek, draft)
    assert not any('OPLATA' in o for o in wynik.get('ostrzezenia_oplaty', []))


def test_gate1_skarga_wsa_wymaga_wpisu():
    naglowek = {'rezim': 'administracyjny'}
    draft = {'profil_pisma': 'skarga_wsa', 'komparycja': {'oznaczenie_sadu': 'WSA'}}
    wynik = gate1_dopuszczalnosc(naglowek, draft)
    assert any('OPLATA_NIEPODANA' in o for o in wynik.get('ostrzezenia_oplaty', []))
