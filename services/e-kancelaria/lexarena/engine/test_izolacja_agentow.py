# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy izolacji agentów LexAreny: każdy krok (runda, ocena, skrypt) ładuje wyłącznie własny agent_config (prompt) i jedno wspólne
config Code CLI e-kancelaria/lexarena, bez warstwy serwera.

Testy jednostkowe działają bez CLI. context check na mock API (context_check.py) biegnie tylko na serwerze z bwrap,
Claude Code CLI i zarządzanym /etc/claude-code, po ustawieniu PROBA_KONTEKSTU=1.
Uruchomienie z katalogu engine: python3 -B -m unittest test_izolacja_agentow
"""

import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

import mock_code_cli

KATALOG = os.path.dirname(os.path.abspath(__file__))
_TMP = tempfile.TemporaryDirectory()
PROFIL = os.path.join(_TMP.name, "konto@example.pl")
AGENTS = ("runda", "ocena", "skrypt")


def _zaladuj():
    os.makedirs(PROFIL, exist_ok=True)
    srodowisko = {
        "LEXARENA_ENGINE_SECRET": "sekret-engine", "LEXARENA_ENGINE_PROFILE": PROFIL, "LEXARENA_ENGINE_KATALOG_PRACY": os.path.join(_TMP.name, "praca"),
        "LEXARENA_ENGINE_KATALOG_DANYCH": os.path.join(_TMP.name, "dane"), "LEXARENA_ENGINE_ZUZYCIE": "", "LEXARENA_ENGINE_ZUZYCIE_INNE": "",
    }
    with mock.patch.dict(os.environ, srodowisko):
        spec = importlib.util.spec_from_file_location("serwer_izolacja", os.path.join(KATALOG, "server.py"))
        modul = importlib.util.module_from_spec(spec)
        with mock.patch("builtins.print"):
            spec.loader.exec_module(modul)
    return modul


S = _zaladuj()
mock_code_cli.zainstaluj(S, _TMP.name)


def pierwszy_wiersz(sciezka: str) -> str:
    with open(sciezka, encoding="utf-8") as f:
        return next(w.strip() for w in f if len(w.strip()) >= 20)


def czytaj(sciezka: str) -> str:
    with open(sciezka, encoding="utf-8") as f:
        return f.read()


def pary(lista: list, n: int) -> list:
    return [lista[i:i + n] for i in range(len(lista))]


class AgentConfigs(unittest.TestCase):
    def test_kazdy_krok_ma_kompletny_wlasny_agent_config(self):
        self.assertEqual(set(S.AGENT_CONFIGS), set(AGENTS))
        for nazwa, z in S.AGENT_CONFIGS.items():
            self.assertEqual(z.katalog, os.path.join(S.KATALOG_AGENTOW, nazwa))
            self.assertTrue(os.path.isfile(z.prompt), z.prompt)
            self.assertTrue(os.path.isfile(os.path.join(z.katalog, "README.md")), nazwa)

    def test_jeden_config_z_izolacja_kontekstu(self):
        m = S.config_agenta()
        self.assertEqual(m.nazwa, "e-kancelaria/lexarena")
        zmienne = m.zmienne_biegu()
        for klucz in ("CLAUDE_CODE_DISABLE_CLAUDE_MDS", "CLAUDE_CODE_DISABLE_AUTO_MEMORY", "CLAUDE_CODE_DISABLE_BUNDLED_SKILLS",
                      "CLAUDE_CODE_DISABLE_POLICY_SKILLS", "CLAUDE_AGENT_SDK_DISABLE_BUILTIN_AGENTS", "DISABLE_AUTOUPDATER"):
            self.assertEqual(zmienne.get(klucz), "1", klucz)
        self.assertTrue(m.katalog.endswith("/miejsca/e-kancelaria/lexarena"), m.katalog)
        self.assertEqual(m.argument("--tools"), "")

    def test_prompty_krokow_sa_rozne_i_nie_zawieraja_cudzych(self):
        znaczniki = {n: pierwszy_wiersz(z.prompt) for n, z in S.AGENT_CONFIGS.items()}
        self.assertEqual(len(set(znaczniki.values())), len(znaczniki))
        for nazwa, z in S.AGENT_CONFIGS.items():
            tresc = czytaj(z.prompt)
            for inny, znak in znaczniki.items():
                if inny != nazwa:
                    self.assertNotIn(znak, tresc, f"{nazwa} zawiera prompt kroku {inny}")

    def test_prompty_mowia_o_zrodlach_z_lex(self):
        for nazwa, z in S.AGENT_CONFIGS.items():
            tresc = czytaj(z.prompt)
            self.assertIn("ŹRÓDŁA Z LEX", tresc, nazwa)
        runda = czytaj(S.AGENT_CONFIGS["runda"].prompt)
        self.assertIn("Sygnatury i tezy orzeczeń powołujesz wyłącznie z sekcji ŹRÓDŁA Z LEX, dosłownie jak w źródle. "
                      "Gdy źródeł brak, nie podajesz żadnej sygnatury.", runda)
        self.assertIn("Nie powtarzasz pytań z listy PYTANIA, KTÓRE JUŻ PADŁY. Trzymasz się etapu ze STANU SESJI.", runda)
        self.assertIn('"sygnatura": "<tylko ze ŹRÓDEŁ albo pusty tekst>"', czytaj(S.AGENT_CONFIGS["skrypt"].prompt))

    def test_argumenty_agenta_odcinaja_zrodla_ustawien_i_mcp(self):
        z = S.AGENT_CONFIGS["ocena"]
        m = S.config_agenta()
        a = S.argumenty_agenta(z, m)
        self.assertIn(["--system-prompt-file", z.prompt], pary(a, 2))
        self.assertIn(["--settings", m.argument("--settings")], pary(a, 2))
        self.assertIn(["--setting-sources", ""], pary(a, 2))
        self.assertIn("--strict-mcp-config", a)
        self.assertNotIn("-p", a)


class SandboxAgenta(unittest.TestCase):
    def owin(self, nazwa: str) -> list:
        with mock.patch.object(S, "SANDBOX", "bwrap"), mock.patch.object(S, "BWRAP", sys.executable):
            return S.polecenie_w_sandbox(["claude", "-p", "x"], S.AGENT_CONFIGS[nazwa], S.config_agenta())

    def test_zarzadzana_konfiguracja_serwera_zaslonieta(self):
        self.assertIn("/etc/claude-code", S.UKRYTE_W_SANDBOX)
        p = self.owin("runda")
        if os.path.isdir("/etc/claude-code") and not os.path.islink("/etc/claude-code"):
            self.assertIn(["--tmpfs", "/etc/claude-code"], pary(p, 2))

    def test_krok_widzi_tylko_swoj_agent_config(self):
        for nazwa in AGENTS:
            p = self.owin(nazwa)
            zamontowane = [p[i + 1] for i, a in enumerate(p) if a in ("--ro-bind", "--bind")]
            self.assertIn(S.AGENT_CONFIGS[nazwa].katalog, zamontowane, nazwa)
            self.assertIn(S.config_agenta().katalog, zamontowane, nazwa)
            for inny in set(AGENTS) - {nazwa}:
                self.assertNotIn(S.AGENT_CONFIGS[inny].katalog, zamontowane, f"{nazwa} widzi {inny}")
            for obcy in (S.KATALOG, S.KATALOG_AGENTOW, PROFIL, S.KATALOG_PRACY):
                self.assertNotIn(obcy, zamontowane, f"{nazwa}: {obcy}")

    def test_konfiguracja_cli_ulotna_w_sandbox(self):
        p = self.owin("runda")
        self.assertIn(["--setenv", "CLAUDE_CONFIG_DIR", S.KONFIGURACJA_CLI_W_SANDBOX], pary(p, 3))
        self.assertTrue(S.KONFIGURACJA_CLI_W_SANDBOX.startswith("/tmp/"))
        self.assertIn(["--tmpfs", "/tmp"], pary(p, 2))


class PolecenieKroku(unittest.TestCase):
    def test_kazdy_krok_laduje_wlasny_agent_config_i_wspolny_config(self):
        for krok in AGENTS:
            agent_configs = []

            def sandbox(polecenie, agent_config, config):
                agent_configs.append(agent_config.nazwa)
                return polecenie

            wynik = mock.Mock(returncode=0, stdout=json.dumps({"result": "SĘDZIA: Pytanie? {\"a\": 1}"}), stderr="")
            with mock.patch.object(S, "polecenie_w_sandbox", side_effect=sandbox), \
                    mock.patch.object(S.subprocess, "run", return_value=wynik) as uruchom, mock.patch("builtins.print"), \
                    mock.patch.object(S.pula, "_pamiec_wystarczy", lambda: True):
                S.wykonaj_krok(krok, {"kategoria": "windykacja", "brief": "x" * 40})
            polecenie = uruchom.call_args[0][0]
            m = S.config_agenta()
            self.assertEqual(agent_configs, [krok])
            self.assertEqual(polecenie[0], m.program)
            self.assertEqual(polecenie[polecenie.index("--system-prompt-file") + 1], S.AGENT_CONFIGS[krok].prompt)
            self.assertEqual(polecenie[polecenie.index("--settings") + 1], m.argument("--settings"))
            self.assertEqual(polecenie[polecenie.index("--model") + 1], m.model)
            self.assertEqual(polecenie.count("--setting-sources"), 1)


@unittest.skipUnless(os.environ.get("PROBA_KONTEKSTU") == "1" and shutil.which("bwrap")
                     and os.path.isdir("/etc/claude-code"), "context check tylko na serwerze (PROBA_KONTEKSTU=1)")
class ProbaKontekstu(unittest.TestCase):
    def test_kontekst_kazdego_kroku_bez_obcych_tresci(self):
        with tempfile.TemporaryDirectory() as k:
            wynik = subprocess.run([sys.executable, "-B", os.path.join(KATALOG, "context_check.py"), "--json",
                                    "--wynik", k], capture_output=True, text=True, timeout=1500)
        raport = json.loads(wynik.stdout)
        for agent in raport["agents"]:
            self.assertTrue(agent["wlasny_prompt"], agent)
            self.assertEqual(agent["obce_warstwy"], [], agent)
            self.assertEqual(agent["obce_prompty"], [], agent)
        self.assertEqual(wynik.returncode, 0)


if __name__ == "__main__":
    unittest.main()
