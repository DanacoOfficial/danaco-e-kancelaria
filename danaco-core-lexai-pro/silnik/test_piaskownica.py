"""Testy izolacji biegu CLI (etap 2, BEZ-1): środowisko, reguły uprawnień, bwrap, odporność dziennika."""

import importlib.util
import os
import sys
import tempfile
import unittest
from unittest import mock

import atrapa_code_cli

KATALOG = os.path.dirname(os.path.abspath(__file__))
_TMP = tempfile.TemporaryDirectory()
PROFIL = os.path.join(_TMP.name, "konto@example.pl")
WTYCZKA = os.path.join(_TMP.name, "wtyczka")


def _zaladuj():
    os.makedirs(PROFIL, exist_ok=True)
    os.makedirs(WTYCZKA, exist_ok=True)
    with open(os.path.join(PROFIL, "oauth-token"), "w", encoding="utf-8") as f:
        f.write("token-testowy\n")
    srodowisko = {
        "SILNIK_SEKRET": "sekret-silnika", "SILNIK_SMTP_HASLO": "haslo-smtp",
        "SILNIK_PROFILE": PROFIL, "SILNIK_WTYCZKA": WTYCZKA,
        "SILNIK_SPRAWY_CRS": os.path.join(_TMP.name, "crs"),
        "SILNIK_KATALOG_PRACY": os.path.join(_TMP.name, "praca"),
        "DANACO_LEX_MCP_URL": "http://127.0.0.1:8013/mcp", "LANG": "C.UTF-8",
    }
    with mock.patch.dict(os.environ, srodowisko):
        spec = importlib.util.spec_from_file_location("serwer_piaskownica", os.path.join(KATALOG, "serwer.py"))
        modul = importlib.util.module_from_spec(spec)
        with mock.patch("builtins.print"):
            spec.loader.exec_module(modul)
    return modul


S = _zaladuj()
atrapa_code_cli.zainstaluj(S, _TMP.name)


class SrodowiskoCli(unittest.TestCase):
    def test_bez_sekretow_uslugi(self):
        with mock.patch.dict(os.environ, {"SILNIK_SEKRET": "x", "SILNIK_SMTP_HASLO": "y", "INNY": "z"}):
            env = S.srodowisko_cli(PROFIL, "/var/lib/ekancelaria-silnik", S.miejsce_agenta("pan-paragraf").zmienne_biegu())
        self.assertNotIn("SILNIK_SEKRET", env)
        self.assertNotIn("SILNIK_SMTP_HASLO", env)
        self.assertNotIn("INNY", env)
        self.assertEqual(env["CLAUDE_CODE_OAUTH_TOKEN"], "token-testowy")
        self.assertEqual(env["CLAUDE_CONFIG_DIR"], PROFIL)
        self.assertIn("PATH", env)

    def test_przepuszcza_konfiguracje_nawigatora(self):
        with mock.patch.dict(os.environ, {"DANACO_LEX_MCP_URL": "http://127.0.0.1:8013/mcp"}):
            env = S.srodowisko_cli(PROFIL, "/tmp", {})
        self.assertEqual(env["DANACO_LEX_MCP_URL"], "http://127.0.0.1:8013/mcp")


class RegulyUprawnien(unittest.TestCase):
    def test_bash_tylko_skrypty_wtyczki_zapis_tylko_w_sprawie(self):
        katalog = S.katalog_sprawy("abc-123")
        dozwolone, zakazane = S.reguly_uprawnien(katalog)
        bash = [r for r in dozwolone if r.startswith("Bash(")]
        self.assertEqual(bash, [f"Bash({S.PY_WTYCZKI} {WTYCZKA}/danaco-lexai-pro/*)"])
        self.assertIn(f"Write(/{katalog}/**)", dozwolone)
        self.assertNotIn("Write", dozwolone)
        self.assertNotIn("Bash", dozwolone)
        for narzedzie in ("Task", "NotebookEdit", "WebFetch", "WebSearch", "Bash(*/..*)", "Read(//proc/**)"):
            self.assertIn(narzedzie, zakazane)

    def test_katalog_sprawy_bez_wyjscia_poza_crs(self):
        self.assertTrue(S.katalog_sprawy("../../etc").endswith("/ekancelaria-etc"))
        self.assertTrue(S.katalog_sprawy("").endswith("/ekancelaria-bez-id"))


