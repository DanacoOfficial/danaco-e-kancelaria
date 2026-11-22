# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy kontraktowe proxy (analysis_proxy.py) bez sieci zewnętrznej.

Mocks engine i Workera to lokalne serwery HTTP na 127.0.0.1 z losowym portem.
Uruchomienie: python3 -m unittest discover -s services/e-kancelaria/analysis-proxy -p 'test_*.py' -v
"""

import hashlib
import hmac
import http.client
import importlib.util
import json
import os
import queue
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest import mock

KATALOG = os.path.dirname(os.path.abspath(__file__))
SEKRET_WEJSCIA = "sekret-testowy"
SEKRET_ENGINE = "sekret-engine-testowy"
SEKRET_WORKERA = "sekret-workera-testowy"
# Ten sam wektor co w worker/test/podpisy.test.ts (kontrakt Worker ↔ proxy).
WEKTOR = ("1700000000", b'{"sprawa_id":"abc","kategoria":"windykacja"}',
          "baa4fb5b65811a918f19ac648dd8ffc8a33b67a1ad9cb5d4f27500dabe1a36d8")


class Mock:
    """Serwer HTTP odpowiadający z kolejki odpowiedzi i zapisujący żądania."""

    def __init__(self):
        self.zadania = queue.Queue()
        self.odpowiedzi = queue.Queue()
        mock_server = self

        class Obsluga(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_GET(self):
                mock_server.zadania.put((self.path, dict(self.headers), b""))
                tresc = json.dumps({"ok": True, "usluga": "ekancelaria-lexarena"}).encode()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(tresc)))
                self.end_headers()
                self.wfile.write(tresc)

            def do_POST(self):
                cialo = self.rfile.read(int(self.headers.get("Content-Length") or 0))
                try:
                    kod, ladunek = mock_server.odpowiedzi.get_nowait()
                except queue.Empty:
                    kod, ladunek = 200, {"ok": True}
                tresc = json.dumps(ladunek).encode()
                # Żądanie trafia do kolejki przed odpowiedzią: klient, który ją dostał, widzi już swój wpis
                # (zapis po odpowiedzi dawał wyścig — qsize w teście i wpisy przeciekające do następnego testu).
                mock_server.zadania.put((self.path, dict(self.headers), cialo))
                self.send_response(kod)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(tresc)))
                self.end_headers()
                self.wfile.write(tresc)

        self.serwer = ThreadingHTTPServer(("127.0.0.1", 0), Obsluga)
        self.adres = f"http://127.0.0.1:{self.serwer.server_address[1]}"
        threading.Thread(target=self.serwer.serve_forever, daemon=True).start()

    def zamknij(self):
        self.serwer.shutdown()
        self.serwer.server_close()


def zaladuj_proxy(srodowisko: dict):
    with mock.patch.dict(os.environ, srodowisko):
        spec = importlib.util.spec_from_file_location("proxy_testowany", os.path.join(KATALOG, "analysis_proxy.py"))
        modul = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(modul)
    return modul


def podpisz(cialo: bytes, znacznik: str = "", sekret: str = SEKRET_WEJSCIA) -> dict:
    znacznik = znacznik or str(int(time.time()))
    podpis = hmac.new(sekret.encode(), f"{znacznik}.".encode() + cialo, hashlib.sha256).hexdigest()
    return {"X-Worker-Timestamp": znacznik, "X-Worker-Signature": podpis}


class TestProxy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = Mock()
        cls.worker = Mock()
        cls.tmp = tempfile.TemporaryDirectory()
        cls.dziennik = os.path.join(cls.tmp.name, "proxy.log")
        cls.proxy = zaladuj_proxy({
            "PROXY_SECRET": SEKRET_WEJSCIA, "PROXY_ENGINE_SECRET": SEKRET_ENGINE,
            "PROXY_ENGINE_URL": cls.engine.adres, "PROXY_WORKER_SECRET": SEKRET_WORKERA,
            "PROXY_ODDZWON_URL": cls.worker.adres, "PROXY_DZIENNIK": cls.dziennik,
            "PROXY_LIMIT_CZASU": "10", "PROXY_ODDZWON_LIMIT": "5",
            "PROXY_KATALOG_STANU": os.path.join(cls.tmp.name, "stan"),
        })
        cls.proxy.Obsluga.log_message = lambda *a: None
        cls.serwer = ThreadingHTTPServer(("127.0.0.1", 0), cls.proxy.Obsluga)
        cls.port = cls.serwer.server_address[1]
        threading.Thread(target=cls.serwer.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.serwer.shutdown()
        cls.serwer.server_close()
        cls.engine.zamknij()
        cls.worker.zamknij()
        cls.tmp.cleanup()

    def setUp(self):
        for mock_server in (self.engine, self.worker):
            for q in (mock_server.zadania, mock_server.odpowiedzi):
                while not q.empty():
                    q.get_nowait()
        # Każdy test ma własny katalog stanu (kolejka doręczeń, zlecenia przyjęte, odrzucone).
        self.stan = tempfile.mkdtemp(dir=self.tmp.name)
        latka = mock.patch.object(self.proxy, "KATALOG_STANU", self.stan)
        latka.start()
        self.addCleanup(latka.stop)

    def zapytaj(self, metoda, sciezka, cialo=b"", naglowki=None):
        polaczenie = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        polaczenie.request(metoda, sciezka, body=cialo or None, headers=naglowki or {})
        odp = polaczenie.getresponse()
        tresc = odp.read()
        polaczenie.close()
        return odp.status, (json.loads(tresc) if tresc else {})

    # --- podpis -----------------------------------------------------------
    def test_wektor_wspolny_z_workerem(self):
        znacznik, cialo, podpis = WEKTOR
        with mock.patch.object(self.proxy.time, "time", return_value=int(znacznik)):
            self.assertTrue(self.proxy.podpis_zgodny(
                {"X-Worker-Timestamp": znacznik, "X-Worker-Signature": podpis}, cialo))

    def test_podpis_odrzucony(self):
        cialo = b'{"sprawa_id":"x"}'
        dobre = podpisz(cialo)
        self.assertTrue(self.proxy.podpis_zgodny(dobre, cialo))
        self.assertFalse(self.proxy.podpis_zgodny(dobre, cialo + b" "))
        self.assertFalse(self.proxy.podpis_zgodny(podpisz(cialo, sekret="inny"), cialo))
        self.assertFalse(self.proxy.podpis_zgodny(podpisz(cialo, str(int(time.time()) - 301)), cialo))
        self.assertFalse(self.proxy.podpis_zgodny({"X-Worker-Timestamp": "abc", "X-Worker-Signature": "00"}, cialo))
        self.assertFalse(self.proxy.podpis_zgodny({}, cialo))
        with mock.patch.object(self.proxy, "SEKRET_WEJSCIA", ""):
            self.assertFalse(self.proxy.podpis_zgodny(podpisz(cialo, sekret=""), cialo))

    # --- trasy ------------------------------------------------------------
    def test_stan_i_nieznana_sciezka(self):
        self.assertEqual(self.zapytaj("GET", "/engine/stan"), (200, {"ok": True, "usluga": "ekancelaria-analysis-proxy"}))
        self.assertEqual(self.zapytaj("GET", "/inne")[0], 404)
        self.assertEqual(self.zapytaj("POST", "/engine/inne", b"{}")[0], 404)

    def test_bez_podpisu_401_i_engine_nietkniety(self):
        for sciezka in ("/engine/analiza", "/engine/zlec", "/engine/asystent", "/engine/poczta"):
            kod, dane = self.zapytaj("POST", sciezka, b'{"sprawa_id":"x"}', {"Content-Type": "application/json"})
            self.assertEqual((kod, dane.get("kod")), (401, "brak_upowaznienia"), sciezka)
        self.assertTrue(self.engine.zadania.empty())

    def test_dawny_adres_silnik_dziala_jak_engine(self):
        # Okno wydania 2026-10: Worker sprzed zmiany nazw woła /silnik/*; proxy obsługuje go jak /engine/*.
        self.assertEqual(self.zapytaj("GET", "/silnik/stan"), (200, {"ok": True, "usluga": "ekancelaria-analysis-proxy"}))
        cialo = json.dumps({"sprawa_id": "s-alias", "kategoria": "windykacja"}).encode()
        self.engine.odpowiedzi.put((200, {"ok": True, "sprawa_id": "s-alias", "wynik": {"findings": []}}))
        kod, dane = self.zapytaj("POST", "/silnik/analiza", cialo, podpisz(cialo))
        self.assertEqual((kod, dane["sprawa_id"]), (200, "s-alias"))
        self.assertEqual(self.zapytaj("GET", "/silnikx/stan")[0], 404)

    def test_puste_cialo_413(self):
        self.assertEqual(self.zapytaj("POST", "/engine/analiza", b"", {"Content-Length": "0"})[0], 413)

    def test_analiza_przekazana_z_sekretem_engine(self):
        cialo = json.dumps({"sprawa_id": "s1", "kategoria": "windykacja"}).encode()
        self.engine.odpowiedzi.put((200, {"ok": True, "sprawa_id": "s1", "wynik": {"findings": []}}))
        kod, dane = self.zapytaj("POST", "/engine/analiza", cialo, podpisz(cialo))
        self.assertEqual(kod, 200)
        self.assertEqual(dane["sprawa_id"], "s1")
        self.assertIn("czas_proxy_ms", dane)
        sciezka, naglowki, przekazane = self.engine.zadania.get(timeout=5)
        self.assertEqual((sciezka, przekazane), ("/analiza", cialo))
        self.assertEqual(naglowki.get("X-Engine-Secret"), SEKRET_ENGINE)

    def test_kod_engine_przechodzi_do_wywolujacego(self):
        cialo = b'{"sprawa_id":"s2","kategoria":"x"}'
        self.engine.odpowiedzi.put((429, {"ok": False, "kod": "limit_konta"}))
        kod, dane = self.zapytaj("POST", "/engine/analiza", cialo, podpisz(cialo))
        self.assertEqual((kod, dane["kod"]), (429, "limit_konta"))

    def test_engine_nieosiagalny_504(self):
        cialo = b'{"sprawa_id":"s3","kategoria":"x"}'
        with mock.patch.object(self.proxy, "ENGINE_URL", "http://127.0.0.1:9"):
            kod, dane = self.zapytaj("POST", "/engine/analiza", cialo, podpisz(cialo))
        self.assertEqual((kod, dane["kod"]), (504, "engine_nieosiagalny"))

    def test_zlecenie_bez_sprawy_albo_zle(self):
        for cialo, oczekiwany in ((b'{"kategoria":"x"}', "brak_sprawy"), (b"{nie-json", "zle_zadanie")):
            kod, dane = self.zapytaj("POST", "/engine/zlec", cialo, podpisz(cialo))
            self.assertEqual((kod, dane["kod"]), (400, oczekiwany))

    def test_zlecenie_202_i_oddzwonienie_do_workera(self):
        cialo = b'{"sprawa_id":"s4","kategoria":"x"}'
        wynik = {"ok": True, "sprawa_id": "s4", "wynik": {"findings": ["a"]}}
        self.engine.odpowiedzi.put((200, wynik))
        kod, dane = self.zapytaj("POST", "/engine/zlec", cialo, podpisz(cialo))
        self.assertEqual((kod, dane), (202, {"ok": True, "kod": "przyjete", "sprawa_id": "s4"}))
        sciezka, naglowki, odeslane = self.worker.zadania.get(timeout=10)
        self.assertEqual(sciezka, "/wynik-cli/s4")
        self.assertEqual(naglowki.get("X-Worker-Secret"), SEKRET_WORKERA)
        # Cloudflare blokuje domyślny User-Agent urllib (błąd 1010).
        self.assertFalse(naglowki.get("User-Agent", "").startswith("Python-urllib"))
        ladunek = json.loads(odeslane)
        self.assertEqual(ladunek["wynik"], wynik["wynik"])
        self.assertIn("czas_proxy_ms", ladunek)

    def test_blad_engine_tez_jest_odsylany(self):
        cialo = b'{"sprawa_id":"s5","kategoria":"x"}'
        self.engine.odpowiedzi.put((502, {"ok": False, "kod": "przekroczony_czas"}))
        self.assertEqual(self.zapytaj("POST", "/engine/zlec", cialo, podpisz(cialo))[0], 202)
        _, _, odeslane = self.worker.zadania.get(timeout=10)
        self.assertEqual(json.loads(odeslane)["kod"], "przekroczony_czas")

    def test_oddzwonienie_ponawiane_po_5xx(self):
        self.worker.odpowiedzi.put((503, {"ok": False}))
        self.worker.odpowiedzi.put((200, {"ok": True}))
        self.engine.odpowiedzi.put((200, {"ok": True, "wynik": {"findings": []}}))
        with mock.patch.object(self.proxy.time, "sleep"):
            self.proxy.wykonaj_i_oddzwon(b'{"sprawa_id":"s6"}', "s6")
        self.assertEqual(self.worker.zadania.qsize(), 2)
        with open(self.dziennik, encoding="utf-8") as f:
            self.assertIn("oddzwonienie dostarczone sprawa=s6", f.read())

    def test_oddzwonienie_401_bez_ponowien(self):
        self.worker.odpowiedzi.put((401, {"ok": False}))
        self.engine.odpowiedzi.put((200, {"ok": True}))
        with mock.patch.object(self.proxy.time, "sleep") as pauza:
            self.proxy.wykonaj_i_oddzwon(b'{"sprawa_id":"s7"}', "s7")
        self.assertEqual(self.worker.zadania.qsize(), 1)
        pauza.assert_not_called()

    def test_zlecenie_bez_sekretu_oddzwonienia_500(self):
        cialo = b'{"sprawa_id":"s8","kategoria":"x"}'
        with mock.patch.object(self.proxy, "WORKER_SEKRET", ""):
            kod, dane = self.zapytaj("POST", "/engine/zlec", cialo, podpisz(cialo))
        self.assertEqual((kod, dane["kod"]), (500, "brak_sekretu_oddzwonienia"))

    # --- stan zlecenia (pytanie monitor Workera) ---------------------------
    def test_stan_sprawy_w_toku_do_oddzwonienia(self):
        odpowiedz_engine = queue.Queue()
        koniec = queue.Queue()
        oryginal = self.proxy.zakoncz_zlecenie

        def zakoncz_i_powiadom(sprawa):
            oryginal(sprawa)
            koniec.put(sprawa)

        def engine_czeka(cialo):
            return odpowiedz_engine.get(timeout=10)

        cialo = b'{"sprawa_id":"s9","kategoria":"x"}'
        # Każde pytanie ma inne ciało: ten sam podpis w oknie dryfu uchodzi za powtórkę.
        pytanie = b'{"sprawa_id":"s9","pytanie":1}'
        pytanie_po = b'{"sprawa_id":"s9","pytanie":2}'
        with mock.patch.object(self.proxy, "wywolaj_engine", engine_czeka), \
                mock.patch.object(self.proxy, "zakoncz_zlecenie", zakoncz_i_powiadom):
            self.assertEqual(self.zapytaj("POST", "/engine/zlec", cialo, podpisz(cialo))[0], 202)
            kod, dane = self.zapytaj("POST", "/engine/sprawa", pytanie, podpisz(pytanie))
            self.assertEqual((kod, dane["ok"], dane["w_toku"], dane["zlecen"]), (200, True, True, 1))
            self.assertIsInstance(dane["od_s"], int)

            odpowiedz_engine.put((200, {"ok": True, "wynik": {"findings": []}}, 7))
            self.worker.zadania.get(timeout=10)
            self.assertEqual(koniec.get(timeout=10), "s9")
        kod, dane = self.zapytaj("POST", "/engine/sprawa", pytanie_po, podpisz(pytanie_po))
        self.assertEqual((kod, dane["w_toku"], dane["zlecen"]), (200, False, 0))

    def test_stan_sprawy_nieznanej_i_ponowne_zlecenia(self):
        pytanie = b'{"sprawa_id":"nieznana"}'
        kod, dane = self.zapytaj("POST", "/engine/sprawa", pytanie, podpisz(pytanie))
        self.assertEqual((kod, dane["w_toku"], dane["od_s"]), (200, False, None))

        self.proxy.zacznij_zlecenie("podwojna")
        self.proxy.zacznij_zlecenie("podwojna")
        self.assertEqual(self.proxy.stan_zlecenia("podwojna")["zlecen"], 2)
        self.proxy.zakoncz_zlecenie("podwojna")
        self.assertTrue(self.proxy.stan_zlecenia("podwojna")["w_toku"])
        self.proxy.zakoncz_zlecenie("podwojna")
        self.assertFalse(self.proxy.stan_zlecenia("podwojna")["w_toku"])
        self.proxy.zakoncz_zlecenie("podwojna")  # nadmiarowe zakończenie niczego nie psuje
        self.assertFalse(self.proxy.stan_zlecenia("podwojna")["w_toku"])

    def test_stan_sprawy_wymaga_podpisu_i_poprawnego_ciala(self):
        pytanie = b'{"sprawa_id":"s10"}'
        kod, dane = self.zapytaj("POST", "/engine/sprawa", pytanie, {"Content-Type": "application/json"})
        self.assertEqual((kod, dane["kod"]), (401, "brak_upowaznienia"))
        for cialo, oczekiwany in ((b"{}", "brak_sprawy"), (b'{"sprawa_id":5}', "brak_sprawy"), (b"{zly-json-pytania", "zle_zadanie")):
            kod, dane = self.zapytaj("POST", "/engine/sprawa", cialo, podpisz(cialo))
            self.assertEqual((kod, dane["kod"]), (400, oczekiwany), cialo)
        self.assertEqual(self.zapytaj("POST", "/engine/sprawa", b"", {"Content-Length": "0"})[0], 413)
        self.assertTrue(self.engine.zadania.empty())

    # --- odporność dostawy (audyt 08.10.2026) ----------------------------------
    def pliki(self, podkatalog):
        katalog = os.path.join(self.stan, podkatalog)
        return sorted(os.listdir(katalog)) if os.path.isdir(katalog) else []

    def test_zlecenie_z_lista_zamiast_obiektu_400(self):
        cialo = b'[{"sprawa_id":"s11"}]'
        kod, dane = self.zapytaj("POST", "/engine/zlec", cialo, podpisz(cialo))
        self.assertEqual((kod, dane["kod"]), (400, "brak_sprawy"))

    def test_json_innego_typu_od_engine_wraca_jako_blad_kontraktu(self):
        # INT-07-06: HTTP 200 z [] nie przerywa wątku, Worker dostaje błąd i może od razu ponowić bieg.
        for tresc in ([], None, 7, "napis"):
            self.engine.odpowiedzi.put((200, tresc))
            with mock.patch.object(self.proxy.time, "sleep"):
                self.proxy.wykonaj_i_oddzwon(b'{"sprawa_id":"s12"}', "s12")
            self.engine.zadania.get(timeout=10)
            _, _, odeslane = self.worker.zadania.get(timeout=10)
            self.assertEqual(json.loads(odeslane)["kod"], "zla_odpowiedz_engine", tresc)

    def test_wynik_czeka_w_kolejce_doreczen_i_trafia_do_workera_po_awarii(self):
        # INT-07-01: trzy błędy Workera nie porzucają wyniku; monitor widzi sprawę jako trwającą.
        for _ in range(3):
            self.worker.odpowiedzi.put((503, {"ok": False}))
        self.engine.odpowiedzi.put((200, {"ok": True, "wynik": {"findings": ["a"]}}))
        with mock.patch.object(self.proxy.time, "sleep"):
            self.proxy.wykonaj_i_oddzwon(b'{"sprawa_id":"s13","proba_id":"p-13"}', "s13")
        # Mock zapisuje żądanie po wysłaniu odpowiedzi: czekamy na każde z trzech, zamiast liczyć kolejkę.
        for _ in range(3):
            self.worker.zadania.get(timeout=10)
        self.assertEqual(len(self.pliki("dostawy")), 1)
        self.assertTrue(self.proxy.stan_zlecenia("s13")["w_toku"])
        self.assertEqual(self.proxy.ponow_dostawy(time.time() + 3600), 1)
        _, _, odeslane = self.worker.zadania.get(timeout=10)
        self.assertEqual(json.loads(odeslane)["proba_id"], "p-13")
        self.assertEqual(self.pliki("dostawy"), [])
        self.assertFalse(self.proxy.stan_zlecenia("s13")["w_toku"])

    def test_wynik_odrzucony_przez_workera_trafia_do_odrzuconych(self):
        self.worker.odpowiedzi.put((401, {"ok": False}))
        self.engine.odpowiedzi.put((200, {"ok": True}))
        self.proxy.wykonaj_i_oddzwon(b'{"sprawa_id":"s14"}', "s14")
        self.worker.zadania.get(timeout=10)
        self.assertEqual(self.pliki("dostawy"), [])
        self.assertEqual(len(self.pliki("odrzucone")), 1)

    def test_zlecenie_przyjete_przed_restartem_wraca_do_engine(self):
        # INT-07-01: zlecenie zapisane przed 202 jest liczone po restarcie proxy i doręczane Workerowi.
        cialo = b'{"sprawa_id":"s15","kategoria":"x"}'
        plik = self.proxy.przyjmij_zlecenie(cialo, "s15", "p-15")
        self.assertTrue(plik and os.path.isfile(plik))
        self.engine.odpowiedzi.put((200, {"ok": True, "wynik": {"findings": ["b"]}}))
        self.assertEqual(self.proxy.odtworz_przyjete(), 1)
        sciezka, _, przekazane = self.engine.zadania.get(timeout=10)
        self.assertEqual((sciezka, przekazane), ("/analiza", cialo))
        self.worker.zadania.get(timeout=10)
        for _ in range(50):
            if not self.pliki("przyjete"):
                break
            time.sleep(0.05)
        self.assertEqual(self.pliki("przyjete"), [])

    def test_przeciazenie_odrzucane_od_razu(self):
        # Bez limitu liczby zleceń (12.10.2026): proxy odrzuca zlecenie tylko przy braku pamięci serwera
        # (Worker ponowi później).
        cialo = b'{"sprawa_id":"s16","kategoria":"x"}'
        with mock.patch.object(self.proxy, "pamiec_wystarczy", return_value=False):
            kod, dane = self.zapytaj("POST", "/engine/zlec", cialo, podpisz(cialo))
        self.assertEqual((kod, dane["kod"]), (503, "przeciazenie"))
        self.assertTrue(self.engine.zadania.empty())


SEKRET_LEXARENY = "sekret-lexareny-testowy"
_licznik = iter(range(10**9))


def unikalne() -> bytes:
    """Treść różna w każdym wywołaniu: ten sam podpis w oknie dryfu jest odrzucany jako powtórka."""
    return json.dumps({"sesja_id": "s1", "n": next(_licznik)}).encode()


class TestLexareny(unittest.TestCase):
    """Trasy /engine/lexarena/*: osobny upstream, własny sekret, 300 000 B, 504 przy niedostępnym engine."""

    @classmethod
    def setUpClass(cls):
        cls.engine = Mock()
        cls.lexarena = Mock()
        cls.tmp = tempfile.TemporaryDirectory()
        cls.dziennik = os.path.join(cls.tmp.name, "proxy.log")
        cls.proxy = zaladuj_proxy({
            "PROXY_SECRET": SEKRET_WEJSCIA, "PROXY_ENGINE_SECRET": SEKRET_ENGINE,
            "PROXY_ENGINE_URL": cls.engine.adres, "PROXY_LEXARENA_ENGINE_URL": cls.lexarena.adres,
            "PROXY_LEXARENA_ENGINE_SECRET": SEKRET_LEXARENY, "PROXY_DZIENNIK": cls.dziennik,
            "PROXY_KATALOG_STANU": "",
        })
        cls.proxy.Obsluga.log_message = lambda *a: None
        cls.serwer = ThreadingHTTPServer(("127.0.0.1", 0), cls.proxy.Obsluga)
        cls.port = cls.serwer.server_address[1]
        threading.Thread(target=cls.serwer.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.serwer.shutdown()
        cls.serwer.server_close()
        cls.engine.zamknij()
        cls.lexarena.zamknij()
        cls.tmp.cleanup()

    def setUp(self):
        for mock_server in (self.engine, self.lexarena):
            for q in (mock_server.zadania, mock_server.odpowiedzi):
                while not q.empty():
                    q.get_nowait()

    def zapytaj(self, metoda, sciezka, cialo=b"", naglowki=None):
        polaczenie = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        polaczenie.request(metoda, sciezka, body=cialo or None, headers=naglowki or {})
        odp = polaczenie.getresponse()
        tresc = odp.read()
        polaczenie.close()
        return odp.status, (json.loads(tresc) if tresc else {}), tresc

    def test_trasy_ida_do_lexareny_z_jej_sekretem(self):
        for trasa in ("zrodla", "runda", "ocena", "skrypt"):
            cialo = json.dumps({"sesja_id": "s1", "trasa": trasa}).encode()
            kod, dane, _ = self.zapytaj("POST", f"/engine/lexarena/{trasa}", cialo, podpisz(cialo))
            self.assertEqual((kod, dane["ok"]), (200, True))
            sciezka, naglowki, odebrane = self.lexarena.zadania.get(timeout=2)
            self.assertEqual(sciezka, f"/{trasa}")
            self.assertEqual(odebrane, cialo)
            self.assertEqual(naglowki.get("X-Lexarena-Engine-Secret"), SEKRET_LEXARENY)
            self.assertNotIn("X-Engine-Secret", naglowki)
        self.assertTrue(self.engine.zadania.empty())

    def test_engine_asystenta_nie_dostaje_sekretu_lexareny(self):
        cialo = b'{"pytanie":"x"}'
        kod, _, _ = self.zapytaj("POST", "/engine/asystent", cialo, podpisz(cialo))
        self.assertEqual(kod, 200)
        sciezka, naglowki, _ = self.engine.zadania.get(timeout=2)
        self.assertEqual(sciezka, "/asystent")
        self.assertEqual(naglowki.get("X-Engine-Secret"), SEKRET_ENGINE)
        self.assertNotIn("X-Lexarena-Engine-Secret", naglowki)
        self.assertTrue(self.lexarena.zadania.empty())

    def test_zly_podpis_401_i_nic_nie_idzie_dalej(self):
        cialo = b'{"sesja_id":"s1"}'
        kod, dane, _ = self.zapytaj("POST", "/engine/lexarena/runda", cialo, podpisz(cialo, sekret="inny"))
        self.assertEqual((kod, dane["kod"]), (401, "brak_upowaznienia"))
        kod, _, _ = self.zapytaj("POST", "/engine/lexarena/runda", cialo)
        self.assertEqual(kod, 401)
        self.assertTrue(self.lexarena.zadania.empty())

    def test_limit_300_kb(self):
        przyjete = b'{"t":"' + b"a" * (300_000 - 8) + b'"}'
        self.assertEqual(len(przyjete), 300_000)
        kod, _, _ = self.zapytaj("POST", "/engine/lexarena/ocena", przyjete, podpisz(przyjete))
        self.assertEqual(kod, 200)
        za_duze = b'{"t":"' + b"a" * (300_000 - 7) + b'"}'
        kod, dane, _ = self.zapytaj("POST", "/engine/lexarena/ocena", za_duze, podpisz(za_duze))
        self.assertEqual((kod, dane["kod"]), (413, "zly_rozmiar"))
        # Pozostałe trasy engine zachowują dawne limity.
        kod, _, _ = self.zapytaj("POST", "/engine/asystent", za_duze, podpisz(za_duze))
        self.assertEqual(kod, 413)

    def test_zrodla_55_s_pozostale_60_s(self):
        wywolania = []
        oryginal = self.proxy.urllib.request.urlopen

        def podsluch(zadanie, timeout=None):
            wywolania.append((zadanie.full_url.rsplit("/", 1)[1], timeout))
            return oryginal(zadanie, timeout=timeout)

        cialo = unikalne()
        with mock.patch.object(self.proxy.urllib.request, "urlopen", side_effect=podsluch):
            for trasa in ("zrodla", "runda", "ocena", "skrypt"):
                cialo = unikalne()
                self.zapytaj("POST", f"/engine/lexarena/{trasa}", cialo, podpisz(cialo))
        self.assertEqual(wywolania, [("zrodla", 55), ("runda", 60), ("ocena", 60), ("skrypt", 60)])

    def test_504_gdy_engine_lexareny_niedostepny(self):
        cialo = unikalne()
        with mock.patch.object(self.proxy, "LEXARENA_ENGINE_URL", "http://127.0.0.1:1"):
            kod, dane, _ = self.zapytaj("POST", "/engine/lexarena/runda", cialo, podpisz(cialo))
            self.assertEqual((kod, dane["kod"]), (504, "engine_nieosiagalny"))
            kod, dane, _ = self.zapytaj("GET", "/engine/lexarena/stan")
            self.assertEqual((kod, dane["kod"]), (504, "engine_nieosiagalny"))

    def test_brak_sekretu_lexareny_to_503_bez_wywolania(self):
        cialo = unikalne()
        with mock.patch.object(self.proxy, "LEXARENA_ENGINE_SECRET", ""):
            kod, dane, _ = self.zapytaj("POST", "/engine/lexarena/runda", cialo, podpisz(cialo))
        self.assertEqual((kod, dane["kod"]), (503, "brak_konfiguracji_lexareny"))
        self.assertTrue(self.lexarena.zadania.empty())

    def test_stan_lexareny_bez_podpisu(self):
        kod, dane, _ = self.zapytaj("GET", "/engine/lexarena/stan")
        self.assertEqual((kod, dane["usluga"]), (200, "ekancelaria-lexarena"))
        sciezka, naglowki, _ = self.lexarena.zadania.get(timeout=2)
        self.assertEqual(sciezka, "/stan")
        self.assertNotIn("X-Lexarena-Engine-Secret", naglowki)

    def test_znacznik_w_dzienniku_i_brak_wycieku_sekretu(self):
        cialo = unikalne()
        self.lexarena.odpowiedzi.put((500, {"ok": False, "kod": "blad_cli"}))
        kod, dane, tresc = self.zapytaj("POST", "/engine/lexarena/runda", cialo, podpisz(cialo))
        self.assertEqual(kod, 500)
        self.zapytaj("POST", "/engine/lexarena/runda", cialo, podpisz(cialo, sekret="inny"))
        with mock.patch.object(self.proxy, "LEXARENA_ENGINE_URL", "http://127.0.0.1:1"):
            drugie = unikalne()
            _, _, tresc_504 = self.zapytaj("POST", "/engine/lexarena/runda", drugie, podpisz(drugie))
        with open(self.dziennik, encoding="utf-8") as f:
            wpisy = f.read()
        self.assertIn("engine=lexarena", wpisy)
        for sekret in (SEKRET_LEXARENY, SEKRET_WEJSCIA, SEKRET_ENGINE):
            self.assertNotIn(sekret, wpisy)
            self.assertNotIn(sekret.encode(), tresc)
            self.assertNotIn(sekret.encode(), tresc_504)


if __name__ == "__main__":
    unittest.main()
