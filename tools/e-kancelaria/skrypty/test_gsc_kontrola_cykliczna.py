# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy gsc-kontrola-cykliczna.py: sumy bez wymiarów, marka na granicy słowa, stała próbka, typy stron, luka licznika (bez sieci)."""
import importlib.util
import os
import tempfile
import unittest
from datetime import date

KATALOG = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("kontrola", os.path.join(KATALOG, "gsc-kontrola-cykliczna.py"))
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)
B = "https://e-kancelaria.app"


def w(klucz, kl, ws, poz):
    return {"keys": [klucz] if klucz is not None else [], "clicks": kl, "impressions": ws, "position": poz}


class Sumy(unittest.TestCase):
    def test_suma_bez_wymiarow_jeden_wiersz(self):
        s = K.suma([{"clicks": 29, "impressions": 3537, "position": 16.8}])
        self.assertEqual((s["klik"], s["wysw"], s["poz"], s["ctr"]), (29, 3537, 16.8, 0.82))

    def test_suma_z_wymiarem_date(self):
        s = K.suma([w("2026-10-20", 3, 500, 10), w("2026-10-21", 1, 500, 20)])
        self.assertEqual((s["klik"], s["wysw"], s["poz"]), (4, 1000, 15.0))

    def test_okno_sumy_uzywa_zapytania_bez_wymiarow(self):
        wolania = []

        def zapytanie(T, od, do, wymiary, limit=25000, **_):
            wolania.append(wymiary)
            return [{"clicks": 29, "impressions": 3537, "position": 16.79}], None
        stare, K.g.zapytanie_skutecznosci = K.g.zapytanie_skutecznosci, zapytanie
        try:
            s, blad = K.okno_sumy("T", 7, date(2026, 10, 25))
        finally:
            K.g.zapytanie_skutecznosci = stare
        self.assertEqual(wolania, [[]])
        self.assertEqual((s["klik"], s["wysw"], s["od"], s["do"], blad), (29, 3537, "2026-10-19", "2026-10-25", None))

    def test_okno_sumy_zapasowo_date(self):
        wolania = []

        def zapytanie(T, od, do, wymiary, limit=25000, **_):
            wolania.append(wymiary)
            if not wymiary:
                return [], "400 blad"
            return [w("2026-10-19", 1, 100, 10), w("2026-10-20", 2, 300, 20)], None
        stare, K.g.zapytanie_skutecznosci = K.g.zapytanie_skutecznosci, zapytanie
        try:
            s, blad = K.okno_sumy("T", 7, date(2026, 10, 25))
        finally:
            K.g.zapytanie_skutecznosci = stare
        self.assertEqual(wolania, [[], ["date"]])
        self.assertEqual((s["klik"], s["wysw"], blad), (3, 400, None))


class Marka(unittest.TestCase):
    def test_granica_slowa(self):
        for z in ("e-kancelaria", "ekancelaria logowanie", "e kancelaria app", "kancelaria.app", "E-Kancelaria"):
            self.assertTrue(K.czy_marka(z), z)
        for z in ("prawa autorskie kancelaria", "kancelaria online", "vicarius-e-kancelariax", "pe-kancelaria"):
            self.assertFalse(K.czy_marka(z), z)

    def test_podzial_marka_pozostale(self):
        razem = {"klik": 29, "wysw": 3537}
        marka, reszta = K.marka_i_pozostale(razem, [w("e-kancelaria", 1, 10, 5), w("komornik", 2, 100, 8)])
        self.assertEqual((marka["klik"], marka["wysw"], reszta["klik"], reszta["wysw"]), (1, 10, 28, 3527))


