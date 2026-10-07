import unittest

import gsc_klient as g


class KategoriaTest(unittest.TestCase):
    def test_zaindeksowana(self):
        self.assertEqual(g.kategoria({"verdict": "PASS", "stan": "Strona przesłana i zindeksowana"}), "zaindeksowana")

    def test_powody_polskie(self):
        self.assertEqual(g.kategoria({"verdict": "NEUTRAL", "stan": "Adres URL jest Google nieznany"}), "nieznany_google")
        self.assertEqual(g.kategoria({"verdict": "NEUTRAL", "stan": "Strona wykryta – obecnie niezindeksowana"}), "wykryta_niezindeksowana")
        self.assertEqual(g.kategoria({"verdict": "NEUTRAL", "stan": "Strona zeskanowana, ale jeszcze nie zindeksowana"}), "zeskanowana_niezindeksowana")

    def test_powody_angielskie(self):
        self.assertEqual(g.kategoria({"stan": "URL is unknown to Google"}), "nieznany_google")
        self.assertEqual(g.kategoria({"stan": "Discovered - currently not indexed"}), "wykryta_niezindeksowana")
        self.assertEqual(g.kategoria({"stan": "Crawled - currently not indexed"}), "zeskanowana_niezindeksowana")

    def test_blokady(self):
        self.assertEqual(g.kategoria({"stan": "Strona wykluczona za pomocą tagu „noindex”"}), "noindex")
        self.assertEqual(g.kategoria({"stan": "Zablokowana przez plik robots.txt", "robots": "DISALLOWED"}), "zablokowana_robots")

    def test_nieznany_stan(self):
        self.assertEqual(g.kategoria({"stan": "coś nowego"}), "inne")
        self.assertEqual(g.kategoria({}), "inne")


class FrazyTest(unittest.TestCase):
    def test_marka_ma_pozycje_kontrolne(self):
        self.assertIn("e-kancelaria", g.MARKA)
        self.assertTrue(all(f == f.lower() for f in g.FRAZY_USLUG))


if __name__ == "__main__":
    unittest.main()
