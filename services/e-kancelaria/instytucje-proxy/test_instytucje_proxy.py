# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy instytucje_proxy.py: biała lista, GET z parametrami, POST z JSON, kody błędów API (mock HTTP).

Uruchomienie: cd services/e-kancelaria/instytucje-proxy && python3 -m unittest -v
"""

import http.client
import json
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import instytucje_proxy as M


class MockApi(BaseHTTPRequestHandler):
    zadania: list = []

    def _odpowiedz(self, kod, ladunek):
        tresc = json.dumps(ladunek).encode()
        self.send_response(kod)
        self.send_header("Content-Length", str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def do_GET(self):
        MockApi.zadania.append(("GET", self.path, self.headers.get("X-Danaco-Instytucje-Token"), None))
        self._odpowiedz(200, {"zdrowie": "ok"})

    def do_POST(self):
        cialo = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        MockApi.zadania.append(("POST", self.path, self.headers.get("X-Danaco-Instytucje-Token"), cialo))
        if cialo.get("id") == "brak":
            self._odpowiedz(404, {"przyczyna": "nie ma jednostki"})
        elif cialo.get("id") == "zle":
            self._odpowiedz(400, {"przyczyna": "zly identyfikator"})
        else:
            self._odpowiedz(200, {"sciezka": self.path, "cialo": cialo})

    def log_message(self, *argumenty):
        pass


def uruchom(obsluga):
    # Kolejka listen jak w API instytucji (128): domyślne 5 z socketserver przy 30 połączeniach naraz
    # gubiło pojedyncze połączenie (ECONNRESET, ok. 1/3 przebiegów także sprzed P11.7).
    klasa = type("SerwerTestowy", (ThreadingHTTPServer,), {"request_queue_size": 128})
    serwer = klasa(("127.0.0.1", 0), obsluga)
    threading.Thread(target=serwer.serve_forever, daemon=True).start()
    return serwer


class TestProxyInstytucji(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.api = uruchom(MockApi)
        M.API = f"http://127.0.0.1:{cls.api.server_address[1]}"
        M.TOKEN = "token-testowy"
        M.LIMIT_S = 3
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

    def test_get_z_parametrami_idzie_jako_post_z_jsonem_i_tokenem(self):
        kod, dane = self.zapytaj("GET", "/instytucje/szukaj?fraza=S%C4%85d%20Rejonowy&miasto=Krak%C3%B3w")
        self.assertEqual((kod, dane["ok"]), (200, True))
        self.assertEqual(MockApi.zadania,
                         [("POST", "/szukaj", "token-testowy", {"fraza": "Sąd Rejonowy", "miasto": "Kraków"})])

    def test_zdrowie_i_stan_sa_get(self):
        self.zapytaj("GET", "/zdrowie")
        self.zapytaj("POST", "/stan", b"{}")
        self.assertEqual([(z[0], z[1]) for z in MockApi.zadania], [("GET", "/zdrowie"), ("GET", "/stan")])

    def test_spoza_listy_odrzucone(self):
        self.assertEqual(self.zapytaj("GET", "/admin")[1]["kod"], "nieznana_sciezka")
        self.assertEqual(self.zapytaj("POST", "/admin", b"{}")[1]["kod"], "poza_biala_lista")
        self.assertEqual(MockApi.zadania, [])

    def test_post_wymaga_obiektu_json_i_limitu_rozmiaru(self):
        self.assertEqual(self.zapytaj("POST", "/jednostka", b"[1]")[1]["kod"], "zly_json")
        kod, dane = self.zapytaj("POST", "/jednostka", b"{" + b" " * (M.MAKS_CIALO + 1) + b"}")
        self.assertEqual((kod, dane["kod"]), (413, "zly_rozmiar"))
        self.assertEqual(MockApi.zadania, [])

    def test_kody_bledow_api_z_przyczyna(self):
        kod, dane = self.zapytaj("POST", "/jednostka", json.dumps({"id": "brak"}).encode())
        self.assertEqual((kod, dane["kod"], dane["przyczyna"]), (404, "nie_znaleziono", "nie ma jednostki"))
        kod, dane = self.zapytaj("POST", "/jednostka", json.dumps({"id": "zle"}).encode())
        self.assertEqual((kod, dane["kod"]), (400, "zle_zapytanie"))

    def test_niedostepne_api_daje_504(self):
        stare = M.API
        M.API = "http://127.0.0.1:9"
        try:
            kod, dane = self.zapytaj("POST", "/wydzialy", b"{}")
        finally:
            M.API = stare
        self.assertEqual((kod, dane["kod"]), (504, "przekroczony_czas"))

    def test_brak_wolnej_pamieci_odrzuca_zadanie(self):
        from unittest import mock
        with mock.patch.object(M, "pamiec_wystarczy", return_value=False):
            kod, dane = self.zapytaj("POST", "/jednostka", b'{"id": "x"}')
        self.assertEqual((kod, dane["kod"]), (503, "api_obciazone"))

    def test_wiele_rownoleglych_zadan_przechodzi_bez_stalego_limitu(self):
        # Decyzja właściciela 12.10.2026: żadnego stałego limitu równoległości (dawniej 6 + kolejka 12 → 503).
        wyniki = []

        def wolaj():
            try:
                wyniki.append(self.zapytaj("POST", "/wydzialy", b"{}")[0])
            except OSError as blad:  # błąd połączenia widoczny w asercji zamiast skróconej listy
                wyniki.append(repr(blad))

        watki = [threading.Thread(target=wolaj) for _ in range(30)]
        for w in watki:
            w.start()
        for w in watki:
            w.join()
        self.assertEqual(wyniki, [200] * 30)
        for nazwa in ("LIMIT_ROWNOLEGLE", "MAKS_KOLEJKI", "_semafor_bazy"):
            self.assertFalse(hasattr(M, nazwa), nazwa)

    def test_pamiec_wystarczy_czyta_memavailable(self):
        from unittest import mock
        with mock.patch.object(M, "PAMIEC_REZERWA_MB", 10 ** 9):
            self.assertFalse(M.pamiec_wystarczy())
        with mock.patch.object(M, "PAMIEC_REZERWA_MB", 0):
            self.assertTrue(M.pamiec_wystarczy())


if __name__ == "__main__":
    unittest.main()
