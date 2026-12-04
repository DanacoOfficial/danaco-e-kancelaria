# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy kontroli spraw i poczty monitor (monitor_ekancelaria.py) bez sieci.

Uruchomienie: python3 -m unittest discover -s tools/e-kancelaria/monitoring -p 'test_*.py' -v
"""

import datetime
import importlib.util
import json
import os
import subprocess
import tempfile
import unittest
from unittest import mock

spec = importlib.util.spec_from_file_location(
    "monitor_testowany", os.path.join(os.path.dirname(os.path.abspath(__file__)), "monitor_ekancelaria.py"))
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)

TERAZ_MS = 1_791_374_400_000  # 2026-10-07T12:00:00Z
MIN = 60_000


def sprawa(id_, minut_temu):
    return {"id": id_ + "-0000-0000-0000-000000000000", "zmieniona": TERAZ_MS - minut_temu * MIN}


class TestKontroliSpraw(unittest.TestCase):
    def uruchom(self, odpowiedzi):
        sprawy = []
        with mock.patch.object(A, "pobierz_worker", side_effect=lambda s: odpowiedzi[s.split("status=")[1].split("&")[0]]):
            A.kontrola_spraw(sprawy, TERAZ_MS)
        return dict(sprawy)

    def test_bez_uwag(self):
        wynik = self.uruchom({"analyzing": {"sprawy": [sprawa("aaaaaaaa", 20)]},
                              "paid": {"sprawy": [sprawa("bbbbbbbb", 5)]},
                              "error": {"sprawy": [sprawa("cccccccc", 3 * 1440)]}})
        self.assertEqual(wynik, {})

    def test_zawieszone_niewystartowane_i_bledy(self):
        wynik = self.uruchom({"analyzing": {"sprawy": [sprawa("aaaaaaaa", 41), sprawa("dddddddd", 10)]},
                              "paid": {"sprawy": [sprawa("bbbbbbbb", 16)]},
                              "error": {"sprawy": [sprawa("cccccccc", 60)]}})
        self.assertIn("1 spraw(y) w analizie dłużej niż 40 min", wynik["sprawy-analyzing"])
        self.assertIn("aaaaaaaa", wynik["sprawy-analyzing"])
        self.assertNotIn("dddddddd", wynik["sprawy-analyzing"])
        self.assertIn("bbbbbbbb", wynik["sprawy-paid"])
        self.assertIn("cccccccc", wynik["sprawy-error"])

    def test_brak_odpowiedzi_workera_to_blad_kontroli(self):
        with mock.patch.object(A, "pobierz", return_value=(0, "timeout")), \
             mock.patch.object(A, "sekret_workera", return_value="x"):
            with self.assertRaisesRegex(RuntimeError, "brak odpowiedzi"):
                A.kontrola_spraw([], TERAZ_MS)


class TestKontroliPoczty(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dziennik = os.path.join(self.tmp.name, "proxy.log")

    def tearDown(self):
        self.tmp.cleanup()

    def uruchom(self, nieudane, wiersze):
        teraz = datetime.datetime.now(datetime.UTC)
        with open(self.dziennik, "w", encoding="utf-8") as f:
            for minut_temu, tresc in wiersze:
                f.write(f"{(teraz - datetime.timedelta(minutes=minut_temu)):%Y-%m-%dT%H:%M:%SZ} usluga=analiza {tresc}\n")
        sprawy = []
        teraz_ms = int(teraz.timestamp() * 1000)
        poczta = {"poczta": {"ostatnieNieudane": [
            {"rodzaj": r, "adres": "kl…@example.com", "blad": "Resend 422", "kiedy": teraz_ms - m * MIN} for r, m in nieudane]}}
        with mock.patch.object(A, "pobierz_worker", return_value=poczta), \
             mock.patch.object(A, "DZIENNIK_PROXY", self.dziennik):
            A.kontrola_poczty(sprawy, teraz_ms)
        return dict(sprawy)

    def test_bez_uwag(self):
        wynik = self.uruchom([("login", 3000)], [(10, "oddzwonienie dostarczone sprawa=x kod=200"),
                                                 (5, "/poczta kod=200 czas_ms=10"),
                                                 (2000, "oddzwonienie nieudane (1/3) sprawa=y: timeout")])
        self.assertEqual(wynik, {})

    def test_nieudana_poczta_i_oddzwonienia(self):
        wynik = self.uruchom([("wynik-gotowy", 30)], [(10, "oddzwonienie nieudane (1/3) sprawa=x: timeout"),
                                                      (9, "oddzwonienie odrzucone (1/3) sprawa=x kod=401"),
                                                      (5, "/poczta kod=503 czas_ms=10")])
        self.assertIn("wynik-gotowy", wynik["poczta-klientow"])
        self.assertIn("2 raz(y)", wynik["oddzwonienia"])
        self.assertIn("1 raz(y)", wynik["poczta-formularzy"])


class TestKontroliGeneratora(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.latki = [mock.patch.object(A, "STAN", self.tmp.name)]
        for latka in self.latki:
            latka.start()

    def tearDown(self):
        mock.patch.stopall()
        A.TEST_RUN = False
        self.tmp.cleanup()

    def uruchom(self, kod=200, bledy=0, czas_pracy=100, sekret=True, ok=True, tresc=None):
        stan = {"ok": ok, "czas_pracy_s": czas_pracy, "licznik": {"pismo": 3, "raport": 5, "bledy": bledy},
                "sekret_ustawiony": sekret}
        sprawy = []
        with mock.patch.object(A, "pobierz", return_value=(kod, json.dumps(stan) if tresc is None else tresc)) as zapytanie:
            A.kontrola_generatora(sprawy)
        zapytanie.assert_called_once()
        self.assertEqual(zapytanie.call_args[0][0], "http://127.0.0.1:3500/stan")
        return dict(sprawy)

    def test_sprawny_generator_bez_uwag(self):
        self.assertEqual(self.uruchom(), {})
        self.assertEqual(self.uruchom(bledy=0, czas_pracy=400), {})

    def test_brak_odpowiedzi_albo_zly_stan(self):
        self.assertIn("HTTP 503", self.uruchom(kod=503, tresc="")["generator-pdf"])
        self.assertIn("brak odpowiedzi", self.uruchom(kod=0, tresc="Connection refused")["generator-pdf"])
        self.assertIn("generator-pdf", self.uruchom(ok=False))
        self.assertIn("generator-pdf", self.uruchom(tresc="to nie json"))

    def test_brak_sekretu(self):
        self.assertIn("generator-pdf-sekret", self.uruchom(sekret=False))

    def test_nowe_bledy_skladu_od_ostatniej_kontroli(self):
        self.assertEqual(self.uruchom(bledy=2, czas_pracy=100), {})
        self.assertEqual(self.uruchom(bledy=2, czas_pracy=1000), {})
        wynik = self.uruchom(bledy=5, czas_pracy=2000)
        self.assertIn("3 błąd(ów) składu", wynik["generator-pdf-bledy"])
        self.assertEqual(self.uruchom(bledy=5, czas_pracy=3000), {})

    def test_restart_generatora_liczy_bledy_od_zera(self):
        self.uruchom(bledy=7, czas_pracy=5000)
        self.assertIn("1 błąd(ów)", self.uruchom(bledy=1, czas_pracy=60)["generator-pdf-bledy"])
        self.assertEqual(self.uruchom(bledy=0, czas_pracy=10), {})

    def test_proba_nie_zapisuje_stanu(self):
        A.TEST_RUN = True
        self.uruchom(bledy=4)
        self.assertEqual(os.listdir(self.tmp.name), [])


class TestKontroliLimitowKont(unittest.TestCase):
    def konto(self, nazwa, cooldown_s=0, powod="", rezerwa=False):
        return {"konto": nazwa, "rezerwa": rezerwa, "cooldown_s": cooldown_s, "powod": powod if cooldown_s else "", "biegi": 0}

    def uruchom(self, profile, kod=200, tresc=None):
        sprawy = []
        with mock.patch.object(A, "pobierz", return_value=(kod, json.dumps({"profile": profile}) if tresc is None else tresc)) as zapytanie:
            A.kontrola_limitow_kont(sprawy)
        self.assertEqual(zapytanie.call_args[0][0], "http://127.0.0.1:8792/stan")
        return dict(sprawy)

    def cztery(self, wyczerpane):
        return [self.konto(n, 7380 if i < wyczerpane else 0, "limit") for i, n in enumerate("abcd")]

    def test_mniej_niz_polowa_i_polowa_kont_bez_alarmu(self):
        self.assertEqual(self.uruchom(self.cztery(0)), {})
        self.assertEqual(self.uruchom(self.cztery(1)), {})
        self.assertEqual(self.uruchom(self.cztery(2)), {})

    def test_wiekszosc_kont_na_cooldown_to_alarm_z_powodem_i_czasem_resetu(self):
        profile = self.cztery(3)
        profile[1] = self.konto("b", 90 * 60, "konto")
        wynik = self.uruchom(profile)
        self.assertEqual(list(wynik), ["konta-limity"])
        self.assertIn("3 z 4 kont", wynik["konta-limity"])
        self.assertIn("a (limit użycia, jeszcze 2 h 3 min)", wynik["konta-limity"])
        self.assertIn("b (odmowa konta, jeszcze 1 h 30 min)", wynik["konta-limity"])
        self.assertNotIn("d (", wynik["konta-limity"])

    def test_wszystkie_konta_wyczerpane_to_osobny_alarm(self):
        wynik = self.uruchom(self.cztery(4))
        self.assertEqual(list(wynik), ["konta-limity-wszystkie"])
        self.assertIn("Wszystkie 4 konta", wynik["konta-limity-wszystkie"])

    def test_rezerwa_nie_liczy_sie_do_wiekszosci(self):
        profile = self.cztery(2) + [self.konto("rez", 600, "limit", rezerwa=True), self.konto("rez2", 600, "limit", rezerwa=True)]
        self.assertEqual(self.uruchom(profile), {})

    def test_brak_odpowiedzi_engine_nie_jest_alarmem_limitow(self):
        self.assertEqual(self.uruchom([], kod=0, tresc="Connection refused"), {})
        self.assertEqual(self.uruchom([]), {})

    def test_czas_pl(self):
        self.assertEqual([A.czas_pl(s) for s in (5, 59 * 60, 3600, 7380)], ["1 min", "59 min", "1 h 0 min", "2 h 3 min"])


class TestKontroliDziennikaWorkera(unittest.TestCase):
    def uruchom(self, kod=200, podsumowanie=None, tresc=None):
        sprawy = []
        odpowiedz = json.dumps({"ok": True, "podsumowanie": podsumowanie or []}) if tresc is None else tresc
        with mock.patch.object(A, "pobierz", return_value=(kod, odpowiedz)) as zapytanie, \
             mock.patch.object(A, "sekret_workera", return_value="x"):
            A.kontrola_dziennika_workera(sprawy, TERAZ_MS)
        adres = zapytanie.call_args[0][0]
        self.assertIn("/internal/dziennik?podsumowanie=1&poziom=error&od=" + str(TERAZ_MS - 3600_000), adres)
        return dict(sprawy)

    def test_kilka_bledow_bez_alarmu(self):
        self.assertEqual(self.uruchom(podsumowanie=[{"zdarzenie": "blad.http", "poziom": "error", "kod": "500", "n": 4}]), {})

    def test_pieciu_bledow_serwera_to_alarm_z_podzialem(self):
        wynik = self.uruchom(podsumowanie=[
            {"zdarzenie": "blad.http", "poziom": "error", "kod": "500", "n": 3},
            {"zdarzenie": "blad.wyjatek", "poziom": "error", "kod": "TypeError", "n": 2},
            {"zdarzenie": "poczta.nieudana", "poziom": "error", "kod": "login", "n": 9},
        ])
        self.assertIn("5 błąd(ów) serwera", wynik["worker-bledy"])
        self.assertIn("blad.http 500 ×3", wynik["worker-bledy"])
        self.assertNotIn("poczta.nieudana", wynik["worker-bledy"])

    def test_worker_bez_dziennika_to_nie_alarm(self):
        self.assertEqual(self.uruchom(kod=404, tresc="{}"), {})

    def test_inny_blad_odpowiedzi_to_blad_kontroli(self):
        with self.assertRaisesRegex(RuntimeError, "HTTP 500"):
            self.uruchom(kod=500, tresc="")
        with self.assertRaisesRegex(RuntimeError, "brak odpowiedzi"):
            self.uruchom(kod=0, tresc="timeout")


class TestProby(unittest.TestCase):
    def test_proba_nie_wysyla_poczty_ani_nie_zapisuje_stanu(self):
        with tempfile.TemporaryDirectory() as stan, \
             mock.patch.object(A, "STAN", stan), \
             mock.patch.object(A, "wyslij") as wyslij, \
             mock.patch("builtins.print"):
            for nazwa in ("kontrola_http", "kontrola_wyszukiwarki", "kontrola_uslug", "kontrola_plugin",
                          "kontrola_generatora", "kontrola_limitow_kont", "kontrola_dziennika", "kontrola_gsc", "kontrola_kont_cli",
                          "kontrola_biegu_engine",
                          "kontrola_zasobow", "kontrola_systemu", "kontrola_spraw", "kontrola_dziennika_workera",
                          "kontrola_poczty"):
                mock.patch.object(A, nazwa, side_effect=lambda s: s.append(("x", "uwaga"))).start()
            try:
                self.assertEqual(A.main(["--test-run"]), 0)
            finally:
                mock.patch.stopall()
                A.TEST_RUN = False
            wyslij.assert_not_called()
            self.assertEqual(os.listdir(stan), [])


POLECENIE_MIEJSCA = mock.Mock(returncode=0, stderr="", stdout=json.dumps({
    "miejsce": "e-kancelaria/kontrola-kont", "program": "/magazyn/bin/claude-produkcja",
    "argumenty": ["-p", "--output-format", "json", "--model", "claude-haiku-5-5", "--tools", ""],
    "zmienne": {"DISABLE_AUTOUPDATER": "1", "CLAUDE_CONFIG_DIR": "<katalog konfiguracji miejsca>"},
    "jednostka": ["User=danaco-ekancelaria-lexai-pro", "RuntimeMaxSec=120"]}))


class TestKontKli(unittest.TestCase):
    def test_token_konta_nie_trafia_do_argumentow_procesu(self):
        """Argumenty runuser są widoczne w /proc/<pid>/cmdline dla każdego konta serwera: token tylko z pliku."""
        with tempfile.TemporaryDirectory() as katalog:
            profil = os.path.join(katalog, "profil-core")
            os.makedirs(profil)
            with open(os.path.join(profil, "oauth-token"), "w", encoding="utf-8") as f:
                f.write("sk-ant-oat-TAJNY\n")
            env = os.path.join(katalog, "engine.env")
            with open(env, "w", encoding="utf-8") as f:
                f.write(f"ENGINE_PROFILE={profil}\n")
            sprawy = []
            with mock.patch.object(A, "STAN", katalog), mock.patch.object(A, "ENV_ANALIZ_CLI", env), \
                 mock.patch.object(A.subprocess, "run", side_effect=[POLECENIE_MIEJSCA, mock.Mock(returncode=0, stdout="ok", stderr="")]) as run:
                A.kontrola_kont_cli(sprawy)
            argv = run.call_args[0][0]
            self.assertFalse(any("TAJNY" in str(a) for a in argv))
            self.assertIn(os.path.join(profil, "oauth-token"), argv)
            self.assertNotIn("env", run.call_args[1])
            self.assertEqual(sprawy, [])

    def uruchom(self, polecenie, kontrola=None):
        with tempfile.TemporaryDirectory() as katalog:
            profil = os.path.join(katalog, "profil-core")
            os.makedirs(profil)
            with open(os.path.join(profil, "oauth-token"), "w", encoding="utf-8") as f:
                f.write("sk-ant-oat-TAJNY\n")
            env = os.path.join(katalog, "engine.env")
            with open(env, "w", encoding="utf-8") as f:
                f.write(f"ENGINE_PROFILE={profil}\n")
            sprawy = []
            odpowiedzi = [polecenie] + ([kontrola] if kontrola is not None else [])
            with mock.patch.object(A, "STAN", katalog), mock.patch.object(A, "ENV_ANALIZ_CLI", env), \
                 mock.patch.object(A.subprocess, "run", side_effect=odpowiedzi) as run:
                A.kontrola_kont_cli(sprawy)
        return sprawy, run, profil

    def test_polecenie_kontroli_pochodzi_z_miejsca_code_cli(self):
        sprawy, run, profil = self.uruchom(POLECENIE_MIEJSCA, mock.Mock(returncode=0, stdout="ok", stderr=""))
        self.assertEqual(run.call_args_list[0][0][0], [A.CODE_CLI, "command", "e-kancelaria/kontrola-kont"])
        argv = run.call_args_list[1][0][0]
        program = "/magazyn/bin/claude-produkcja"
        self.assertEqual(argv[argv.index(program):][:3], [program, "-p", A.PYTANIE_KONTROLNE])
        self.assertIn("--model", argv)
        self.assertEqual(argv[argv.index("--model") + 1], "claude-haiku-5-5")
        self.assertIn("DISABLE_AUTOUPDATER=1", argv)
        self.assertIn(f"CLAUDE_CONFIG_DIR={profil}", argv)
        self.assertFalse([a for a in argv if "<katalog" in a])
        self.assertEqual(run.call_args_list[1][1]["timeout"], 90)

    def test_program_startu_sesji_dostaje_silnik_przed_p(self):
        """Config od 17.10.2026 (`katalog_startowy: sesje`): program startu sesji, silnik pierwszym argumentem.
        Pytanie kontrolne idzie po `-p` silnika; przed poprawką `-p` trafiało na miejsce silnika (execve("-p"))."""
        with tempfile.TemporaryDirectory() as k:
            start, silnik = os.path.join(k, "start-sesji"), os.path.join(k, "silnik")
            with open(start, "w", encoding="utf-8") as f:
                f.write("#!/usr/bin/python3 -I\nimport os, sys\nos.execv(sys.argv[1], [sys.argv[1], *sys.argv[2:]])\n")
            with open(silnik, "w", encoding="utf-8") as f:
                f.write("#!/usr/bin/python3 -I\nimport json, sys\nprint(json.dumps(sys.argv[1:]))\n")
            os.chmod(start, 0o755)
            os.chmod(silnik, 0o755)
            dane = json.loads(POLECENIE_MIEJSCA.stdout)
            dane.update(program=start, argumenty=[silnik, *dane["argumenty"]])
            sprawy, run, _ = self.uruchom(mock.Mock(returncode=0, stderr="", stdout=json.dumps(dane)),
                                          mock.Mock(returncode=0, stdout="ok", stderr=""))
            argv = run.call_args_list[1][0][0]
            ogon = argv[argv.index(start):]
            self.assertEqual(ogon[:4], [start, silnik, "-p", A.PYTANIE_KONTROLNE])
            self.assertEqual(ogon.count("-p"), 1)
            self.assertEqual(sprawy, [])
            # Prawdziwe uruchomienie ogona wiersza (bez runuser): silnik dostaje -p i pytanie jako pierwsze argumenty.
            wynik = subprocess.run(ogon, capture_output=True, text=True, timeout=30, check=False)
            self.assertEqual(wynik.returncode, 0, wynik.stderr)
            self.assertEqual(json.loads(wynik.stdout)[:4], ["-p", A.PYTANIE_KONTROLNE, "--output-format", "json"])

    def test_flaga_przed_p_w_config_zglasza_sprawe(self):
        dane = json.loads(POLECENIE_MIEJSCA.stdout)
        dane.update(argumenty=["--model", "x", "-p", "--output-format", "json"])
        sprawy, run, _ = self.uruchom(mock.Mock(returncode=0, stderr="", stdout=json.dumps(dane)))
        self.assertEqual(run.call_count, 1)
        self.assertIn("przed -p", sprawy[0][1])

    def test_niedostepny_config_zglasza_sprawe_zamiast_kontroli(self):
        sprawy, run, _ = self.uruchom(mock.Mock(returncode=1, stdout="", stderr="danaco-code-cli: brak konfiguracji złożonej\n"))
        self.assertEqual(run.call_count, 1)
        self.assertEqual(len(sprawy), 1)
        self.assertIn("brak konfiguracji złożonej", sprawy[0][1])

    def test_limit_konta_z_json_jest_czytelny(self):
        wyjscie = json.dumps({"type": "result", "is_error": True, "duration_api_ms": 0,
                              "result": "You've hit your weekly limit · resets 5pm (UTC)"})
        sprawy, _, _ = self.uruchom(POLECENIE_MIEJSCA, mock.Mock(returncode=1, stdout=wyjscie, stderr=""))
        self.assertEqual(len(sprawy), 1)
        self.assertIn("limit konta", sprawy[0][1])
        self.assertIn("weekly limit", sprawy[0][1])
        self.assertNotIn("duration_api_ms", sprawy[0][1])

    def test_inny_blad_konta_z_json_podaje_kod_i_tresc(self):
        wyjscie = json.dumps({"is_error": True, "api_error_status": 401, "result": "Invalid authentication credentials"})
        self.assertEqual(A.opis_bledu_konta(wyjscie, ""), "błąd 401: Invalid authentication credentials")

    def test_wyjscie_bez_json_zostaje_surowym_tekstem(self):
        self.assertEqual(A.opis_bledu_konta("", "bwrap: execvp claude\n"), "bwrap: execvp claude")


class TestKontroliGsc(unittest.TestCase):
    def uruchom(self, godzina, minuta, jest_plik, stan_jednostki="inactive"):
        sprawy = []
        teraz = datetime.datetime(2026, 10, 12, godzina, minuta, tzinfo=datetime.UTC)
        with tempfile.TemporaryDirectory() as katalog:
            if jest_plik:
                open(os.path.join(katalog, "kontrola-2026-10-12.json"), "w").close()
            with mock.patch.object(A, "KATALOG_GSC", katalog), mock.patch.object(A, "systemctl", return_value=stan_jednostki):
                A.kontrola_gsc(sprawy, teraz)
        return sprawy

    def test_brak_dzisiejszej_kontroli_po_10_30_to_sprawa(self):
        sprawy = self.uruchom(10, 30, False)
        self.assertEqual([k for k, _ in sprawy], ["gsc-kontrola"])
        self.assertIn("Kontrola Search Console nie ruszyła", sprawy[0][1])
        self.assertIn("kontrola-2026-10-12.json", sprawy[0][1])

    def test_przed_10_30_brak_pliku_nie_jest_sprawa(self):
        self.assertEqual(self.uruchom(10, 29, False), [])

    def test_dzisiejszy_plik_po_10_30_bez_uwag(self):
        self.assertEqual(self.uruchom(12, 0, True), [])

    def test_jednostka_failed_to_sprawa_nawet_przed_10_30(self):
        sprawy = self.uruchom(9, 0, False, "failed")
        self.assertEqual(len(sprawy), 1)
        self.assertIn("failed", sprawy[0][1])


class TestBieguEngine(unittest.TestCase):
    def uruchom(self, kod, odp):
        sprawy = []
        with tempfile.TemporaryDirectory() as stan, mock.patch.object(A, "STAN", stan), \
             mock.patch.object(A, "sekret_engine", return_value="s"), \
             mock.patch.object(A, "pobierz", return_value=(kod, odp)) as pobierz:
            A.kontrola_biegu_engine(sprawy)
            A.kontrola_biegu_engine(sprawy)   # drugi bieg w ciągu godziny: wynik ze znacznika, bez wywołania
            self.assertEqual(pobierz.call_count, 1)
        return sprawy

    def test_bieg_dziala(self):
        self.assertEqual(self.uruchom(200, '{"ok": true, "odpowiedz": "x"}'), [])

    def test_blad_sandbox_zglaszany_i_pamietany(self):
        sprawy = self.uruchom(503, "")
        self.assertEqual(len(sprawy), 2)
        self.assertIn("nie wykonuje biegu", sprawy[0][1])


def stan_engine(czeka=0, w_toku=0, okno_1h=None, udane_7d=1, cooldowns=(0, 0), plugin="/plugin"):
    return {"ok": True, "plugin": plugin, "kolejka": {"czeka": czeka, "czeka_priorytet": 0, "w_toku": w_toku, "w_toku_priorytet": 0},
            "profile": [{"konto": f"k{i}", "rezerwa": i == 1, "cooldown_s": k,
                         "zuzycie": {"okna": {"1h": (okno_1h if i == 0 else None) or {"biegi": 0, "ok": 0}, "7d": {"ok": udane_7d if i == 0 else 0}}}}
                        for i, k in enumerate(cooldowns)]}


def stan_lexareny(cooldowns=(0, 0), config_ok=True):
    return {"ok": True, "usluga": "danaco-e-kancelaria-lexarena", "config": {"ok": config_ok, "model": "claude-sonnet"},
            "profile": [{"konto": f"k{i}", "cooldown_s": k} for i, k in enumerate(cooldowns)]}


class TestTrybuSzybkiego(unittest.TestCase):
    """Tryb --szybka: kontrole co minutę z potwierdzeniem i wynik dla danaco-diagnostic."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.stan = os.path.join(self.tmp.name, "stan")
        self.kontrole = os.path.join(self.tmp.name, "kontrole")
        os.makedirs(self.stan)
        os.makedirs(self.kontrole)
        for cel, wartosc in (("STAN", self.stan), ("PLIK_DIAGNOSTYKI", os.path.join(self.kontrole, "e-kancelaria.json")),
                             ("ODSTEP_POWTORKI_S", 0)):
            mock.patch.object(A, cel, wartosc).start()
        mock.patch.object(A, "sekret_engine", return_value="s").start()
        mock.patch.object(A, "pobierz_worker", return_value={"sprawy": []}).start()
        self.addCleanup(mock.patch.stopall)
        self.engine = stan_engine()
        self.lexarena = stan_lexareny()
        self.martwe = set()
        self.bieg = (200, '{"ok": true}')
        self.biegi = 0
        mock.patch.object(A, "pobierz", side_effect=self.pobierz).start()

    def pobierz(self, adres, cialo=None, limit=25, naglowki=None):
        if adres == A.ASYSTENT_ENGINE:
            self.biegi += 1
            return self.bieg
        if any(f":{port}/" in adres for port in self.martwe):
            return 0, "Connection refused"
        if adres == A.STAN_ENGINE:
            return 200, json.dumps(self.engine)
        if adres == A.STAN_LEXARENY:
            return 200, json.dumps(self.lexarena)
        return 200, json.dumps({"ok": True, "sekret_ustawiony": True})

    def przebieg(self, teraz, proba=False):
        with mock.patch("builtins.print"), mock.patch.object(A.time, "time", return_value=teraz):
            A.main(["--szybka"] + (["--test-run"] if proba else []))
        A.TEST_RUN = False
        with open(A.PLIK_DIAGNOSTYKI, encoding="utf-8") as f:
            return json.load(f)

    @staticmethod
    def bledy(wynik):
        return {k["klucz"]: k for k in wynik["kontrole"] if k["stan"] == "blad"}

    def test_zdrowa_aplikacja_daje_same_ok_i_plik_dla_diagnostyki(self):
        wynik = self.przebieg(1_000_000)
        self.assertEqual((wynik["wersja"], wynik["zrodlo"], wynik["waznosc_s"]), (1, "e-kancelaria", 300))
        self.assertEqual(self.bledy(wynik), {})
        self.assertEqual({k["klucz"] for k in wynik["kontrole"]},
                         {"proxy", "przepisy-proxy", "instytucje-proxy", "generator-pdf", "engine", "plugin", "kolejka", "bledy-biegow",
                          "konta", "bieg", "sprawy", "lexarena", "konta-lexarena", "config-lexarena"})
        self.assertEqual(os.stat(A.PLIK_DIAGNOSTYKI).st_mode & 0o777, 0o644)
        self.assertEqual(os.listdir(self.kontrole), ["e-kancelaria.json"])

    def test_proxy_lezy_alarm_dopiero_po_dwoch_przebiegach_i_wraca(self):
        self.martwe = {3100}
        self.assertEqual(self.bledy(self.przebieg(1_000_000)), {})
        blad = self.bledy(self.przebieg(1_000_060))["proxy"]
        self.assertIn("Proxy analiz nie odpowiada poprawnie na /stan", blad["tekst"])
        self.assertEqual(blad["od"], "1970-01-12T13:46:40Z")
        self.assertIn("danaco-e-kancelaria-analysis-proxy", blad["rada"])
        self.martwe = set()
        self.assertEqual(self.bledy(self.przebieg(1_000_120)), {})

    def test_generator_pdf_bez_sekretu_to_awaria(self):
        stan_pdf = mock.patch.object(A, "pobierz", side_effect=lambda a, *x, **k: (200, json.dumps(
            {"ok": True, "sekret_ustawiony": False})) if ":3500/" in a else self.pobierz(a, *x, **k)).start()
        self.przebieg(1_000_000)
        self.assertIn("bez sekretu", self.bledy(self.przebieg(1_000_060))["generator-pdf"]["tekst"])
        stan_pdf.stop()

    def test_kolejka_stoi_po_pieciu_minutach(self):
        self.engine = stan_engine(czeka=2, w_toku=0)
        for minuta in range(4):
            self.assertNotIn("kolejka", self.bledy(self.przebieg(1_000_000 + 60 * minuta)))
        self.assertIn("czeka 2 analiz", self.bledy(self.przebieg(1_000_240))["kolejka"]["tekst"])
        self.engine = stan_engine(czeka=2, w_toku=1)
        self.assertNotIn("kolejka", self.bledy(self.przebieg(1_000_300)))

    def test_same_bledy_biegow_przez_godzine(self):
        self.engine = stan_engine(okno_1h={"biegi": 4, "ok": 0, "bledy": 3, "limity": 1})
        self.przebieg(1_000_000)
        self.assertIn("4 biegów i żaden się nie udał", self.bledy(self.przebieg(1_000_060))["bledy-biegow"]["tekst"])
        self.engine = stan_engine(okno_1h={"biegi": 4, "ok": 1})
        self.assertNotIn("bledy-biegow", self.bledy(self.przebieg(1_000_120)))

    def test_wszystkie_konta_na_cooldown(self):
        self.engine = stan_engine(cooldowns=(600, 1200))
        self.przebieg(1_000_000)
        self.assertIn("Wszystkie 2 konta", self.bledy(self.przebieg(1_000_060))["konta"]["tekst"])
        self.engine = stan_engine(cooldowns=(600, 0))
        self.assertNotIn("konta", self.bledy(self.przebieg(1_000_120)))

    def test_lexarena_lezy_alarm_po_dwoch_przebiegach_niezaleznie_od_engine(self):
        self.assertNotIn("lexarena", A.ZALEZNE_OD_ENGINE)
        self.assertEqual(A.STAN_LEXARENY, "http://127.0.0.1:8798/stan")
        self.assertIn("danaco-e-kancelaria-lexarena", A.USLUGI)
        self.martwe = {8798}
        self.assertEqual(self.bledy(self.przebieg(1_000_000)), {})
        bledy = self.bledy(self.przebieg(1_000_060))
        self.assertEqual(set(bledy), {"lexarena"})  # engine analiz i próbny bieg działają dalej
        self.assertIn("Usługa LexArena nie odpowiada poprawnie na /stan", bledy["lexarena"]["tekst"])
        self.assertIn("danaco-e-kancelaria-lexarena", bledy["lexarena"]["rada"])
        self.assertEqual(self.biegi, 1)
        # Kontrole liczone ze stanu LexAreny nie dają utraty obserwacji, dopóki leży sama LexArena.
        self.assertEqual(set(self.bledy(self.przebieg(1_000_060 + A.WAZNOSC_POMIARU_S + 60))), {"lexarena"})
        self.martwe = set()
        self.assertEqual(self.bledy(self.przebieg(1_001_500)), {})

    def test_engine_analiz_lezy_lexarena_dziala(self):
        self.martwe = {8792}
        self.przebieg(1_000_000)
        self.assertEqual(set(self.bledy(self.przebieg(1_000_060))), {"engine"})

    def test_wszystkie_konta_lexareny_na_cooldown(self):
        self.lexarena = stan_lexareny(cooldowns=(600, 1200))
        self.przebieg(1_000_000)
        blad = self.bledy(self.przebieg(1_000_060))
        self.assertEqual(set(blad), {"konta-lexarena"})
        self.assertIn("Wszystkie 2 konta Claude Code engine LexArena", blad["konta-lexarena"]["tekst"])
        self.lexarena = stan_lexareny(cooldowns=(600, 0))
        self.assertEqual(self.bledy(self.przebieg(1_000_120)), {})

    def test_config_lexareny_niesprawne(self):
        self.lexarena = stan_lexareny(config_ok=False)
        self.przebieg(1_000_000)
        blad = self.bledy(self.przebieg(1_000_060))
        self.assertEqual(set(blad), {"config-lexarena"})
        self.assertIn("config.ok = false", blad["config-lexarena"]["tekst"])
        self.lexarena = stan_lexareny()
        self.assertEqual(self.bledy(self.przebieg(1_000_120)), {})

    def test_lexarena_bez_probnego_biegu_modelu(self):
        for minuta in range(20):
            self.przebieg(1_000_000 + 60 * minuta)
        self.assertEqual(self.biegi, 2)  # tylko próbne biegi /asystent engine (co 15 min), nic z LexAreny

    def test_bieg_co_15_minut_a_po_bledzie_potwierdzenie_po_minucie(self):
        self.przebieg(1_000_000)
        self.przebieg(1_000_060)
        self.assertEqual(self.biegi, 1)
        self.bieg = (503, '{"ok": false, "kod": "sandbox", "opis": "bwrap: execvp claude"}')
        self.assertNotIn("bieg", self.bledy(self.przebieg(1_000_900)))
        self.assertEqual(self.biegi, 2)
        blad = self.bledy(self.przebieg(1_000_960))["bieg"]
        self.assertEqual(self.biegi, 3)
        self.assertIn("bwrap: execvp claude", blad["tekst"])
        self.assertIn("bieg", self.bledy(self.przebieg(1_001_020)))  # przerwa 5 min: werdykt bez nowego biegu
        self.assertEqual(self.biegi, 3)
        self.bieg = (200, '{"ok": true}')
        self.assertNotIn("bieg", self.bledy(self.przebieg(1_001_260)))
        self.assertEqual(self.biegi, 4)

    def test_udany_bieg_klienta_zastepuje_probny(self):
        self.przebieg(1_000_000)
        self.engine = stan_engine(udane_7d=2)
        self.przebieg(1_000_840)
        self.przebieg(1_001_000)
        self.assertEqual(self.biegi, 1)

    def test_udany_bieg_klienta_gasi_alarm_po_awarii(self):
        """19.10.2026: po naprawie silnika alarm „bieg” świecił dalej — udany bieg klienta dawał „nierozstrzygnięte”
        (stary werdykt zostawał), a kolejne udane biegi odsuwały własną sondę o 15 min."""
        self.bieg = (503, '{"ok": false, "kod": "blad_cli"}')
        self.przebieg(1_000_000)
        self.assertIn("bieg", self.bledy(self.przebieg(1_000_060)))
        self.bieg = (200, '{"ok": true}')
        biegi = self.biegi
        for n, minuta in enumerate((2, 3, 4), start=2):
            self.engine = stan_engine(udane_7d=n)  # biegi klientów udane w każdej minucie
            self.assertNotIn("bieg", self.bledy(self.przebieg(1_000_000 + 60 * minuta)), minuta)
        self.assertEqual(self.biegi, biegi)  # bez własnej sondy: udane biegi klientów wystarczają

    def test_engine_lezy_bez_biegu_i_bez_kontroli_kolejki(self):
        self.martwe = {8792}
        self.przebieg(1_000_000)
        bledy = self.bledy(self.przebieg(1_000_060))
        self.assertEqual(set(bledy), {"engine"})
        self.assertEqual(self.biegi, 0)

    def test_zawieszone_sprawy(self):
        teraz_ms = 1_000_060 * 1000
        mock.patch.object(A, "pobierz_worker", side_effect=lambda s: {"sprawy": [
            {"id": "aaaaaaaa-1", "zmieniona": teraz_ms - 20 * MIN}] if "status=paid" in s else []}).start()
        with mock.patch("builtins.print"):
            self.przebieg(1_000_000)
            self.assertIn("1 opłacon(e) bez startu", self.bledy(self.przebieg(1_000_060))["sprawy"]["tekst"])

    def test_worker_nieosiagalny_to_nierozstrzygniete(self):
        mock.patch.object(A, "pobierz_worker", side_effect=RuntimeError("Worker → HTTP 0")).start()
        wynik = self.przebieg(1_000_000)
        self.assertNotIn("sprawy", {k["klucz"] for k in wynik["kontrole"]})

    def test_utrata_obserwacji_po_czasie_waznosci_zamiast_starego_ok(self):
        # OPS-07: jeden udany pomiar spraw, potem /internal/sprawy stale zawodzi przy zdrowym /health.
        self.przebieg(1_000_000)
        mock.patch.object(A, "pobierz_worker", side_effect=RuntimeError("Worker → HTTP 401")).start()
        self.assertNotIn("sprawy", self.bledy(self.przebieg(1_000_060)))  # pojedynczy błąd jest tolerowany
        blad = self.bledy(self.przebieg(1_000_000 + A.WAZNOSC_POMIARU_S + 60))["sprawy"]
        self.assertIn("nie daje wyniku", blad["tekst"])
        self.assertEqual(blad["od"], A.iso(1_000_000))

    def test_proba_nic_nie_zapisuje_i_nie_biegnie(self):
        with mock.patch("builtins.print"), mock.patch.object(A.time, "time", return_value=1_000_000):
            self.assertEqual(A.main(["--szybka", "--test-run"]), 0)
        A.TEST_RUN = False
        self.assertEqual(os.listdir(self.kontrole), [])
        self.assertEqual(os.listdir(self.stan), [])
        self.assertEqual(self.biegi, 0)

    def test_bez_katalogu_diagnostyki_nie_zapisuje(self):
        os.rmdir(self.kontrole)
        with mock.patch("builtins.print"):
            self.assertFalse(A.zapisz_wynik_diagnostyki([], 1_000_000))


