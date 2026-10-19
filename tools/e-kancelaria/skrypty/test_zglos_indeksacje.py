"""Testy zglos-indeksacje.py: parsowanie /sitemap-index.xml i brak zgłoszeń URL_UPDATED (bez sieci)."""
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


class Indeks(unittest.TestCase):
    def test_segmenty_z_indeksu(self):
        self.assertEqual(Z.segmenty_z_indeksu(INDEKS), [
            "https://e-kancelaria.app/sitemap/0.xml", "https://e-kancelaria.app/sitemap/1.xml",
            "https://e-kancelaria.app/sitemap/6.xml"])

    def test_pusty_indeks(self):
        self.assertEqual(Z.segmenty_z_indeksu(""), [])
        self.assertEqual(Z.segmenty_z_indeksu(None), [])

    def test_segment_priorytetowy(self):
        self.assertTrue(Z.segment_priorytetowy(Z.segmenty_z_indeksu(INDEKS)).endswith("/sitemap/6.xml"))
        self.assertIsNone(Z.segment_priorytetowy(["https://e-kancelaria.app/sitemap/0.xml"]))

    def test_skrypt_nie_wysyla_url_updated(self):
        zrodlo = open(os.path.join(KATALOG, "zglos-indeksacje.py"), encoding="utf-8").read()
        self.assertNotIn('"type": "URL_UPDATED"', zrodlo)
        self.assertNotIn("indexing.googleapis.com", zrodlo)


if __name__ == "__main__":
    unittest.main()
