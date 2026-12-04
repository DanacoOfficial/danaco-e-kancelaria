# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy monitoringu zewnętrznego (external_monitor.py) bez sieci, bez SSH i bez poczty.

Uruchomienie: python3 -m unittest discover -s tools/e-kancelaria/external-monitor -p 'test_*.py' -v
"""

import contextlib
import importlib.util
import io
import json
import os
import socket
import tempfile
import types
import unittest
from unittest import mock

spec = importlib.util.spec_from_file_location(
    "monitor_testowany", os.path.join(os.path.dirname(os.path.abspath(__file__)), "external_monitor.py"))
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)

T0 = 1_791_374_400.0  # 2026-10-07T12:00:00Z
MIN = 60


def zle(opis="HTTP 503"):
    return False, opis


DOBRE = (True, "ok")


class TestOceny(unittest.TestCase):
    def krok(self, stan, wyniki, teraz, wyslano=True):
        nowy, powiadomienia = M.ocen(stan, wyniki, teraz)
        return (M.zastosuj(nowy, powiadomienia, teraz) if wyslano else nowy), powiadomienia

    def test_pojedyncza_porazka_nie_alarmuje_dopiero_druga_z_rzedu(self):
        stan, p = self.krok({}, {"strona": zle()}, T0)
        self.assertEqual(p, [])
        stan, p = self.krok(stan, {"strona": zle()}, T0 + 5 * MIN)
        self.assertEqual([(r, n) for r, n, _, _ in p], [("alarm", "strona")])
        self.assertEqual(p[0][3], T0)
        self.assertTrue(stan["strona"]["alarmowano"])

    def test_migotanie_nie_daje_alarmu(self):
        stan, _ = self.krok({}, {"strona": zle()}, T0)
        stan, p = self.krok(stan, {"strona": DOBRE}, T0 + 5 * MIN)
        stan, p2 = self.krok(stan, {"strona": zle()}, T0 + 10 * MIN)
        self.assertEqual((p, p2, stan["strona"]), ([], [], {"porazki": 1, "od": T0 + 10 * MIN}))

    def test_trwajaca_usterka_nie_powtarza_alarmu_przez_szesc_godzin(self):
        stan, _ = self.krok({}, {"worker": zle()}, T0)
        stan, _ = self.krok(stan, {"worker": zle()}, T0 + 5 * MIN)
        liczba = 0
        for i in range(2, 70):
            stan, p = self.krok(stan, {"worker": zle()}, T0 + i * 5 * MIN)
            liczba += len(p)
        self.assertEqual(liczba, 0)
        stan, p = self.krok(stan, {"worker": zle()}, T0 + 5 * MIN + M.PRZYPOMNIENIE_S)
        self.assertEqual([r for r, *_ in p], ["przypomnienie"])
        stan, p = self.krok(stan, {"worker": zle()}, T0 + 10 * MIN + M.PRZYPOMNIENIE_S)
        self.assertEqual(p, [])

    def test_odnowienie_raz_i_czysty_stan(self):
        stan, _ = self.krok({}, {"engine": zle("brak plugin")}, T0)
        stan, _ = self.krok(stan, {"engine": zle("brak plugin")}, T0 + 5 * MIN)
        stan, p = self.krok(stan, {"engine": DOBRE}, T0 + 17 * MIN)
        self.assertEqual([(r, n) for r, n, _, _ in p], [("odnowienie", "engine")])
        self.assertEqual(p[0][3], T0)
        self.assertEqual(stan["engine"], {})
        stan, p = self.krok(stan, {"engine": DOBRE}, T0 + 22 * MIN)
        self.assertEqual(p, [])

    def test_kontrola_niewykonana_nie_zmienia_stanu(self):
        stan, _ = self.krok({}, {"generator-pdf": zle()}, T0)
        stan, _ = self.krok(stan, {"generator-pdf": zle()}, T0 + 5 * MIN)
        przed = json.dumps(stan, sort_keys=True)
        stan, p = self.krok(stan, {"generator-pdf": None, "tunel-ssh": zle("ssh: timeout")}, T0 + 10 * MIN)
        self.assertEqual(json.dumps({k: v for k, v in stan.items() if k == "generator-pdf"}, sort_keys=True),
                         json.dumps({"generator-pdf": json.loads(przed)["generator-pdf"]}, sort_keys=True))
        self.assertEqual(p, [])

    def test_nieudana_wysylka_powtarza_alarm_w_nastepnym_przebiegu(self):
        stan, _ = self.krok({}, {"strona": zle()}, T0)
        stan, p = self.krok(stan, {"strona": zle()}, T0 + 5 * MIN, wyslano=False)
        self.assertEqual(len(p), 1)
        self.assertFalse(stan["strona"].get("alarmowano"))
        stan, p = self.krok(stan, {"strona": zle()}, T0 + 10 * MIN)
        self.assertEqual([r for r, *_ in p], ["alarm"])
        self.assertTrue(stan["strona"]["alarmowano"])

    def test_nieudana_wysylka_odnowienia_powtarza_sie(self):
        stan, _ = self.krok({}, {"strona": zle()}, T0)
        stan, _ = self.krok(stan, {"strona": zle()}, T0 + 5 * MIN)
        stan, p = self.krok(stan, {"strona": DOBRE}, T0 + 10 * MIN, wyslano=False)
        self.assertEqual(len(p), 1)
        stan, p = self.krok(stan, {"strona": DOBRE}, T0 + 15 * MIN)
        self.assertEqual([r for r, *_ in p], ["odnowienie"])

    def test_niezalezne_kontrole_maja_osobne_liczniki(self):
        stan, _ = self.krok({}, {"strona": zle(), "worker": DOBRE}, T0)
        stan, p = self.krok(stan, {"strona": zle(), "worker": zle()}, T0 + 5 * MIN)
        self.assertEqual([n for _, n, _, _ in p], ["strona"])

    def test_prog_jednej_porazki(self):
        with mock.patch.object(M, "PROG_PORAZEK", 1):
            _, p = M.ocen({}, {"strona": zle()}, T0)
        self.assertEqual([r for r, *_ in p], ["alarm"])


class TestWiadomosci(unittest.TestCase):
    def test_alarm_ze_wszystkimi_szczegolami(self):
        temat, tresc = M.tresc_wiadomosci([("alarm", "worker", "https://api/health → HTTP 503", T0),
                                           ("przypomnienie", "engine", "brak plugin", T0 - 3600)], T0 + 600)
        self.assertEqual(temat, "[ALARM] e-kancelaria.app (monitoring zewnętrzny) — 2 problem(y)")
        self.assertIn("Worker (api.e-kancelaria.app): https://api/health → HTTP 503; trwa od 12:00:00 UTC (10 min)", tresc)
        self.assertIn("engine analiz (danaco-server) (przypomnienie): brak plugin; trwa od 11:00:00 UTC (70 min)", tresc)
        self.assertIn("najwyżej co 6 h", tresc)

    def test_samo_odnowienie_ma_temat_ok(self):
        temat, tresc = M.tresc_wiadomosci([("odnowienie", "strona", "200 w 0.1 s", T0)], T0 + 1500)
        self.assertEqual(temat, "[OK] e-kancelaria.app (monitoring zewnętrzny) — usterki odnowione")
        self.assertIn("ODNOWIONO: strona główna działa; usterka trwała 25 min", tresc)


class TestKontroliHttp(unittest.TestCase):
    def kontrola(self, funkcja, kod, tresc, *argumenty):
        with mock.patch.object(M, "pobierz", return_value=(kod, tresc, 0.2)) as pobierz:
            wynik = funkcja(*argumenty)
        return wynik, pobierz.call_args[0][0]

    def test_strona(self):
        self.assertTrue(self.kontrola(M.kontrola_strony, 200, "<!DOCTYPE html><HTML lang=pl>")[0][0])
        self.assertIn("HTTP 502", self.kontrola(M.kontrola_strony, 502, "")[0][1])
        self.assertIn("bez treści HTML", self.kontrola(M.kontrola_strony, 200, "{}")[0][1])
        self.assertIn("brak odpowiedzi (timed out)", self.kontrola(M.kontrola_strony, 0, "timed out")[0][1])

    def test_api_zdrowia(self):
        self.assertTrue(self.kontrola(M.kontrola_api_zdrowia, 200, '{"status":"ok"}')[0][0])
        self.assertFalse(self.kontrola(M.kontrola_api_zdrowia, 200, '{"status":"degraded"}')[0][0])
        self.assertFalse(self.kontrola(M.kontrola_api_zdrowia, 200, "nie json")[0][0])
        self.assertEqual(self.kontrola(M.kontrola_api_zdrowia, 200, "{}")[1], "https://e-kancelaria.app/api/health")

    def test_worker_wymaga_bazy(self):
        self.assertTrue(self.kontrola(M.kontrola_workera, 200, '{"status":"ok","db":true}')[0][0])
        wynik, _ = self.kontrola(M.kontrola_workera, 200, '{"status":"degraded","db":false}')
        self.assertFalse(wynik[0])
        wynik, adres = self.kontrola(M.kontrola_workera, 503, '')
        self.assertEqual((wynik[0], adres), (False, "https://api.e-kancelaria.app/health"))

    def test_generator_przez_tunel(self):
        wynik, adres = self.kontrola(M.kontrola_generatora, 200, '{"ok":true,"sekret_ustawiony":true}', 41000)
        self.assertEqual((wynik[0], adres), (True, "http://127.0.0.1:41000/stan"))
        self.assertFalse(self.kontrola(M.kontrola_generatora, 200, '{"ok":true,"sekret_ustawiony":false}', 1)[0][0])
        self.assertIn("brak odpowiedzi", self.kontrola(M.kontrola_generatora, 0, "Connection reset", 1)[0][1])

    def test_engine_przez_tunel_wymaga_plugin(self):
        wynik, adres = self.kontrola(M.kontrola_engine, 200, '{"ok":true,"plugin":"/w/crs"}', 41001)
        self.assertEqual((wynik[0], adres), (True, "http://127.0.0.1:41001/stan"))
        wynik, _ = self.kontrola(M.kontrola_engine, 200, '{"ok":true,"plugin":null}', 1)
        self.assertFalse(wynik[0])
        self.assertIn("brak plugin", wynik[1])
        self.assertIn("HTTP 500", self.kontrola(M.kontrola_engine, 500, "", 1)[0][1])


class ProcesSsh:
    def __init__(self, kody=None, blad=""):
        self.kody, self.blad, self.stderr = list(kody or [None]), blad, None
        self.zakonczony = False

    def poll(self):
        return self.kody[0] if not self.zakonczony else 0

    def terminate(self):
        self.zakonczony = True

    def kill(self):
        self.zakonczony = True

    def wait(self, timeout=None):
        self.zakonczony = True

    def communicate(self, timeout=None):
        return "", self.blad


class TestTunelu(unittest.TestCase):
    def test_czekanie_na_porty_widzi_otwarte_gniazda(self):
        gniazda = [socket.socket() for _ in range(2)]
        try:
            for g in gniazda:
                g.bind(("127.0.0.1", 0))
                g.listen(1)
            porty = [g.getsockname()[1] for g in gniazda]
            self.assertTrue(M.czekaj_na_porty(porty, ProcesSsh(), 3))
        finally:
            for g in gniazda:
                g.close()

    def test_czekanie_konczy_sie_od_razu_gdy_ssh_padl(self):
        port = M.wolny_port()
        self.assertFalse(M.czekaj_na_porty([port], ProcesSsh(kody=[255]), 30))

    def test_polecenie_ssh_jest_zawezone_i_sprawdza_klucz_hosta(self):
        proces = ProcesSsh()
        with tempfile.TemporaryDirectory() as katalog, \
             mock.patch.dict(os.environ, {"CREDENTIALS_DIRECTORY": katalog}), \
             mock.patch.object(M.subprocess, "Popen", return_value=proces) as popen, \
             mock.patch.object(M, "czekaj_na_porty", return_value=True):
            with M.tunel_ssh() as (port_g, port_s):
                polecenie = popen.call_args[0][0]
            self.assertNotEqual(port_g, port_s)
            self.assertIn(f"127.0.0.1:{port_g}:127.0.0.1:3500", polecenie)
            self.assertIn(f"127.0.0.1:{port_s}:127.0.0.1:8792", polecenie)
            self.assertIn("BatchMode=yes", polecenie)
            self.assertIn("StrictHostKeyChecking=yes", polecenie)
            self.assertIn("ExitOnForwardFailure=yes", polecenie)
            self.assertIn(f"UserKnownHostsFile={katalog}/znane-hosty", polecenie)
            self.assertEqual(polecenie[polecenie.index("-i") + 1], f"{katalog}/ssh-klucz")
            self.assertEqual(polecenie[-1], "ekancelaria-monitor@danaco-server")
        self.assertTrue(proces.zakonczony)

    def test_brak_polaczenia_to_blad_z_opisem_z_ssh_i_koniec_procesu(self):
        proces = ProcesSsh(blad="ekancelaria-monitor@danaco-server: Permission denied (publickey).\n")
        with tempfile.TemporaryDirectory() as katalog, \
             mock.patch.dict(os.environ, {"CREDENTIALS_DIRECTORY": katalog}), \
             mock.patch.object(M.subprocess, "Popen", return_value=proces), \
             mock.patch.object(M, "czekaj_na_porty", return_value=False):
            with self.assertRaisesRegex(RuntimeError, "Permission denied"):
                with M.tunel_ssh():
                    self.fail("tunel nie powinien powstać")
        self.assertTrue(proces.zakonczony)

    def test_brak_poswiadczen(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            with self.assertRaisesRegex(RuntimeError, "brak poświadczeń"):
                with M.tunel_ssh():
                    pass

    def test_zbieranie_wynikow_bez_tunelu_pomija_kontrole_zdalne(self):
        with mock.patch.object(M, "kontrola_strony", return_value=DOBRE), \
             mock.patch.object(M, "kontrola_api_zdrowia", return_value=DOBRE), \
             mock.patch.object(M, "kontrola_workera", return_value=DOBRE), \
             mock.patch.object(M, "tunel_ssh", side_effect=RuntimeError("ssh: Connection timed out")):
            wyniki = M.zbierz_wyniki()
        self.assertEqual(wyniki["tunel-ssh"], (False, "ssh: Connection timed out"))
        self.assertIsNone(wyniki["generator-pdf"])
        self.assertIsNone(wyniki["engine"])

    def test_zbieranie_wynikow_z_tunelem(self):
        class Tunel:
            def __enter__(self):
                return 4001, 4002

            def __exit__(self, *_):
                return False

        with mock.patch.object(M, "kontrola_strony", return_value=DOBRE), \
             mock.patch.object(M, "kontrola_api_zdrowia", return_value=DOBRE), \
             mock.patch.object(M, "kontrola_workera", return_value=DOBRE), \
             mock.patch.object(M, "tunel_ssh", return_value=Tunel()), \
             mock.patch.object(M, "kontrola_generatora", return_value=DOBRE) as g, \
             mock.patch.object(M, "kontrola_engine", return_value=zle("brak plugin")) as s:
            wyniki = M.zbierz_wyniki()
        g.assert_called_once_with(4001)
        s.assert_called_once_with(4002)
        self.assertEqual([k for k, w in wyniki.items() if w and not w[0]], ["engine"])


class TestPrzebiegu(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.latki = [mock.patch.object(M, "STAN_KATALOG", self.tmp.name), mock.patch("builtins.print")]
        for latka in self.latki:
            latka.start()

    def tearDown(self):
        mock.patch.stopall()
        self.tmp.cleanup()

    def przebieg(self, wyniki, teraz, argv=(), blad_poczty=None):
        with mock.patch.object(M, "zbierz_wyniki", return_value=wyniki), \
             mock.patch.object(M, "wyslij", side_effect=blad_poczty) as wyslij:
            kod = M.main(list(argv), zegar=lambda: teraz)
        return kod, wyslij

    def stan(self):
        with open(os.path.join(self.tmp.name, "stan.json"), encoding="utf-8") as f:
            return json.load(f)

    def test_pelny_cykl_alarm_cisza_odnowienie(self):
        wyniki_zle = {"strona": zle(), "tunel-ssh": DOBRE}
        kod, wyslij = self.przebieg(wyniki_zle, T0)
        self.assertEqual((kod, wyslij.call_count), (0, 0))
        kod, wyslij = self.przebieg(wyniki_zle, T0 + 5 * MIN)
        self.assertEqual((kod, wyslij.call_count), (0, 1))
        self.assertTrue(wyslij.call_args[0][0].startswith("[ALARM]"))
        self.assertTrue(self.stan()["strona"]["alarmowano"])
        kod, wyslij = self.przebieg(wyniki_zle, T0 + 10 * MIN)
        self.assertEqual(wyslij.call_count, 0)
        kod, wyslij = self.przebieg({"strona": DOBRE, "tunel-ssh": DOBRE}, T0 + 15 * MIN)
        self.assertTrue(wyslij.call_args[0][0].startswith("[OK]"))
        self.assertEqual(self.stan()["strona"], {})
        self.assertTrue(os.path.exists(os.path.join(self.tmp.name, "ostatni-bieg")))

    def test_jedna_wiadomosc_zbiorcza_dla_kilku_usterek(self):
        wyniki = {"strona": zle(), "worker": zle(), "tunel-ssh": DOBRE}
        self.przebieg(wyniki, T0)
        kod, wyslij = self.przebieg(wyniki, T0 + 5 * MIN)
        self.assertEqual(wyslij.call_count, 1)
        self.assertIn("2 problem(y)", wyslij.call_args[0][0])

    def test_blad_poczty_daje_kod_1_i_alarm_wraca(self):
        wyniki = {"worker": zle()}
        self.przebieg(wyniki, T0)
        kod, _ = self.przebieg(wyniki, T0 + 5 * MIN, blad_poczty=OSError("Connection refused"))
        self.assertEqual(kod, 1)
        self.assertFalse(self.stan()["worker"].get("alarmowano"))
        kod, wyslij = self.przebieg(wyniki, T0 + 10 * MIN)
        self.assertEqual((kod, wyslij.call_count), (0, 1))
        self.assertTrue(self.stan()["worker"]["alarmowano"])

    def test_proba_nie_wysyla_poczty_i_nie_zapisuje_stanu(self):
        kod, wyslij = self.przebieg({"strona": zle()}, T0, argv=["--test-run"])
        self.assertEqual((kod, wyslij.call_count), (0, 0))
        self.assertEqual(os.listdir(self.tmp.name), [])

    def test_test_mail_wysyla_wiadomosc_probna(self):
        with mock.patch.object(M, "wyslij") as wyslij:
            self.assertEqual(M.main(["--test-mail"]), 0)
        self.assertTrue(wyslij.call_args[0][0].startswith("[TEST]"))

    def test_dawna_opcja_kod_2(self):
        with mock.patch.object(M, "wyslij") as wyslij, contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(M.main(["--test-poczty"]), 2)
        self.assertEqual(wyslij.call_count, 0)


class TestWysylki(unittest.TestCase):
    def polaczenie(self):
        polaczenie = mock.MagicMock()
        polaczenie.__enter__.return_value = polaczenie
        return polaczenie

    def test_port_465_to_tls_od_poczatku_z_haslem_z_poswiadczen_i_weryfikacja_certyfikatu(self):
        polaczenie = self.polaczenie()
        with tempfile.TemporaryDirectory() as katalog, \
             mock.patch.dict(os.environ, {"CREDENTIALS_DIRECTORY": katalog}), \
             mock.patch.object(M.smtplib, "SMTP_SSL", return_value=polaczenie) as ssl_smtp, \
             mock.patch.object(M.smtplib, "SMTP") as zwykle:
            with open(os.path.join(katalog, "smtp-haslo"), "w", encoding="utf-8") as f:
                f.write("tajne-haslo\n")
            M.wyslij("[ALARM] temat", "treść")
        zwykle.assert_not_called()
        argumenty = ssl_smtp.call_args
        self.assertEqual(argumenty[0], ("mail.danaco-nexus.pl", 465))
        self.assertEqual(argumenty[1]["timeout"], 30)
        self.assertTrue(argumenty[1]["context"].check_hostname)
        polaczenie.starttls.assert_not_called()
        polaczenie.login.assert_called_once_with("noreply@danaco-nexus.pl", "tajne-haslo")
        wiadomosc = polaczenie.send_message.call_args[0][0]
        self.assertEqual((wiadomosc["To"], wiadomosc["From"], wiadomosc["Subject"]),
                         ("dnaharnowicz@danaco-group.pl", "noreply@danaco-nexus.pl", "[ALARM] temat"))

    def test_inny_port_uzywa_starttls_a_adres_lokalny_nie_sprawdza_certyfikatu(self):
        polaczenie = self.polaczenie()
        with mock.patch.object(M, "SMTP_PORT", 587), mock.patch.object(M, "SMTP_HOST", "127.0.0.1"), \
             mock.patch.object(M, "SMTP_UZYTKOWNIK", ""), \
             mock.patch.object(M.smtplib, "SMTP", return_value=polaczenie) as smtp:
            M.wyslij("t", "x")
        smtp.assert_called_once_with("127.0.0.1", 587, timeout=30)
        self.assertFalse(polaczenie.starttls.call_args[1]["context"].check_hostname)
        polaczenie.login.assert_not_called()
        polaczenie.send_message.assert_called_once()


class TestPobierania(unittest.TestCase):
    def test_kody_i_bledy_sieci(self):
        odpowiedz = types.SimpleNamespace(status=200, read=lambda n: "<html>zażółć</html>".encode("utf-8"),
                                          __enter__=lambda s: s, __exit__=lambda *a: False)
        kontekst = mock.MagicMock()
        kontekst.__enter__.return_value = odpowiedz
        with mock.patch.object(M.urllib.request, "urlopen", return_value=kontekst):
            kod, tresc, czas = M.pobierz("https://x.test/")
        self.assertEqual((kod, tresc), (200, "<html>zażółć</html>"))
        self.assertGreaterEqual(czas, 0)
        blad_http = M.urllib.error.HTTPError("u", 503, "x", {}, io.BytesIO(b""))
        with mock.patch.object(M.urllib.request, "urlopen", side_effect=blad_http):
            self.assertEqual(M.pobierz("https://x.test/")[:2], (503, ""))
        blad_http.close()
        with mock.patch.object(M.urllib.request, "urlopen", side_effect=OSError("Name or service not known")):
            self.assertEqual(M.pobierz("https://x.test/")[:2], (0, "Name or service not known"))


if __name__ == "__main__":
    unittest.main()