class HttpErrorBodyTest(unittest.TestCase):
    """N3 (23.10.2026): przy HTTP 503 z engine alarm podaje kod i opis z treści odpowiedzi."""

    def test_fetch_keeps_error_body(self):
        import io
        import urllib.error
        tresc = b'{"ok": false, "kod": "blad_cli", "opis": "brak tokenu"}'
        blad = urllib.error.HTTPError("http://x/asystent", 503, "Service Unavailable", {}, io.BytesIO(tresc))
        with mock.patch.object(A.urllib.request, "urlopen", side_effect=blad):
            self.assertEqual(A.pobierz("http://x/asystent", {"pytanie": "?"}), (503, tresc.decode()))

    def test_engine_alarm_contains_code_and_description(self):
        odp = json.dumps({"ok": False, "kod": "blad_cli", "opis": "brak tokenu"})
        with tempfile.TemporaryDirectory() as stan, mock.patch.object(A, "STAN", stan), \
                mock.patch.object(A, "sekret_engine", return_value="s"), \
                mock.patch.object(A, "pobierz", return_value=(503, odp)):
            tresc = A.bieg_engine()
        self.assertIn("HTTP 503", tresc)
        self.assertIn("blad_cli brak tokenu", tresc)


if __name__ == "__main__":
    unittest.main()