class Piaskownica(unittest.TestCase):
    def test_owiniecie_bwrap(self):
        katalog = S.katalog_sprawy("abc")
        os.makedirs(katalog, exist_ok=True)
        with mock.patch.object(S, "PIASKOWNICA", "bwrap"), mock.patch("os.path.isfile", return_value=True):
            p = S.polecenie_w_piaskownicy(["claude", "-p", "x"], S.ZESTAWY_AGENTOW["lexaipro"], S.miejsce_agenta("lexaipro"), katalog)
        self.assertEqual(p[-3:], ["claude", "-p", "x"])
        self.assertIn("--unshare-pid", p)
        self.assertIn("--die-with-parent", p)
        i = p.index("--chdir")
        self.assertEqual(p[i + 1], katalog)
        self.assertIn(["--bind", katalog, katalog], [p[j:j + 3] for j in range(len(p))])
        self.assertIn(["--tmpfs", "/var/lib"], [p[j:j + 2] for j in range(len(p))])

    def test_brak_bwrap_odmawia(self):
        with mock.patch.object(S, "PIASKOWNICA", "bwrap"), mock.patch.object(S, "BWRAP", "/nie/ma/bwrap"):
            with self.assertRaises(RuntimeError):
                S.polecenie_w_piaskownicy(["claude"], S.ZESTAWY_AGENTOW["pan-paragraf"], S.miejsce_agenta("pan-paragraf"))

    def test_wylaczona(self):
        with mock.patch.object(S, "PIASKOWNICA", "wylaczona"):
            self.assertEqual(S.polecenie_w_piaskownicy(["claude"], S.ZESTAWY_AGENTOW["pan-paragraf"], S.miejsce_agenta("pan-paragraf")), ["claude"])


class Odpornosc(unittest.TestCase):
    def test_dziennik_odmowy_uprawnien(self):
        self.assertEqual(S._zdarzenie_do_dziennika(
            {"type": "system", "subtype": "permission_denied", "message": "odmowa"}), "system/permission_denied")

    def test_content_length(self):
        self.assertEqual(S.dlugosc_tresci({"Content-Length": "abc"}), -1)
        self.assertEqual(S.dlugosc_tresci({"Content-Length": "15"}), 15)
        self.assertEqual(S.dlugosc_tresci({}), 0)



class EtapOdpowiedzi(unittest.TestCase):
    def zd(self, typ, narzedzia=(), blad=None, podagent=False):
        if typ == "assistant":
            tresc = [{"type": "tool_use", "name": n} for n in narzedzia] or [{"type": "text", "text": "x"}]
        else:
            tresc = [{"type": "tool_result", "is_error": blad is not None, "content": blad or "ok"}]
        z = {"type": typ, "message": {"content": tresc}}
        if podagent:
            z["parent_tool_use_id"] = "t1"
        return z

    def test_tekst_i_structured_output_to_odpowiedz_koncowa(self):
        self.assertTrue(S.etap_odpowiedzi(self.zd("assistant"), False))
        self.assertTrue(S.etap_odpowiedzi(self.zd("assistant", ["StructuredOutput"]), False))
        self.assertFalse(S.etap_odpowiedzi(self.zd("assistant", ["Bash"]), True))

    def test_wynik_narzedzia_i_podagent_nie_zmieniaja_etapu(self):
        self.assertTrue(S.etap_odpowiedzi(self.zd("user", blad="zly format"), True))
        self.assertFalse(S.etap_odpowiedzi(self.zd("assistant", podagent=True), False))

    def test_powod_odrzucenia(self):
        self.assertEqual(S.powod_odrzucenia_odpowiedzi(self.zd("user", blad="'sprawa' is a required  property")),
                         "'sprawa' is a required property")
        self.assertEqual(S.powod_odrzucenia_odpowiedzi(self.zd("user")), "")
        self.assertEqual(len(S.powod_odrzucenia_odpowiedzi(self.zd("user", blad="x" * 500))), 200)

if __name__ == "__main__":
    unittest.main()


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
            konfiguracja = S.miejsce_agenta("pan-paragraf")
            konfiguracja = konfiguracja.__class__(konfiguracja.miejsce, program, konfiguracja.argumenty, konfiguracja.zmienne,
                                                  konfiguracja.jednostka)
            with mock.patch.object(S, "PIASKOWNICA", "bwrap"), mock.patch.object(S, "BWRAP", sys.executable):
                pol = S.polecenie_w_piaskownicy(["claude"], S.ZESTAWY_AGENTOW["pan-paragraf"], konfiguracja)
            self.assertIn(os.path.join(k, "magazyn/wersje/1"), pol)
