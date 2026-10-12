"""Testy przedsionek.py: podłączenie przedsionka do produkcji i przekazanie zlecenia (lokalny serwer HTTP, bez CLI).

Uruchomienie z katalogu silnika: python3 -B -m unittest test_przedsionek
"""

import json
import os
import tempfile
import threading
import urllib.error
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest.mock import Mock, patch

import przedsionek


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
        self.assertIsNone(przedsionek.podlaczenie(self.plik, 1000))

    def test_aktywne_przed_koncem(self):
        self.zapisz(json.dumps({"od": 900, "do": 2000, "wydanie": "w1"}))
        self.assertEqual(przedsionek.podlaczenie(self.plik, 1000), {"od": 900, "do": 2000.0, "wydanie": "w1"})

    def test_wygasle(self):
        self.zapisz(json.dumps({"do": 1000}))
        self.assertIsNone(przedsionek.podlaczenie(self.plik, 1000))

    def test_uszkodzony_plik(self):
        for tresc in (
            "", "{", "[]", '{"do": "jutro"}', '{"od": 1}',
            '{"do": NaN}', '{"do": Infinity}', '{"do": -Infinity}',
            '{"do": "NaN"}', '{"do": "Infinity"}', '{"do": true}',
        ):
            self.zapisz(tresc)
            self.assertIsNone(przedsionek.podlaczenie(self.plik, 1000), tresc)

    def test_przekazanie_tylko_z_produkcji_i_tylko_dla_krokow_lexareny(self):
        self.zapisz(json.dumps({"do": 4_000_000_000}))
        for sciezka in ("/zrodla", "/runda", "/ocena", "/skrypt"):
            self.assertIsNotNone(przedsionek.przekazac(sciezka, "produkcja", self.plik), sciezka)
            self.assertIsNone(przedsionek.przekazac(sciezka, "przedsionek", self.plik), sciezka)
        for sciezka in ("/stan", "/analiza", "/asystent", "/poczta"):
            self.assertIsNone(przedsionek.przekazac(sciezka, "produkcja", self.plik), sciezka)

    def test_plik_podlaczenia_jest_wlasny_dla_lexareny(self):
        self.assertTrue(przedsionek.PLIK_PODLACZENIA.endswith("/data/lexarena/podlaczenie-przedsionka.json"), przedsionek.PLIK_PODLACZENIA)
        self.assertEqual(przedsionek.PRZEDSIONEK_URL, "http://127.0.0.1:8799")


class Odbiorca(BaseHTTPRequestHandler):
    def do_POST(self):
        cialo = self.rfile.read(int(self.headers["Content-Length"]))
        tresc = b"\xff" if self.path == "/bad-utf8" else json.dumps(
            {"ok": True, "sciezka": self.path, "cialo": cialo.decode(),
             "sekret": self.headers.get("X-Lexarena-Sekret"), "stary_sekret": self.headers.get("X-Silnik-Sekret")},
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
        kod, ladunek = przedsionek.przekaz("/runda", b'{"brief":"x"}', "s3kret", 5, self.url)
        self.assertEqual(kod, 200)
        self.assertEqual((ladunek["sciezka"], ladunek["cialo"], ladunek["sekret"], ladunek["stary_sekret"]),
                         ("/runda", '{"brief":"x"}', "s3kret", None))

    def test_kod_bledu_przedsionka_wraca_bez_zmian(self):
        kod, ladunek = przedsionek.przekaz("/zrodla", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["sciezka"]), (503, "/zrodla"))

    def test_przedsionek_nieosiagalny(self):
        kod, ladunek = przedsionek.przekaz("/runda", b"{}", "s", 2, "http://127.0.0.1:9")
        self.assertEqual((kod, ladunek["kod"]), (502, "przedsionek_nieosiagalny"))

    def test_bledne_utf8_z_przedsionka_ma_kontraktowy_blad(self):
        kod, ladunek = przedsionek.przekaz("/bad-utf8", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["kod"]), (502, "zla_odpowiedz_przedsionka"))

    def test_blad_odczytu_http_error_zamyka_odpowiedz_i_wraca_kontraktem(self):
        odpowiedz = Mock()
        odpowiedz.read.side_effect = OSError("przerwany odczyt")
        blad = urllib.error.HTTPError(self.url, 503, "Service Unavailable", {}, odpowiedz)
        with patch("urllib.request.urlopen", side_effect=blad):
            kod, ladunek = przedsionek.przekaz("/runda", b"{}", "s", 5, self.url)
        self.assertEqual((kod, ladunek["kod"]), (502, "zla_odpowiedz_przedsionka"))
        odpowiedz.close.assert_called_once()

    def test_domyslny_limit_przekazania_to_120_s(self):
        self.assertEqual(przedsionek.LIMIT_PRZEKAZANIA_S, 120)


class TestWydania(unittest.TestCase):
    def test_plik_wydania_z_katalogu_nadrzednego(self):
        with tempfile.TemporaryDirectory() as k:
            os.mkdir(os.path.join(k, "silnik"))
            with open(os.path.join(k, "WYDANIE"), "w", encoding="utf-8") as f:
                f.write("wersja=1.0.0\ncommit=abc\n")
            self.assertEqual(przedsionek.wydanie(os.path.join(k, "silnik")), {"wersja": "1.0.0", "commit": "abc"})
            self.assertIsNone(przedsionek.wydanie(os.path.join(k, "brak", "silnik")))


if __name__ == "__main__":
    unittest.main()
