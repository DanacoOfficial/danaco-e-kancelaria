# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy EMERGENCY fast-path (Sesja S9, Danaco LexAI Pro 8.3.10)."""
import sys
import io
from pathlib import Path
import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


class TestEmergencyFastPath:

    def test_S9_01_is_tryb_emergency_rozpoznaje(self):
        from workflow import is_tryb_emergency
        assert is_tryb_emergency({'tryb_pracy': 'EMERGENCY'}) is True
        assert is_tryb_emergency({'tryb_pracy': 'emergency'}) is True
        assert is_tryb_emergency({'tryb_pracy': 'REGULAR'}) is False
        assert is_tryb_emergency({'tryb_pracy': 'BOOTSTRAP'}) is False
        assert is_tryb_emergency({}) is False

    def test_S9_02_emergency_etapy_pomijaja_compas_strategia(self):
        from workflow import EMERGENCY_ETAPY
        # PROC_OK powinien iść na RATIO_FAST (a nie na COMPAS_OK)
        assert EMERGENCY_ETAPY['PROC_OK'] == 'RATIO_FAST'
        # AUDIT_FAST_OK kończy ścieżkę
        assert 'AUDIT_FAST_OK' in EMERGENCY_ETAPY

    def test_S9_03_komunikat_ostrzezenie_zawiera_kluczowe_slowa(self):
        from workflow import EMERGENCY_KOMUNIKAT_OSTRZEZENIE
        kom = EMERGENCY_KOMUNIKAT_OSTRZEZENIE
        assert 'EMERGENCY' in kom
        assert 'pomij' in kom.lower() or 'okroj' in kom.lower()
        assert '<48h' in kom or '48 h' in kom or '48h' in kom


class TestEmergencyStatusBanner:

    def test_S9_04_banner_widoczny_dla_emergency(self, capsys, tmp_path):
        """cmd_status drukuje banner gdy tryb_pracy=EMERGENCY."""
        sys.path.insert(0, str(ROOT))
        from danaco_index.index import DanacoIndex
        from workflow import cmd_status
        import argparse

        # Setup vault z trybem EMERGENCY
        idx = DanacoIndex(str(tmp_path), 'I C 1/26')
        idx.save('naglowek_sprawy', {
            'sygnatura': 'I C 1/26',
            'rezim': 'cywilny',
            'rola_strony': 'powod',
            'tryb_pracy': 'EMERGENCY',
            'cel_procesowy': 'sprzeciw od nakazu zapłaty (termin 7 dni)',
        })

        args = argparse.Namespace(sygnatura='I C 1/26', root=str(tmp_path))
        cmd_status(args)

        captured = capsys.readouterr()
        assert 'EMERGENCY' in captured.out
        # Banner ma znaki '='
        assert '=' * 10 in captured.out

    def test_S9_05_banner_niewidoczny_dla_regular(self, capsys, tmp_path):
        """cmd_status nie drukuje bannera dla REGULAR."""
        from danaco_index.index import DanacoIndex
        from workflow import cmd_status
        import argparse

        idx = DanacoIndex(str(tmp_path), 'I C 2/26')
        idx.save('naglowek_sprawy', {
            'sygnatura': 'I C 2/26',
            'rezim': 'cywilny',
            'rola_strony': 'powod',
            'tryb_pracy': 'REGULAR',
            'cel_procesowy': 'standardowy pozew',
        })

        args = argparse.Namespace(sygnatura='I C 2/26', root=str(tmp_path))
        cmd_status(args)

        captured = capsys.readouterr()
        assert 'EMERGENCY' not in captured.out
