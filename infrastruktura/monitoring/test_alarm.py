"""Testy kontroli spraw i poczty strażnika (alarm_ekancelaria.py) bez sieci.

Uruchomienie: python3 -m unittest discover -s infrastruktura/monitoring -p 'test_*.py' -v
"""

import datetime
import importlib.util
import os
import tempfile
import unittest
from unittest import mock

spec = importlib.util.spec_from_file_location(
    "alarm_testowany", os.path.join(os.path.dirname(os.path.abspath(__file__)), "alarm_ekancelaria.py"))
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)

TERAZ_MS = 1_791_374_400_000  # 2026-10-07T12:00:00Z
MIN = 60_000


def sprawa(id_, minut_temu):
    return {"id": id_ + "-0000-0000-0000-000000000000", "zmieniona": TERAZ_MS - minut_temu * MIN}


class TestKontroliSpraw(unittest.TestCase):
    def uruchom(self, odpowiedzi):
        sprawy = []
        with mock.patch.object(A, "pobierz_worker", side_effect=lambda s: odpowiedzi[s.split("status=")[1].split("&")[0]]):
            A.kontrola_spraw(sprawy, TERAZ_MS)
        return dict(sprawy)

    def test_bez_uwag(self):
        wynik = self.uruchom({"analyzing": {"sprawy": [sprawa("aaaaaaaa", 20)]},
                              "paid": {"sprawy": [sprawa("bbbbbbbb", 5)]},
                              "error": {"sprawy": [sprawa("cccccccc", 3 * 1440)]}})
        self.assertEqual(wynik, {})

    def test_zawieszone_niewystartowane_i_bledy(self):
        wynik = self.uruchom({"analyzing": {"sprawy": [sprawa("aaaaaaaa", 41), sprawa("dddddddd", 10)]},
                              "paid": {"sprawy": [sprawa("bbbbbbbb", 16)]},
                              "error": {"sprawy": [sprawa("cccccccc", 60)]}})
        self.assertIn("1 spraw(y) w analizie dłużej niż 40 min", wynik["sprawy-analyzing"])
        self.assertIn("aaaaaaaa", wynik["sprawy-analyzing"])
        self.assertNotIn("dddddddd", wynik["sprawy-analyzing"])
        self.assertIn("bbbbbbbb", wynik["sprawy-paid"])
        self.assertIn("cccccccc", wynik["sprawy-error"])

    def test_brak_odpowiedzi_workera_to_blad_kontroli(self):
        with mock.patch.object(A, "pobierz", return_value=(0, "timeout")), \
             mock.patch.object(A, "sekret_workera", return_value="x"):
            with self.assertRaisesRegex(RuntimeError, "brak odpowiedzi"):
                A.kontrola_spraw([], TERAZ_MS)


class TestKontroliPoczty(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dziennik = os.path.join(self.tmp.name, "most.log")

    def tearDown(self):
        self.tmp.cleanup()

    def uruchom(self, nieudane, wiersze):
        teraz = datetime.datetime.now(datetime.UTC)
        with open(self.dziennik, "w", encoding="utf-8") as f:
            for minut_temu, tresc in wiersze:
                f.write(f"{(teraz - datetime.timedelta(minutes=minut_temu)):%Y-%m-%dT%H:%M:%SZ} usluga=analiza {tresc}\n")
        sprawy = []
        teraz_ms = int(teraz.timestamp() * 1000)
        poczta = {"poczta": {"ostatnieNieudane": [
            {"rodzaj": r, "adres": "kl…@example.com", "blad": "Resend 422", "kiedy": teraz_ms - m * MIN} for r, m in nieudane]}}
        with mock.patch.object(A, "pobierz_worker", return_value=poczta), \
             mock.patch.object(A, "DZIENNIK_MOSTU", self.dziennik):
            A.kontrola_poczty(sprawy, teraz_ms)
        return dict(sprawy)

    def test_bez_uwag(self):
        wynik = self.uruchom([("login", 3000)], [(10, "oddzwonienie dostarczone sprawa=x kod=200"),
                                                 (5, "/poczta kod=200 czas_ms=10"),
                                                 (2000, "oddzwonienie nieudane (1/3) sprawa=y: timeout")])
        self.assertEqual(wynik, {})

    def test_nieudana_poczta_i_oddzwonienia(self):
        wynik = self.uruchom([("wynik-gotowy", 30)], [(10, "oddzwonienie nieudane (1/3) sprawa=x: timeout"),
                                                      (9, "oddzwonienie odrzucone (1/3) sprawa=x kod=401"),
                                                      (5, "/poczta kod=503 czas_ms=10")])
        self.assertIn("wynik-gotowy", wynik["poczta-klientow"])
        self.assertIn("2 raz(y)", wynik["oddzwonienia"])
        self.assertIn("1 raz(y)", wynik["poczta-formularzy"])


class TestProby(unittest.TestCase):
    def test_proba_nie_wysyla_poczty_ani_nie_zapisuje_stanu(self):
        with tempfile.TemporaryDirectory() as stan, \
             mock.patch.object(A, "STAN", stan), \
             mock.patch.object(A, "wyslij") as wyslij, \
             mock.patch("builtins.print"):
            for nazwa in ("kontrola_http", "kontrola_wyszukiwarki", "kontrola_uslug", "kontrola_wtyczki",
                          "kontrola_dziennika", "kontrola_kont_cli", "kontrola_zasobow", "kontrola_systemu",
                          "kontrola_spraw", "kontrola_poczty"):
                mock.patch.object(A, nazwa, side_effect=lambda s: s.append(("x", "uwaga"))).start()
            try:
                self.assertEqual(A.main(["--proba"]), 0)
            finally:
                mock.patch.stopall()
                A.PROBA = False
            wyslij.assert_not_called()
            self.assertEqual(os.listdir(stan), [])


if __name__ == "__main__":
    unittest.main()
