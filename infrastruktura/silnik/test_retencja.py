"""Testy retencji danych silnika (retencja_danych.py).

Uruchomienie: python3 -m unittest discover -s infrastruktura/silnik -p 'test_*.py' -v
"""

import importlib.util
import os
import tempfile
import time
import unittest

KATALOG = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("retencja_danych", os.path.join(KATALOG, "retencja_danych.py"))
retencja = importlib.util.module_from_spec(spec)
spec.loader.exec_module(retencja)


def plik(korzen, wzgledna, wiek_dni, tresc="x"):
    """Zakłada plik i nadaje mu (oraz katalogom poniżej katalogu retencji) wiek w dniach."""
    sciezka = os.path.join(korzen, wzgledna)
    os.makedirs(os.path.dirname(sciezka), exist_ok=True)
    with open(sciezka, "w") as f:
        f.write(tresc)
    t = time.time() - wiek_dni * 86400
    os.utime(sciezka, (t, t))
    czesci = wzgledna.split("/")
    pomin = 2 if czesci[0] == "crs" else 1
    for i in range(pomin, len(czesci) - 1):
        katalog = os.path.join(korzen, *czesci[: i + 1])
        os.utime(katalog, (t, t))


class RetencjaTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.k = self.tmp.name

    def tearDown(self):
        self.tmp.cleanup()

    def test_starsze_niz_prog_sa_kandydatami_a_swieze_zostaja(self):
        plik(self.k, "wyniki/stary.json", 40)
        plik(self.k, "wyniki/swiezy.json", 2)
        plik(self.k, "przebiegi/stary.log", 31)
        lista = retencja.kandydaci(self.k, 30)
        self.assertEqual(sorted(os.path.basename(p) for p in lista), ["stary.json", "stary.log"])

    def test_katalog_sprawy_liczy_sie_od_najnowszego_pliku_w_drzewie(self):
        plik(self.k, "crs/sprawy/ekancelaria-a/stary.md", 90)
        plik(self.k, "crs/sprawy/ekancelaria-a/pod/swiezy.md", 1)
        plik(self.k, "crs/sprawy/ekancelaria-b/stary.md", 90)
        lista = retencja.kandydaci(self.k, 30)
        self.assertEqual([os.path.basename(p) for p in lista], ["ekancelaria-b"])

    def test_poza_zakresem_nic_nie_jest_ruszane(self):
        plik(self.k, "crs/venv/lib/stary.py", 400)
        plik(self.k, "profil/oauth-token", 400)
        plik(self.k, ".cache/x", 400)
        self.assertEqual(retencja.kandydaci(self.k, 30), [])

    def test_dowiazania_sa_pomijane(self):
        plik(self.k, "poza/stary.txt", 400)
        os.makedirs(f"{self.k}/wyniki")
        os.symlink(f"{self.k}/poza/stary.txt", f"{self.k}/wyniki/dowiazanie.json")
        self.assertEqual(retencja.kandydaci(self.k, 30), [])

    def test_bez_wykonaj_nic_nie_znika_z_wykonaj_znika(self):
        plik(self.k, "wyniki/stary.json", 60)
        retencja.KORZEN = self.k
        self.assertEqual(retencja.main([]), 0)
        self.assertTrue(os.path.exists(f"{self.k}/wyniki/stary.json"))
        self.assertEqual(retencja.main(["--wykonaj"]), 0)
        self.assertFalse(os.path.exists(f"{self.k}/wyniki/stary.json"))

    def test_zbyt_krotka_retencja_jest_odrzucona(self):
        os.environ["SILNIK_RETENCJA_DNI"] = "1"
        try:
            self.assertEqual(retencja.main(["--wykonaj"]), 2)
        finally:
            del os.environ["SILNIK_RETENCJA_DNI"]


if __name__ == "__main__":
    unittest.main()
