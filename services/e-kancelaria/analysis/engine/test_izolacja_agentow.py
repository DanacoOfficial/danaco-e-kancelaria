# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy izolacji agentów: każdy agent ładuje wyłącznie własny agent_config (prompt) i własne config Code CLI, bez warstwy serwera.

Testy jednostkowe działają bez CLI. context check na mock API (context_check.py) biegnie tylko na
serwerze z bwrap, Claude Code CLI i zarządzanym /etc/claude-code, po ustawieniu PROBA_KONTEKSTU=1.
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
PLUGIN = os.path.join(_TMP.name, "plugin")
MCP = os.path.join(_TMP.name, "mcp.json")
AGENTS = ("pan-paragraf", "lexaipro")
TRYBY_PAN_PARAGRAF = ("czat", "wyszukiwanie")


def _zaladuj():
    os.makedirs(PROFIL, exist_ok=True)
    os.makedirs(PLUGIN, exist_ok=True)
    with open(MCP, "w", encoding="utf-8") as f:
        f.write("{}")
    srodowisko = {
        "ENGINE_SECRET": "sekret-engine", "ENGINE_PROFILE": PROFIL, "ENGINE_PLUGIN": PLUGIN, "ENGINE_MCP": MCP,
        "ENGINE_SPRAWY_CRS": os.path.join(_TMP.name, "crs"), "ENGINE_KATALOG_PRACY": os.path.join(_TMP.name, "praca"),
        "ENGINE_KATALOG_DANYCH": os.path.join(_TMP.name, "dane"), "ENGINE_ZUZYCIE": "",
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
    def test_kazdy_agent_ma_kompletny_wlasny_agent_config(self):
        self.assertEqual(set(S.AGENT_CONFIGS), set(AGENTS))
        for nazwa, z in S.AGENT_CONFIGS.items():
            self.assertEqual(z.katalog, os.path.join(S.KATALOG_AGENTOW, nazwa))
            self.assertTrue(os.path.isfile(z.prompt), z.prompt)
            self.assertTrue(os.path.isfile(os.path.join(z.katalog, "README.md")), nazwa)
        pan = S.AGENT_CONFIGS["pan-paragraf"]
        self.assertEqual(set(pan.prompty), set(TRYBY_PAN_PARAGRAF))
        for tryb, prompt in pan.prompty.items():
            self.assertEqual(prompt, os.path.join(pan.katalog, f"prompt-{tryb}.md"))
            self.assertTrue(os.path.isfile(prompt), prompt)
        self.assertEqual(S.AGENT_CONFIGS["lexaipro"].prompty, {})
        for usuniety in ("czat", "wyszukiwanie", "analiza", "lexarena-runda", "lexarena-ocena", "lexarena-skrypt"):
            self.assertNotIn(usuniety, S.AGENT_CONFIGS)
            self.assertFalse(os.path.exists(os.path.join(S.KATALOG_AGENTOW, usuniety)), usuniety)

    def test_kazdy_agent_ma_wlasny_config_z_izolacja_kontekstu(self):
        for nazwa in S.AGENT_CONFIGS:
            m = S.config_agenta(nazwa)
            agent_config = nazwa
            self.assertEqual(m.nazwa, f"e-kancelaria/{agent_config}")
            zmienne = m.zmienne_biegu()
            for klucz in ("CLAUDE_CODE_DISABLE_CLAUDE_MDS", "CLAUDE_CODE_DISABLE_AUTO_MEMORY", "CLAUDE_CODE_DISABLE_BUNDLED_SKILLS",
                          "CLAUDE_CODE_DISABLE_POLICY_SKILLS", "CLAUDE_AGENT_SDK_DISABLE_BUILTIN_AGENTS", "DISABLE_AUTOUPDATER"):
                self.assertEqual(zmienne.get(klucz), "1", f"{nazwa}: {klucz}")
            self.assertTrue(m.katalog.endswith(f"/miejsca/e-kancelaria/{agent_config}"), m.katalog)

    def test_prompty_agentow_sa_rozne_i_nie_zawieraja_cudzych(self):
        pliki = {"lexaipro": [S.AGENT_CONFIGS["lexaipro"].prompt] + [p for p in (S.AGENT_CONFIGS["lexaipro"].dopisek,
                                                                                 S.AGENT_CONFIGS["lexaipro"].dopisek_pismo) if p]}
        pliki.update({f"pan-paragraf-{tryb}": [p] for tryb, p in S.AGENT_CONFIGS["pan-paragraf"].prompty.items()})
        znaczniki = {n: pierwszy_wiersz(p[0]) for n, p in pliki.items()}
        self.assertEqual(len(set(znaczniki.values())), len(znaczniki))
        for nazwa, wlasne in pliki.items():
            tresc = "".join(czytaj(p) for p in wlasne)
            for inny, znak in znaczniki.items():
                if inny != nazwa:
                    self.assertNotIn(znak, tresc, f"{nazwa} zawiera prompt agenta {inny}")

    def test_dopisek_tylko_u_agenta_analizy(self):
        self.assertTrue(S.AGENT_CONFIGS["lexaipro"].dopisek and S.AGENT_CONFIGS["lexaipro"].dopisek_pismo)
        for nazwa in set(AGENTS) - {"lexaipro"}:
            self.assertEqual(S.AGENT_CONFIGS[nazwa].dopisek, "", nazwa)
        with open(S.AGENT_CONFIGS["lexaipro"].dopisek_pismo, encoding="utf-8") as f:
            self.assertEqual(S.wczytaj_prompt(True), f.read())

    def test_argumenty_agenta_odcinaja_zrodla_ustawien_i_mcp(self):
        z = S.AGENT_CONFIGS["pan-paragraf"]
        m = S.config_agenta("pan-paragraf")
        a = S.argumenty_agenta(z, m, tryb="wyszukiwanie")
        self.assertIn(["--system-prompt-file", z.prompty["wyszukiwanie"]], pary(a, 2))
        self.assertIn(["--system-prompt-file", z.prompty["czat"]], pary(S.argumenty_agenta(z, m, tryb="czat"), 2))
        self.assertIn(["--system-prompt-file", z.prompt], pary(S.argumenty_agenta(z, m), 2))
        self.assertIn(["--settings", m.argument("--settings")], pary(a, 2))
        self.assertIn(["--setting-sources", ""], pary(a, 2))
        self.assertIn("--strict-mcp-config", a)
        self.assertNotIn("-p", a)

    def test_config_bez_konfiguracji_zlozonej_zatrzymuje_bieg_bez_zajmowania_konta(self):
        with mock.patch.object(S, "CODE_CLI", "/nie/ma/takiego/polecenia"):
            with mock.patch("builtins.print"):
                wynik = S.uruchom_asystenta({"tryb": "czat", "pytanie": "termin?"})
        self.assertEqual((wynik["ok"], wynik["kod"]), (False, "brak_konfiguracji_cli"))


class SrodowiskoIzolacji(unittest.TestCase):
    def test_zmienne_wylaczajace_claude_md_i_pamiec(self):
        env = S.srodowisko_cli(PROFIL, "/tmp", S.config_agenta("pan-paragraf").zmienne_biegu())
        for klucz in ("CLAUDE_CODE_DISABLE_CLAUDE_MDS", "CLAUDE_CODE_DISABLE_AUTO_MEMORY",
                      "CLAUDE_CODE_DISABLE_BUNDLED_SKILLS", "DISABLE_AUTOUPDATER"):
            self.assertEqual(env[klucz], "1", klucz)
        self.assertNotIn("ENGINE_SECRET", env)


class SandboxAgenta(unittest.TestCase):
    def owin(self, nazwa: str, katalog: str = "") -> list:
        with mock.patch.object(S, "SANDBOX", "bwrap"), mock.patch.object(S, "BWRAP", sys.executable):
            return S.polecenie_w_sandbox(["claude", "-p", "x"], S.AGENT_CONFIGS[nazwa], S.config_agenta(nazwa), katalog)

    def test_zarzadzana_konfiguracja_serwera_zaslonieta(self):
        self.assertIn("/etc/claude-code", S.UKRYTE_W_SANDBOX)
        p = self.owin("pan-paragraf")
        if os.path.isdir("/etc/claude-code") and not os.path.islink("/etc/claude-code"):
            self.assertIn(["--tmpfs", "/etc/claude-code"], pary(p, 2))

    def test_asystent_widzi_tylko_swoj_agent_config(self):
        for nazwa in ("pan-paragraf",):
            p = self.owin(nazwa)
            zamontowane = [p[i + 1] for i, a in enumerate(p) if a in ("--ro-bind", "--bind")]
            self.assertIn(S.AGENT_CONFIGS[nazwa].katalog, zamontowane, nazwa)
            self.assertIn(S.config_agenta(nazwa).katalog, zamontowane, nazwa)
            for inny in set(AGENTS) - {nazwa}:
                self.assertNotIn(S.AGENT_CONFIGS[inny].katalog, zamontowane, f"{nazwa} widzi {inny}")
                self.assertNotIn(S.config_agenta(inny).katalog, zamontowane, f"{nazwa} widzi config {inny}")
            for obcy in (S.KATALOG, S.KATALOG_AGENTOW, PLUGIN, MCP, PROFIL):
                self.assertNotIn(obcy, zamontowane, f"{nazwa}: {obcy}")

    def test_analiza_widzi_swoj_agent_config_plugin_i_mcp(self):
        katalog = S.katalog_sprawy("izolacja")
        os.makedirs(katalog, exist_ok=True)
        p = self.owin("lexaipro", katalog)
        zamontowane = [p[i + 1] for i, a in enumerate(p) if a in ("--ro-bind", "--bind")]
        for wymagany in (S.AGENT_CONFIGS["lexaipro"].katalog, S.config_agenta("lexaipro").katalog, PLUGIN, MCP, katalog):
            self.assertIn(wymagany, zamontowane)
        for inny in set(AGENTS) - {"lexaipro"}:
            self.assertNotIn(S.AGENT_CONFIGS[inny].katalog, zamontowane)
        self.assertNotIn(S.KATALOG, zamontowane)
        self.assertNotIn(PROFIL, zamontowane)

    def test_konfiguracja_cli_ulotna_w_sandbox(self):
        p = self.owin("pan-paragraf")
        self.assertIn(["--setenv", "CLAUDE_CONFIG_DIR", S.KONFIGURACJA_CLI_W_SANDBOX], pary(p, 3))
        self.assertTrue(S.KONFIGURACJA_CLI_W_SANDBOX.startswith("/tmp/"))
        self.assertIn(["--tmpfs", "/tmp"], pary(p, 2))


class PolecenieAgenta(unittest.TestCase):
    def przechwyc(self, dane: dict) -> tuple:
        agent_configs = []

        def sandbox(polecenie, agent_config, config, katalog="", odczyt=()):
            agent_configs.append(agent_config.nazwa)
            return polecenie

        wynik = types_proces(json.dumps({"result": "Odpowiedź asystenta z polskimi znakami: zażółć."}))
        with mock.patch.object(S, "polecenie_w_sandbox", side_effect=sandbox), \
                mock.patch.object(S.subprocess, "run", return_value=wynik) as uruchom:
            S.uruchom_asystenta(dane)
        return uruchom.call_args[0][0], agent_configs

    def test_czat_i_wyszukiwanie_laduja_agent_config_pan_paragraf_z_promptem_trybu(self):
        for tryb in TRYBY_PAN_PARAGRAF:
            nazwa = "pan-paragraf"
            polecenie, agent_configs = self.przechwyc({"tryb": tryb, "pytanie": "termin?"})
            z = S.AGENT_CONFIGS[nazwa]
            self.assertEqual(agent_configs, [nazwa])
            m = S.config_agenta(nazwa)
            self.assertEqual(polecenie[0], m.program)
            self.assertEqual(polecenie[polecenie.index("--system-prompt-file") + 1], z.prompty[tryb])
            self.assertEqual(polecenie[polecenie.index("--settings") + 1], m.argument("--settings"))
            self.assertEqual(polecenie[polecenie.index("--model") + 1], m.model)
            self.assertEqual(polecenie.count("--setting-sources"), 1)


    def test_asystent_z_programem_startu_sesji(self):
        """Config od 17.10.2026: program startu sesji i silnik przed `-p`; pytanie idzie po `-p` silnika."""
        m = S.config_agenta("pan-paragraf")
        nowa = m.__class__(m.nazwa, "/x/start", (m.program, *m.argumenty), m.zmienne, m.jednostka)
        with mock.patch.object(S, "config_agenta", return_value=nowa):
            polecenie, _ = self.przechwyc({"tryb": "czat", "pytanie": "termin?"})
        self.assertEqual(polecenie[:3], ["/x/start", m.program, "-p"])
        self.assertTrue(polecenie[3].endswith("termin?"), polecenie[3][-40:])
        self.assertEqual(polecenie.count("-p"), 1)


def types_proces(stdout: str):
    return mock.Mock(returncode=0, stdout=stdout, stderr="")


@unittest.skipUnless(os.environ.get("PROBA_KONTEKSTU") == "1" and shutil.which("bwrap")
                     and os.path.isdir("/etc/claude-code"), "context check tylko na serwerze (PROBA_KONTEKSTU=1)")
class ProbaKontekstu(unittest.TestCase):
    def test_kontekst_kazdego_agenta_bez_obcych_tresci(self):
        with tempfile.TemporaryDirectory() as k:
            wynik = subprocess.run([sys.executable, os.path.join(KATALOG, "context_check.py"), "--json",
                                    "--wynik", k], capture_output=True, text=True, timeout=1500)
        raport = json.loads(wynik.stdout)
        for agent in raport["agents"]:
            self.assertTrue(agent["wlasny_prompt"], agent)
            self.assertEqual(agent["obce_warstwy"], [], agent)
            self.assertEqual(agent["obce_prompty"], [], agent)
        self.assertEqual(wynik.returncode, 0)


if __name__ == "__main__":
    unittest.main()
