# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy DanacoEgzekucja (Sesja S11, Danaco LexAI Pro 8.3.11)."""
import sys
from pathlib import Path
import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


class TestKlauzulaWykonalnosci:

    def test_S11_01_wniosek_o_klauzule_struktura(self):
        from danaco_egzekucja.egzekucja import generuj_wniosek_o_klauzule
        wniosek = generuj_wniosek_o_klauzule(
            sygnatura_oryginalna='I C 100/24',
            sad_oryginalny='Sąd Rejonowy w Cieszynie',
            wierzyciel='Jan Kowalski',
            dluznik='Spółka X sp. z o.o.',
        )
        assert 'KLAUZUL' in wniosek['tytul_dokumentu']
        assert wniosek['sygnatura_pierwotna'] == 'I C 100/24'
        assert 'art. 776' in wniosek['podstawa_prawna']

    def test_S11_02_wniosek_zawiera_oplate(self):
        from danaco_egzekucja.egzekucja import generuj_wniosek_o_klauzule
        wniosek = generuj_wniosek_o_klauzule('X', 'Y', 'A', 'B')
        assert '50 zł' in wniosek['oplata']
        assert 'art. 71 pkt 1 UKSC' in wniosek['oplata']


class TestWniosekEgzekucyjny:

    def test_S11_03_wniosek_z_dwoma_sposobami(self):
        from danaco_egzekucja.egzekucja import generuj_wniosek_egzekucyjny
        wniosek = generuj_wniosek_egzekucyjny(
            sygnatura_klauzuli='I Co 50/26',
            wierzyciel='Powód',
            dluznik='Pozwany',
            kwota_glowna=87_500,
            sposoby_egzekucji=['WYNAGRODZENIE', 'RACHUNEK_BANKOWY'],
        )
        assert len(wniosek['sposoby_egzekucji']) == 2
        assert any('wynagrodzenia' in s.lower() for s in wniosek['sposoby_egzekucji'])
        assert any('rachunku' in s.lower() for s in wniosek['sposoby_egzekucji'])

    def test_S11_04_wniosek_zawiera_801_kpc(self):
        from danaco_egzekucja.egzekucja import generuj_wniosek_egzekucyjny
        wniosek = generuj_wniosek_egzekucyjny('X', 'A', 'B', 1000.0)
        # Wniosek o czynności wyjaśniające (art. 801 KPC)
        assert '801' in wniosek['wniosek_dodatkowy']
        assert 'OGNIVO' in wniosek['wniosek_dodatkowy']

    def test_S11_05_kwoty_w_wnioskach(self):
        from danaco_egzekucja.egzekucja import generuj_wniosek_egzekucyjny
        wniosek = generuj_wniosek_egzekucyjny('X', 'A', 'B', 12_345.67)
        wnioski_str = ' '.join(w for w in wniosek['wnioski'] if w)
        assert '12345.67' in wnioski_str.replace(' ', '') or '12 345' in wnioski_str


class TestZazalenieKomornicze:

    def test_S11_06_skarga_zawiera_termin_7_dni(self):
        from danaco_egzekucja.egzekucja import generuj_zazalenie_komornicze
        skarga = generuj_zazalenie_komornicze(
            sygnatura_komornicza='Km 100/26',
            komornik='Komornik X',
            sad_rejonowy='SR Cieszyn',
            czynnosc_zaskarzona='zajęcie wynagrodzenia w nieprawidłowej wysokości',
            naruszenia=['art. 833 KPC (kwota wolna od egzekucji)'],
        )
        assert '7 dni' in skarga['termin_warning']
        assert 'art. 767' in skarga['podstawa_prawna']

    def test_S11_07_skarga_oplata_50zl(self):
        from danaco_egzekucja.egzekucja import generuj_zazalenie_komornicze
        skarga = generuj_zazalenie_komornicze('X', 'Y', 'Z', 'W', [])
        assert '50 zł' in skarga['oplata']


class TestOplataKomornicza:

    def test_S11_08_oplata_bez_minimum_150zl(self):
        from danaco_egzekucja.egzekucja import oblicz_oplate_komornicza
        # Art. 27 ust. 1 ustawy o kosztach komorniczych nie ma kwoty minimalnej.
        wynik = oblicz_oplate_komornicza(kwota_egzekwowana=100)
        assert wynik['oplata_szacowana'] == 10
        assert wynik['oplata_przy_wplacie_w_miesiacu'] == 3

    def test_S11_09_oplata_10_procent(self):
        from danaco_egzekucja.egzekucja import oblicz_oplate_komornicza
        wynik = oblicz_oplate_komornicza(kwota_egzekwowana=10_000)
        assert wynik['oplata_szacowana'] == 1_000  # 10%

    def test_S11_10_oplata_bez_limitu_50k(self):
        from danaco_egzekucja.egzekucja import oblicz_oplate_komornicza
        wynik = oblicz_oplate_komornicza(kwota_egzekwowana=10_000_000)
        assert wynik['oplata_szacowana'] == 1_000_000

    def test_S11_10a_klauzula_bez_uchylonego_pkt_7(self):
        from danaco_egzekucja.egzekucja import generuj_wniosek_o_klauzule
        wniosek = generuj_wniosek_o_klauzule('I C 1/26', 'SR', 'A', 'B')
        assert 'pkt 7' not in wniosek['oplata'] and 'art. 71 pkt 1 UKSC' in wniosek['oplata']

    def test_S11_11_oplate_pokrywa_dluznik(self):
        from danaco_egzekucja.egzekucja import oblicz_oplate_komornicza
        wynik = oblicz_oplate_komornicza(kwota_egzekwowana=10_000)
        assert 'dłużnik' in wynik['pokrywa']
        assert '770' in wynik['pokrywa']  # art. 770 KPC
