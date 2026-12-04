# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy DanacoProc — walidator procedury (Sesja S4, Danaco LexAI Pro 8.3.5).

Pokrywa:
- Mapa forum: 11 SA + 46 SO + 16 WSA + NSA + SN
- Właściwość rzeczowa (KPC art. 17, KPK art. 24-25, PPSA art. 13)
- Właściwość miejscowa (KPC art. 27/34/35/38/46, KPK art. 31)
- Dopuszczalność środka (mapa profil ↔ reżim)
- Walidator wstępny PROC po DanacoBrief
"""

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


# ─── Mapa forum ──────────────────────────────────────────────────────────────

class TestMapaForum:
    """Mapa struktury sądowej Polski jest kompletna i spójna."""

    def test_S4_01_mapa_forum_wczytuje_sie(self):
        from danaco_proc.proc import wczytaj_mape_forum
        mapa = wczytaj_mape_forum()
        assert 'sady_apelacyjne' in mapa
        assert 'sady_okregowe' in mapa
        assert 'wsa' in mapa

    def test_S4_02_jest_11_sadow_apelacyjnych(self):
        from danaco_proc.proc import wczytaj_mape_forum
        mapa = wczytaj_mape_forum()
        assert len(mapa['sady_apelacyjne']) == 11

    def test_S4_03_jest_16_wsa(self):
        from danaco_proc.proc import wczytaj_mape_forum
        mapa = wczytaj_mape_forum()
        # 16 województw, ale w bazie zliczamy tylko klucze WSA_*
        wsa_keys = [k for k in mapa['wsa'].keys() if k.startswith('WSA_')]
        assert len(wsa_keys) == 16

    def test_S4_04_kazdy_SO_ma_apelacje(self):
        from danaco_proc.proc import wczytaj_mape_forum
        mapa = wczytaj_mape_forum()
        for so_id, so in mapa['sady_okregowe'].items():
            assert so.get('apelacja'), f"{so_id} bez apelacji"
            assert so['apelacja'] in mapa['sady_apelacyjne'], \
                f"{so_id} wskazuje na nieistniejącą apelację: {so['apelacja']}"

    def test_S4_05_SO_bielsko_biala_w_apelacji_katowickiej(self):
        from danaco_proc.proc import wczytaj_mape_forum
        mapa = wczytaj_mape_forum()
        assert 'SO_BIELSKO_BIALA' in mapa['sady_okregowe']
        assert mapa['sady_okregowe']['SO_BIELSKO_BIALA']['apelacja'] == 'SA_KATOWICE'


# ─── Właściwość rzeczowa ─────────────────────────────────────────────────────

class TestWlasciwoscRzeczowa:
    """Algorytm ustalania właściwości SR/SO/SA/SN/WSA/NSA."""

    def test_S4_06_pozew_cywilny_do_100k_to_SR(self):
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa
        wynik = ustal_wlasciwosc_rzeczowa('cywilny', 'pozew', wartosc_przedmiotu=50_000)
        assert wynik['szczebel'] == 'SR'
        assert 'KPC' in wynik['podstawa_prawna']
        assert wynik['pewnosc'] == 'WYSOKA'

    def test_S4_07_pozew_cywilny_powyzej_100k_to_SO(self):
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa
        wynik = ustal_wlasciwosc_rzeczowa('cywilny', 'pozew', wartosc_przedmiotu=250_000)
        assert wynik['szczebel'] == 'SO'
        assert 'KPC' in wynik['podstawa_prawna']

    def test_S4_08_rozwod_zawsze_SO(self):
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa
        wynik = ustal_wlasciwosc_rzeczowa(
            'cywilny', 'pozew',
            wartosc_przedmiotu=10_000,  # niska, ale rozwód → SO
            typ_sprawy='rozwód',
        )
        assert wynik['szczebel'] == 'SO'

    def test_S4_09_skarga_wsa_to_WSA(self):
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa
        wynik = ustal_wlasciwosc_rzeczowa('administracyjny', 'skarga_wsa')
        assert wynik['szczebel'] == 'WSA'
        assert 'PPSA' in wynik['podstawa_prawna']

    def test_S4_10_skarga_kasacyjna_admin_to_NSA(self):
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa
        wynik = ustal_wlasciwosc_rzeczowa('administracyjny', 'skarga_kasacyjna')
        assert wynik['szczebel'] == 'NSA'

    def test_S4_11_skarga_kasacyjna_karna_to_SN(self):
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa
        wynik = ustal_wlasciwosc_rzeczowa('karny', 'skarga_kasacyjna')
        assert wynik['szczebel'] == 'SN'

    def test_S4_12_zabojstwo_to_SO_pierwsza_instancja(self):
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa
        wynik = ustal_wlasciwosc_rzeczowa('karny', 'wniosek', typ_czynu='art. 148 k.k.')
        assert wynik['szczebel'] == 'SO'
        assert 'art. 25' in wynik['podstawa_prawna']

    def test_S4_13_brak_wartosci_zwraca_NIEUSTALONY(self):
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa
        wynik = ustal_wlasciwosc_rzeczowa('cywilny', 'pozew')
        assert wynik['szczebel'] == 'NIEUSTALONY'
        assert wynik['pewnosc'] == 'NISKA'


# ─── Właściwość miejscowa ────────────────────────────────────────────────────

class TestWlasciwoscMiejscowa:
    """Algorytm ustalania miejscowości sądu."""

    def test_S4_14_wlasciwosc_ogolna_cywilna(self):
        from danaco_proc.proc import ustal_wlasciwosc_miejscowa
        wynik = ustal_wlasciwosc_miejscowa(
            'cywilny', 'pozew',
            miejsce_zamieszkania_pozwanego='Cieszyn',
        )
        assert 'ogólna' in wynik['kryterium']
        assert wynik['miejscowosc'] == 'Cieszyn'
        assert 'art. 27' in wynik['podstawa_prawna']

    def test_S4_15_wlasciwosc_przemienna_delikt(self):
        from danaco_proc.proc import ustal_wlasciwosc_miejscowa
        wynik = ustal_wlasciwosc_miejscowa(
            'cywilny', 'pozew',
            miejsce_zamieszkania_pozwanego='Warszawa',
            miejsce_zdarzenia='Bielsko-Biała',
        )
        assert 'ogólna' in wynik['kryterium']
        assert 'alternatywy' in wynik
        assert any('przemienna' in a['kryterium'] for a in wynik['alternatywy'])
        assert any('art. 35' in a['podstawa_prawna'] for a in wynik['alternatywy'])

    def test_S4_16_wlasciwosc_wylaczna_nieruchomosc(self):
        from danaco_proc.proc import ustal_wlasciwosc_miejscowa
        wynik = ustal_wlasciwosc_miejscowa(
            'cywilny', 'pozew',
            miejsce_zamieszkania_pozwanego='Warszawa',
            miejsce_polozenia_nieruchomosci='Cieszyn',
            wlasciwosc_wylaczna=True,
        )
        assert wynik['kryterium'] == 'wyłączna'
        assert wynik['miejscowosc'] == 'Cieszyn'
        assert 'art. 38' in wynik['podstawa_prawna']

    def test_S4_17_umowa_prorogacyjna_pierwszenstwo(self):
        from danaco_proc.proc import ustal_wlasciwosc_miejscowa
        wynik = ustal_wlasciwosc_miejscowa(
            'cywilny', 'pozew',
            miejsce_zamieszkania_pozwanego='Cieszyn',
            umowa_prorogacyjna='Warszawa',
        )
        assert 'umowna' in wynik['kryterium']
        assert wynik['miejscowosc'] == 'Warszawa'
        assert 'art. 46' in wynik['podstawa_prawna']

    def test_S4_18_karna_miejsce_zdarzenia(self):
        from danaco_proc.proc import ustal_wlasciwosc_miejscowa
        wynik = ustal_wlasciwosc_miejscowa(
            'karny', 'wniosek',
            miejsce_zdarzenia='Cieszyn',
        )
        assert 'popełnienia' in wynik['kryterium']
        assert wynik['miejscowosc'] == 'Cieszyn'
        assert 'art. 31' in wynik['podstawa_prawna']

    def test_S4_19_administracyjna_siedziba_organu(self):
        from danaco_proc.proc import ustal_wlasciwosc_miejscowa
        wynik = ustal_wlasciwosc_miejscowa(
            'administracyjny', 'skarga_wsa',
            siedziba_organu='Katowice',
        )
        assert 'organu' in wynik['kryterium']
        assert wynik['miejscowosc'] == 'Katowice'

    def test_S4_20_brak_danych_zwraca_NIEUSTALONA(self):
        from danaco_proc.proc import ustal_wlasciwosc_miejscowa
        wynik = ustal_wlasciwosc_miejscowa('cywilny', 'pozew')
        assert wynik['miejscowosc'] == 'NIEUSTALONA'
        assert wynik['pewnosc'] == 'NISKA'


# ─── Dopuszczalność środka ───────────────────────────────────────────────────

class TestDopuszczalnoscSrodka:
    """Sprawdza dopuszczalność profilu pisma w reżimie."""

    def test_S4_21_pozew_w_karny_blokowany(self):
        from danaco_proc.proc import waliduj_dopuszczalnosc_srodka
        problemy = waliduj_dopuszczalnosc_srodka('pozew', 'karny')
        assert any(p['kod'] == 'PROFIL_NIEDOPUSZCZALNY' for p in problemy)

    def test_S4_22_apelacja_w_kazdym_rezimie_OK(self):
        from danaco_proc.proc import waliduj_dopuszczalnosc_srodka
        for rezim in ['cywilny', 'karny', 'administracyjny', 'pracowniczy']:
            problemy = waliduj_dopuszczalnosc_srodka('apelacja', rezim)
            assert problemy == [], f"Apelacja powinna być dopuszczalna w {rezim}"

    def test_S4_23_skarga_wsa_tylko_administracyjna_lub_podatkowa(self):
        from danaco_proc.proc import waliduj_dopuszczalnosc_srodka
        assert waliduj_dopuszczalnosc_srodka('skarga_wsa', 'administracyjny') == []
        assert waliduj_dopuszczalnosc_srodka('skarga_wsa', 'podatkowy') == []
        problemy = waliduj_dopuszczalnosc_srodka('skarga_wsa', 'cywilny')
        assert any(p['kod'] == 'PROFIL_NIEDOPUSZCZALNY' for p in problemy)

    def test_S4_24_subsydiarny_akt_oskarzenia_tylko_karny(self):
        from danaco_proc.proc import waliduj_dopuszczalnosc_srodka
        assert waliduj_dopuszczalnosc_srodka('subsydiarny_akt_oskarzenia', 'karny') == []
        problemy = waliduj_dopuszczalnosc_srodka('subsydiarny_akt_oskarzenia', 'cywilny')
        assert any(p['kod'] == 'PROFIL_NIEDOPUSZCZALNY' for p in problemy)


# ─── Walidator wstępny PROC ──────────────────────────────────────────────────

class TestWalidatorProcWstepny:
    """Walidacja wstępna po DanacoBrief, przed Compas."""

    def test_S4_25_pozew_cywilny_z_danymi_OK(self):
        from danaco_proc.proc import waliduj_proc_wstepny
        naglowek = {
            'rezim': 'cywilny',
            'profil_pisma': 'pozew',
            'wartosc_przedmiotu_sporu': 50_000,
            'miejsce_zamieszkania_pozwanego': 'Cieszyn',
        }
        problemy = waliduj_proc_wstepny(naglowek)
        assert problemy == []

    def test_S4_26_pozew_w_karny_blokowany(self):
        from danaco_proc.proc import waliduj_proc_wstepny
        naglowek = {'rezim': 'karny', 'profil_pisma': 'pozew'}
        problemy = waliduj_proc_wstepny(naglowek)
        assert any('PROC_BLOK' in p for p in problemy)

    def test_S4_27_pozew_bez_danych_wlasciwosci_ostrzezenie(self):
        from danaco_proc.proc import waliduj_proc_wstepny
        naglowek = {'rezim': 'cywilny', 'profil_pisma': 'pozew'}
        problemy = waliduj_proc_wstepny(naglowek)
        assert any('BRAK_KRYTERIOW_WLASCIWOSCI' in p for p in problemy)
        assert any('BRAK_WPS' in p for p in problemy)

    def test_S4_28_skarga_wsa_bez_organu_ostrzezenie(self):
        from danaco_proc.proc import waliduj_proc_wstepny
        naglowek = {'rezim': 'administracyjny', 'profil_pisma': 'skarga_wsa'}
        problemy = waliduj_proc_wstepny(naglowek)
        assert any('BRAK_SIEDZIBY_ORGANU' in p for p in problemy)
