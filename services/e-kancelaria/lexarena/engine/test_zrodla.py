# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy zrodla.py: zapytania z opisu i kategorii, wywołanie przepisy-proxy (lokalny serwer HTTP), scalanie, 503 i termin.

Uruchomienie z katalogu engine: python3 -B -m unittest test_zrodla
"""

import json
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import zrodla

OPIS = ("Pozwany nie zapłacił należności z faktury za usługi transportowe. Sąd wydał nakaz zapłaty w e-sądzie na podstawie art. 499 kpc, "
        "a uczestnik chce wnieść sprzeciw, bo twierdzi, że roszczenie jest przedawnione (art. 118 kc). Termin na sprzeciw upływa za dwa tygodnie.")


def przepis(numer, akt="kpc", **reszta):
    return {"akt_skrot": akt, "numer": str(numer), "oznaczenie": f"art. {numer} {akt}", "migawka": f"Treść art. {numer}.", **reszta}


def orzeczenie(sygnatura, **reszta):
    return {"sygnatura": sygnatura, "sad": "Sąd Najwyższy", "data_wyroku": "2020-05-05", "teza": f"Teza {sygnatura}.", **reszta}


class Zapytania(unittest.TestCase):
    def test_artykuly_z_opisu_z_aktem_bez_powtorzen(self):
        self.assertEqual(zrodla.artykuly_z_opisu(OPIS), ["art. 499 kpc", "art. 118 kc"])
        self.assertEqual(zrodla.artykuly_z_opisu("Zob. art. 505 § 1 k.p.c. oraz art. 505 kpc i art. 56 k.r.o."), ["art. 505 kpc", "art. 56 kro"])
        self.assertEqual(zrodla.artykuly_z_opisu("art. 12 ustawy o czymś, art. 7 rozporządzenia"), [])
        self.assertEqual(zrodla.artykuly_z_opisu("Na podstawie art. 415 Kodeksu cywilnego żądam odszkodowania."), ["art. 415 kc"])

    def test_dwie_frazy_z_opisu(self):
        frazy = zrodla.frazy_z_opisu(OPIS)
        self.assertEqual(len(frazy), 2)
        self.assertTrue(frazy[0].startswith("Pozwany zapłacił należności faktury"))
        self.assertNotEqual(frazy[0], frazy[1])
        self.assertTrue(all(len(f.split()) <= zrodla.MAKS_FRAZA_SLOW for f in frazy))

    def test_frazy_z_krotkiego_opisu(self):
        self.assertEqual(zrodla.frazy_z_opisu("Tak."), [])
        self.assertEqual(len(zrodla.frazy_z_opisu("Pozwany nie zapłacił należności z faktury za usługi transportowe.")), 1)

    def test_plan_zapytan_ma_kolejnosc_limit_i_zakresy(self):
        plan = zrodla.zapytania("windykacja", OPIS)
        self.assertLessEqual(len(plan), zrodla.MAKS_ZAPYTAN)
        self.assertEqual(plan[0], ("przepisy", "art. 499 kpc"))
        self.assertEqual({z for z, _ in plan}, {"przepisy", "orzecznictwo"})
        self.assertEqual(len(plan), len(set(plan)))
        self.assertIn(("przepisy", "art. 505 kpc sprzeciw od nakazu zapłaty"), plan)

    def test_sprawa_karna_ma_przepisy_kk_i_kpk(self):
        plan = zrodla.zapytania("podejrzany", "Krótko.")
        przepisy = [f for z, f in plan if z == "przepisy"]
        self.assertTrue(any(" kpk " in f"{p} " for p in przepisy), przepisy)
        self.assertTrue(any(" kk " in f"{p} " for p in przepisy), przepisy)
        self.assertEqual(zrodla.artykuly_z_opisu("Zarzut z art. 286 § 1 k.k. oraz art. 74 Kodeksu postępowania karnego."),
                         ["art. 286 kk", "art. 74 kpk"])

    def test_kazda_kategoria_ma_zapytania_a_nieznana_wraca_do_inne(self):
        for kategoria in zrodla.TABELA_KATEGORII:
            self.assertTrue(zrodla.zapytania(kategoria, "Krótko."), kategoria)
        self.assertEqual(zrodla.zapytania("nieznana", ""), zrodla.zapytania("inne", ""))


class Pobieranie(unittest.TestCase):
    def pobierz(self, wywolaj, opis=OPIS, **opcje):
        return zrodla.pobierz("windykacja", opis, wywolaj=wywolaj, **opcje)

    def test_scalanie_deduplikacja_i_numeracja(self):
        def wywolaj(fraza, zakres, liczba, limit_s):
            if zakres == "przepisy":
                return [przepis(505), przepis(118, "kc"), przepis(505)]
            return [orzeczenie("I CSK 123/20"), orzeczenie("i csk 123/20"), orzeczenie("II CSK 7/19")]
        wynik = self.pobierz(wywolaj)
        self.assertEqual(wynik["wersja"], 1)
        self.assertEqual([p["id"] for p in wynik["przepisy"]], ["P1", "P2"])
        self.assertEqual([o["id"] for o in wynik["orzeczenia"]], ["O1", "O2"])
        self.assertEqual(wynik["orzeczenia"][0], {"id": "O1", "sygnatura": "I CSK 123/20", "sad": "Sąd Najwyższy", "data": "2020-05-05",
                                                  "teza": "Teza I CSK 123/20."})
        self.assertEqual(wynik["przepisy"][0], {"id": "P1", "oznaczenie": "art. 505 kpc", "akt": "kpc", "numer": "505", "tresc": "Treść art. 505."})
        self.assertEqual(wynik["brak"], [])
        self.assertTrue(all(z["wynik"] == "ok" for z in wynik["zapytania"]))

    def test_limity_6_przepisow_i_8_orzeczen_oraz_ucieta_teza(self):
        def wywolaj(fraza, zakres, liczba, limit_s):
            if zakres == "przepisy":
                return [przepis(n) for n in range(1, 15)]
            return [orzeczenie(f"I C {n}/20", teza="t" * 2000) for n in range(1, 20)]
        wynik = self.pobierz(wywolaj)
        self.assertEqual((len(wynik["przepisy"]), len(wynik["orzeczenia"])), (6, 8))
        self.assertLessEqual(len(wynik["orzeczenia"][0]["teza"]), zrodla.MAKS_TEZA)

    def test_pola_z_wiodacym_podkresleniem_i_przepis_bez_oznaczenia(self):
        def wywolaj(fraza, zakres, liczba, limit_s):
            return [{"akt_skrot": "kc", "numer": "118", "migawka": "Termin przedawnienia."}] if zakres == "przepisy" else []
        wynik = self.pobierz(wywolaj)
        self.assertEqual(wynik["przepisy"][0]["oznaczenie"], "art. 118 kc")
        self.assertEqual(wynik["orzeczenia"], [])
        self.assertIn("brak_orzeczen", wynik["brak"])

    def test_orzeczenie_bez_sygnatury_jest_pomijane(self):
        wynik = self.pobierz(lambda f, z, l, t: [orzeczenie("")] if z == "orzecznictwo" else [])
        self.assertEqual(wynik["orzeczenia"], [])

    def test_pierwsze_503_przerywa_reszte_zapytan(self):
        wywolania = []
        zamek = threading.Lock()

        def wywolaj(fraza, zakres, liczba, limit_s):
            with zamek:
                wywolania.append(fraza)
                if len(wywolania) == 1:
                    raise zrodla.BladLex("baza_obciazona")
            time.sleep(0.05)
            raise zrodla.BladLex("baza_obciazona")
        wynik = self.pobierz(wywolaj)
        self.assertEqual((wynik["przepisy"], wynik["orzeczenia"]), ([], []))
        self.assertIn("baza_obciazona", wynik["brak"])
        self.assertLess(len(wywolania), len(zrodla.zapytania("windykacja", OPIS)))

    def test_503_po_czesciowym_sukcesie_daje_sesje_bez_zrodel(self):
        def wywolaj(fraza, zakres, liczba, limit_s):
            if zakres == "przepisy":
                return [przepis(505)]
            time.sleep(0.05)
            raise zrodla.BladLex("baza_obciazona")
        wynik = self.pobierz(wywolaj)
        self.assertEqual((wynik["przepisy"], wynik["orzeczenia"]), ([], []))
        self.assertIn("baza_obciazona", wynik["brak"])
        self.assertIn("brak_przepisow", wynik["brak"])

    def test_brak_proxy_nie_zglasza_wyjatku(self):
        def wywolaj(*_):
            raise zrodla.BladLex("proxy_niedostepny")
        wynik = self.pobierz(wywolaj)
        self.assertIn("proxy_niedostepny", wynik["brak"])
        self.assertEqual(wynik["przepisy"], [])

    def test_nieoczekiwany_wyjatek_jednego_zapytania_zostawia_pozostale(self):
        def wywolaj(fraza, zakres, liczba, limit_s):
            if zakres == "orzecznictwo":
                raise RuntimeError("awaria")
            return [przepis(505)]
        wynik = self.pobierz(wywolaj)
        self.assertEqual(len(wynik["przepisy"]), 1)
        self.assertIn("blad", wynik["brak"])

    def test_nie_wiecej_niz_4_rownolegle(self):
        stan = {"teraz": 0, "maks": 0}
        zamek = threading.Lock()

        def wywolaj(fraza, zakres, liczba, limit_s):
            with zamek:
                stan["teraz"] += 1
                stan["maks"] = max(stan["maks"], stan["teraz"])
            time.sleep(0.05)
            with zamek:
                stan["teraz"] -= 1
            return []
        self.pobierz(wywolaj)
        self.assertLessEqual(stan["maks"], zrodla.ROWNOLEGLE)
        self.assertGreaterEqual(stan["maks"], 2)

    def test_termin_calosci_zapisuje_spoznione_w_brak(self):
        def wywolaj(fraza, zakres, liczba, limit_s):
            time.sleep(0.4)
            return [przepis(505)]
        start = time.monotonic()
        wynik = self.pobierz(wywolaj, termin_s=0.15)
        self.assertLess(time.monotonic() - start, 0.35)
        self.assertIn("przekroczony_czas", wynik["brak"])
        self.assertEqual(wynik["przepisy"], [])

    def test_limit_czasu_wywolania_nie_przekracza_reszty_terminu(self):
        limity = []

        def wywolaj(fraza, zakres, liczba, limit_s):
            limity.append(limit_s)
            return []
        self.pobierz(wywolaj, termin_s=45)
        self.assertTrue(all(l <= zrodla.LIMIT_WYWOLANIA_S for l in limity))
        self.pobierz(wywolaj, termin_s=5)
        self.assertLessEqual(limity[-1], 5)


class Proxy(BaseHTTPRequestHandler):
    zachowanie = "ok"

    def do_POST(self):
        cialo = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        Proxy.ostatnie = cialo
        if Proxy.zachowanie == "503":
            tresc, kod = {"ok": False, "kod": "baza_obciazona"}, 503
        elif Proxy.zachowanie == "zle":
            tresc, kod = {"ok": True, "dane": {}}, 200
        elif Proxy.zachowanie == "wolno":
            time.sleep(2.5)
            tresc, kod = {"ok": True, "dane": {"scalone": []}}, 200
        else:
            tresc, kod = {"ok": True, "dane": {"scalone": [
                {"_akt_skrot": "kpc", "_numer": "505", "_migawka": "Treść.", "_ranga": 1.0, "warstwy": ["fts"], "_x": 1}]}}, 200
        dane = json.dumps(tresc).encode()
        self.send_response(kod)
        self.send_header("Content-Length", str(len(dane)))
        self.end_headers()
        self.wfile.write(dane)

    def log_message(self, *a):
        pass


class WywolanieProxy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.serwer = ThreadingHTTPServer(("127.0.0.1", 0), Proxy)
        cls.url = f"http://127.0.0.1:{cls.serwer.server_address[1]}"
        threading.Thread(target=cls.serwer.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.serwer.shutdown()
        cls.serwer.server_close()

    def tearDown(self):
        Proxy.zachowanie = "ok"

    def test_zadanie_ma_ksztalt_proxy_a_pola_traca_podkreslenie(self):
        lista = zrodla.wywolaj_szukaj("art. 505 kpc", "przepisy", 6, 5, self.url)
        self.assertEqual(Proxy.ostatnie, {"zapytanie": "art. 505 kpc", "zakres": "przepisy", "liczba": 6})
        self.assertEqual(lista[0]["akt_skrot"], "kpc")
        self.assertEqual(lista[0]["numer"], "505")
        self.assertEqual(lista[0]["warstwy"], ["fts"])
        self.assertEqual(lista[0]["x"], 1)

    def test_503_to_baza_obciazona(self):
        Proxy.zachowanie = "503"
        with self.assertRaises(zrodla.BladLex) as k:
            zrodla.wywolaj_szukaj("x", "przepisy", 6, 5, self.url)
        self.assertEqual(k.exception.kod, "baza_obciazona")

    def test_zla_koperta(self):
        Proxy.zachowanie = "zle"
        with self.assertRaises(zrodla.BladLex) as k:
            zrodla.wywolaj_szukaj("x", "przepisy", 6, 5, self.url)
        self.assertEqual(k.exception.kod, "zla_odpowiedz_proxy")

    def test_proxy_wylaczony(self):
        with self.assertRaises(zrodla.BladLex) as k:
            zrodla.wywolaj_szukaj("x", "przepisy", 6, 5, "http://127.0.0.1:9")
        self.assertEqual(k.exception.kod, "proxy_niedostepny")

    def test_przekroczony_czas_wywolania(self):
        Proxy.zachowanie = "wolno"
        with self.assertRaises(zrodla.BladLex) as k:
            zrodla.wywolaj_szukaj("x", "przepisy", 6, 1, self.url)
        self.assertEqual(k.exception.kod, "przekroczony_czas")

    def test_pelny_przebieg_przez_prawdziwe_wywolanie(self):
        wynik = zrodla.pobierz("windykacja", OPIS, wywolaj=lambda f, z, l, t: zrodla.wywolaj_szukaj(f, z, l, t, self.url))
        self.assertEqual([p["id"] for p in wynik["przepisy"]], ["P1"])
        self.assertEqual(wynik["przepisy"][0]["oznaczenie"], "art. 505 kpc")


if __name__ == "__main__":
    unittest.main()
