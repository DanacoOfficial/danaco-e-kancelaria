# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Test regresyjny S15 — walidatory korelacji w uruchom_compas (K4, v8.3.15).

Zamyka lukę K4 z audytu v0.6.0: walidatory waliduj_korelacje_entity_tracking,
waliduj_korelacje_timeline, waliduj_korelacje_cross_statement,
waliduj_argumenty_nieoczywiste istniały w compas.py, ale uruchom_compas
nie przyjmował ich danych ani ich nie wywoływał.

Po v8.3.15: uruchom_compas akceptuje 4 nowe parametry opcjonalne, waliduje je
z severity ŚREDNIA (force=True przepuszcza), zapisuje do vault, raportuje
w wynik['ostrzezenia_korelacji'].
"""
import unittest
import tempfile
import shutil


class TestKorelacjeCompas(unittest.TestCase):
    """Walidatory korelacji w pipeline Compas."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        from danaco_brief.brief import uruchom_brief
        uruchom_brief(self.tmpdir, {
            'sygnatura': 'I C 800/26', 'rezim': 'cywilny',
            'rola_strony': 'powod', 'cel_procesowy': 'zasądzenie odszkodowania',
            'tryb_pracy': 'BOOTSTRAP',
        })
        self.dokumenty = [
            {'doc_id': 'D-01', 'nazwa': 'Umowa', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'umowa zawarta dnia 12.03.2024'},
            {'doc_id': 'D-02', 'nazwa': 'Pismo X', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'pismo z 15.10.2024'},
        ]

    def tearDown(self):
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_compas_bez_korelacji_dziala_jak_wczesniej(self):
        """Wsteczna kompatybilność — wywołanie bez korelacji nie zmienia działania."""
        from danaco_compas.compas import uruchom_compas
        wynik = uruchom_compas(self.tmpdir, 'I C 800/26',
                                dokumenty=self.dokumenty, force=True)
        self.assertTrue(wynik['ok'])
        self.assertIn('liczba_entity_tracking', wynik)
        self.assertEqual(wynik['liczba_entity_tracking'], 0)

    def test_compas_z_entity_tracking_zapis_do_vault(self):
        """entity_tracking trafia do vault gdy walidacja OK."""
        from danaco_compas.compas import uruchom_compas
        from danaco_index.index import DanacoIndex
        et = [{
            'podmiot': 'Pozwany',
            'twierdzenia': [
                {'doc_id': 'D-01', 'data': '12.03.2024',
                 'cytat': 'umowa została zawarta'},
                {'doc_id': 'D-02', 'data': '15.10.2024',
                 'cytat': 'umowa nie została zawarta'},
            ],
            'rozbieznosc': 'venire contra factum proprium',
            'uzycie_procesowe': 'wzmocnienie wiarygodności w cross-examination',
        }]
        wynik = uruchom_compas(self.tmpdir, 'I C 800/26',
                                dokumenty=self.dokumenty,
                                entity_tracking=et, force=True)
        idx = DanacoIndex(self.tmpdir, 'I C 800/26', regeneruj_artefakty=False)
        ent_z_vault = idx.load('entity_tracking')
        self.assertIsNotNone(ent_z_vault)
        self.assertEqual(len(ent_z_vault['lista']), 1)

    def test_compas_z_timeline_korelacyjnym(self):
        """timeline_korelacyjny zapisany do vault gdy poprawny."""
        from danaco_compas.compas import uruchom_compas
        from danaco_index.index import DanacoIndex
        tl = [
            {'data': '2024-03-12', 'zdarzenie': 'zawarcie umowy pożyczki przez strony',
             'doc_id': 'D-01', 'znaczenie_procesowe': 'początek terminu'},
            {'data': '2024-10-15', 'zdarzenie': 'wezwanie pozwanego do zapłaty należności',
             'doc_id': 'D-02', 'znaczenie_procesowe': 'początek opóźnienia'},
            {'data': '2024-11-30', 'zdarzenie': 'brak odpowiedzi pozwanego na wezwanie',
             'doc_id': 'D-02', 'znaczenie_procesowe': 'utrwalenie opóźnienia'},
        ]
        wynik = uruchom_compas(self.tmpdir, 'I C 800/26',
                                dokumenty=self.dokumenty,
                                timeline_korelacyjny=tl, force=True)
        idx = DanacoIndex(self.tmpdir, 'I C 800/26', regeneruj_artefakty=False)
        tl_v = idx.load('timeline_korelacyjny')
        self.assertIsNotNone(tl_v)
        self.assertEqual(len(tl_v['lista']), 3)

    def test_compas_argumenty_nieoczywiste_w_wyniku(self):
        """argumenty_nieoczywiste obecne w licznikach wyniku."""
        from danaco_compas.compas import uruchom_compas
        an = [{
            'kategoria': 'N-1',
            'opis': 'Argument oparty na sprzeczności orzeczeń stron w innych sprawach' * 2,
            'dokumenty_zrodlowe': ['D-01'],
            'uzycie_procesowe': 'kontrast z linią obrony przeciwnika',
        }]
        wynik = uruchom_compas(self.tmpdir, 'I C 800/26',
                                dokumenty=self.dokumenty,
                                argumenty_nieoczywiste=an, force=True)
        self.assertEqual(wynik['liczba_argumentow_nieoczywistych'], 1)


if __name__ == '__main__':
    unittest.main()
