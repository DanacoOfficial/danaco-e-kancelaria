# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy rotacji przy biegu bez efektu (ciche wygaśnięcie tokena / konto chwilowo zawieszone).

Uruchomienie: python3 -m unittest discover -s engine -p 'test_*.py' -v
"""
import unittest

from test_server import _zaladuj

srv = _zaladuj()


class BezEfektu(unittest.TestCase):
    def test_pusty_wynik_zerowa_praca(self):
        # Pusty wynik + brak realnej pracy modelu (duration i koszt 0) = bieg bez efektu, nawet gdy trwał długo.
        self.assertTrue(srv._bez_efektu({"result": "", "duration_api_ms": 0, "total_cost_usd": 0}, 12000))

    def test_pusty_wynik_ponizej_progu(self):
        # Pusty wynik oddany szybciej niż próg (domyślnie 4 s) = bieg bez efektu.
        self.assertTrue(srv._bez_efektu({"result": "", "duration_api_ms": 50, "total_cost_usd": 0.0}, 1000))

    def test_wynik_z_trescia_nie_jest_bez_efektu(self):
        self.assertFalse(srv._bez_efektu({"result": "odpowiedź", "duration_api_ms": 0, "total_cost_usd": 0}, 500))

    def test_structured_output_nie_jest_bez_efektu(self):
        self.assertFalse(srv._bez_efektu({"result": "", "structured_output": {"a": 1},
                                          "duration_api_ms": 0, "total_cost_usd": 0}, 500))

    def test_pusty_ale_realna_praca_powyzej_progu(self):
        # Pusty wynik, ale model realnie pracował i bieg był dłuższy niż próg — nie klasyfikujemy jako bez efektu
        # (brak fałszywego przełączenia), to zwykły pusty wynik do dalszej obsługi.
        self.assertFalse(srv._bez_efektu({"result": "", "duration_api_ms": 1200, "total_cost_usd": 0.02}, 12000))

    def test_niepoprawna_koperta(self):
        self.assertFalse(srv._bez_efektu(None, 100))
        self.assertFalse(srv._bez_efektu("tekst", 100))

    def test_kod_bez_efektu_w_rotacji(self):
        self.assertIn("bez_efektu", srv.KODY_ROTACJI)


if __name__ == "__main__":
    unittest.main()
