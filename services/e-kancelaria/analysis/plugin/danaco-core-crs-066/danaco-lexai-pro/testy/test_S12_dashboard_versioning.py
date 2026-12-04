# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy Dashboard CLI + wersjonowania pism (Sesja S12, Danaco LexAI Pro 8.3.12)."""
import sys
import argparse
from pathlib import Path
import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


class TestWersjonowaniePism:

    def test_S12_01_save_pismo_versioned_tworzy_v1(self, tmp_path):
        from danaco_index.index import DanacoIndex
        idx = DanacoIndex(str(tmp_path), 'I C 100/26')
        idx.save('naglowek_sprawy', {'sygnatura': 'I C 100/26', 'rezim': 'cywilny'})

        draft = {
            'profil_pisma': 'pozew',
            'komparycja': {'oznaczenie_sadu': 'SR Cieszyn'},
            'data_kompilacji': '2026-05-03T10:00:00',
        }
        sciezka = idx.save_pismo_versioned(draft)
        assert sciezka.endswith('v1')
        assert (Path(sciezka) / 'draft.json').exists()

    def test_S12_02_kolejna_wersja_to_v2(self, tmp_path):
        from danaco_index.index import DanacoIndex
        idx = DanacoIndex(str(tmp_path), 'I C 200/26')
        idx.save('naglowek_sprawy', {'sygnatura': 'I C 200/26', 'rezim': 'cywilny'})

        idx.save_pismo_versioned({'profil_pisma': 'pozew', 'data_kompilacji': '2026-05-03'})
        sciezka2 = idx.save_pismo_versioned({'profil_pisma': 'pozew', 'data_kompilacji': '2026-05-04'})
        assert sciezka2.endswith('v2')

    def test_S12_03_list_wersje_pism(self, tmp_path):
        from danaco_index.index import DanacoIndex
        idx = DanacoIndex(str(tmp_path), 'I C 300/26')
        idx.save('naglowek_sprawy', {'sygnatura': 'I C 300/26', 'rezim': 'cywilny'})

        idx.save_pismo_versioned({'profil_pisma': 'pozew', 'data_kompilacji': '2026-05-03T10:00'})
        idx.save_pismo_versioned({'profil_pisma': 'pozew', 'data_kompilacji': '2026-05-04T10:00'})
        idx.save_pismo_versioned({'profil_pisma': 'pozew', 'data_kompilacji': '2026-05-05T10:00'})

        wersje = idx.list_wersje_pism()
        assert len(wersje) == 3
        assert wersje[0]['wersja'] == 'v1'
        assert wersje[2]['wersja'] == 'v3'

    def test_S12_04_najnowsza_wersja_w_vault(self, tmp_path):
        from danaco_index.index import DanacoIndex
        idx = DanacoIndex(str(tmp_path), 'I C 400/26')
        idx.save('naglowek_sprawy', {'sygnatura': 'I C 400/26', 'rezim': 'cywilny'})

        idx.save_pismo_versioned({'profil_pisma': 'pozew', 'data_kompilacji': '2026-05-03'})
        idx.save_pismo_versioned({'profil_pisma': 'pozew', 'data_kompilacji': '2026-05-04'})

        # Reload + sprawdź vault
        idx2 = DanacoIndex(str(tmp_path), 'I C 400/26')
        state = idx2.load_all()
        assert state.get('draft_najnowsza_wersja') == 2


class TestDashboardCLI:

    def test_S12_05_dashboard_pusty_vault(self, capsys, tmp_path):
        from workflow import cmd_dashboard
        args = argparse.Namespace(root=str(tmp_path))
        cmd_dashboard(args)
        captured = capsys.readouterr()
        assert 'Brak spraw' in captured.out

    def test_S12_06_dashboard_z_kilkoma_sprawami(self, capsys, tmp_path):
        from danaco_brief.brief import uruchom_brief
        from workflow import cmd_dashboard

        # Setup 3 sprawy w trybach: REGULAR, EMERGENCY, BOOTSTRAP
        for sygn, tryb, rezim in [
            ('I C 1/26', 'REGULAR', 'cywilny'),
            ('II K 2/26', 'EMERGENCY', 'karny'),
            ('III SA/Wa 3/26', 'BOOTSTRAP', 'administracyjny'),
        ]:
            uruchom_brief(str(tmp_path), {
                'sygnatura': sygn,
                'rezim': rezim,
                'rola_strony': 'powod' if rezim == 'cywilny' else 'oskarzony' if rezim == 'karny' else 'skarzacy',
                'cel_procesowy': f'Test sprawy {sygn}',
                'tryb_pracy': tryb,
            })

        args = argparse.Namespace(root=str(tmp_path))
        cmd_dashboard(args)
        captured = capsys.readouterr()

        # Wszystkie sprawy widoczne
        assert 'I C 1/26' in captured.out
        assert 'II K 2/26' in captured.out
        # EMERGENCY oznaczony bannerem
        assert '🚨' in captured.out or 'EMERGENCY' in captured.out
        # Counter na dole
        assert '3 spraw' in captured.out


class TestVersionsCLI:

    def test_S12_07_versions_brak_pism(self, capsys, tmp_path):
        from danaco_index.index import DanacoIndex
        from workflow import cmd_versions

        idx = DanacoIndex(str(tmp_path), 'I C 999/26')
        idx.save('naglowek_sprawy', {'sygnatura': 'I C 999/26', 'rezim': 'cywilny'})

        args = argparse.Namespace(root=str(tmp_path), sygnatura='I C 999/26')
        cmd_versions(args)
        captured = capsys.readouterr()
        assert 'Brak wersji' in captured.out

    def test_S12_08_versions_listuje_wersje(self, capsys, tmp_path):
        from danaco_index.index import DanacoIndex
        from workflow import cmd_versions

        idx = DanacoIndex(str(tmp_path), 'I C 888/26')
        idx.save('naglowek_sprawy', {'sygnatura': 'I C 888/26', 'rezim': 'cywilny'})
        idx.save_pismo_versioned({'profil_pisma': 'pozew', 'data_kompilacji': '2026-05-03T10:00'})
        idx.save_pismo_versioned({'profil_pisma': 'apelacja', 'data_kompilacji': '2026-08-15T10:00'})

        args = argparse.Namespace(root=str(tmp_path), sygnatura='I C 888/26')
        cmd_versions(args)
        captured = capsys.readouterr()
        assert 'v1' in captured.out
        assert 'v2' in captured.out
        assert 'pozew' in captured.out
        assert 'apelacja' in captured.out
