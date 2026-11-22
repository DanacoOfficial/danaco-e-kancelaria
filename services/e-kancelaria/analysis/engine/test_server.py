# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy jednostkowe i kontraktowe server.py bez sieci i bez Claude Code CLI.

Bieg CLI jest podmieniany; serwer HTTP słucha na 127.0.0.1 z losowym portem.
Uruchomienie: python3 -m unittest discover -s engine -p 'test_*.py' -v
"""

import http.client
import importlib.util
import json
import os
import queue
import tempfile
import threading
import time
import types
import unittest
from http.server import ThreadingHTTPServer
from unittest import mock

import mock_code_cli

KATALOG = os.path.dirname(os.path.abspath(__file__))
SEKRET = "sekret-testowy"
_TMP = tempfile.TemporaryDirectory()
PROFILE = [os.path.join(_TMP.name, f"profil-{n}") for n in ("a", "b", "c")]
REZERWA = os.path.join(_TMP.name, "profil-rezerwa")


def _zaladuj():
    for p in PROFILE + [REZERWA]:
        os.makedirs(p, exist_ok=True)
    plugin = os.path.join(_TMP.name, "plugin")
    os.makedirs(plugin, exist_ok=True)
    srodowisko = {
        "ENGINE_SECRET": SEKRET, "ENGINE_PROFILE": ",".join(PROFILE), "ENGINE_PROFILE_REZERWA": REZERWA,
        "ENGINE_PLUGIN": plugin, "ENGINE_KATALOG_PRACY": os.path.join(_TMP.name, "praca"),
        "ENGINE_KATALOG_WYNIKOW": os.path.join(_TMP.name, "wyniki"),
        "ENGINE_PRZEBIEGI": os.path.join(_TMP.name, "przebiegi"), "ENGINE_SPRAWY_CRS": os.path.join(_TMP.name, "crs"),
        "ENGINE_ROWNOLEGLE": "2", "ENGINE_LIMIT_CZASU": "1800", "ENGINE_LIMIT_PELNY": "1200",
        "ENGINE_MIN_ZASTEPCZY": "300", "ENGINE_TRYB_PLUGIN": "pelny", "ENGINE_ZUZYCIE": "",
    }
    with mock.patch.dict(os.environ, srodowisko):
        spec = importlib.util.spec_from_file_location("serwer_testowany", os.path.join(KATALOG, "server.py"))
        modul = importlib.util.module_from_spec(spec)
        with mock.patch("builtins.print"):
            spec.loader.exec_module(modul)
    return modul


S = _zaladuj()
mock_code_cli.zainstaluj(S, _TMP.name)


def proces(kod=0, stdout="", stderr=""):
    return types.SimpleNamespace(returncode=kod, stdout=stdout, stderr=stderr)


def czekaj_az(warunek, limit_s=5.0):
    koniec = time.monotonic() + limit_s
    zegar = threading.Event()
    while not warunek():
        if time.monotonic() > koniec:
            raise AssertionError("warunek nie spełniony w czasie")
        zegar.wait(0.01)


class CzystyStan(unittest.TestCase):
    def setUp(self):
        S._limity.clear()
        S._powody.clear()
        self._wyzeruj_stan_zlecen()
        S._licznik_profilu = __import__("itertools").count()
        self._druk = mock.patch("builtins.print")
        self._druk.start()
        self._zuzycie = mock.patch.object(S, "zuzycie", S.konta.ZuzycieKont(""))
        self._zuzycie.start()

    def tearDown(self):
        self._zuzycie.stop()
        self._druk.stop()
        self._wyzeruj_stan_zlecen()

    @staticmethod
    def _wyzeruj_stan_zlecen():
        """Stan modułu trwa między testami: zlecenia w toku i liczniki nie mogą przechodzić z testu na test."""
        S._sprawy_w_toku.clear()
        S._licznik.update(w_toku=0, w_kolejce=0, wykonane=0, bledy=0, limit_konta=0)


class TestKlasyfikacjiOdmow(CzystyStan):
    def test_limit_z_kodu_bledu(self):
        self.assertEqual(S._odmowa(proces(1), "Claude AI usage limit reached|1759"), "limit")
        self.assertEqual(S._odmowa(proces(1), "You've hit your weekly limit · resets Oct 9, 6am (UTC)"), "limit")

    def test_limit_z_koperty_is_error_przy_kodzie_0(self):
        koperta = json.dumps({"is_error": True, "result": "Session limit reached ∙ resets 11pm"})
        self.assertEqual(S._odmowa(proces(0, koperta), koperta), "limit")

    def test_odmowa_konta(self):
        for tekst in ("OAuth access token has been revoked", "Your organization has disabled Claude subscription access",
                      "Invalid API key · Please run /login", "Failed to authenticate. API Error: 401"):
            self.assertEqual(S._odmowa(proces(1), tekst), "konto", tekst)

    def test_tresc_analizy_ze_slowem_limit_nie_jest_odmowa(self):
        koperta = json.dumps({"is_error": False, "result": "Limit kosztów (usage limit) w umowie wynosi 5 000 zł."})
        self.assertEqual(S._odmowa(proces(0, koperta), koperta), "")

    def test_zwykly_blad_bez_klasyfikacji(self):
        self.assertEqual(S._odmowa(proces(1), "Traceback: KeyError"), "")
        self.assertEqual(S._odmowa(proces(0, "nie-json"), "nie-json"), "")


class TestCzasuResetu(CzystyStan):
    TERAZ = 1_791_374_400.0  # 2026-10-07T12:00:00Z

    def test_godzina_dzisiaj_i_jutro(self):
        self.assertEqual(S.czas_resetu("resets 11pm (UTC)", self.TERAZ), self.TERAZ + 11 * 3600)
        self.assertEqual(S.czas_resetu("resets 6am (UTC)", self.TERAZ), self.TERAZ + 18 * 3600)
        self.assertEqual(S.czas_resetu("resets at 12:30pm", self.TERAZ), self.TERAZ + 1800)

    def test_data_z_miesiacem(self):
        self.assertEqual(S.czas_resetu("resets Oct 9, 6am (UTC)", self.TERAZ), self.TERAZ + 42 * 3600)
        # Data minionego dnia roku wskazuje na rok następny.
        self.assertGreater(S.czas_resetu("resets Jan 2, 1am", self.TERAZ), self.TERAZ + 80 * 86400)

    def test_brak_albo_zly_czas(self):
        self.assertEqual(S.czas_resetu("usage limit reached", self.TERAZ), 0.0)
        self.assertEqual(S.czas_resetu("resets 25:00", self.TERAZ), 0.0)
        self.assertEqual(S.czas_resetu("", self.TERAZ), 0.0)

    def test_cooldown_z_resetu_i_stala(self):
        with mock.patch.object(S.time, "time", return_value=self.TERAZ):
            okres = S.oznacz_limit(PROFILE[0], "usage limit · resets 11pm (UTC)")
            self.assertEqual(okres, 11 * 3600 + S.COOLDOWN_MARGINES_S)
            self.assertEqual(S.oznacz_limit(PROFILE[1], "rate limit"), S.COOLDOWN_LIMITU_S)
            self.assertEqual(S.oznacz_limit(PROFILE[2], "weekly limit reached"), S.COOLDOWN_TYGODNIA_S)
        self.assertEqual(S._powody[PROFILE[0]], "limit")


class TestRotacjiKont(CzystyStan):
    def test_karuzela_po_wszystkich_kontach(self):
        self.assertEqual([S.nastepny_profil() for _ in range(6)], PROFILE + PROFILE)

    def test_pomija_konto_na_cooldown(self):
        S._limity[PROFILE[1]] = time.time() + 600
        self.assertNotIn(PROFILE[1], {S.nastepny_profil() for _ in range(6)})

    def test_rezerwa_dopiero_gdy_wszystkie_glowne_na_cooldown(self):
        for p in PROFILE:
            S._limity[p] = time.time() + 600
        self.assertEqual(S.nastepny_profil(), REZERWA)

    def test_wszystkie_na_cooldown_zwraca_konto_glowne(self):
        for p in PROFILE + [REZERWA]:
            S._limity[p] = time.time() + 600
        self.assertIn(S.nastepny_profil(), PROFILE)

    def test_najmniej_obciazone_konto_przed_karuzela(self):
        S.zuzycie.bieg("profil-a", "ok", 800, "glowny")
        S.zuzycie.bieg("profil-b", "ok", 5, "asystent")
        self.assertEqual(S.nastepny_profil(), PROFILE[2])

    def test_cooldowns_wracaja_po_restarcie(self):
        S.zuzycie.cooldown("profil-b", "limit", 1800)
        S.zuzycie.cooldown("profil-c", "limit", -10)
        with mock.patch.object(S, "ZUZYCIE_INNE", []):
            S.przywroc_cooldowns()
        self.assertGreater(S._limity[PROFILE[1]], time.time() + 1700)
        self.assertEqual(S._powody[PROFILE[1]], "limit")
        self.assertNotIn(PROFILE[2], S._limity)

    def test_cooldowns_z_dziennika_innej_instancji(self):
        plik = os.path.join(_TMP.name, "zuzycie-production.jsonl")
        with open(plik, "w", encoding="utf-8") as f:
            f.write(json.dumps({"t": time.time(), "k": "profil-a", "z": "cooldown", "w": "konto", "s": 600}) + "\n")
        with mock.patch.object(S, "ZUZYCIE_INNE", [plik]):
            S.przywroc_cooldowns()
        self.assertEqual(S._powody[PROFILE[0]], "konto")
        self.assertNotIn(PROFILE[0], {S.nastepny_profil() for _ in range(4)})

    def plik_cooldown(self, nazwa, konto="profil-a", powod="konto", sekundy=600):
        plik = os.path.join(_TMP.name, nazwa)
        with open(plik, "w", encoding="utf-8") as f:
            f.write(json.dumps({"t": time.time(), "k": konto, "z": "cooldown", "w": powod, "s": sekundy}) + "\n")
        return plik

    def test_domyslne_dzienniki_zuzycia_obejmuja_lexarene_obu_etapow(self):
        self.assertEqual(S.dzienniki_lexareny("/k"), ["/k/environments/production/data/lexarena/zuzycie-kont.jsonl",
                                                       "/k/environments/staging/data/lexarena/zuzycie-kont.jsonl"])
        for dziennik in S.dzienniki_lexareny():
            self.assertIn(dziennik, S.ZUZYCIE_INNE)

    def test_odswiezanie_przejmuje_cooldowns_z_dziennika_lexareny_i_pomija_niezmieniony(self):
        plik = self.plik_cooldown("zuzycie-lexarena-odswiezanie.jsonl", "profil-b", "limit")
        with mock.patch.object(S, "ZUZYCIE_INNE", [plik]):
            self.assertEqual(S.odswiez_cooldowns(), 1)
            self.assertEqual(S._powody[PROFILE[1]], "limit")
            S._limity.clear()
            self.assertEqual(S.odswiez_cooldowns(), 0)          # plik bez zmian: bez odczytu
            with open(plik, "a", encoding="utf-8") as f:
                f.write(json.dumps({"t": time.time(), "k": "profil-c", "z": "cooldown", "w": "limit", "s": 900}) + "\n")
            self.assertEqual(S.odswiez_cooldowns(), 2)          # plik się zmienił: odczyt całości
        self.assertEqual(sorted(S._limity), sorted([PROFILE[1], PROFILE[2]]))

    def test_odswiezanie_nie_skraca_dluzszej_cooldown_i_ignoruje_brak_pliku(self):
        S._limity[PROFILE[0]] = time.time() + 5000
        plik = self.plik_cooldown("zuzycie-lexarena-krotka.jsonl", sekundy=60)
        with mock.patch.object(S, "ZUZYCIE_INNE", [plik, os.path.join(_TMP.name, "nie-ma.jsonl")]):
            self.assertEqual(S.odswiez_cooldowns(), 0)
        self.assertGreater(S._limity[PROFILE[0]], time.time() + 4000)

    def test_watek_odswiezania_co_okres_przejmuje_nowe_cooldowns(self):
        plik = os.path.join(_TMP.name, "zuzycie-lexarena-watek.jsonl")
        with open(plik, "w", encoding="utf-8") as f:
            f.write("")
        with mock.patch.object(S, "ZUZYCIE_INNE", [plik]):
            watek, zatrzymaj = S.uruchom_odswiezanie_cooldown(0.02)
            self.addCleanup(zatrzymaj.set)
            self.assertTrue(watek.is_alive())
            with open(plik, "a", encoding="utf-8") as f:
                f.write(json.dumps({"t": time.time(), "k": "profil-c", "z": "cooldown", "w": "limit", "s": 900}) + "\n")
            czekaj_az(lambda: PROFILE[2] in S._limity)
            zatrzymaj.set()
            watek.join(2)
            self.assertFalse(watek.is_alive())
        self.assertEqual(S.ODSWIEZANIE_COOLDOWN_S, 60.0)

    def test_profil_zastepczy(self):
        self.assertEqual(S.profil_zastepczy({PROFILE[0]}), PROFILE[1])
        S._limity[PROFILE[1]] = time.time() + 600
        self.assertEqual(S.profil_zastepczy({PROFILE[0]}), PROFILE[2])
        self.assertEqual(S.profil_zastepczy(set(PROFILE)), REZERWA)
        self.assertEqual(S.profil_zastepczy(set(PROFILE) | {REZERWA}), "")

    def test_odmowa_konta_daje_dluzsza_cooldowns(self):
        S.oznacz_konto(PROFILE[0], "token revoked")
        stan = {p["konto"]: p for p in S.stan_profili()}
        self.assertEqual(stan["profil-a"]["powod"], "konto")
        self.assertGreater(stan["profil-a"]["cooldown_s"], S.COOLDOWN_KONTA_S - 5)


class TestUruchomieniaZRotacja(CzystyStan):
    def biegi(self, *wyniki):
        wywolania = []
        kolejka = list(wyniki)

        def uruchom_cli(dane, wymuszony_profil="", tryb="", limit_s=0, **_opcje):
            wywolania.append({"profil": wymuszony_profil, "tryb": tryb, "limit_s": limit_s})
            wynik = dict(kolejka.pop(0))
            wynik.setdefault("profil", wymuszony_profil or PROFILE[0])
            if wynik.get("ok"):
                wynik.setdefault("wynik", {"findings": [], "_meta": {}})
            return wynik
        return wywolania, mock.patch.object(S, "uruchom_cli", side_effect=uruchom_cli)

    def test_limit_konta_przechodzi_na_kolejne_konto(self):
        wywolania, latka = self.biegi({"ok": False, "kod": "limit_konta"}, {"ok": True})
        with latka:
            wynik = S.uruchom_z_rotacja({"sprawa_id": "x"})
        self.assertTrue(wynik["ok"])
        self.assertEqual([w["profil"] for w in wywolania], ["", PROFILE[1]])
        self.assertAlmostEqual(wywolania[0]["limit_s"], S.LIMIT_PELNY_S, delta=2)

    def test_odmowa_konta_rotuje_az_do_rezerwy(self):
        wywolania, latka = self.biegi(*[{"ok": False, "kod": "brak_autoryzacji"}] * 3, {"ok": True})
        with latka:
            self.assertTrue(S.uruchom_z_rotacja({"sprawa_id": "x"})["ok"])
        self.assertEqual([w["profil"] for w in wywolania], ["", PROFILE[1], PROFILE[2], REZERWA])

    def test_krotki_blad_cli_dostaje_jedna_powtorke(self):
        wywolania, latka = self.biegi({"ok": False, "kod": "blad_cli", "czas_ms": 5_000},
                                      {"ok": False, "kod": "blad_cli", "czas_ms": 5_000})
        with latka, mock.patch.object(S, "TRYB_PLUGIN", "metodyka"):
            wynik = S.uruchom_z_rotacja({"sprawa_id": "x"})
        self.assertEqual((wynik["ok"], wynik["kod"], len(wywolania)), (False, "blad_cli", 2))

    def test_dlugi_blad_cli_bez_powtorki(self):
        wywolania, latka = self.biegi({"ok": False, "kod": "blad_cli", "czas_ms": 120_000})
        with latka, mock.patch.object(S, "TRYB_PLUGIN", "metodyka"):
            S.uruchom_z_rotacja({"sprawa_id": "x"})
        self.assertEqual(len(wywolania), 1)

    def test_zawieszony_bieg_pelny_konczy_bieg_zastepczy_metodyka(self):
        wywolania, latka = self.biegi({"ok": False, "kod": "zawieszenie"}, {"ok": True})
        with latka:
            wynik = S.uruchom_z_rotacja({"sprawa_id": "x"})
        self.assertTrue(wynik["ok"])
        self.assertEqual(wywolania[1]["tryb"], "metodyka")
        self.assertGreaterEqual(wywolania[1]["limit_s"], S.LIMIT_CZASU_S - 5)
        self.assertEqual(wynik["wynik"]["_meta"]["bieg_zastepczy"], "zawieszenie")

    def test_brak_plugin_bez_rotacji_i_bez_biegu_zastepczego(self):
        wywolania, latka = self.biegi({"ok": False, "kod": "brak_plugin"})
        with latka:
            wynik = S.uruchom_z_rotacja({"sprawa_id": "x"})
        self.assertEqual((wynik["kod"], len(wywolania)), ("brak_plugin", 1))


class TestPomocnikow(CzystyStan):
    def test_wytnij_json(self):
        self.assertEqual(S.wytnij_json('{"findings": [1]}'), {"findings": [1]})
        self.assertEqual(S.wytnij_json('Wynik:\n```json\n{"action": "x"}\n```'), {"action": "x"})
        self.assertEqual(S.wytnij_json('wstęp {"pismo": "p"} koniec'), {"pismo": "p"})
        self.assertIsNone(S.wytnij_json('{"inne": 1}'))
        self.assertIsNone(S.wytnij_json(""))

    def test_bez_polskich_znakow(self):
        self.assertTrue(S.bez_polskich_znakow("To jest dluga odpowiedz bez zadnych polskich znakow w calym tekscie tutaj"))
        self.assertFalse(S.bez_polskich_znakow("Krótko"))


class TestPoleceniaPlugin(CzystyStan):
    def test_pakiet_bez_pisma_bez_draftu_z_audytem_bez_pisma(self):
        tekst = "\n".join(S.polecenie_plugin({"sprawa_id": "abc", "plan": "basic"}, "pelny"))
        self.assertIn("audyt-bez-pisma", tekst)
        self.assertNotIn("danaco_draft/draft.py", tekst)
        self.assertNotIn("danaco_audit/audit.py --root", tekst)
        self.assertIn("D-01", tekst)
        self.assertNotIn("D001", tekst)
        self.assertNotIn("kontrargumenty.json", tekst)

    def test_pakiet_z_pismem_sklada_pismo_z_draftu(self):
        tekst = "\n".join(S.polecenie_plugin({"sprawa_id": "abc", "plan": "pro"}, "pelny"))
        for fragment in ("draft.py --root", "--draft-json", "danaco_audit/audit.py", "kontrargumenty.json",
                         "Pole `pismo` w wyniku koncowym ma wartosc null", "draft.json: {rodzaj"):
            self.assertIn(fragment, tekst)
        self.assertNotIn("audyt-bez-pisma", tekst)

    def test_akta_numerowane_jak_w_walidatorach_plugin(self):
        with mock.patch.object(S, "KATALOG_AKT", os.path.join(_TMP.name, "akta")):
            akta = S.przygotuj_akta({"sprawa_id": "akt1", "pliki": [{"nazwa": "nakaz", "typ": "text/plain", "tresc_b64": "eA=="}]})
        self.assertEqual(akta[0]["doc_id"], "D-02")

    def test_pismo_z_projektu_draftu_po_biegu_pelnym(self):
        katalog = S.katalog_sprawy("pismo1")
        os.makedirs(katalog, exist_ok=True)
        with open(os.path.join(katalog, "draft.json"), "w", encoding="utf-8") as f:
            json.dump({"rodzaj": "Sprzeciw od nakazu zapłaty", "petitum": [{"tresc": "uchylenie nakazu zapłaty w całości"}],
                       "uzasadnienie": [{"tytul": "Stan faktyczny", "tresc": "t" * 120}]}, f)
        self.assertEqual(S.projekt_pisma("pismo1")["rodzaj"], "Sprzeciw od nakazu zapłaty")
        self.assertIsNone(S.projekt_pisma("brak-sprawy"))


class TestAsystentaPanParagraf(CzystyStan):
    """Tryby `czat` i `wyszukiwanie` (agent pan-paragraf) oraz przeniesienie trybów `lexarena-*` (bieg CLI podmieniony)."""

    @staticmethod
    def koperta(tekst):
        return proces(0, json.dumps({"result": tekst, "is_error": False}))

    def uruchom(self, dane, tekst):
        with mock.patch.object(S.subprocess, "run", return_value=self.koperta(tekst)) as bieg, \
                mock.patch.object(S, "polecenie_w_sandbox", side_effect=lambda p, agent_config, config, katalog="", odczyt=(): p):
            wynik = S.uruchom_asystenta(dane)
        return wynik, bieg

    def test_tryb_lexarena_nie_jest_czatem_i_nie_uruchamia_biegu(self):
        for tryb in ("lexarena-runda", "lexarena-ocena", "lexarena-skrypt", "lexarena-inny"):
            wynik, bieg = self.uruchom({"tryb": tryb, "pytanie": "Rozpocznij sesję", "brief": "x" * 40}, "Odpowiedź.")
            self.assertEqual(wynik, {"ok": False, "kod": "tryb_przeniesiony"}, tryb)
            bieg.assert_not_called()

    def test_prompt_wybierany_po_trybie_a_config_i_model_wspolne(self):
        z = S.AGENT_CONFIGS["pan-paragraf"]
        self.assertTrue(z.prompty["czat"].endswith("agents/pan-paragraf/prompt-czat.md"))
        self.assertTrue(z.prompty["wyszukiwanie"].endswith("agents/pan-paragraf/prompt-wyszukiwanie.md"))
        for tryb in ("czat", "wyszukiwanie"):
            wynik, bieg = self.uruchom({"tryb": tryb, "pytanie": "Ile kosztuje analiza?"}, "Odpowiedź.")
            self.assertTrue(wynik["ok"], wynik)
            polecenie = bieg.call_args[0][0]
            self.assertEqual(polecenie[polecenie.index("--system-prompt-file") + 1], z.prompty[tryb])
            self.assertEqual(polecenie[polecenie.index("--model") + 1], "claude-sonnet-5-5")
            self.assertTrue(polecenie[polecenie.index("--settings") + 1].endswith("miejsca/e-kancelaria/pan-paragraf/ustawienia.json"))
            self.assertEqual(wynik["model"], "claude-sonnet-5-5")

    def test_odpowiedz_nie_jest_skracana_tylko_bez_markdown(self):
        dluga = " ".join(["**Termin** wynosi czternaście dni od doręczenia, zgodnie z art. 505 KPC."] * 40)
        self.assertGreater(len(dluga.split()), 400)
        for tryb in ("czat", "wyszukiwanie"):
            wynik, _ = self.uruchom({"tryb": tryb, "pytanie": "Jaki jest termin?"}, dluga)
            self.assertTrue(wynik["ok"], wynik)
            self.assertEqual(wynik["odpowiedz"], dluga.replace("**", ""))
            self.assertNotIn("przyciety", wynik)
        # Nieparzysty cudzysłów i zdanie bez kropki zostają bez zmian: serwer niczego nie obcina.
        wynik, _ = self.uruchom({"tryb": "czat", "pytanie": "Co to?"}, "Pierwsze zdanie. Powiedział „nie wiem i nie kończy")
        self.assertEqual(wynik["odpowiedz"], "Pierwsze zdanie. Powiedział „nie wiem i nie kończy")

    def test_oczysc_odpowiedz(self):
        self.assertEqual(S.oczysc_odpowiedz("**Termin** wynosi\n14 dni."), "Termin wynosi 14 dni.")
        self.assertEqual(S.oczysc_odpowiedz(""), "")
        for usuniete in ("przytnij", "przytnij_runde", "ASYSTENT_LIMIT_SLOW", "ASYSTENT_LIMIT_ZNAKOW", "uruchom_lexarena",
                         "wejscie_lexarena", "odpowiedz_lexarena", "LEXARENA_ENGINE_TRYBY", "LEXARENA_ENGINE_ZNAKI_RUNDY"):
            self.assertFalse(hasattr(S, usuniete), usuniete)


class TestSerweraHttp(CzystyStan):
    @classmethod
    def setUpClass(cls):
        S.Obsluga.log_message = lambda *a: None
        cls.serwer = ThreadingHTTPServer(("127.0.0.1", 0), S.Obsluga)
        cls.port = cls.serwer.server_address[1]
        threading.Thread(target=cls.serwer.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.serwer.shutdown()
        cls.serwer.server_close()

    def zapytaj(self, metoda, sciezka, ladunek=None, sekret=SEKRET, surowe=None):
        cialo = surowe if surowe is not None else (json.dumps(ladunek).encode() if ladunek is not None else b"")
        naglowki = {"Content-Type": "application/json", "Content-Length": str(len(cialo))}
        if sekret:
            naglowki["X-Engine-Secret"] = sekret
        polaczenie = http.client.HTTPConnection("127.0.0.1", self.port, timeout=15)
        polaczenie.request(metoda, sciezka, body=cialo or None, headers=naglowki)
        odp = polaczenie.getresponse()
        dane = json.loads(odp.read() or b"{}")
        polaczenie.close()
        return odp.status, dane

    def test_stan(self):
        kod, dane = self.zapytaj("GET", "/stan", sekret="")
        self.assertEqual(kod, 200)
        self.assertEqual(set(dane["licznik"]), {"w_toku", "w_kolejce", "wykonane", "bledy", "limit_konta"})
        self.assertEqual(dane["w_przekazaniu"], 0)
        self.assertEqual([p["konto"] for p in dane["profile"]], ["profil-a", "profil-b", "profil-c", "profil-rezerwa"])
        self.assertTrue(dane["plugin"])
        self.assertEqual(set(dane["sloty"]), {"sloty_na_konto", "bez_limitu", "rezerwa_zwyklych", "konta_dostepne", "sloty_wolne",
                                              "limit_priorytetu", "limit_priorytetu_teraz",
                                              "priorytet_w_toku", "zwykle_w_toku", "czeka_priorytet", "czeka_zwykly"})
        # Od 12.10.2026 (43faea4) bez stałego limitu równoległości: slotów na konto nie ma, wolnych slotów też nie liczymy.
        self.assertTrue(dane["sloty"]["bez_limitu"])
        self.assertIsNone(dane["sloty"]["sloty_na_konto"])
        self.assertIsNone(dane["sloty"]["sloty_wolne"])
        self.assertGreaterEqual(dane["sloty"]["rezerwa_zwyklych"], 1)
        for konto in dane["profile"]:
            self.assertEqual(set(konto["zuzycie"]["okna"]), {"1h", "24h", "7d"})
            self.assertIn("sloty_wolne", konto)

    def test_stan_pokazuje_nowe_nazwy_agentow_i_config(self):
        dane = self.zapytaj("GET", "/stan", sekret="")[1]
        self.assertEqual(set(dane["agents"]), {"lexaipro", "pan-paragraf"})
        self.assertEqual(set(dane["configs"]), {"lexaipro", "pan-paragraf"})
        self.assertEqual(dane["agents"], {"lexaipro": True, "pan-paragraf": True})
        self.assertEqual(set(dane["configs"]), set(S.AGENT_CONFIGS))

    def test_tryb_przeniesiony_zwraca_400_bez_biegu(self):
        with mock.patch.object(S, "uruchom_asystenta") as bieg:
            for tryb in ("lexarena-runda", "lexarena-ocena", "lexarena-skrypt"):
                kod, dane = self.zapytaj("POST", "/asystent", {"tryb": tryb, "pytanie": "x", "brief": "y" * 40})
                self.assertEqual((kod, dane), (400, {"ok": False, "kod": "tryb_przeniesiony"}), tryb)
            bieg.assert_not_called()
        # Bez sekretu nadal 401 (tryb nie ujawnia się nieupoważnionym).
        self.assertEqual(self.zapytaj("POST", "/asystent", {"tryb": "lexarena-runda"}, sekret="")[0], 401)

    def test_przekazanie_do_staging_widoczne_w_stanie(self):
        trwa, zwolnij = threading.Event(), threading.Event()

        def przekaz(*_):
            trwa.set()
            zwolnij.wait(5)
            return 200, {"ok": True}

        wyniki = queue.Queue()
        with mock.patch.object(S.staging, "przekazac", return_value={"do": time.time() + 60, "release": "w"}), \
                mock.patch.object(S.staging, "przekaz", side_effect=przekaz):
            watek = threading.Thread(target=lambda: wyniki.put(self.zapytaj("POST", "/analiza", {"kategoria": "x"})))
            watek.start()
            self.assertTrue(trwa.wait(5))
            stan = self.zapytaj("GET", "/stan", sekret="")[1]
            self.assertEqual((stan["w_przekazaniu"], stan["licznik"]["w_toku"], stan["licznik"]["w_kolejce"]), (1, 0, 0))
            zwolnij.set()
            watek.join(5)
        kod, dane = wyniki.get(timeout=5)
        self.assertEqual((kod, dane["staging"]), (200, {"release": "w"}))
        self.assertEqual(self.zapytaj("GET", "/stan", sekret="")[1]["w_przekazaniu"], 0)

    def test_upowaznienie_i_walidacja(self):
        for sciezka in ("/analiza", "/asystent", "/poczta"):
            self.assertEqual(self.zapytaj("POST", sciezka, {"kategoria": "x"}, sekret="zly")[0], 401, sciezka)
            self.assertEqual(self.zapytaj("POST", sciezka, {"kategoria": "x"}, sekret="")[0], 401, sciezka)
        self.assertEqual(self.zapytaj("POST", "/analiza", surowe=b"{zly")[1]["kod"], "zly_json")
        self.assertEqual(self.zapytaj("POST", "/analiza", {"sprawa_id": "x"})[1]["kod"], "brak_kategorii")
        self.assertEqual(self.zapytaj("POST", "/analiza", surowe=b"")[0], 413)
        self.assertEqual(self.zapytaj("GET", "/inne", sekret="")[0], 404)

    def test_kody_http_wyniku(self):
        for wynik, oczekiwany in (({"ok": True, "wynik": {}}, 200), ({"ok": False, "kod": "limit_konta"}, 429),
                                  ({"ok": False, "kod": "przekroczony_czas"}, 502)):
            with mock.patch.object(S, "uruchom_pakiet", return_value=dict(wynik)):
                kod, dane = self.zapytaj("POST", "/analiza", {"sprawa_id": f"k-{oczekiwany}", "kategoria": "x"})
            self.assertEqual(kod, oczekiwany)
            self.assertEqual(dane["sprawa_id"], f"k-{oczekiwany}")

    def test_pesel_z_danych_stron_nie_wchodzi_do_biegu(self):
        widziane = []

        def bieg(dane):
            widziane.append(json.dumps(dane, ensure_ascii=False))
            return {"ok": True, "wynik": {"findings": []}}

        ladunek = {"sprawa_id": "dane-stron", "kategoria": "x", "dane_stron": {
            "klient": {"imie_nazwisko": "Jan Kowalski", "pesel": "44051401359", "obce": "x"}, "sygnatura": "I C 1/26"}}
        with mock.patch.object(S, "uruchom_pakiet", side_effect=bieg), mock.patch.object(S, "zapisz_wynik") as zapis:
            kod, _ = self.zapytaj("POST", "/analiza", ladunek)
        self.assertEqual(kod, 200)
        self.assertIn("Jan Kowalski", widziane[0])
        self.assertNotIn("44051401359", widziane[0])
        self.assertNotIn("obce", widziane[0])
        self.assertNotIn("44051401359", json.dumps(zapis.call_args[0][1], ensure_ascii=False))

    def test_zlecenie_spoza_kontraktu_nie_zostawia_sprawy_w_toku(self):
        """Dodatki z obiektami (zakres() rzuca TypeError) dawały wyjątek poza try: sprawa zostawała w
        _sprawy_w_toku, licznik w_kolejce rósł, a ponowienie tej samej sprawy czekało bez końca."""
        ladunek = {"sprawa_id": "zle-zlecenie", "kategoria": "x", "dodatki": [{"a": 1}]}
        with mock.patch.object(S, "uruchom_pakiet") as bieg:
            for _ in range(2):
                kod, dane = self.zapytaj("POST", "/analiza", ladunek)
                self.assertEqual((kod, dane["kod"]), (400, "zle_zlecenie"))
        bieg.assert_not_called()
        self.assertEqual(S._sprawy_w_toku, {})
        self.assertEqual(S._licznik["w_kolejce"], 0)

    def test_scalanie_zlecen_tej_samej_sprawy_bez_limitu(self):
        """Zlecenia A, A, B, C bez stałego limitu równoległości (43faea4): trzy biegi naraz, nikt nie czeka w kolejce,
        drugie A dostaje wynik pierwszego (scalanie zleceń tej samej sprawy)."""
        start = queue.Queue()
        zwolnij = {s: queue.Queue() for s in "ABC"}
        biegi = []

        def bieg(dane):
            sprawa = dane["sprawa_id"]
            biegi.append(sprawa)
            start.put(sprawa)
            zwolnij[sprawa].get(timeout=15)
            return {"ok": True, "wynik": {"findings": [sprawa]}}

        odpowiedzi = queue.Queue()

        def zlec(sprawa):
            odpowiedzi.put((sprawa,) + self.zapytaj("POST", "/analiza", {"sprawa_id": sprawa, "kategoria": "x"}))

        dolaczajacy = queue.Queue()

        class ZglaszajacyEvent(threading.Event):
            def wait(self, timeout=None):
                dolaczajacy.put(True)
                return super().wait(timeout)

        with mock.patch.object(S, "uruchom_pakiet", side_effect=bieg), mock.patch.object(S, "zapisz_wynik"):
            watki = [threading.Thread(target=zlec, args=("A",))]
            watki[0].start()
            self.assertEqual(start.get(timeout=5), "A")
            S._sprawy_w_toku["A"]["gotowe"] = ZglaszajacyEvent()
            watki.append(threading.Thread(target=zlec, args=("A",)))
            watki[-1].start()
            dolaczajacy.get(timeout=5)
            watki.append(threading.Thread(target=zlec, args=("B",)))
            watki[-1].start()
            self.assertEqual(start.get(timeout=5), "B")
            watki.append(threading.Thread(target=zlec, args=("C",)))
            watki[-1].start()
            # Bez limitu C rusza od razu, obok A i B: kolejki nie ma, a dołączone drugie A nie jest osobnym biegiem.
            self.assertEqual(start.get(timeout=5), "C")
            czekaj_az(lambda: S._licznik["w_toku"] == 3)
            self.assertEqual(S._licznik["w_kolejce"], 0)
            self.assertEqual(self.zapytaj("GET", "/stan", sekret="")[1]["licznik"]["w_kolejce"], 0)
            zwolnij["A"].put(True)
            zwolnij["B"].put(True)
            zwolnij["C"].put(True)
            for w in watki:
                w.join(timeout=15)
        wyniki = []
        while not odpowiedzi.empty():
            wyniki.append(odpowiedzi.get_nowait())
        self.assertEqual(sorted(biegi), ["A", "B", "C"])
        a = [d for s, k, d in wyniki if s == "A"]
        self.assertEqual(len(a), 2)
        self.assertEqual(sorted(bool(d.get("dolaczone")) for d in a), [False, True])
        self.assertTrue(all(d["wynik"] == {"findings": ["A"]} for d in a))
        self.assertTrue(all(k == 200 for _, k, _ in wyniki))
        self.assertEqual((S._licznik["w_toku"], S._licznik["w_kolejce"]), (0, 0))
        self.assertEqual(S._sprawy_w_toku, {})


class TestSciezkiZuzycia(unittest.TestCase):
    def test_staging_odrzuca_plik_spoza_wlasnego_katalogu(self):
        dane = "/var/lib/ekancelaria-analysis-service/staging"
        with mock.patch("builtins.print"):
            self.assertEqual(S.sciezka_zuzycia("staging", {
                "ENGINE_KATALOG_DANYCH": dane, "ENGINE_ZUZYCIE": "/var/lib/ekancelaria-analysis-service/zuzycie-kont.jsonl"}),
                dane + "/zuzycie-kont.jsonl")
        self.assertEqual(S.sciezka_zuzycia("staging", {"ENGINE_KATALOG_DANYCH": dane + "/"}), dane + "/zuzycie-kont.jsonl")
        self.assertEqual(S.sciezka_zuzycia("staging", {
            "ENGINE_KATALOG_DANYCH": dane, "ENGINE_ZUZYCIE": dane + "/inny.jsonl"}), dane + "/inny.jsonl")
        self.assertEqual(S.sciezka_zuzycia("staging", {"ENGINE_KATALOG_DANYCH": dane, "ENGINE_ZUZYCIE": ""}), "")

    def test_production_zachowuje_ustawiona_sciezke(self):
        self.assertEqual(S.sciezka_zuzycia("production", {"ENGINE_ZUZYCIE": "/x/zuzycie.jsonl"}), "/x/zuzycie.jsonl")
        self.assertEqual(S.sciezka_zuzycia("production", {}),
                         "/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/zuzycie-kont.jsonl")
        self.assertEqual(S.sciezka_zuzycia("production", {"ENGINE_KATALOG_DANYCH": "/x/dane"}), "/x/dane/zuzycie-kont.jsonl")


class TestPomiaruZuzycia(CzystyStan):
    def setUp(self):
        super().setUp()
        self.zuzycie = S.konta.ZuzycieKont("")
        self._latka = mock.patch.object(S, "zuzycie", self.zuzycie)
        self._latka.start()

    def tearDown(self):
        self._latka.stop()
        super().tearDown()

    def okno(self, profil):
        return self.zuzycie.podsumowanie(os.path.basename(profil))["okna"]["1h"]

    def test_bieg_zapisuje_zuzycie_konta_wg_wyniku(self):
        wyniki = [{"ok": True, "profil": PROFILE[0], "czas_ms": 90_000},
                  {"ok": False, "kod": "limit_konta", "profil": PROFILE[0], "czas_ms": 3_000},
                  {"ok": False, "kod": "brak_autoryzacji", "profil": PROFILE[1], "czas_ms": 1_000},
                  {"ok": False, "kod": "zawieszenie", "profil": PROFILE[1], "czas_ms": 420_000},
                  {"ok": False, "kod": "brak_json", "profil": PROFILE[2], "czas_ms": 5_000}]
        for wynik in wyniki:
            with mock.patch.object(S, "_bieg_cli", return_value=wynik):
                self.assertIs(S.uruchom_cli({"sprawa_id": "abcdef123456"}), wynik)
        a, b, c = (self.okno(p) for p in PROFILE)
        self.assertEqual((a["biegi"], a["ok"], a["limity"], a["czas_s"]), (2, 1, 1, 93))
        self.assertEqual((b["odmowy_konta"], b["przerwane"]), (1, 1))
        self.assertEqual((c["bledy"], c["biegi"]), (1, 1))

    def test_bieg_bez_konta_nie_jest_liczony(self):
        for wynik in ({"ok": False, "kod": "brak_plugin"},
                      {"ok": False, "kod": "brak_sandbox", "profil": PROFILE[0]}):
            with mock.patch.object(S, "_bieg_cli", return_value=wynik):
                S.uruchom_cli({"sprawa_id": "x"})
        self.assertEqual(self.okno(PROFILE[0])["biegi"], 0)

    def test_wiersz_dziennika_ma_konto_wynik_i_czas_bez_tresci_sprawy(self):
        with mock.patch.object(S, "_bieg_cli", return_value={"ok": True, "profil": PROFILE[1], "czas_ms": 12_400}), \
                mock.patch("builtins.print") as druk:
            S.uruchom_cli({"sprawa_id": "abcdef123456", "odpowiedzi": {"imie": "Jan"}}, etykieta="drugi", tryb="metodyka")
        wiersz = druk.call_args[0][0]
        self.assertEqual(wiersz, "ekancelaria-analysis-service zuzycie konto=profil-b bieg=drugi tryb=metodyka wynik=ok czas_s=12 sprawa=abcdef12")

    def test_cooldown_zapisuje_zdarzenie_i_zglasza_wiekszosc_kont(self):
        with mock.patch("builtins.print") as druk:
            S.oznacz_limit(PROFILE[0], "usage limit")
            wypisane = [c[0][0] for c in druk.call_args_list]
            self.assertFalse([w for w in wypisane if "ALARM" in w])
            S.oznacz_konto(PROFILE[1], "token revoked")
            wypisane = [c[0][0] for c in druk.call_args_list]
        self.assertIn("ekancelaria-analysis-service ALARM limity_kont wyczerpane=2/3", wypisane)
        self.assertEqual(self.okno(PROFILE[0])["cooldowns"], 1)
        self.assertEqual(S.wyczerpane_konta(), (2, 3))

    def test_asystent_liczy_sie_do_zuzycia_konta(self):
        koperta = json.dumps({"is_error": False, "result": "Termin wynosi 14 dni zgodnie z art. 505 KPC, więc działaj szybko."})
        with mock.patch.object(S.subprocess, "run", return_value=proces(0, koperta)), \
                mock.patch.object(S, "SANDBOX", "wylaczona"):
            wynik = S.uruchom_asystenta({"pytanie": "ile dni na sprzeciw", "_profil": PROFILE[2]})
        self.assertTrue(wynik["ok"])
        self.assertEqual(self.okno(PROFILE[2])["ok"], 1)
        with mock.patch.object(S.subprocess, "run", return_value=proces(1, "usage limit reached")), \
                mock.patch.object(S, "SANDBOX", "wylaczona"):
            S.uruchom_asystenta({"pytanie": "ile dni na sprzeciw", "_profil": PROFILE[2], "_probowane": list(PROFILE) + [REZERWA]})
        self.assertEqual(self.okno(PROFILE[2])["limity"], 1)


class TestPriorytetuNaSlotach(CzystyStan):
    """Bieg priorytetowy z prawdziwym uruchom_cli i podmienionym procesem CLI."""

    DANE = {"plan": "pakiet-sprawy", "kategoria": "windykacja", "sprawa_id": "prio1"}
    KOPERTA = json.dumps({"session_id": "s", "structured_output": {
        "findings": [{"number": "I", "legalBasis": "art. 505 KPC", "description": "d"}],
        "action": {"title": "Sprzeciw", "description": "d"}, "layers": [], "rulings": []}})

    def setUp(self):
        super().setUp()
        self.start, self.zwolnij = queue.Queue(), queue.Queue()
        self.zamek = threading.Lock()
        self.licznik = {"priorytet": 0, "zwykle": 0, "maks_priorytet": 0, "konta": []}
        self._latki = [mock.patch.object(S, "przebieg_cli", self._przebieg), mock.patch.object(S, "SANDBOX", "wylaczona"),
                       mock.patch.object(S, "zuzycie", S.konta.ZuzycieKont(""))]
        for latka in self._latki:
            latka.start()

    def tearDown(self):
        for latka in self._latki:
            latka.stop()
        super().tearDown()

    def _przebieg(self, polecenie, srodowisko, limit_s, cisza_s, dziennik="", katalog=""):
        klasa = "priorytet" if "-priorytet-" in dziennik or dziennik.endswith("-drugi.log") else "zwykle"
        with self.zamek:
            self.licznik[klasa] += 1
            self.licznik["maks_priorytet"] = max(self.licznik["maks_priorytet"], self.licznik["priorytet"])
            self.licznik["konta"].append(srodowisko["CLAUDE_CONFIG_DIR"])
        self.start.put(klasa)
        if self.blokada:
            self.zwolnij.get(timeout=15)
        with self.zamek:
            self.licznik[klasa] -= 1
        return proces(0, self.KOPERTA), ""

    blokada = True

    def pula(self, glowne, sloty=2, rezerwa=1):
        return S.konta.PulaSlotow(glowne, [], sloty, rezerwa, lambda p: S._limity.get(p, 0) > time.time(), zajete={})

    def test_czesci_zajmuja_tylko_sloty_ponad_rezerwe_zwyklych(self):
        pula = self.pula(PROFILE[:2])
        z = S.pakiety.zakres(self.DANE)
        liczba = len(S.pakiety.podzial_priorytetu(z)) + 1
        wynik = {}
        with mock.patch.object(S, "pula", pula):
            glowny = threading.Thread(target=lambda: wynik.update(S.uruchom_priorytet(dict(self.DANE), z)))
            glowny.start()
            for _ in range(3):
                self.assertEqual(self.start.get(timeout=5), "priorytet")
            czekaj_az(lambda: pula.stan()["priorytet_w_toku"] == 3)
            self.assertEqual(pula.stan()["sloty_wolne"], 1)
            zwykly = threading.Thread(target=lambda: S.uruchom_cli(
                {"plan": "basic", "kategoria": "windykacja", "sprawa_id": "zw1"}, tryb="metodyka"))
            zwykly.start()
            self.assertEqual(self.start.get(timeout=5), "zwykle")
            self.assertEqual(pula.stan()["zwykle_w_toku"], 1)
            for _ in range(liczba + 1):
                self.zwolnij.put(True)
            glowny.join(15)
            zwykly.join(15)
        self.assertEqual(self.licznik["maks_priorytet"], 3)
        self.assertEqual(wynik["wynik"]["_meta"]["priorytet"]["rownolegle"], 3)
        self.assertEqual(wynik["wynik"]["_meta"]["priorytet"]["nieudane"], [])
        self.assertEqual(len(self.licznik["konta"]), liczba + 1)

    def test_konta_na_cooldown_zmniejszaja_rownoleglosc_do_jednej_czesci(self):
        for p in PROFILE[:2]:
            S._limity[p] = time.time() + 600
        self.blokada = False
        pula = self.pula(PROFILE, sloty=3, rezerwa=2)
        with mock.patch.object(S, "pula", pula):
            wynik = S.uruchom_priorytet(dict(self.DANE), S.pakiety.zakres(self.DANE))
        meta = wynik["wynik"]["_meta"]["priorytet"]
        self.assertEqual((meta["rownolegle"], meta["konta"]), (1, ["profil-c"]))
        self.assertEqual(self.licznik["maks_priorytet"], 1)
        self.assertEqual(set(self.licznik["konta"]), {PROFILE[2]})


class TestPoleceniaAnalizyZConfig(CzystyStan):
    """Polecenie biegu analizy składa się z config e-kancelaria/analiza i z elementów zależnych od sprawy."""

    KOPERTA = TestPriorytetuNaSlotach.KOPERTA

    def bieg(self, dane, **opcje):
        polecenia = []

        def przebieg(polecenie, srodowisko, limit_s, cisza_s, dziennik="", katalog=""):
            polecenia.append((polecenie, srodowisko))
            return proces(0, self.KOPERTA), ""

        with mock.patch.object(S, "przebieg_cli", przebieg), mock.patch.object(S, "SANDBOX", "wylaczona"), \
                mock.patch.object(S, "zuzycie", S.konta.ZuzycieKont("")):
            wynik = S._bieg_cli(dane, "", "metodyka", 600, None, "Polecenie próbne.", False, "glowny", **opcje)
        return wynik, polecenia

    def test_program_model_narzedzia_i_tryb_pochodza_z_config(self):
        wynik, polecenia = self.bieg({"plan": "basic", "kategoria": "windykacja", "sprawa_id": "m1"})
        self.assertTrue(wynik["ok"], wynik)
        polecenie, srodowisko = polecenia[0]
        m = S.config_agenta("lexaipro")
        self.assertEqual(polecenie[:3], [m.program, "-p", "Polecenie próbne."])
        for flaga, wartosc in (("--model", "claude-opus-5-5"), ("--effort", "low"), ("--permission-mode", "dontAsk"),
                               ("--tools", "Bash,Read,Write,Edit,Glob,Grep,TodoWrite,Skill,ToolSearch"), ("--setting-sources", ""),
                               ("--settings", m.argument("--settings")), ("--output-format", "stream-json")):
            self.assertEqual(polecenie.count(flaga), 1, flaga)
            self.assertEqual(polecenie[polecenie.index(flaga) + 1], wartosc, flaga)
        self.assertEqual(polecenie[polecenie.index("--fallback-model") + 1], S.MODEL_ZAPASOWY)
        self.assertEqual(polecenie[polecenie.index("--plugin-dir") + 1], S.PLUGIN)
        self.assertEqual(polecenie[polecenie.index("--system-prompt-file") + 1], S.AGENT_CONFIGS["lexaipro"].prompt)
        self.assertIn("--allowed-tools", polecenie)
        self.assertIn("--disallowed-tools", polecenie)
        self.assertEqual(wynik["model"], "claude-opus-5-5")
        self.assertEqual(srodowisko["CLAUDE_CODE_DISABLE_CLAUDE_MDS"], "1")
        self.assertEqual(srodowisko["DANACO_PROFILE"], "e-kancelaria/lexaipro")

    def test_program_startu_sesji_dostaje_silnik_przed_p(self):
        """Config od 17.10.2026 (`katalog_startowy: sesje`): program startu sesji, silnik pierwszym argumentem; treść
        polecenia po `-p` silnika. Przed poprawką `-p` trafiało na miejsce silnika (execve("-p"): ENOENT, każdy bieg 503)."""
        m = S.config_agenta("lexaipro")
        start = os.path.join(_TMP.name, "start")
        nowa = m.__class__(m.nazwa, start, (m.program, *m.argumenty), m.zmienne, m.jednostka)
        with mock.patch.object(S, "config_agenta", return_value=nowa):
            wynik, polecenia = self.bieg({"plan": "basic", "kategoria": "windykacja", "sprawa_id": "m9"})
        self.assertTrue(wynik["ok"], wynik)
        polecenie = polecenia[0][0]
        self.assertEqual(polecenie[:4], [start, m.program, "-p", "Polecenie próbne."])
        self.assertEqual(polecenie.count("-p"), 1)
        self.assertEqual(polecenie[polecenie.index("--settings") + 1], m.argument("--settings"))

    def test_analiza_na_najwyzszej_glebokosci_podnosi_wysilek_tylko_o_wartosc_aplikacji(self):
        _, polecenia = self.bieg({"plan": "pro", "dodatki": ["lex-boost-plus"], "kategoria": "windykacja", "sprawa_id": "m2"})
        polecenie = polecenia[0][0]
        self.assertEqual(polecenie.count("--effort"), 1)
        self.assertEqual(polecenie[polecenie.index("--effort") + 1], S.WYSILEK_MAKS)

    def test_brak_konfiguracji_config_nie_zajmuje_konta_i_nie_liczy_zuzycia(self):
        zuzycie = S.konta.ZuzycieKont("")
        with mock.patch.object(S, "CODE_CLI", "/nie/ma/takiego/polecenia"), mock.patch.object(S, "zuzycie", zuzycie), \
                mock.patch.object(S, "przebieg_cli") as przebieg, mock.patch("builtins.print"):
            wynik = S.uruchom_cli({"plan": "basic", "kategoria": "windykacja", "sprawa_id": "m3"}, tekst="x")
        przebieg.assert_not_called()
        self.assertEqual((wynik["ok"], wynik["kod"]), (False, "brak_konfiguracji_cli"))
        self.assertEqual(S.pula.stan()["zwykle_w_toku"], 0)

    def test_stan_pokazuje_dostepnosc_config_i_model(self):
        S._stan_config.update(czas=0.0, wynik={})
        stan = S.stan_config()
        self.assertEqual(set(stan), set(S.AGENT_CONFIGS))
        self.assertEqual(stan["pan-paragraf"], {"ok": True, "model": "claude-sonnet-5-5"})
        with mock.patch.object(S, "CODE_CLI", "/nie/ma/takiego/polecenia"):
            S._stan_config.update(czas=0.0, wynik={})
            self.assertFalse(S.stan_config()["pan-paragraf"]["ok"])
        S._stan_config.update(czas=0.0, wynik={})


class TestAudytu20261008(CzystyStan):
    """Regresje poprawek po audycie zewnętrznym 08.10.2026 (SEC-04, AI-03, AI-05, AI-06)."""

    def test_docx_bomba_kompresji_odrzucona_bez_pelnego_odczytu(self):
        import zipfile
        katalog = tempfile.mkdtemp(dir=_TMP.name)
        sciezka = os.path.join(katalog, "bomba.docx")
        with zipfile.ZipFile(sciezka, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("word/document.xml", " " * (3 * 1024 * 1024))
        with mock.patch.object(S, "DOCX_MAX_XML_B", 1024 * 1024):
            with self.assertRaises(S.DokumentPonadLimit):
                S._tekst_docx(sciezka)
        # Współczynnik kompresji: mały plik rozpakowujący się do wielu MB jest odrzucany przed odczytem.
        with mock.patch.object(S, "DOCX_MAX_WSPOLCZYNNIK", 10):
            with self.assertRaises(S.DokumentPonadLimit):
                S._tekst_docx(sciezka)

    def test_przygotowanie_akt_oznacza_dokument_ponad_limit(self):
        import base64
        import io
        import zipfile
        bufor = io.BytesIO()
        with zipfile.ZipFile(bufor, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("word/document.xml", " " * (2 * 1024 * 1024))
        dane = {"sprawa_id": "akta-limit", "pliki": [{
            "nazwa": "umowa.docx", "typ": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "tresc_b64": base64.b64encode(bufor.getvalue()).decode()}]}
        with mock.patch.object(S, "KATALOG_AKT", os.path.join(_TMP.name, "akta")), \
                mock.patch.object(S, "DOCX_MAX_XML_B", 1024 * 1024):
            akta = S.przygotuj_akta(dane)
        self.assertEqual(akta[0]["uwaga"], "dokument_ponad_limit")
        self.assertNotIn("plik", akta[0])

    def test_wyjscie_narzedzia_tekstowego_ucinane_w_trakcie_odczytu(self):
        import sys
        with mock.patch.object(S, "AKTA_MAKS_WYJSCIA_B", 1000):
            tekst = S._uruchom_tekst([sys.executable, "-c", "import sys; sys.stdout.write('x' * 5_000_000)"], 30)
        self.assertEqual(len(tekst), 1000)
        self.assertEqual(S._uruchom_tekst([sys.executable, "-c", "print('ok')"], 30).strip(), "ok")
        self.assertEqual(S._uruchom_tekst([sys.executable, "-c", "import sys; sys.exit(3)"], 30), "")

    def test_akta_bez_cichego_limitu_liczby_plikow(self):
        pliki = [{"nazwa": f"dokument-{n}", "typ": "text/plain", "tresc_b64": "eA=="} for n in range(25)]
        with mock.patch.object(S, "KATALOG_AKT", os.path.join(_TMP.name, "akta")):
            akta = S.przygotuj_akta({"sprawa_id": "akta-25", "pliki": pliki})
        self.assertEqual([a["doc_id"] for a in akta], [f"D-{n:02d}" for n in range(2, 27)])
        self.assertEqual(akta[-1]["nazwa"], "dokument-24")

    def test_plik_txt_jest_odczytywany_utf8_i_cp1250(self):
        import base64
        for kodowanie in ("utf-8", "cp1250"):
            tekst = "Zażółć gęślą jaźń — wezwanie do zapłaty."
            dane = {"sprawa_id": f"akta-txt-{kodowanie}", "pliki": [{
                "nazwa": "notatka.txt", "typ": "text/plain",
                "tresc_b64": base64.b64encode(tekst.encode(kodowanie)).decode()}]}
            with mock.patch.object(S, "KATALOG_AKT", os.path.join(_TMP.name, "akta")):
                akta = S.przygotuj_akta(dane)
                with open(akta[0]["tekst"], encoding="utf-8") as f:
                    zapisany = f.read()
            self.assertEqual(zapisany, tekst)
            self.assertEqual(akta[0]["metoda"], "tekst")

    def test_tekst_dokumentu_nie_jest_ciety_do_200000_znakow(self):
        import base64
        import io
        import zipfile
        zdanie = "Pozwany zobowiązał się zapłacić należność w terminie czternastu dni. "
        tekst = zdanie * 5000                                    # ok. 350 000 znaków
        bufor = io.BytesIO()
        with zipfile.ZipFile(bufor, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("word/document.xml", f"<w:p><w:t>{tekst}</w:t></w:p>")
        dane = {"sprawa_id": "akta-duzy-tekst", "pliki": [{
            "nazwa": "umowa.docx", "typ": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "tresc_b64": base64.b64encode(bufor.getvalue()).decode()}]}
        with mock.patch.object(S, "KATALOG_AKT", os.path.join(_TMP.name, "akta")):
            akta = S.przygotuj_akta(dane)
            with open(akta[0]["tekst"], encoding="utf-8") as f:
                zapisany = f.read()
        self.assertGreater(len(tekst), 300_000)
        self.assertEqual(akta[0]["znaki"], len(zapisany))
        self.assertEqual(zapisany, tekst.strip())
        self.assertFalse(akta[0].get("niepelny"))
        self.assertNotIn("przyciety", akta[0])
        self.assertNotIn("NIEPELNY", "\n".join(S.opis_akt(akta)))

    def _skan(self, strony, ocr=lambda n: f"Tekst strony {n}."):
        """Podmienia narzędzia: PDF bez warstwy tekstowej, pdftoppm tworzący pliki stron, tesseract zwracający ocr(n)."""
        katalog = os.path.join(_TMP.name, "skan-%d" % strony)
        os.makedirs(katalog, exist_ok=True)
        wywolania = []

        def uruchom_tekst(polecenie, limit_s):
            if polecenie[0] == "pdftoppm":
                pierwsza, ostatnia = int(polecenie[polecenie.index("-f") + 1]), int(polecenie[polecenie.index("-l") + 1])
                wywolania.append((pierwsza, ostatnia))
                for n in range(pierwsza, min(ostatnia, strony) + 1):
                    with open(os.path.join(katalog, ".strona-%03d.png" % n), "w", encoding="ascii") as f:
                        f.write(str(n))
            return ""

        def ocr_obrazu(obraz):
            with open(obraz, encoding="ascii") as f:
                return ocr(int(f.read()))
        latki = [mock.patch.object(S, "_uruchom_tekst_z_flaga", return_value=("", False)),
                 mock.patch.object(S, "_uruchom_tekst", side_effect=uruchom_tekst),
                 mock.patch.object(S, "_liczba_stron_pdf", return_value=strony),
                 mock.patch.object(S, "_ocr", side_effect=ocr_obrazu)]
        for latka in latki:
            latka.start()
            self.addCleanup(latka.stop)
        return katalog, wywolania

    def test_ocr_skanu_czyta_wszystkie_strony_partiami_bez_limitu_30_stron(self):
        katalog, partie = self._skan(75)
        tekst, metoda, braki = S._tekst_pdf("/nie/ma/skan.pdf", katalog)
        self.assertEqual((metoda, braki), ("ocr", {}))
        self.assertEqual(partie, [(1, 20), (21, 40), (41, 60), (61, 75)])
        self.assertEqual(tekst.count("Tekst strony"), 75)
        self.assertIn("Tekst strony 75.", tekst)
        self.assertEqual([f for f in os.listdir(katalog) if f.startswith(".strona")], [])

    def test_ocr_ponad_granica_czasu_oznacza_dokument_jako_niepelny(self):
        def powoli(n):
            time.sleep(0.1)
            return f"Tekst strony {n}."
        katalog, _ = self._skan(30, powoli)
        with mock.patch.object(S, "AKTA_OCR_CZAS_S", 0.3):
            tekst, metoda, braki = S._tekst_pdf("/nie/ma/skan.pdf", katalog)
        self.assertTrue(braki["niepelny"])
        self.assertEqual(braki["strony_razem"], 30)
        self.assertTrue(1 <= braki["strony_przetworzone"] < 30, braki)
        self.assertEqual(tekst.count("Tekst strony"), braki["strony_przetworzone"])
        self.assertEqual([f for f in os.listdir(katalog) if f.startswith(".strona")], [])
        wpis = {"doc_id": "D-02", "nazwa": "skan", "typ": "application/pdf", "plik": "/a/D-02.pdf", "tekst": "/a/D-02.tekst.txt",
                "znaki": len(tekst), "metoda": "ocr", **braki}
        opis = "\n".join(S.opis_akt([wpis]))
        self.assertIn("NIEPELNY", opis)
        self.assertIn(f"odczytano tylko {braki['strony_przetworzone']} z 30 stron", opis)
        self.assertIn("zaznacz w wyniku", opis)

    def test_wyjscie_ponad_granica_pamieci_jest_jawnie_oznaczone(self):
        import sys
        with mock.patch.object(S, "AKTA_MAKS_WYJSCIA_B", 1000):
            tekst, uciete = S._uruchom_tekst_z_flaga([sys.executable, "-c", "import sys; sys.stdout.write('x' * 5_000_000)"], 30)
            self.assertEqual((len(tekst), uciete), (1000, True))
        self.assertEqual(S._uruchom_tekst_z_flaga([sys.executable, "-c", "print('ok')"], 30)[1], False)
        with mock.patch.object(S, "_uruchom_tekst_z_flaga", return_value=("słowo " * 100, True)):
            tekst, metoda, braki = S._tekst_pdf("/nie/ma/dokumentu.pdf", _TMP.name)
        self.assertEqual((metoda, braki["niepelny"]), ("pdftotext", True))
        self.assertIn("NIEPELNY", "\n".join(S.opis_akt([{
            "doc_id": "D-02", "nazwa": "pdf", "typ": "application/pdf", "plik": "/a/D-02.pdf", "tekst": "/a/D-02.tekst.txt",
            "znaki": len(tekst), "metoda": metoda, **braki}])))

    def test_schemat_wyniku(self):
        dobry = {"findings": [{"number": "1", "legalBasis": "art. 1 KC", "description": "d"}],
                 "action": {"title": "t", "description": "d"}, "layers": [], "rulings": []}
        self.assertEqual(S.blad_schematu(dobry, S.SCHEMAT), "")
        self.assertIn("findings", S.blad_schematu(dict(dobry, findings="nie-lista"), S.SCHEMAT))
        self.assertIn("action", S.blad_schematu({k: v for k, v in dobry.items() if k != "action"}, S.SCHEMAT))
        self.assertIn("findings[0]", S.blad_schematu(dict(dobry, findings=[{"number": 1}]), S.SCHEMAT))

    def bieg(self, koperta):
        stdout = koperta if isinstance(koperta, str) else json.dumps(koperta)
        with mock.patch.object(S, "przebieg_cli", return_value=(proces(0, stdout), "")), \
                mock.patch.object(S, "SANDBOX", "wylaczona"):
            return S._bieg_cli({"sprawa_id": "ai03", "kategoria": "x"}, "", "metodyka", 600, None, "", None, "glowny")

    def test_koperta_bledu_i_zly_typ_wyniku_nie_sa_udanym_biegiem(self):
        # AI-03: is_error przy kodzie 0, pusty wynik, napis zamiast listy w fallbacku tekstowym.
        self.assertEqual(self.bieg({"is_error": True, "subtype": "error_max_turns", "structured_output": {}})["kod"],
                         "nieprawidlowy_wynik")
        self.assertEqual(self.bieg({"is_error": False, "subtype": "success",
                                    "result": '{"findings": "not-an-array"}'})["kod"], "nieprawidlowy_wynik")
        self.assertEqual(self.bieg("[]")["kod"], "zla_koperta")
        dobry = {"findings": [{"number": "1", "legalBasis": "art. 1 KC", "description": "d"}],
                 "action": {"title": "t", "description": "d"}, "layers": [], "rulings": []}
        self.assertTrue(self.bieg({"is_error": False, "subtype": "success", "structured_output": dobry})["ok"])

    def test_pismo_z_draftu_bez_sygnatury_spoza_materialu_klienta(self):
        """Sygnatura z pola `sprawa` modelu, której nie ma w materiale klienta, nie trafia do komparycji pisma;
        sygnatura podana przez klienta ma pierwszeństwo."""
        katalog = S.katalog_sprawy("syg-pismo")
        os.makedirs(katalog, exist_ok=True)
        with open(os.path.join(katalog, "draft.json"), "w", encoding="utf-8") as f:
            json.dump({"rodzaj": "Sprzeciw od nakazu zapłaty", "komparycja": {"sygnatura": "EK SYGPISMO/26"},
                       "petitum": [{"tresc": "uchylenie nakazu zapłaty w całości"}],
                       "uzasadnienie": [{"tytul": "Stan faktyczny", "tresc": "t" * 120}]}, f)
        wynik = {"findings": [{"number": "1", "legalBasis": "art. 505 KPC", "description": "d"}],
                 "action": {"title": "t", "description": "d"}, "layers": [], "rulings": [], "pismo": None,
                 "sprawa": dict(dict.fromkeys(S.naglowek.KLUCZE), sygnatura="IX GC 999/26")}
        koperta = json.dumps({"is_error": False, "subtype": "success", "structured_output": wynik})
        dane = {"sprawa_id": "syg-pismo", "kategoria": "pismo-sad", "plan": "pro", "odpowiedzi": {"opis": "nakaz zapłaty"}}
        with mock.patch.object(S, "przebieg_cli", return_value=(proces(0, koperta), "")), \
                mock.patch.object(S, "SANDBOX", "wylaczona"), mock.patch.object(S, "etapy_plugin", return_value={}):
            pismo = S._bieg_cli(dict(dane), "", "pelny", 600, None, "", None, "glowny")["wynik"]["pismo"]
            self.assertNotIn("IX GC 999/26", json.dumps(pismo, ensure_ascii=False))
            self.assertEqual(pismo["sygnatura"], "[sygnatura akt]")
            z_klienta = dict(dane, dane_stron={"sygnatura": "VI Nc-e 1234567/26"})
            pismo = S._bieg_cli(z_klienta, "", "pelny", 600, None, "", None, "glowny")["wynik"]["pismo"]
            self.assertEqual(pismo["sygnatura"], "VI Nc-e 1234567/26")

    def test_brak_slotu_konczy_bieg_bez_procesu(self):
        # AI-05: bez wolnego slotu proces CLI nie startuje; cooldown wszystkich kont to limit konta.
        for powod, kod in (("zajete", "brak_slotu"), ("cooldown", "limit_konta")):
            with mock.patch.object(S.pula, "zajmij", side_effect=S.konta.BrakMiejsca(powod)), \
                    mock.patch.object(S, "przebieg_cli") as przebieg:
                wynik = S._bieg_cli({"sprawa_id": "ai05", "kategoria": "x"}, "", "metodyka", 600, None, "", None, "glowny")
            self.assertEqual(wynik["kod"], kod)
            przebieg.assert_not_called()
            with mock.patch.object(S.pula, "zajmij", side_effect=S.konta.BrakMiejsca(powod)), \
                    mock.patch.object(S.subprocess, "run") as uruchomienie:
                self.assertEqual(S.uruchom_asystenta({"pytanie": "termin?"})["kod"], kod)
            uruchomienie.assert_not_called()

    def test_rotacja_nie_odnawia_budzetu_czasu(self):
        # AI-06: kolejne konto dostaje czas pozostały z jednego budżetu, nie pełny limit od nowa.
        limity = []

        def uruchom_cli(dane, wymuszony_profil="", limit_s=0, **_opcje):
            limity.append(limit_s)
            time.sleep(0.3)
            return {"ok": False, "kod": "limit_konta", "profil": wymuszony_profil or PROFILE[0]}

        with mock.patch.object(S, "uruchom_cli", side_effect=uruchom_cli), mock.patch.object(S, "MIN_BIEGU_S", 0):
            S.bieg_z_rotacja({"sprawa_id": "ai06"}, "", limit_s=420)
        self.assertGreaterEqual(len(limity), 2)
        self.assertTrue(all(b < a for a, b in zip(limity, limity[1:])))
        self.assertLessEqual(limity[-1], 420 - 0.3 * (len(limity) - 1) + 0.05)


class FailedRunLogTest(unittest.TestCase):
    """Zalecenie „przyczyna 503 w monitorze i dzienniku engine” (23.10.2026): nieudany bieg zostawia w dzienniku jedną linię z kodem, opisem i skrótem konta."""

    def test_line_has_code_description_and_account_hash(self):
        with mock.patch("builtins.print") as wypis:
            line = S.log_failed_run("/asystent", {"ok": False, "kod": "blad_cli", "opis": "błąd\nCLI \"x\"",
                                                  "konto": "jan@example.pl"})
        self.assertTrue(line.startswith('bieg nieudany kod=blad_cli opis="błąd CLI \'x\'" konto='))
        self.assertNotIn("jan@example.pl", line)
        self.assertTrue(line.endswith(" sciezka=/asystent"))
        wypis.assert_called_once_with(line, flush=True)

    def test_secret_masked_and_missing_fields(self):
        with mock.patch("builtins.print"):
            line = S.log_failed_run("/analiza", {"ok": False, "opis": "Bearer abc.def sk-ant-api03-XYZ"})
        self.assertIn("kod=-", line)
        self.assertIn("konto=-", line)
        self.assertNotIn("abc.def", line)
        self.assertNotIn("XYZ", line)

    def test_account_from_profile_path(self):
        with mock.patch("builtins.print"):
            a = S.log_failed_run("/analiza", {"kod": "limit_konta", "profil": "/x/y/konto@a.pl"})
            b = S.log_failed_run("/analiza", {"kod": "limit_konta", "konto": "konto@a.pl"})
        self.assertEqual(a.split("konto=")[1].split()[0], b.split("konto=")[1].split()[0])


if __name__ == "__main__":
    unittest.main()
