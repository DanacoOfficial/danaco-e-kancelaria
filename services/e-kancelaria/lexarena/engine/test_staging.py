# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy staging.py: podłączenie staging do produkcji i przekazanie zlecenia (lokalny serwer HTTP, bez CLI).

Uruchomienie z katalogu engine: python3 -B -m unittest test_staging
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

    def test_przekazanie_tylko_z_production_i_tylko_dla_krokow_lexareny(self):
        self.zapisz(json.dumps({"do": 4_000_000_000}))
        for sciezka in ("/zrodla", "/runda", "/ocena", "/skrypt"):
            self.assertIsNotNone(staging.przekazac(sciezka, "production", self.plik), sciezka)
            self.assertIsNone(staging.przekazac(sciezka, "staging", self.plik), sciezka)
        for sciezka in ("/stan", "/analiza", "/asystent", "/poczta"):
            self.assertIsNone(staging.przekazac(sciezka, "production", self.plik), sciezka)

    def test_plik_podlaczenia_jest_wlasny_dla_lexareny(self):
        # Katalog danych może ustawić inny moduł testów (LEXARENA_ENGINE_KATALOG_DANYCH); plik ma leżeć w katalogu danych
        # LexAreny, a domyślnie w data/lexarena — nigdy w katalogu danych engine LexAI Pro.
        # Wartości modułu zależą od środowiska w chwili importu; sprawdzamy domyślne na świeżo wczytanym module.
        import importlib
        czyste = {k: v for k, v in os.environ.items() if not k.startswith("LEXARENA_ENGINE_")}
        with patch.dict(os.environ, czyste, clear=True):
            modul = importlib.reload(staging)
            plik, adres = modul.PLIK_PODLACZENIA, modul.STAGING_URL
        importlib.reload(staging)
        self.assertTrue(plik.endswith("/data/lexarena/podlaczenie-staging.json"), plik)
        self.assertEqual(adres, "http://127.0.0.1:8799")


class Odbiorca(BaseHTTPRequestHandler):
    def do_POST(self):
        cialo = self.rfile.read(int(self.headers["Content-Length"]))
        tresc = b"\xff" if self.path == "/bad-utf8" else json.dumps(
            {"ok": True, "sciezka": self.path, "cialo": cialo.decode(),
             "sekret": self.headers.get("X-Lexarena-Engine-Secret"), "stary_sekret": self.headers.get("X-Engine-Secret")},
        ).encode()
        self.send_response(200 if self.path == "/runda" else 503)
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

    def test_przekazuje_cialo_i_sekret_w_naglowku_lexareny(self):
        kod, ladunek = staging.przekaz("/runda", b'{"brief":"x"}', "s3kret", 5, self.url)
        self.assertEqual(kod, 200)
        self.assertEqual((ladunek["sciezka"], ladunek["cialo"], ladunek["sekret"], ladunek["stary_sekret"]),
                         ("/runda", '{"brief":"x"}', "s3kret", None))

    def test_kod_bledu_staging_wraca_bez_zmian(self):
        kod, ladunek = staging.przekaz("/zrodla", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["sciezka"]), (503, "/zrodla"))

    def test_staging_nieosiagalny(self):
        kod, ladunek = staging.przekaz("/runda", b"{}", "s", 2, "http://127.0.0.1:9")
        self.assertEqual((kod, ladunek["kod"]), (502, "staging_nieosiagalny"))

    def test_bledne_utf8_z_staging_ma_kontraktowy_blad(self):
        kod, ladunek = staging.przekaz("/bad-utf8", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["kod"]), (502, "zla_odpowiedz_staging"))

    def test_blad_odczytu_http_error_zamyka_odpowiedz_i_wraca_kontraktem(self):
        odpowiedz = Mock()
        odpowiedz.read.side_effect = OSError("przerwany odczyt")
        blad = urllib.error.HTTPError(self.url, 503, "Service Unavailable", {}, odpowiedz)
        with patch("urllib.request.urlopen", side_effect=blad):
            kod, ladunek = staging.przekaz("/runda", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["kod"]), (502, "zla_odpowiedz_staging"))
        odpowiedz.close.assert_called_once()

    def test_domyslny_limit_przekazania_to_120_s(self):
        self.assertEqual(staging.LIMIT_PRZEKAZANIA_S, 120)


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
