# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy kontroli pokrycia skryptu kontrola-witryny.py (bez sieci: pobieranie podmienione).

Uruchomienie: python3 -m unittest discover -s skrypty -p 'test_*.py'
"""
import importlib.util
import io
import os
import unittest
from contextlib import redirect_stdout
from unittest import mock

KATALOG = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("kontrola_witryny", os.path.join(KATALOG, "kontrola-witryny.py"))
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)

STRONA = ('<html><head><title>T {p}</title><link rel="canonical" href="https://e-kancelaria.app{p}">'
          '</head><body><main><h1>x</h1></main></body></html>')


def witryna(indeks=(200, '<loc>https://e-kancelaria.app/sitemap-0.xml</loc>'),
            segment=(200, '<loc>https://e-kancelaria.app/</loc>')):
    def pobierz(_baza, sciezka):
        if sciezka == "/sitemap-index.xml":
            return indeks
        if sciezka == "/sitemap-0.xml":
            return segment
        return 200, STRONA.format(p=sciezka)
    return pobierz


def uruchom(pobierz):
    """Kod wyjścia i wydruk skryptu dla podanej mocks witryny."""
    with mock.patch.object(K, "pobierz", side_effect=pobierz), mock.patch.object(K.time, "sleep"), \
            redirect_stdout(io.StringIO()) as wyjscie:
        try:
            K.main(["http://127.0.0.1:4001"])
            kod = 0
        except SystemExit as wyjatek:
            kod = wyjatek.code
    return kod, wyjscie.getvalue()


class Pokrycie(unittest.TestCase):
    def test_poprawny_indeks_zalicza(self):
        self.assertEqual(uruchom(witryna())[0], 0)

    def test_indeks_500_i_pusty_indeks_nie_zaliczaja(self):
        for indeks in ((500, "blad"), (200, "<sitemapindex></sitemapindex>")):
            kod, wyjscie = uruchom(witryna(indeks=indeks))
            self.assertEqual(kod, 2, indeks)
            self.assertIn("mapa_indeks", wyjscie)

    def test_segment_500_albo_bez_adresow_nie_zalicza(self):
        for segment in ((500, "blad"), (200, "<urlset></urlset>")):
            kod, wyjscie = uruchom(witryna(segment=segment))
            self.assertEqual(kod, 2, segment)
            self.assertIn("mapa_segment", wyjscie)


if __name__ == "__main__":
    unittest.main()
