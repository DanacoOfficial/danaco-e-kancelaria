# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy zglos-indeksacje.py: parsowanie /sitemap-index.xml, wybór map do zgłoszenia, brak URL_UPDATED (bez sieci)."""
import importlib.util
import os
import unittest

KATALOG = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("zglos_indeksacje", os.path.join(KATALOG, "zglos-indeksacje.py"))
Z = importlib.util.module_from_spec(spec)
spec.loader.exec_module(Z)

INDEKS = """<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<sitemap><loc>https://e-kancelaria.app/sitemap/0.xml</loc></sitemap>
<sitemap><loc> https://e-kancelaria.app/sitemap/1.xml </loc></sitemap>
<sitemap><loc>https://e-kancelaria.app/sitemap/6.xml</loc></sitemap>
<sitemap><loc>https://e-kancelaria.app/sitemap/1.xml</loc></sitemap>
</sitemapindex>"""
I = "https://e-kancelaria.app/sitemap-index.xml"
S0 = "https://e-kancelaria.app/sitemap/0.xml"
S1 = "https://e-kancelaria.app/sitemap/1.xml"
OK = {"errors": 0, "isPending": False, "lastSubmitted": "2026-10-26T21:48:00Z"}


class Indeks(unittest.TestCase):
    def test_segmenty_z_indeksu(self):
        self.assertEqual(Z.segmenty_z_indeksu(INDEKS), [
            "https://e-kancelaria.app/sitemap/0.xml", "https://e-kancelaria.app/sitemap/1.xml",
            "https://e-kancelaria.app/sitemap/6.xml"])

    def test_pusty_indeks(self):
        self.assertEqual(Z.segmenty_z_indeksu(""), [])
        self.assertEqual(Z.segmenty_z_indeksu(None), [])

    def test_skrypt_nie_wysyla_url_updated(self):
        zrodlo = open(os.path.join(KATALOG, "zglos-indeksacje.py"), encoding="utf-8").read()
        self.assertNotIn('"type": "URL_UPDATED"', zrodlo)
        self.assertNotIn("indexing.googleapis.com", zrodlo)


class MapyDoZgloszenia(unittest.TestCase):
    def test_bez_zmian_nie_zglasza(self):
        tresci = {I: "i", S0: "a"}
        lokalny = {I: {"skrot": Z.skrot("i")}, S0: {"skrot": Z.skrot("a")}}
        self.assertEqual(Z.mapy_do_zgloszenia(tresci, lokalny, {I: OK, S0: OK}), [])

    def test_zmiana_tresci_zglasza_segment_i_indeks_na_koncu(self):
        tresci = {I: "i2", S0: "a2", S1: "b"}
        lokalny = {I: {"skrot": Z.skrot("i")}, S0: {"skrot": Z.skrot("a")}, S1: {"skrot": Z.skrot("b")}}
        wynik = Z.mapy_do_zgloszenia(tresci, lokalny, {I: OK, S0: OK, S1: OK})
        self.assertEqual([m for m, _ in wynik], [S0, I])
        self.assertTrue(all(p == "zmiana treści" for _, p in wynik))

    def test_bledy_i_oczekiwanie_w_gsc(self):
        tresci = {I: "i", S0: "a", S1: "b"}
        lokalny = {m: {"skrot": Z.skrot(t)} for m, t in tresci.items()}
        gsc = {I: dict(OK, errors=1), S0: dict(OK, isPending=True), S1: OK}
        wynik = dict(Z.mapy_do_zgloszenia(tresci, lokalny, gsc))
        self.assertIn("errors=1", wynik[I])
        self.assertIn("isPending", wynik[S0])
        self.assertNotIn(S1, wynik)

    def test_nowa_mapa_nieznana_gsc(self):
        wynik = Z.mapy_do_zgloszenia({S1: "b"}, {}, {})
        self.assertEqual(wynik, [(S1, "nieznana w Search Console")])

    def test_pierwszy_bieg_mapa_znana_bez_bledow_nie_jest_zglaszana(self):
        self.assertEqual(Z.mapy_do_zgloszenia({S0: "a"}, {}, {S0: OK}), [])

    def test_adresy_nie_sa_zapisywane_jako_zgloszone(self):
        zrodlo = open(os.path.join(KATALOG, "zglos-indeksacje.py"), encoding="utf-8").read()
        self.assertNotIn("zgloszenia-indeksacji.json", zrodlo)


if __name__ == "__main__":
    unittest.main()
