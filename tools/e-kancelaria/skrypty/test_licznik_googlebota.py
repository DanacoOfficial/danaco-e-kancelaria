# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy licznik-googlebota.py: nadrabianie brakujących dób, zastępowanie wiersza doby, usuwanie zdublowanych wierszy (bez sieci)."""
import gzip
import importlib.util
import json
import os
import tempfile
import unittest
from datetime import datetime, timezone
from unittest import mock

KATALOG = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("licznik", os.path.join(KATALOG, "licznik-googlebota.py"))
L = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L)
NAG = L.PLIKI["kontrole-dobowo.tsv"]


class Doby(unittest.TestCase):
    def test_brakujace_doby_po_przestoju(self):
        policzone = {"2026-10-20", "2026-10-21", "2026-10-22", "2026-10-25", "2026-10-26"}
        self.assertEqual(L.doby_do_policzenia(policzone, "2026-10-26"), ["2026-10-23", "2026-10-24"])

    def test_kilka_dob_do_wczoraj(self):
        self.assertEqual(L.doby_do_policzenia({"2026-10-20", "2026-10-21", "2026-10-22"}, "2026-10-25"),
                         ["2026-10-23", "2026-10-24", "2026-10-25"])

    def test_bez_luki_tylko_wczoraj(self):
        self.assertEqual(L.doby_do_policzenia({"2026-10-24", "2026-10-25"}, "2026-10-26"), ["2026-10-26"])

    def test_okno_ograniczone(self):
        self.assertEqual(len(L.doby_do_policzenia({"2026-01-01"}, "2026-10-26")), L.OKNO_NADRABIANIA)


class Scalanie(unittest.TestCase):
    def test_zastepuje_dobe_zamiast_dopisywac(self):
        stara = "\t".join(NAG) + "\n2026-10-12\t0\t0\t3\n2026-10-13\t0\t0\t1\n"
        nowa = L.scal(stara, NAG, {"2026-10-13": [("2026-10-13", 1, 0, 5)]})
        self.assertEqual(nowa.splitlines()[1:], ["2026-10-12\t0\t0\t3", "2026-10-13\t1\t0\t5"])
        self.assertEqual(L.scal(nowa, NAG, {"2026-10-13": [("2026-10-13", 1, 0, 5)]}), nowa)

    def test_usuwa_zdublowane_wiersze_i_sortuje(self):
        stara = "\t".join(NAG) + "\n2026-10-12\t0\t0\t3\n2026-10-12\t0\t0\t3\n2026-10-25\t0\t0\t0\n"
        nowa = L.scal(stara, NAG, {"2026-10-23": [("2026-10-23", 0, 0, 33)]})
        self.assertEqual(nowa.splitlines()[1:], ["2026-10-12\t0\t0\t3", "2026-10-23\t0\t0\t33", "2026-10-25\t0\t0\t0"])


class Przeliczenie(unittest.TestCase):
    def test_liczy_obie_brakujace_doby_z_dziennika(self):
        with tempfile.TemporaryDirectory() as d:
            def wpis(dzien, uri, ua="Googlebot/2.1", kod=200):
                ts = datetime.strptime(dzien + " 10:00", "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc).timestamp()
                return json.dumps({"ts": ts, "status": kod, "request": {"uri": uri, "client_ip": "66.249.65.10",
                                                                         "headers": {"User-Agent": [ua]}}})
            with gzip.open(os.path.join(d, "e-kancelaria.access-1.log.gz"), "wt") as f:
                f.write("\n".join([wpis("2026-10-23", "/rozwod/krakow"), wpis("2026-10-23", "/KS_X/skrytka", kod=404),
                                   wpis("2026-10-24", "/instytucje/jednostka/1")]) + "\n")
            wy = os.path.join(d, "wy")
            os.mkdir(wy)
            with open(os.path.join(wy, "kontrole-dobowo.tsv"), "w") as f:
                f.write("\t".join(NAG) + "\n2026-10-22\t0\t0\t0\n2026-10-25\t0\t0\t0\n")
            doby = L.wybierz_doby(wy, wczoraj="2026-10-25")
            self.assertEqual(doby, ["2026-10-23", "2026-10-24"])
            with mock.patch.object(L, "potwierdz", return_value=True):
                tresci, _ = L.przelicz(os.path.join(d, "e-kancelaria.access*.log*"), wy, doby)
        g = tresci["googlebot-dobowo.tsv"].splitlines()[1:]
        self.assertIn("2026-10-23\tmiasto-temat\t1\t1\t0\t0", g)
        self.assertIn("2026-10-23\tinne\t1\t1\t0\t1", g)
        self.assertIn("2026-10-24\tinstytucje\t1\t1\t0\t0", g)
        self.assertEqual([l.split("\t")[0] for l in tresci["kontrole-dobowo.tsv"].splitlines()[1:]],
                         ["2026-10-22", "2026-10-23", "2026-10-24", "2026-10-25"])


if __name__ == "__main__":
    unittest.main()
