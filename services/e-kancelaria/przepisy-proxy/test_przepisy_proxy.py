# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy przepisy_proxy.py: biała lista czynności, rozmiar i JSON żądania, przekazanie do API LEX (mock HTTP).

Uruchomienie: cd services/e-kancelaria/przepisy-proxy && python3 -m unittest -v
"""

import http.client
import json
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import przepisy_proxy as M


class MockApi(BaseHTTPRequestHandler):
    zadania: list = []

    def _odpowiedz(self, kod, ladunek):
        tresc = json.dumps(ladunek).encode()
        self.send_response(kod)
        self.send_header("Content-Length", str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def do_GET(self):
        MockApi.zadania.append(("GET", self.path, self.headers.get("X-Danaco-Klucz"), None))
        self._odpowiedz(200, {"stan": "ok"})

    def do_POST(self):
        cialo = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        MockApi.zadania.append(("POST", self.path, self.headers.get("X-Danaco-Klucz"), cialo))
        if self.path == "/artykul" and cialo.get("brak"):
            self._odpowiedz(404, {"blad": "nie ma"})
        else:
            self._odpowiedz(200, {"sciezka": self.path})

    def log_message(self, *argumenty):
        pass


def uruchom(obsluga):
    serwer = ThreadingHTTPServer(("127.0.0.1", 0), obsluga)
    threading.Thread(target=serwer.serve_forever, daemon=True).start()
    return serwer


class TestProxyPrzepisow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.api = uruchom(MockApi)
        M.API = f"http://127.0.0.1:{cls.api.server_address[1]}"
        M.KLUCZ = "klucz-testowy"
        M.DZIENNIK = ""
        M.Obsluga.log_message = lambda *a: None
        cls.proxy = uruchom(M.Obsluga)

    @classmethod
    def tearDownClass(cls):
        for s in (cls.proxy, cls.api):
            s.shutdown()
            s.server_close()

    def setUp(self):
        MockApi.zadania = []

    def zapytaj(self, metoda, sciezka, cialo=None, naglowki=None):
        p = http.client.HTTPConnection("127.0.0.1", self.proxy.server_address[1], timeout=10)
        p.request(metoda, sciezka, body=cialo, headers=naglowki or {})
        o = p.getresponse()
        return o.status, json.loads(o.read())

    def test_czynnosc_z_bialej_listy_idzie_do_api_z_kluczem(self):
        kod, dane = self.zapytaj("POST", "/przepisy/artykul", json.dumps({"akt": "KC", "art": "118"}).encode())
        self.assertEqual((kod, dane["ok"], dane["dane"]["sciezka"]), (200, True, "/artykul"))
        self.assertEqual(MockApi.zadania, [("POST", "/artykul", "klucz-testowy", {"akt": "KC", "art": "118"})])

    def test_metryka_i_orzeczenie_maja_wlasne_sciezki_api(self):
        self.zapytaj("POST", "/metryka", b"{}")
        self.zapytaj("POST", "/orzeczenie", b"{}")
        self.assertEqual([z[1] for z in MockApi.zadania], ["/aktualnosc", "/eksport"])

    def test_czynnosc_spoza_listy_odrzucona_bez_wywolania_api(self):
        kod, dane = self.zapytaj("POST", "/usun", b"{}")
        self.assertEqual((kod, dane["kod"]), (404, "poza_bialą_listą"))
        self.assertEqual(MockApi.zadania, [])

    def test_stan_get_przekazany_jako_get(self):
        kod, dane = self.zapytaj("GET", "/stan")
        self.assertEqual((kod, dane["dane"]), (200, {"stan": "ok"}))
        self.assertEqual(MockApi.zadania[0][:2], ("GET", "/stan"))

    def test_nieznany_get(self):
        self.assertEqual(self.zapytaj("GET", "/artykul")[0], 404)

    def test_zly_json_i_zly_rozmiar(self):
        self.assertEqual(self.zapytaj("POST", "/szukaj", b"{")[1]["kod"], "zly_json")
        kod, dane = self.zapytaj("POST", "/szukaj", b"{}", {"Content-Length": "abc"})
        self.assertEqual((kod, dane["kod"]), (413, "zly_rozmiar"))
        self.assertEqual(MockApi.zadania, [])

    def test_blad_api_przekazany_kodem(self):
        kod, dane = self.zapytaj("POST", "/artykul", json.dumps({"brak": True}).encode())
        self.assertEqual((kod, dane["kod"]), (404, "api_odrzucilo"))

    def test_niedostepne_api_daje_504(self):
        stare = M.API
        M.API = "http://127.0.0.1:9"
        try:
            kod, dane = self.zapytaj("POST", "/artykul", b"{}")
        finally:
            M.API = stare
        self.assertEqual((kod, dane["kod"]), (504, "przekroczony_czas"))

    def test_wyczerpana_pula_polaczen_bazy_liczy_sie_do_limitu(self):
        # INT-07-04: brak wolnego polaczenia z baza nie wydluza odpowiedzi ponad calkowity limit czynnosci.
        from unittest import mock
        import time
        for _ in range(M.MAKS_POLACZEN_BAZY):
            M._semafor_bazy.acquire()
        try:
            with mock.patch.dict(M.CZYNNOSCI, {"artykul": ("/artykul", 1.5)}):
                start = time.monotonic()
                kod, dane = self.zapytaj("POST", "/artykul", b"{}")
                czas = time.monotonic() - start
        finally:
            for _ in range(M.MAKS_POLACZEN_BAZY):
                M._semafor_bazy.release()
        self.assertEqual((kod, dane["kod"]), (503, "baza_obciazona"))
        self.assertLess(czas, 1.5)
        self.assertEqual(MockApi.zadania, [])

    def test_brak_wolnej_pamieci_odrzuca_zadanie_bez_wywolania_api(self):
        from unittest import mock
        with mock.patch.object(M, "pamiec_wystarczy", return_value=False):
            kod, dane = self.zapytaj("POST", "/artykul", b"{}")
        self.assertEqual((kod, dane["kod"]), (503, "baza_obciazona"))
        self.assertEqual(MockApi.zadania, [])

    def test_wiele_rownoleglych_zadan_przechodzi_bez_kolejki_i_stalego_limitu(self):
        # Decyzja wlasciciela 12.10.2026: zadnego stalego limitu rownoleglosci (dawniej 4 + kolejka 8 -> 503).
        wyniki = []

        def wolaj():
            wyniki.append(self.zapytaj("POST", "/artykul", b"{}")[0])

        watki = [threading.Thread(target=wolaj) for _ in range(20)]
        for w in watki:
            w.start()
        for w in watki:
            w.join()
        self.assertEqual(wyniki, [200] * 20)
        self.assertFalse(hasattr(M, "MAKS_KOLEJKI"))
        self.assertFalse(hasattr(M, "LIMIT_ROWNOLEGLE"))

    def test_pamiec_wystarczy_czyta_memavailable(self):
        from unittest import mock
        with mock.patch.object(M, "PAMIEC_REZERWA_MB", 10 ** 9):
            self.assertFalse(M.pamiec_wystarczy())
        with mock.patch.object(M, "PAMIEC_REZERWA_MB", 0):
            self.assertTrue(M.pamiec_wystarczy())


if __name__ == "__main__":
    unittest.main()