class Probka(unittest.TestCase):
    def test_stala_i_niezalezna_od_kolejnosci(self):
        adresy = [f"{B}/strona-{i}" for i in range(300)]
        a = K.probka_stala(adresy)
        self.assertEqual(len(a), 40)
        self.assertEqual(a, K.probka_stala(list(reversed(adresy))))

    def test_priorytet_z_listy_kontrolnej(self):
        adresy = {f"{B}/a{i}": {} for i in range(100)}
        lista, pr = K.wybierz_adresy(adresy, "probka", [f"{B}/cennik", B])
        self.assertEqual(pr, sorted([f"{B}/cennik", B]))
        self.assertTrue(set(pr) <= set(lista))
        self.assertEqual(len(lista), 42)
        pelna, _ = K.wybierz_adresy(adresy, "pelna", [f"{B}/cennik"])
        self.assertEqual(len(pelna), 101)

    def test_adres_pelny(self):
        self.assertEqual(K.adres_pelny("/"), B)
        self.assertEqual(K.adres_pelny("/cennik"), B + "/cennik")


class TypyStron(unittest.TestCase):
    def test_typy(self):
        self.assertEqual(K.typ_strony(B + "/instytucje/jednostka/252"), "instytucje")
        self.assertEqual(K.typ_strony(B + "/rozwod/krakow"), "miasto_temat")
        self.assertEqual(K.typ_strony(B + "/porady/rozwod-krok-po-kroku"), "porady")
        self.assertEqual(K.typ_strony(B + "/przepisy/kodeks-cywilny/art-415"), "przepisy")
        self.assertEqual(K.typ_strony(B + "/cennik"), "pozostale")
        self.assertEqual(K.typ_strony(B + "/rozwod"), "pozostale")

    def test_sumy_wg_typu(self):
        t = K.wg_typu_strony([w(B + "/instytucje/jednostka/1", 2, 100, 10), w(B + "/instytucje/jednostka/2", 1, 100, 20),
                              w(B + "/cennik", 0, 10, 5)])
        self.assertEqual((t["instytucje"]["klik"], t["instytucje"]["wysw"], t["instytucje"]["poz"], t["instytucje"]["stron"]), (3, 200, 15.0, 2))
        self.assertEqual(t["porady"]["wysw"], 0)
        self.assertEqual(set(t), {"instytucje", "miasto_temat", "porady", "przepisy", "pozostale"})


class LukaLicznika(unittest.TestCase):
    def test_brakujace_doby(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "boty.tsv")
            with open(p, "w") as f:
                f.write("data\trobot\t2xx\t3xx\t4xx\t403\t429\t5xx\tpodszyte\n")
                for dz in ("2026-10-20", "2026-10-21", "2026-10-22", "2026-10-25", "2026-10-26"):
                    f.write(f"{dz}\tGooglebot\t10\t0\t1\t0\t0\t0\t0\n")
            b = K.zlicz_boty(7, plik=p, dzis=date(2026, 10, 27))
        self.assertEqual(b["brakujace_doby"], ["2026-10-23", "2026-10-24"])
        self.assertEqual(b["zadan"], 55)

    def test_doba_bez_zadan_z_kontrole_dobowo_nie_jest_luka(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "boty-google-dobowo.tsv")
            with open(p, "w") as f:
                f.write("data\trobot\t2xx\t3xx\t4xx\t403\t429\t5xx\tpodszyte\n2026-10-26\tGooglebot\t10\t0\t1\t0\t0\t0\t0\n")
            with open(os.path.join(d, "kontrole-dobowo.tsv"), "w") as f:
                f.write("data\tdpl_ponizej_400\tapple_icon_bledy\tgooglebot_podszyty\n")
                for dz in ("2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23", "2026-10-24", "2026-10-25", "2026-10-26"):
                    f.write(f"{dz}\t0\t0\t0\n")
            b = K.zlicz_boty(7, plik=p, dzis=date(2026, 10, 27))
        self.assertEqual(b["brakujace_doby"], [])

    def test_naglowek_historii_rozszerzony(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "historia.tsv")
            from pathlib import Path
            stare = K.POLA_HISTORII[:20]
            Path(p).write_text("\t".join(stare) + "\n2026-10-26\tpelna\n")
            K.uzupelnij_naglowek(Path(p), K.POLA_HISTORII)
            linie = Path(p).read_text().splitlines()
        self.assertEqual(linie[0].split("\t"), K.POLA_HISTORII)
        self.assertEqual(linie[1], "2026-10-26\tpelna")


if __name__ == "__main__":
    unittest.main()
