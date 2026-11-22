# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy izolacji biegu CLI LexAreny: środowisko procesu, sandbox bwrap, łańcuch dowiązań programu.

Uruchomienie z katalogu engine: python3 -B -m unittest test_sandbox
"""

import importlib.util
import os
import sys
import tempfile
import unittest
from unittest import mock

import mock_code_cli

KATALOG = os.path.dirname(os.path.abspath(__file__))
_TMP = tempfile.TemporaryDirectory()
PROFIL = os.path.join(_TMP.name, "konto@example.pl")
PRACA = os.path.join(_TMP.name, "praca")


def _zaladuj():
    os.makedirs(PROFIL, exist_ok=True)
    with open(os.path.join(PROFIL, "oauth-token"), "w", encoding="utf-8") as f:
        f.write("token-testowy\n")
    srodowisko = {
        "LEXARENA_ENGINE_SECRET": "sekret-engine", "LEXARENA_ENGINE_PROFILE": PROFIL, "LEXARENA_ENGINE_KATALOG_PRACY": PRACA,
        "LEXARENA_ENGINE_KATALOG_DANYCH": os.path.join(_TMP.name, "dane"), "LEXARENA_ENGINE_ZUZYCIE": "", "LEXARENA_ENGINE_ZUZYCIE_INNE": "",
        "LANG": "C.UTF-8",
    }
    with mock.patch.dict(os.environ, srodowisko):
        spec = importlib.util.spec_from_file_location("serwer_sandbox", os.path.join(KATALOG, "server.py"))
        modul = importlib.util.module_from_spec(spec)
        with mock.patch("builtins.print"):
            spec.loader.exec_module(modul)
    return modul


S = _zaladuj()
mock_code_cli.zainstaluj(S, _TMP.name)


def pary(lista: list, n: int) -> list:
    return [lista[i:i + n] for i in range(len(lista))]


class SrodowiskoCli(unittest.TestCase):
    def test_bez_sekretow_uslugi_i_bez_obcych_zmiennych(self):
        with mock.patch.dict(os.environ, {"LEXARENA_ENGINE_SECRET": "x", "ENGINE_SECRET": "y", "INNY": "z", "DANACO_LEX_MCP_URL": "http://127.0.0.1:8013/mcp"}):
            env = S.srodowisko_cli(PROFIL, PRACA, S.config_agenta().zmienne_biegu())
        for klucz in ("LEXARENA_ENGINE_SECRET", "ENGINE_SECRET", "INNY", "DANACO_LEX_MCP_URL"):
            self.assertNotIn(klucz, env)
        self.assertEqual(env["CLAUDE_CODE_OAUTH_TOKEN"], "token-testowy")
        self.assertIn("PATH", env)
        self.assertEqual(env["DANACO_PROFILE"], "e-kancelaria/lexarena")

    def test_profil_konta_tylko_do_odczytu_tokenu(self):
        env = S.srodowisko_cli(PROFIL, PRACA, {})
        self.assertEqual(env["CLAUDE_CONFIG_DIR"], os.path.join(PRACA, "konfiguracja-cli"))
        self.assertEqual(env["HOME"], PRACA)
        self.assertNotIn(PROFIL, env.values())

    def test_profil_bez_tokenu_nie_wywraca_srodowiska(self):
        pusty = os.path.join(_TMP.name, "pusty")
        os.makedirs(pusty, exist_ok=True)
        self.assertNotIn("CLAUDE_CODE_OAUTH_TOKEN", S.srodowisko_cli(pusty, PRACA, {}))


class Sandbox(unittest.TestCase):
    def test_owiniecie_bwrap_bez_zapisu_i_z_ulotnym_tmp(self):
        agent_config, miejsce = S.AGENT_CONFIGS["runda"], S.config_agenta()
        with mock.patch.object(S, "SANDBOX", "bwrap"), mock.patch("os.path.isfile", return_value=True):
            p = S.polecenie_w_sandbox(["claude", "-p", "x"], agent_config, miejsce)
        self.assertEqual(p[-3:], ["claude", "-p", "x"])
        self.assertIn("--unshare-pid", p)
        self.assertIn("--die-with-parent", p)
        self.assertEqual(p[p.index("--chdir") + 1], "/tmp")
        self.assertNotIn("--bind", p)  # żaden katalog nie jest zamontowany do zapisu
        self.assertIn(["--ro-bind", agent_config.katalog, agent_config.katalog], pary(p, 3))
        self.assertIn(["--tmpfs", "/var/lib"], pary(p, 2))
        self.assertIn(["--setenv", "CLAUDE_CONFIG_DIR", S.KONFIGURACJA_CLI_W_SANDBOX], pary(p, 3))
        self.assertIn(["--setenv", "HOME", "/tmp"], pary(p, 3))

    def test_brak_bwrap_odmawia(self):
        with mock.patch.object(S, "SANDBOX", "bwrap"), mock.patch.object(S, "BWRAP", "/nie/ma/bwrap"):
            with self.assertRaises(RuntimeError):
                S.polecenie_w_sandbox(["claude"], S.AGENT_CONFIGS["runda"], S.config_agenta())

    def test_wylaczona(self):
        with mock.patch.object(S, "SANDBOX", "wylaczona"):
            self.assertEqual(S.polecenie_w_sandbox(["claude"], S.AGENT_CONFIGS["runda"], S.config_agenta()), ["claude"])


class LancuchDowiazanCli(unittest.TestCase):
    def test_katalogi_calego_lancucha_dowiazan(self):
        with tempfile.TemporaryDirectory() as k:
            for d in ("bin", "magazyn/bin", "magazyn/wersje/1"):
                os.makedirs(os.path.join(k, d))
            plik = os.path.join(k, "magazyn/wersje/1/claude")
            open(plik, "w").close()
            os.chmod(plik, 0o755)
            os.symlink("../wersje/1/claude", os.path.join(k, "magazyn/bin/claude-produkcja"))
            os.symlink(os.path.join(k, "magazyn/bin/claude-produkcja"), os.path.join(k, "bin/claude"))
            program = os.path.join(k, "bin/claude")
            self.assertEqual(S.katalogi_cli(program), [os.path.join(k, "bin"), os.path.join(k, "magazyn/bin"),
                                                       os.path.join(k, "magazyn/wersje/1")])
            konfiguracja = S.config_agenta()
            konfiguracja = konfiguracja.__class__(konfiguracja.nazwa, program, konfiguracja.argumenty, konfiguracja.zmienne,
                                                  konfiguracja.jednostka)
            with mock.patch.object(S, "SANDBOX", "bwrap"), mock.patch.object(S, "BWRAP", sys.executable):
                pol = S.polecenie_w_sandbox(["claude"], S.AGENT_CONFIGS["runda"], konfiguracja)
            self.assertIn(os.path.join(k, "magazyn/wersje/1"), pol)


class SilnikZPrzedrostka(unittest.TestCase):
    def test_silnik_z_przedrostka_ma_lancuch_dowiazan_w_sandbox(self):
        """Program startu sesji (zwykły plik w bin/) i silnik jako pierwszy argument config (dowiązanie do wersje/):
        /danaco-server jest w sandbox tmpfs, więc bez katalogu celu dowiązania silnika execv kończy się ENOENT."""
        with tempfile.TemporaryDirectory() as k:
            for d in ("magazyn/bin", "magazyn/wersje/1"):
                os.makedirs(os.path.join(k, d))
            for plik in ("magazyn/wersje/1/cli", "magazyn/bin/start"):
                open(os.path.join(k, plik), "w").close()
                os.chmod(os.path.join(k, plik), 0o755)
            silnik = os.path.join(k, "magazyn/bin/silnik")
            os.symlink("../wersje/1/cli", silnik)
            konfiguracja = S.config_agenta()
            konfiguracja = konfiguracja.__class__(konfiguracja.nazwa, os.path.join(k, "magazyn/bin/start"),
                                                  (silnik, *konfiguracja.argumenty), konfiguracja.zmienne, konfiguracja.jednostka)
            with mock.patch.object(S, "SANDBOX", "bwrap"), mock.patch.object(S, "BWRAP", sys.executable):
                pol = S.polecenie_w_sandbox(["x"], S.AGENT_CONFIGS["runda"], konfiguracja)
            for katalog in ("magazyn/bin", "magazyn/wersje/1"):
                sciezka = os.path.join(k, katalog)
                self.assertEqual(pary(pol, 3).count(["--ro-bind-try", sciezka, sciezka]), 1, katalog)


if __name__ == "__main__":
    unittest.main()
