"""Testy izolacji agentów: każdy agent ładuje wyłącznie własny zestaw (prompt, ustawienia), bez warstwy serwera.

Testy jednostkowe działają bez CLI. Próba kontekstu na atrapie API (proba_kontekstu.py) biegnie tylko na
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

KATALOG = os.path.dirname(os.path.abspath(__file__))
_TMP = tempfile.TemporaryDirectory()
PROFIL = os.path.join(_TMP.name, "konto@example.pl")
WTYCZKA = os.path.join(_TMP.name, "wtyczka")
MCP = os.path.join(_TMP.name, "mcp.json")
AGENCI = ("czat", "wyszukiwanie", "analiza", "lexarena-runda", "lexarena-ocena", "lexarena-skrypt")


def _zaladuj():
    os.makedirs(PROFIL, exist_ok=True)
    os.makedirs(WTYCZKA, exist_ok=True)
    with open(MCP, "w", encoding="utf-8") as f:
        f.write("{}")
    srodowisko = {
        "SILNIK_SEKRET": "sekret-silnika", "SILNIK_PROFILE": PROFIL, "SILNIK_WTYCZKA": WTYCZKA, "SILNIK_MCP": MCP,
        "SILNIK_SPRAWY_CRS": os.path.join(_TMP.name, "crs"), "SILNIK_KATALOG_PRACY": os.path.join(_TMP.name, "praca"),
        "SILNIK_KATALOG_DANYCH": os.path.join(_TMP.name, "dane"), "SILNIK_ZUZYCIE": "",
    }
    with mock.patch.dict(os.environ, srodowisko):
        spec = importlib.util.spec_from_file_location("serwer_izolacja", os.path.join(KATALOG, "serwer.py"))
        modul = importlib.util.module_from_spec(spec)
        with mock.patch("builtins.print"):
            spec.loader.exec_module(modul)
    return modul


S = _zaladuj()


def pierwszy_wiersz(sciezka: str) -> str:
    with open(sciezka, encoding="utf-8") as f:
        return next(w.strip() for w in f if len(w.strip()) >= 20)


def czytaj(sciezka: str) -> str:
    with open(sciezka, encoding="utf-8") as f:
        return f.read()


def pary(lista: list, n: int) -> list:
    return [lista[i:i + n] for i in range(len(lista))]


class ZestawyAgentow(unittest.TestCase):
    def test_kazdy_agent_ma_kompletny_wlasny_zestaw(self):
        self.assertEqual(set(S.ZESTAWY_AGENTOW), set(AGENCI))
        for nazwa, z in S.ZESTAWY_AGENTOW.items():
            self.assertEqual(z.katalog, os.path.join(S.KATALOG_AGENTOW, nazwa))
            self.assertTrue(os.path.isfile(z.prompt), z.prompt)
            self.assertTrue(os.path.isfile(z.ustawienia), z.ustawienia)
            self.assertTrue(os.path.isfile(os.path.join(z.katalog, "README.md")), nazwa)

    def test_ustawienia_wylaczaja_kontekst_fabryczny(self):
        for z in S.ZESTAWY_AGENTOW.values():
            with open(z.ustawienia, encoding="utf-8") as f:
                u = json.load(f)
            self.assertIs(u["disableBundledSkills"], True, z.nazwa)
            self.assertIs(u["autoMemoryEnabled"], False, z.nazwa)
            self.assertIs(u["includeGitInstructions"], False, z.nazwa)
            self.assertIs(u["attribution"], False, z.nazwa)
            self.assertIs(u["disableClaudeAiConnectors"], True, z.nazwa)
            self.assertNotIn("hooks", u, z.nazwa)

    def test_prompty_agentow_sa_rozne_i_nie_zawieraja_cudzych(self):
        pliki = {n: [z.prompt] + [p for p in (z.dopisek, z.dopisek_pismo) if p] for n, z in S.ZESTAWY_AGENTOW.items()}
        znaczniki = {n: pierwszy_wiersz(p[0]) for n, p in pliki.items()}
        self.assertEqual(len(set(znaczniki.values())), len(znaczniki))
        for nazwa, wlasne in pliki.items():
            tresc = "".join(czytaj(p) for p in wlasne)
            for inny, znak in znaczniki.items():
                if inny != nazwa:
                    self.assertNotIn(znak, tresc, f"{nazwa} zawiera prompt agenta {inny}")

    def test_dopisek_tylko_u_agenta_analizy(self):
        self.assertTrue(S.ZESTAWY_AGENTOW["analiza"].dopisek and S.ZESTAWY_AGENTOW["analiza"].dopisek_pismo)
        for nazwa in set(AGENCI) - {"analiza"}:
            self.assertEqual(S.ZESTAWY_AGENTOW[nazwa].dopisek, "", nazwa)
        with open(S.ZESTAWY_AGENTOW["analiza"].dopisek_pismo, encoding="utf-8") as f:
            self.assertEqual(S.wczytaj_prompt(True), f.read())

    def test_argumenty_zestawu_odcinaja_zrodla_ustawien_i_mcp(self):
        z = S.ZESTAWY_AGENTOW["czat"]
        a = S.argumenty_zestawu(z)
        self.assertIn(["--system-prompt-file", z.prompt], pary(a, 2))
        self.assertIn(["--settings", z.ustawienia], pary(a, 2))
        self.assertIn(["--setting-sources", ""], pary(a, 2))
        self.assertIn("--strict-mcp-config", a)


class SrodowiskoIzolacji(unittest.TestCase):
    def test_zmienne_wylaczajace_claude_md_i_pamiec(self):
        env = S.srodowisko_cli(PROFIL, "/tmp")
        for klucz in ("CLAUDE_CODE_DISABLE_CLAUDE_MDS", "CLAUDE_CODE_DISABLE_AUTO_MEMORY",
                      "CLAUDE_CODE_DISABLE_BUNDLED_SKILLS", "DISABLE_AUTOUPDATER"):
            self.assertEqual(env[klucz], "1", klucz)
        self.assertNotIn("SILNIK_SEKRET", env)


class PiaskownicaAgenta(unittest.TestCase):
    def owin(self, nazwa: str, katalog: str = "") -> list:
        with mock.patch.object(S, "PIASKOWNICA", "bwrap"), mock.patch.object(S, "BWRAP", sys.executable):
            return S.polecenie_w_piaskownicy(["claude", "-p", "x"], S.ZESTAWY_AGENTOW[nazwa], katalog)

    def test_zarzadzana_konfiguracja_serwera_zaslonieta(self):
        self.assertIn("/etc/claude-code", S.UKRYTE_W_PIASKOWNICY)
        p = self.owin("czat")
        if os.path.isdir("/etc/claude-code") and not os.path.islink("/etc/claude-code"):
            self.assertIn(["--tmpfs", "/etc/claude-code"], pary(p, 2))

    def test_asystent_widzi_tylko_swoj_zestaw(self):
        for nazwa in ("czat", "wyszukiwanie", "lexarena-runda", "lexarena-ocena", "lexarena-skrypt"):
            p = self.owin(nazwa)
            zamontowane = [p[i + 1] for i, a in enumerate(p) if a in ("--ro-bind", "--bind")]
            self.assertIn(S.ZESTAWY_AGENTOW[nazwa].katalog, zamontowane, nazwa)
            for inny in set(AGENCI) - {nazwa}:
                self.assertNotIn(S.ZESTAWY_AGENTOW[inny].katalog, zamontowane, f"{nazwa} widzi {inny}")
            for obcy in (S.KATALOG, S.KATALOG_AGENTOW, WTYCZKA, MCP, PROFIL):
                self.assertNotIn(obcy, zamontowane, f"{nazwa}: {obcy}")

    def test_analiza_widzi_swoj_zestaw_wtyczke_i_mcp(self):
        katalog = S.katalog_sprawy("izolacja")
        os.makedirs(katalog, exist_ok=True)
        p = self.owin("analiza", katalog)
        zamontowane = [p[i + 1] for i, a in enumerate(p) if a in ("--ro-bind", "--bind")]
        for wymagany in (S.ZESTAWY_AGENTOW["analiza"].katalog, WTYCZKA, MCP, katalog):
            self.assertIn(wymagany, zamontowane)
        for inny in set(AGENCI) - {"analiza"}:
            self.assertNotIn(S.ZESTAWY_AGENTOW[inny].katalog, zamontowane)
        self.assertNotIn(S.KATALOG, zamontowane)
        self.assertNotIn(PROFIL, zamontowane)

    def test_konfiguracja_cli_ulotna_w_piaskownicy(self):
        p = self.owin("czat")
        self.assertIn(["--setenv", "CLAUDE_CONFIG_DIR", S.KONFIGURACJA_CLI_W_PIASKOWNICY], pary(p, 3))
        self.assertTrue(S.KONFIGURACJA_CLI_W_PIASKOWNICY.startswith("/tmp/"))
        self.assertIn(["--tmpfs", "/tmp"], pary(p, 2))


class PolecenieAgenta(unittest.TestCase):
    def przechwyc(self, dane: dict) -> tuple:
        zestawy = []

        def piaskownica(polecenie, zestaw, katalog="", odczyt=()):
            zestawy.append(zestaw.nazwa)
            return polecenie

        wynik = types_proces(json.dumps({"result": "Odpowiedź asystenta z polskimi znakami: zażółć."}))
        with mock.patch.object(S, "polecenie_w_piaskownicy", side_effect=piaskownica), \
                mock.patch.object(S.subprocess, "run", return_value=wynik) as uruchom:
            S.uruchom_asystenta(dane)
        return uruchom.call_args[0][0], zestawy

    def test_czat_i_wyszukiwanie_laduja_wlasne_zestawy(self):
        for tryb, nazwa in (("czat", "czat"), ("wyszukiwanie", "wyszukiwanie"), ("lexarena-runda", "lexarena-runda")):
            polecenie, zestawy = self.przechwyc({"tryb": tryb, "pytanie": "termin?", "brief": "x" * 40})
            z = S.ZESTAWY_AGENTOW[nazwa]
            self.assertEqual(zestawy, [nazwa])
            self.assertEqual(polecenie[polecenie.index("--system-prompt-file") + 1], z.prompt)
            self.assertEqual(polecenie[polecenie.index("--settings") + 1], z.ustawienia)
            self.assertEqual(polecenie.count("--setting-sources"), 1)


def types_proces(stdout: str):
    return mock.Mock(returncode=0, stdout=stdout, stderr="")


@unittest.skipUnless(os.environ.get("PROBA_KONTEKSTU") == "1" and shutil.which("bwrap")
                     and os.path.isdir("/etc/claude-code"), "próba kontekstu tylko na serwerze (PROBA_KONTEKSTU=1)")
class ProbaKontekstu(unittest.TestCase):
    def test_kontekst_kazdego_agenta_bez_obcych_tresci(self):
        with tempfile.TemporaryDirectory() as k:
            wynik = subprocess.run([sys.executable, os.path.join(KATALOG, "proba_kontekstu.py"), "--json",
                                    "--wynik", k], capture_output=True, text=True, timeout=1500)
        raport = json.loads(wynik.stdout)
        for agent in raport["agenci"]:
            self.assertTrue(agent["wlasny_prompt"], agent)
            self.assertEqual(agent["obce_warstwy"], [], agent)
            self.assertEqual(agent["obce_prompty"], [], agent)
        self.assertEqual(wynik.returncode, 0)


if __name__ == "__main__":
    unittest.main()
