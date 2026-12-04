# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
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


class ListaKontrolnaTest(unittest.TestCase):
    def test_lista_w_repozytorium(self):
        lista = g.lista_kontrolna()
        self.assertTrue(lista)
        for w in lista:
            self.assertTrue(w["adres"].startswith("/"), w)
            self.assertTrue(w["zmiana"] and w["znacznik"] and w["opis"], w)
        self.assertEqual(len({(w["zmiana"], w["adres"]) for w in lista}), len(lista), "adres powtórzony w tej samej zmianie")

    def test_podsumowanie_wzgledem_daty_wdrozenia(self):
        from datetime import date
        lista = [{"zmiana": "z", "znacznik": "x", "adres": "/a", "opis": "o"}, {"zmiana": "z", "znacznik": "x", "adres": "/", "opis": "o"}]
        wyniki = [{"u": g.BAZA + "/a", "kategoria": "zaindeksowana", "skan": "2026-10-10T08:00:00Z"},
                  {"u": g.BAZA + "/", "kategoria": "nieznany_google", "skan": None}]
        z = g.podsumuj_liste(lista, wyniki, {"z": "2026-10-08"}, date(2026, 10, 15))["z"]
        self.assertEqual((z["dni_od_wdrozenia"], z["razem"], z["zaindeksowane"], z["zeskanowane_po_wdrozeniu"]), (7, 2, 1, 1))
        niewdrozona = g.podsumuj_liste(lista, wyniki, {}, date(2026, 10, 15))["z"]
        self.assertIsNone(niewdrozona["dni_od_wdrozenia"])
        self.assertEqual(niewdrozona["zeskanowane_po_wdrozeniu"], 0)


if __name__ == "__main__":
    unittest.main()
