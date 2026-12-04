# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Test regresyjny S15 — workflow.py optional + opcjonalne moduły (W2, W6, v8.3.15).

Zamyka luki W2 (Strategia/Mowa/Egzekucja w workflow.py) i W6 (DanacoContra
opcjonalny etap):

- ETAPY['RATIO_OK'] zawiera 'opcjonalne_etapy': ['DanacoContra']
- ETAPY['AUDIT_OK'] zawiera 'opcjonalne_etapy': ['DanacoStrategia', 'DanacoMowa', 'DanacoEgzekucja']
- ETAPY_OPCJONALNE — słownik z metadanymi opcjonalnych modułów
- workflow.py ma komendę 'optional' [--sygnatura X]
- 4 moduły wcześniej bez CLI mają teraz CLI (Strategia, Mowa, Egzekucja, Styl)
"""
import unittest
import subprocess
import sys
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parents[1]


class TestEtapyOpcjonalne(unittest.TestCase):
    """Struktura ETAPY i ETAPY_OPCJONALNE w workflow.py."""

    def test_ratio_ok_ma_opcjonalne_contra(self):
        from workflow import ETAPY
        self.assertIn('opcjonalne_etapy', ETAPY['RATIO_OK'])
        self.assertIn('DanacoContra', ETAPY['RATIO_OK']['opcjonalne_etapy'])

    def test_audit_ok_ma_opcjonalne_strategia_mowa_egzekucja(self):
        from workflow import ETAPY
        self.assertIn('opcjonalne_etapy', ETAPY['AUDIT_OK'])
        opcjonalne = ETAPY['AUDIT_OK']['opcjonalne_etapy']
        self.assertIn('DanacoStrategia', opcjonalne)
        self.assertIn('DanacoMowa', opcjonalne)
        self.assertIn('DanacoEgzekucja', opcjonalne)

    def test_etapy_opcjonalne_zawiera_metadane(self):
        from workflow import ETAPY_OPCJONALNE
        for nazwa in ('DanacoContra', 'DanacoStrategia', 'DanacoMowa', 'DanacoEgzekucja'):
            self.assertIn(nazwa, ETAPY_OPCJONALNE)
            info = ETAPY_OPCJONALNE[nazwa]
            self.assertIn('skrypt', info)
            self.assertIn('wymaga_etapu', info)
            self.assertIn('opis', info)


class TestCLIOpcjonalnychModulow(unittest.TestCase):
    """Wszystkie reklamowane moduły mają wywołalny CLI."""

    def _ma_cli(self, sciezka):
        """Sprawdza czy plik ma 'if __name__' (wywołalny standalone)."""
        return 'if __name__' in (ENGINE_ROOT / sciezka).read_text(encoding='utf-8')

    def test_strategia_ma_cli(self):
        self.assertTrue(self._ma_cli('danaco_strategia/strategia.py'))

    def test_mowa_ma_cli(self):
        self.assertTrue(self._ma_cli('danaco_mowa/mowa.py'))

    def test_egzekucja_ma_cli(self):
        self.assertTrue(self._ma_cli('danaco_egzekucja/egzekucja.py'))

    def test_styl_ma_cli(self):
        self.assertTrue(self._ma_cli('danaco_styl/styl.py'))


class TestCmdOptional(unittest.TestCase):
    """Komenda workflow.py optional."""

    def test_optional_bez_sygnatury_listuje_moduly(self):
        """python3 workflow.py optional — listuje opcjonalne moduły."""
        wynik = subprocess.run(
            [sys.executable, str(ENGINE_ROOT / 'workflow.py'), 'optional'],
            capture_output=True, text=True, cwd=ENGINE_ROOT,
        )
        self.assertEqual(wynik.returncode, 0)
        for nazwa in ('DanacoContra', 'DanacoStrategia', 'DanacoMowa', 'DanacoEgzekucja'):
            self.assertIn(nazwa, wynik.stdout)


if __name__ == '__main__':
    unittest.main()
