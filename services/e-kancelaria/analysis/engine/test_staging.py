# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy staging.py: podłączenie staging do produkcji i przekazanie zlecenia (lokalny serwer HTTP, bez CLI).

Uruchomienie: python3 -m unittest discover -s services/e-kancelaria/analysis/engine -p 'test_*.py' -v
"""

import json
import os
import tempfile
import threading
import urllib.error
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest.mock import Mock, patch

import staging


class TestPodlaczenia(unittest.TestCase):
    def setUp(self):
        self.katalog = tempfile.TemporaryDirectory()
        self.plik = os.path.join(self.katalog.name, "podlaczenie.json")

    def tearDown(self):
        self.katalog.cleanup()

    def zapisz(self, tresc: str):
        with open(self.plik, "w", encoding="utf-8") as f:
            f.write(tresc)

    def test_brak_pliku(self):
        self.assertIsNone(staging.podlaczenie(self.plik, 1000))

    def test_aktywne_przed_koncem(self):
        self.zapisz(json.dumps({"od": 900, "do": 2000, "release": "w1"}))
        self.assertEqual(staging.podlaczenie(self.plik, 1000), {"od": 900, "do": 2000.0, "release": "w1"})

    def test_wygasle(self):
        self.zapisz(json.dumps({"do": 1000}))
        self.assertIsNone(staging.podlaczenie(self.plik, 1000))

    def test_uszkodzony_plik(self):
        for tresc in (
            "", "{", "[]", '{"do": "jutro"}', '{"od": 1}',
            '{"do": NaN}', '{"do": Infinity}', '{"do": -Infinity}',
            '{"do": "NaN"}', '{"do": "Infinity"}', '{"do": true}',
        ):
            self.zapisz(tresc)
            self.assertIsNone(staging.podlaczenie(self.plik, 1000), tresc)

    def test_przekazanie_tylko_z_production_i_dla_analizy_oraz_asystenta(self):
        self.zapisz(json.dumps({"do": 4_000_000_000}))
        self.assertIsNotNone(staging.przekazac("/analiza", "production", self.plik))
        self.assertIsNotNone(staging.przekazac("/asystent", "production", self.plik))
        self.assertIsNone(staging.przekazac("/poczta", "production", self.plik))
        self.assertIsNone(staging.przekazac("/analiza", "staging", self.plik))


class Odbiorca(BaseHTTPRequestHandler):
    def do_POST(self):
        cialo = self.rfile.read(int(self.headers["Content-Length"]))
        tresc = b"\xff" if self.path == "/bad-utf8" else json.dumps(
            {"ok": True, "sciezka": self.path, "cialo": cialo.decode(),
             "sekret": self.headers.get("X-Engine-Secret")},
        ).encode()
        self.send_response(200 if self.path == "/asystent" else 503)
        self.send_header("Content-Length", str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def log_message(self, *argumenty):
        pass


class TestPrzekazu(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.serwer = ThreadingHTTPServer(("127.0.0.1", 0), Odbiorca)
        cls.url = f"http://127.0.0.1:{cls.serwer.server_address[1]}"
        threading.Thread(target=cls.serwer.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.serwer.shutdown()
        cls.serwer.server_close()

    def test_przekazuje_cialo_i_sekret(self):
        kod, ladunek = staging.przekaz("/asystent", b'{"pytanie":"x"}', "s3kret", 5, self.url)
        self.assertEqual(kod, 200)
        self.assertEqual((ladunek["sciezka"], ladunek["cialo"], ladunek["sekret"]),
                         ("/asystent", '{"pytanie":"x"}', "s3kret"))

    def test_kod_bledu_staging_wraca_bez_zmian(self):
        kod, ladunek = staging.przekaz("/analiza", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["sciezka"]), (503, "/analiza"))

    def test_staging_nieosiagalny(self):
        kod, ladunek = staging.przekaz("/asystent", b"{}", "s", 2, "http://127.0.0.1:9")
        self.assertEqual((kod, ladunek["kod"]), (502, "staging_nieosiagalny"))

    def test_bledne_utf8_z_staging_ma_kontraktowy_blad(self):
        kod, ladunek = staging.przekaz("/bad-utf8", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["kod"]), (502, "zla_odpowiedz_staging"))

    def test_blad_odczytu_http_error_zamyka_odpowiedz_i_wraca_kontraktem(self):
        odpowiedz = Mock()
        odpowiedz.read.side_effect = OSError("przerwany odczyt")
        blad = urllib.error.HTTPError(self.url, 503, "Service Unavailable", {}, odpowiedz)
        with patch("urllib.request.urlopen", side_effect=blad):
            kod, ladunek = staging.przekaz("/asystent", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["kod"]), (502, "zla_odpowiedz_staging"))
        odpowiedz.close.assert_called_once()


class TestWydania(unittest.TestCase):
    def test_plik_release_z_katalogu_nadrzednego(self):
        with tempfile.TemporaryDirectory() as k:
            os.mkdir(os.path.join(k, "engine"))
            with open(os.path.join(k, "WYDANIE"), "w", encoding="utf-8") as f:
                f.write("wersja=1.0.0\ncommit=abc\n")
            self.assertEqual(staging.release(os.path.join(k, "engine")), {"wersja": "1.0.0", "commit": "abc"})
            self.assertIsNone(staging.release(os.path.join(k, "brak", "engine")))


if __name__ == "__main__":
    unittest.main()
