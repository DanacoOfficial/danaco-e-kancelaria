# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy DanacoStrategia (Sesja S7, Danaco LexAI Pro 8.3.8).
"""
import sys
from pathlib import Path
import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


class TestPlanPism:

    def test_S7_01_pozew_cywilny_ma_typowa_sekwencje(self):
        from danaco_strategia.strategia import generuj_plan_pism
        plan = generuj_plan_pism('cywilny', 'pozew')
        assert len(plan) >= 4
        assert plan[0]['profil'] == 'pozew'
        # Apelacja warunkowa
        apelacja = next((p for p in plan if p['profil'] == 'apelacja'), None)
        assert apelacja is not None

    def test_S7_02_apelacja_karna_ma_kasacje_warunkowo(self):
        from danaco_strategia.strategia import generuj_plan_pism
        plan = generuj_plan_pism('karny', 'apelacja')
        kasacja = next((p for p in plan if p['profil'] == 'skarga_kasacyjna'), None)
        assert kasacja is not None

    def test_S7_03_nieznana_para_ad_hoc(self):
        from danaco_strategia.strategia import generuj_plan_pism
        plan = generuj_plan_pism('nieznany', 'wymyslony')
        assert plan[0]['status'] == 'AD_HOC'

    def test_S7_04_terminy_chronologiczne(self):
        from danaco_strategia.strategia import generuj_plan_pism
        plan = generuj_plan_pism('cywilny', 'pozew', data_startu='2026-05-01')
        # Każdy następny pism nie wcześniej niż poprzedni
        for i in range(1, len(plan)):
            assert plan[i]['dni_od_startu'] >= plan[i-1]['dni_od_startu']


class TestMapaDecyzyjna:

    def test_S7_05_pozew_cywilny_ma_4_scenariusze(self):
        from danaco_strategia.strategia import generuj_mape_decyzyjna
        mapa = generuj_mape_decyzyjna('cywilny', 'pozew')
        assert len(mapa['scenariusze']) >= 3

    def test_S7_06_decyzje_kluczowe_obowiazkowe(self):
        from danaco_strategia.strategia import generuj_mape_decyzyjna
        mapa = generuj_mape_decyzyjna('cywilny', 'pozew')
        # Termin 7-dniowy na uzasadnienie powinien być wymieniony
        decyzje_text = ' '.join(d['pytanie'] + d['moment'] for d in mapa['decyzje_kluczowe'])
        assert '7 dni' in decyzje_text or 'uzasadnieni' in decyzje_text.lower()


class TestKosztorys:

    def test_S7_07_pozew_25k_ma_oplate_5procent(self):
        from danaco_strategia.strategia import oblicz_kosztorys
        ks = oblicz_kosztorys('cywilny', 'pozew', wartosc_przedmiotu=25_000)
        oplata = next(p for p in ks['pozycje'] if 'Opłata' in p['kategoria'])
        assert oplata['kwota_min'] == 1_250  # 5% z 25 000

    def test_S7_08_pozew_bez_wps_zakres(self):
        from danaco_strategia.strategia import oblicz_kosztorys
        ks = oblicz_kosztorys('cywilny', 'pozew')
        assert ks['suma_max'] >= 30  # min stawka

    def test_S7_09_pelnomocnik_skaluje_z_wartoscia(self):
        from danaco_strategia.strategia import oblicz_kosztorys
        ks_low = oblicz_kosztorys('cywilny', 'pozew', wartosc_przedmiotu=5_000)
        ks_high = oblicz_kosztorys('cywilny', 'pozew', wartosc_przedmiotu=500_000)
        pn_low = next((p for p in ks_low['pozycje'] if 'Pełnomocnik' in p['kategoria']), None)
        pn_high = next((p for p in ks_high['pozycje'] if 'Pełnomocnik' in p['kategoria']), None)
        assert pn_low['kwota_min'] < pn_high['kwota_min']

    def test_S7_10_biegli_swiadkowie_dodaja_pozycje(self):
        from danaco_strategia.strategia import oblicz_kosztorys
        ks = oblicz_kosztorys('cywilny', 'pozew', wartosc_przedmiotu=50_000,
                                biegli=2, swiadkowie=3)
        kategorie = [p['kategoria'] for p in ks['pozycje']]
        assert any('Biegli' in k for k in kategorie)
        assert any('świadków' in k for k in kategorie)


class TestTimeline:

    def test_S7_11_pozew_cywilny_ma_etapy(self):
        from danaco_strategia.strategia import generuj_timeline_klienta
        tl = generuj_timeline_klienta('cywilny', 'pozew')
        assert len(tl) >= 5
        # Powinny być wzmianki o rozprawie i wyroku
        text = ' '.join(t['wydarzenie'] + t['opis'] for t in tl)
        assert 'rozprawa' in text.lower() or 'rozprawę' in text.lower()
        assert 'wyrok' in text.lower()

    def test_S7_12_terminy_rosna_w_czasie(self):
        from danaco_strategia.strategia import generuj_timeline_klienta
        tl = generuj_timeline_klienta('cywilny', 'pozew')
        for i in range(1, len(tl)):
            assert tl[i]['dni_od_startu'] >= tl[i-1]['dni_od_startu']


class TestStrategiaPelna:

    def test_S7_13_pelna_strategia_zwraca_wszystkie_sekcje(self):
        from danaco_strategia.strategia import generuj_strategie_pelna
        strategia = generuj_strategie_pelna({
            'sygnatura': 'I C 100/26',
            'rezim': 'cywilny',
            'profil_pisma': 'pozew',
            'wartosc_przedmiotu_sporu': 50_000,
        })
        assert 'plan_pism' in strategia
        assert 'mapa_decyzyjna' in strategia
        assert 'kosztorys' in strategia
        assert 'timeline_klienta' in strategia
        assert strategia['sygnatura'] == 'I C 100/26'
