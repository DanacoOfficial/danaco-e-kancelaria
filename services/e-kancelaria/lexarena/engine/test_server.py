# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy server.py engine LexArena bez sieci i bez Claude Code CLI.

Bieg CLI jest podmieniany; serwer HTTP słucha na 127.0.0.1 z losowym portem.
Uruchomienie z katalogu engine: python3 -B -m unittest test_server
"""

import http.client
import importlib.util
import itertools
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
TOKENY = {f"token-{os.path.basename(p)}": os.path.basename(p) for p in PROFILE + [REZERWA]}


def _zaladuj():
    for p in PROFILE + [REZERWA]:
        os.makedirs(p, exist_ok=True)
        with open(os.path.join(p, "oauth-token"), "w", encoding="utf-8") as f:
            f.write(f"token-{os.path.basename(p)}\n")
    srodowisko = {
        "LEXARENA_ENGINE_SECRET": SEKRET, "LEXARENA_ENGINE_PROFILE": ",".join(PROFILE), "LEXARENA_ENGINE_PROFILE_REZERWA": REZERWA,
        "LEXARENA_ENGINE_KATALOG_DANYCH": os.path.join(_TMP.name, "dane"), "LEXARENA_ENGINE_KATALOG_PRACY": os.path.join(_TMP.name, "praca"),
        "LEXARENA_ENGINE_ZUZYCIE": "", "LEXARENA_ENGINE_ZUZYCIE_INNE": "", "LEXARENA_ENGINE_LEX_URL": "http://127.0.0.1:9",
    }
    with mock.patch.dict(os.environ, srodowisko):
        spec = importlib.util.spec_from_file_location("serwer_testowany", os.path.join(KATALOG, "server.py"))
        modul = importlib.util.module_from_spec(spec)
        with mock.patch("builtins.print"):
            spec.loader.exec_module(modul)
    return modul


S = _zaladuj()
mock_code_cli.zainstaluj(S, _TMP.name)

BRIEF = "Pozwany nie zapłacił należności z faktury, sąd wydał nakaz zapłaty w e-sądzie, uczestnik chce wnieść sprzeciw."
ZRODLA = {"wersja": 1, "zapytania": [], "przepisy": [{"id": "P1", "oznaczenie": "art. 505 kpc", "akt": "kpc", "numer": "505", "tresc": "Sprzeciw."}],
          "orzeczenia": [{"id": "O1", "sygnatura": "I CSK 123/20", "sad": "SN", "data": "2020-05-05", "teza": "Teza."}], "brak": []}


def proces(kod=0, stdout="", stderr=""):
    return types.SimpleNamespace(returncode=kod, stdout=stdout, stderr=stderr)


def koperta(tekst):
    return proces(0, json.dumps({"result": tekst, "is_error": False}))


def zlecenie(**zmiany):
    dane = {"sesja_id": "sesja-12345678-abc", "kategoria": "windykacja", "brief": BRIEF, "zrodla": ZRODLA, "transkrypt": [],
            "odpowiedz": "", "runda": 1, "rund_limit": 3}
    dane.update(zmiany)
    return dane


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
        S._zajete.clear()
        S._odczytane_dzienniki.clear()
        for klucz in S._licznik:
            S._licznik[klucz] = 0
        self.druk = mock.patch("builtins.print").start()
        self.addCleanup(mock.patch.stopall)
        mock.patch.object(S, "zuzycie", S.konta.ZuzycieKont("")).start()
        mock.patch.object(S.pula, "_pamiec_wystarczy", lambda: True).start()
        mock.patch.object(S, "_stan_config", {"czas": 0.0, "wynik": {}}).start()
        # Żaden test nie może dotknąć prawdziwego przepisy-proxy: adres wskazuje port, na którym nic nie słucha.
        mock.patch.object(S.zrodla, "LEX_URL", "http://127.0.0.1:9").start()


class TestKlasyfikacjiOdmow(CzystyStan):
    def test_limit_z_kodu_bledu(self):
        self.assertEqual(S._odmowa(proces(1), "Claude AI usage limit reached|1759"), "limit")
        self.assertEqual(S._odmowa(proces(1), "You've hit your weekly limit · resets Oct 9, 6am (UTC)"), "limit")

    def test_limit_z_koperty_is_error_przy_kodzie_0(self):
        tresc = json.dumps({"is_error": True, "result": "Session limit reached ∙ resets 11pm"})
        self.assertEqual(S._odmowa(proces(0, tresc), tresc), "limit")

    def test_odmowa_konta(self):
        for tekst in ("OAuth access token has been revoked", "Your organization has disabled Claude subscription access",
                      "Invalid API key · Please run /login", "Failed to authenticate. API Error: 401"):
            self.assertEqual(S._odmowa(proces(1), tekst), "konto", tekst)

    def test_tresc_odpowiedzi_ze_slowem_limit_nie_jest_odmowa(self):
        tresc = json.dumps({"is_error": False, "result": "Limit kosztów (usage limit) w umowie wynosi 5 000 zł."})
        self.assertEqual(S._odmowa(proces(0, tresc), tresc), "")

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


class TestKontICooldown(CzystyStan):
    def konta_kolejnych_biegow(self, ile):
        miejsca = [S.pula.zajmij(czekanie_s=0) for _ in range(ile)]
        wynik = [m.profil for m in miejsca]
        for m in miejsca:
            m.zwolnij()
        return wynik

    def test_pula_rozklada_biegi_po_kontach_bez_limitu_slotow(self):
        miejsca = [S.pula.zajmij(czekanie_s=0) for _ in range(30)]
        self.assertEqual({m.profil for m in miejsca}, set(PROFILE))
        self.assertTrue(S.pula.stan()["bez_limitu"])
        for m in miejsca:
            m.zwolnij()

    def test_pomija_konto_na_cooldown(self):
        S._limity[PROFILE[1]] = time.time() + 600
        self.assertNotIn(PROFILE[1], self.konta_kolejnych_biegow(9))

    def test_rezerwa_dopiero_gdy_wszystkie_glowne_na_cooldown(self):
        for p in PROFILE:
            S._limity[p] = time.time() + 600
        self.assertEqual(self.konta_kolejnych_biegow(2), [REZERWA, REZERWA])

    def test_wszystkie_konta_na_cooldown_odmawiaja_od_razu(self):
        for p in PROFILE + [REZERWA]:
            S._limity[p] = time.time() + 600
        with self.assertRaises(S.konta.BrakMiejsca) as brak:
            S.pula.zajmij(czekanie_s=0)
        self.assertEqual(brak.exception.powod, "cooldown")

    def test_najmniej_obciazone_konto_jest_pierwsze(self):
        S.zuzycie.bieg("profil-a", "ok", 800, "lexarena")
        S.zuzycie.bieg("profil-b", "ok", 5, "lexarena")
        self.assertEqual(self.konta_kolejnych_biegow(1), [PROFILE[2]])

    def test_odmowa_konta_daje_dluzsza_cooldowns(self):
        S.oznacz_konto(PROFILE[0], "token revoked")
        stan = {p["konto"]: p for p in S.stan_profili()}
        self.assertEqual(stan["profil-a"]["powod"], "konto")
        self.assertGreater(stan["profil-a"]["cooldown_s"], S.COOLDOWN_KONTA_S - 5)

    def test_cooldown_zapisuje_zdarzenie_i_zglasza_wiekszosc_kont(self):
        S.oznacz_limit(PROFILE[0], "usage limit")
        self.assertFalse([c for c in self.druk.call_args_list if "ALARM" in c[0][0]])
        S.oznacz_konto(PROFILE[1], "token revoked")
        wypisane = [c[0][0] for c in self.druk.call_args_list]
        self.assertIn("ekancelaria-lexarena ALARM limity_kont wyczerpane=2/3", wypisane)
        self.assertEqual(S.zuzycie.podsumowanie("profil-a")["okna"]["1h"]["cooldowns"], 1)
        self.assertEqual(S.wyczerpane_konta(), (2, 3))

    def test_cooldowns_wracaja_po_restarcie(self):
        S.zuzycie.cooldown("profil-b", "limit", 1800)
        S.zuzycie.cooldown("profil-c", "limit", -10)
        with mock.patch.object(S, "ZUZYCIE_INNE", []):
            S.przywroc_cooldowns()
        self.assertGreater(S._limity[PROFILE[1]], time.time() + 1700)
        self.assertEqual(S._powody[PROFILE[1]], "limit")
        self.assertNotIn(PROFILE[2], S._limity)

    def plik_cooldown(self, nazwa, konto="profil-a", powod="konto", sekundy=600):
        plik = os.path.join(_TMP.name, nazwa)
        with open(plik, "w", encoding="utf-8") as f:
            f.write(json.dumps({"t": time.time(), "k": konto, "z": "cooldown", "w": powod, "s": sekundy}) + "\n")
        return plik

    def test_cooldowns_z_dziennika_innej_instancji_przy_starcie(self):
        plik = self.plik_cooldown("zuzycie-lexaipro-start.jsonl")
        with mock.patch.object(S, "ZUZYCIE_INNE", [plik]):
            S.przywroc_cooldowns()
        self.assertEqual(S._powody[PROFILE[0]], "konto")
        self.assertNotIn(PROFILE[0], self.konta_kolejnych_biegow(6))

    def test_odswiezanie_przejmuje_cooldowns_z_cudzego_dziennika_i_pomija_niezmieniony(self):
        plik = self.plik_cooldown("zuzycie-lexaipro-odswiezanie.jsonl", "profil-b", "limit")
        with mock.patch.object(S, "ZUZYCIE_INNE", [plik]):
            self.assertEqual(S.odswiez_cooldowns(), 1)
            self.assertEqual(S._powody[PROFILE[1]], "limit")
            self.assertNotIn(PROFILE[1], self.konta_kolejnych_biegow(6))
            wiersze = len(self.druk.call_args_list)
            self.assertEqual(S.odswiez_cooldowns(), 0)          # plik bez zmian: bez odczytu i bez wiersza w dzienniku
            self.assertEqual(len(self.druk.call_args_list), wiersze)
            S._limity.clear()
            self.assertEqual(S.odswiez_cooldowns(), 0)          # nadal ten sam odcisk pliku
            with open(plik, "a", encoding="utf-8") as f:
                f.write(json.dumps({"t": time.time(), "k": "profil-c", "z": "cooldown", "w": "limit", "s": 900}) + "\n")
            self.assertEqual(S.odswiez_cooldowns(), 2)          # plik się zmienił: odczyt całości
        self.assertEqual(sorted(k for k in S._limity), sorted([PROFILE[1], PROFILE[2]]))

    def test_odswiezanie_nie_skraca_dluzszej_cooldown_i_ignoruje_brak_pliku(self):
        S._limity[PROFILE[0]] = time.time() + 5000
        plik = self.plik_cooldown("zuzycie-lexaipro-krotka.jsonl", sekundy=60)
        with mock.patch.object(S, "ZUZYCIE_INNE", [plik, os.path.join(_TMP.name, "nie-ma.jsonl")]):
            self.assertEqual(S.odswiez_cooldowns(), 0)
        self.assertGreater(S._limity[PROFILE[0]], time.time() + 4000)

    def test_watek_odswiezania_co_okres_przejmuje_nowe_cooldowns(self):
        plik = os.path.join(_TMP.name, "zuzycie-lexaipro-watek.jsonl")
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

    def test_domyslne_dzienniki_innych_instancji(self):
        production = S.domyslne_zuzycie_inne("production", "/k")
        staging = S.domyslne_zuzycie_inne("staging", "/k")
        self.assertEqual(production[0], "/k/environments/staging/data/lexarena/zuzycie-kont.jsonl")
        self.assertEqual(staging[0], "/k/environments/production/data/lexarena/zuzycie-kont.jsonl")
        for lista in (production, staging):
            self.assertIn("/k/environments/production/data/engine/zuzycie-kont.jsonl", lista)
            self.assertTrue(all(not os.path.basename(os.path.dirname(p)) == "@" for p in lista))


class TestSciezkiZuzycia(unittest.TestCase):
    def test_staging_odrzuca_plik_spoza_wlasnego_katalogu(self):
        dane = "/var/lib/lexarena-test/staging"
        with mock.patch("builtins.print"):
            self.assertEqual(S.sciezka_zuzycia("staging", {
                "LEXARENA_ENGINE_KATALOG_DANYCH": dane, "LEXARENA_ENGINE_ZUZYCIE": "/var/lib/lexarena-test/zuzycie-kont.jsonl"}),
                dane + "/zuzycie-kont.jsonl")
        self.assertEqual(S.sciezka_zuzycia("staging", {"LEXARENA_ENGINE_KATALOG_DANYCH": dane + "/"}), dane + "/zuzycie-kont.jsonl")
        self.assertEqual(S.sciezka_zuzycia("staging", {
            "LEXARENA_ENGINE_KATALOG_DANYCH": dane, "LEXARENA_ENGINE_ZUZYCIE": dane + "/inny.jsonl"}), dane + "/inny.jsonl")
        self.assertEqual(S.sciezka_zuzycia("staging", {"LEXARENA_ENGINE_KATALOG_DANYCH": dane, "LEXARENA_ENGINE_ZUZYCIE": ""}), "")

    def test_production_zachowuje_ustawiona_sciezke(self):
        self.assertEqual(S.sciezka_zuzycia("production", {"LEXARENA_ENGINE_ZUZYCIE": "/x/zuzycie.jsonl"}), "/x/zuzycie.jsonl")
        self.assertTrue(S.sciezka_zuzycia("production", {}).endswith("/environments/production/data/lexarena/zuzycie-kont.jsonl"))


class TestPomocnikow(CzystyStan):
    def test_przytnij_runde_ucina_na_koncu_zdania_i_zostawia_linie_rol(self):
        tekst = "SĘDZIA: Pierwsze pytanie.\nPEŁNOMOCNIK PRZECIWNIKA: Zarzut jeden jest długi. Zarzut drugi jest jeszcze dłuższy i zostanie ucięty w połowie zdania"
        wynik = S.przytnij_runde(tekst, 80)
        self.assertEqual(wynik.splitlines()[0], "SĘDZIA: Pierwsze pytanie.")
        self.assertTrue(wynik.endswith("jest długi."))
        self.assertEqual(S.przytnij_runde("Krótko.", 80), "Krótko.")

    def test_przytnij_runde_nie_urywa_na_skrocie_i_usuwa_markdown(self):
        wynik = S.przytnij_runde("**SĘDZIA:** Czy wnosi Pan o zasądzenie na podstawie art. 505 kpc? Tak.", 62)
        self.assertEqual(wynik, "SĘDZIA: Czy wnosi Pan o zasądzenie na podstawie art. 505 kpc?")

    def test_odpowiedz_raportu_to_sam_obiekt_json(self):
        for surowa in ('```json\n{"scoring": 61}\n```', 'Oto ocena: {"scoring": 61} Koniec.', '{"scoring": 61}'):
            self.assertEqual(S.odpowiedz_kroku("ocena", surowa), '{"scoring": 61}', surowa)
        self.assertEqual(S.odpowiedz_kroku("skrypt", "Bez obiektu JSON."), "")

    def test_dlugosc_tresci(self):
        self.assertEqual(S.dlugosc_tresci({"Content-Length": "abc"}), -1)
        self.assertEqual(S.dlugosc_tresci({"Content-Length": "15"}), 15)
        self.assertEqual(S.dlugosc_tresci({}), 0)

    def test_kategorie_maja_polskie_znaki(self):
        self.assertEqual(S.KATEGORIE["pismo-sad"], "pismo z sądu")
        self.assertEqual(len(S.KATEGORIE), 12)


class TestKrokow(CzystyStan):
    """Runda, ocena i skrypt z podmienionym biegiem CLI (jeden config e-kancelaria/lexarena)."""

    def uruchom(self, krok, dane, *odpowiedzi):
        kolejka = list(odpowiedzi)
        wywolania = []

        def run(polecenie, **opcje):
            wywolania.append({"polecenie": polecenie, "limit": opcje.get("timeout"), "konto": TOKENY[opcje["env"]["CLAUDE_CODE_OAUTH_TOKEN"]],
                              "env": opcje["env"]})
            odpowiedz = kolejka.pop(0)
            if callable(odpowiedz):
                odpowiedz = odpowiedz()
            if isinstance(odpowiedz, Exception):
                raise odpowiedz
            return odpowiedz
        with mock.patch.object(S.subprocess, "run", side_effect=run), \
                mock.patch.object(S, "polecenie_w_sandbox", side_effect=lambda p, agent_config, config: p):
            return S.wykonaj_krok(krok, dane), wywolania

    def test_runda_zwraca_dwie_role_z_config_lexarena(self):
        tekst = "SĘDZIA: Na jakiej podstawie wnosi Pan sprzeciw?\n\n**PEŁNOMOCNIK PRZECIWNIKA:** Termin już upłynął."
        wynik, wywolania = self.uruchom("runda", zlecenie(), koperta(tekst))
        self.assertTrue(wynik["ok"], wynik)
        self.assertEqual(wynik["odpowiedz"], "SĘDZIA: Na jakiej podstawie wnosi Pan sprzeciw?\nPEŁNOMOCNIK PRZECIWNIKA: Termin już upłynął.")
        self.assertEqual((wynik["model"], wynik["konto"] in TOKENY.values()), ("claude-opus-5-5", True))
        self.assertNotIn("zrodla_naruszenia", wynik)
        polecenie = wywolania[0]["polecenie"]
        self.assertEqual(polecenie[0], S.config_agenta().program)
        self.assertTrue(50 < wywolania[0]["limit"] <= 54, wywolania[0]["limit"])  # RuntimeMaxSec=84 minus zapas 30 s, od wejścia do kroku
        self.assertTrue(polecenie[polecenie.index("--system-prompt-file") + 1].endswith("agents/runda/prompt-systemowy.md"))
        self.assertTrue(polecenie[polecenie.index("--settings") + 1].endswith("miejsca/e-kancelaria/lexarena/ustawienia.json"))
        self.assertEqual(polecenie[polecenie.index("--model") + 1], "claude-opus-5-5")
        self.assertEqual(polecenie[polecenie.index("--tools") + 1], "")
        self.assertIn("RODZAJ SPRAWY: windykacja", polecenie[2])
        self.assertIn(BRIEF, polecenie[2])
        self.assertIn("[O1] I CSK 123/20", polecenie[2])
        self.assertIn("STAN SESJI: runda 1 z 3, etap: stan faktyczny, pozostało 2", polecenie[2])

    def test_program_startu_sesji_dostaje_silnik_przed_p(self):
        """Config od 17.10.2026 (`katalog_startowy: sesje`): program startu sesji, silnik pierwszym argumentem; wejście
        kroku po `-p` silnika. Przed poprawką `-p` trafiało na miejsce silnika (19.10.2026: /runda 503 blad_cli po 0,05 s)."""
        m = S.config_agenta()
        start = os.path.join(_TMP.name, "start")
        nowa = m.__class__(m.nazwa, start, (m.program, *m.argumenty), m.zmienne, m.jednostka)
        with mock.patch.object(S, "config_agenta", return_value=nowa):
            wynik, wywolania = self.uruchom("runda", zlecenie(), koperta("SĘDZIA: Pytanie?"))
        self.assertTrue(wynik["ok"], wynik)
        polecenie = wywolania[0]["polecenie"]
        self.assertEqual(polecenie[:3], [start, m.program, "-p"])
        self.assertIn("RODZAJ SPRAWY: windykacja", polecenie[3])
        self.assertEqual(polecenie.count("-p"), 1)
        self.assertEqual(polecenie[polecenie.index("--settings") + 1], m.argument("--settings"))

    def test_srodowisko_cli_bez_sekretu_uslugi_i_bez_zapisu_w_profilu(self):
        _, wywolania = self.uruchom("runda", zlecenie(), koperta("SĘDZIA: Pytanie?"))
        env = wywolania[0]["env"]
        self.assertNotIn("LEXARENA_ENGINE_SECRET", env)
        self.assertTrue(env["CLAUDE_CONFIG_DIR"].startswith(S.KATALOG_PRACY))
        self.assertEqual(env["HOME"], S.KATALOG_PRACY)
        self.assertNotIn(os.path.dirname(PROFILE[0]) + "/profil-", env["CLAUDE_CONFIG_DIR"])

    def test_ocena_i_skrypt_maja_wlasne_prompty(self):
        for krok in ("ocena", "skrypt"):
            wynik, wywolania = self.uruchom(krok, zlecenie(), koperta('```json\n{"pytania": []}\n```'))
            self.assertEqual(wynik["odpowiedz"], '{"pytania": []}')
            polecenie = wywolania[0]["polecenie"]
            self.assertTrue(polecenie[polecenie.index("--system-prompt-file") + 1].endswith(f"agents/{krok}/prompt-systemowy.md"))
            self.assertIn("Zwróć wymagany obiekt JSON", polecenie[2])
        self.assertEqual(wynik["zrodla_naruszenia"], 0)

    def test_limit_konta_przechodzi_na_kolejny_profil(self):
        odmowa = proces(1, "", "Claude AI usage limit reached|1759")
        wynik, wywolania = self.uruchom("runda", zlecenie(), odmowa, koperta("SĘDZIA: Pytanie?\nPEŁNOMOCNIK PRZECIWNIKA: Zarzut."))
        self.assertTrue(wynik["ok"])
        self.assertEqual(len({w["konto"] for w in wywolania}), 2)
        self.assertEqual(wynik["konto"], wywolania[1]["konto"])

    def test_wszystkie_konta_odmawiaja_daje_kod_limitu(self):
        odmowa = proces(1, "", "Claude AI usage limit reached|1759")
        wynik, wywolania = self.uruchom("runda", zlecenie(), *[odmowa] * 4)
        self.assertEqual((wynik["ok"], wynik["kod"]), (False, "limit_konta"))
        self.assertEqual(len(wywolania), 4)

    def test_odmowa_konta_na_wszystkich_daje_brak_autoryzacji(self):
        odmowa = proces(1, "", "OAuth access token has been revoked")
        wynik, _ = self.uruchom("runda", zlecenie(), *[odmowa] * 4)
        self.assertEqual(wynik["kod"], "brak_autoryzacji")

    def test_przekroczenie_czasu_blad_cli_i_pusta_odpowiedz(self):
        wynik, _ = self.uruchom("runda", zlecenie(), S.subprocess.TimeoutExpired("claude", 50))
        self.assertEqual((wynik["ok"], wynik["kod"]), (False, "przekroczony_czas"))
        wynik, _ = self.uruchom("runda", zlecenie(), proces(2, "", "Traceback"))
        self.assertEqual((wynik["kod"], "Traceback" in wynik["opis"]), ("blad_cli", True))
        wynik, _ = self.uruchom("ocena", zlecenie(), koperta("Bez obiektu JSON."))
        self.assertEqual(wynik["kod"], "pusta_odpowiedz")

    def test_walidacja_wejscia_bez_biegu(self):
        for dane, kod in ((zlecenie(brief="krótki"), "brak_opisu"), (zlecenie(brief=None), "brak_opisu"),
                          (zlecenie(kategoria="nieznana"), "zla_kategoria"), (zlecenie(kategoria=None), "zla_kategoria")):
            wynik, wywolania = self.uruchom("runda", dane)
            self.assertEqual((wynik["ok"], wynik["kod"], wywolania), (False, kod, []))

    def test_sprawa_karna_jest_prowadzona_jak_kazda_inna(self):
        """Decyzja koordynatora: LexArena przyjmuje także sprawy karne (kategoria „podejrzany”); engine jej nie odrzuca."""
        for krok, odpowiedz in (("runda", "SĘDZIA: Jak ustosunkuje się Pan do zarzutu?\nPEŁNOMOCNIK PRZECIWNIKA: Zarzut jest udowodniony."),
                                ("ocena", '{"scoring": 50}'), ("skrypt", '{"pytania": []}')):
            wynik, wywolania = self.uruchom(krok, zlecenie(kategoria="podejrzany"), koperta(odpowiedz))
            self.assertTrue(wynik["ok"], krok)
            self.assertIn("RODZAJ SPRAWY: sprawa karna", wywolania[0]["polecenie"][2])
        with open(S.AGENT_CONFIGS["runda"].prompt, encoding="utf-8") as f:
            self.assertNotIn("karn", f.read().lower())

    def test_brak_konfiguracji_config_nie_zajmuje_konta(self):
        with mock.patch.object(S, "CODE_CLI", "/nie/ma/takiego/polecenia"):
            wynik, wywolania = self.uruchom("runda", zlecenie())
        self.assertEqual((wynik["ok"], wynik["kod"], wywolania), (False, "brak_konfiguracji_cli", []))
        self.assertEqual(S.pula.stan()["zwykle_w_toku"], 0)

    def test_zuzycie_konta_jest_liczone(self):
        wynik, _ = self.uruchom("runda", zlecenie(), koperta("SĘDZIA: Pytanie?\nPEŁNOMOCNIK PRZECIWNIKA: Zarzut."))
        okno = S.zuzycie.podsumowanie(wynik["konto"])["okna"]["1h"]
        self.assertEqual((okno["biegi"], okno["ok"]), (1, 1))

    def test_budzet_czasu_jest_wspolny_dla_prob_na_kolejnych_kontach(self):
        def wolna_odmowa():
            time.sleep(1.2)
            return proces(1, "", "usage limit reached")
        with mock.patch.object(S, "MIN_BIEGU_S", 53.5):
            wynik, wywolania = self.uruchom("runda", zlecenie(), wolna_odmowa, koperta("SĘDZIA: Pytanie?"))
        self.assertEqual(len(wywolania), 1)  # po 1,2 s z 54 s zostaje mniej niż minimum biegu: kolejne konto nie startuje
        self.assertEqual(wynik["kod"], "limit_konta")


class TestZrodelWOdpowiedziach(CzystyStan):
    """Sygnatury tylko ze źródeł: jedna powtórka biegu, potem wycięcie i licznik zrodla_naruszenia."""

    UZYTA = "SĘDZIA: Czy zna Pan wyrok II CSK 999/19?\nPEŁNOMOCNIK PRZECIWNIKA: Zarzucam brak dowodu."
    CZYSTA = "SĘDZIA: Czy zna Pan wyrok I CSK 123/20?\nPEŁNOMOCNIK PRZECIWNIKA: Zarzucam brak dowodu."

    uruchom = TestKrokow.uruchom

    def test_sygnatura_ze_zrodel_nie_wymaga_powtorki(self):
        wynik, wywolania = self.uruchom("runda", zlecenie(), koperta(self.CZYSTA))
        self.assertEqual((len(wywolania), wynik["odpowiedz"].count("I CSK 123/20")), (1, 1))
        self.assertEqual(S._licznik["zrodla_powtorki"], 0)

    def test_sygnatura_z_opisu_i_wypowiedzi_uczestnika_jest_dozwolona(self):
        dane = zlecenie(brief=BRIEF + " Sprawa toczy się pod sygn. akt I C 77/24.",
                        transkrypt=[{"rola": "uzytkownik", "tresc": "Zob. wyrok V CSK 5/21."}])
        wynik, wywolania = self.uruchom("runda", dane, koperta("SĘDZIA: Dotyczy sprawy I C 77/24 i wyroku V CSK 5/21?"))
        self.assertEqual(len(wywolania), 1)
        self.assertIn("I C 77/24", wynik["odpowiedz"])

    def test_powtorka_biegu_z_uwaga_usuwa_naruszenie(self):
        wynik, wywolania = self.uruchom("runda", zlecenie(), koperta(self.UZYTA), koperta(self.CZYSTA))
        self.assertEqual(len(wywolania), 2)
        self.assertNotIn("UWAGA", wywolania[0]["polecenie"][2])
        self.assertIn("UWAGA: poprzednia odpowiedź zawierała sygnatury spoza sekcji ŹRÓDŁA Z LEX (II CSK 999/19)", wywolania[1]["polecenie"][2])
        self.assertEqual(wynik["odpowiedz"], self.CZYSTA)
        self.assertEqual((S._licznik["zrodla_powtorki"], S._licznik["zrodla_naruszenia"]), (1, 0))

    def test_po_drugim_naruszeniu_sygnatura_jest_wycinana(self):
        wynik, wywolania = self.uruchom("runda", zlecenie(), koperta(self.UZYTA), koperta(self.UZYTA))
        self.assertEqual(len(wywolania), 2)
        self.assertNotIn("999", wynik["odpowiedz"])
        self.assertEqual(wynik["odpowiedz"].splitlines()[0], "SĘDZIA: Czy zna Pan wyrok?")
        self.assertEqual((S._licznik["zrodla_powtorki"], S._licznik["zrodla_naruszenia"]), (1, 1))

    def test_bez_zrodel_kazda_sygnatura_jest_naruszeniem(self):
        wynik, wywolania = self.uruchom("runda", zlecenie(zrodla={"brak": ["zrodla_niedostepne"]}), koperta(self.CZYSTA), koperta(self.CZYSTA))
        self.assertEqual(len(wywolania), 2)
        self.assertNotIn("I CSK 123/20", wynik["odpowiedz"])
        self.assertIn("ŹRÓDŁA Z LEX: brak", wywolania[0]["polecenie"][2])

    def test_brak_czasu_na_powtorke_od_razu_wycina(self):
        with mock.patch.object(S, "MIN_POWTORKI_S", 1000.0):
            wynik, wywolania = self.uruchom("runda", zlecenie(), koperta(self.UZYTA))
        self.assertEqual(len(wywolania), 1)
        self.assertNotIn("999", wynik["odpowiedz"])
        self.assertEqual(S._licznik["zrodla_powtorki"], 0)

    def test_nieudana_powtorka_zostawia_pierwsza_odpowiedz_z_wycieciem(self):
        wynik, wywolania = self.uruchom("runda", zlecenie(), koperta(self.UZYTA), proces(2, "", "Traceback"))
        self.assertTrue(wynik["ok"], wynik)
        self.assertNotIn("999", wynik["odpowiedz"])
        self.assertEqual(len(wywolania), 2)

    def test_skrypt_zwraca_liczbe_wycietych_sygnatur_i_czysci_kierunki(self):
        odpowiedz = json.dumps({"pytania": [], "kierunki_orzecznicze": [
            {"przepis": "art. 118 kc", "znaczenie": "Linia.", "sygnatura": "V CSK 8/11"},
            {"przepis": "art. 505 kpc", "znaczenie": "Linia.", "sygnatura": "I CSK 123/20"}]}, ensure_ascii=False)
        wynik, wywolania = self.uruchom("skrypt", zlecenie(), koperta(odpowiedz), koperta(odpowiedz))
        self.assertEqual(wynik["zrodla_naruszenia"], 1)
        self.assertEqual([k["sygnatura"] for k in json.loads(wynik["odpowiedz"])["kierunki_orzecznicze"]], ["", "I CSK 123/20"])
        self.assertEqual(S._licznik["zrodla_naruszenia"], 1)

    def test_ocena_z_sygnatura_w_tekscie_jest_czyszczona(self):
        odpowiedz = json.dumps({"scoring": 55, "uzasadnienie_scoringu": "Zob. wyrok III CZP 1/99 i I CSK 123/20.", "ryzyka": []}, ensure_ascii=False)
        wynik, _ = self.uruchom("ocena", zlecenie(), koperta(odpowiedz), koperta(odpowiedz))
        przetworzony = json.loads(wynik["odpowiedz"])
        self.assertNotIn("III CZP 1/99", przetworzony["uzasadnienie_scoringu"])
        self.assertIn("I CSK 123/20", przetworzony["uzasadnienie_scoringu"])
        self.assertNotIn("zrodla_naruszenia", wynik)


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

    def zapytaj(self, metoda, sciezka, ladunek=None, sekret=SEKRET, surowe=None, naglowek="X-Lexarena-Engine-Secret"):
        cialo = surowe if surowe is not None else (json.dumps(ladunek).encode() if ladunek is not None else b"")
        naglowki = {"Content-Type": "application/json", "Content-Length": str(len(cialo))}
        if sekret:
            naglowki[naglowek] = sekret
        polaczenie = http.client.HTTPConnection("127.0.0.1", self.port, timeout=15)
        polaczenie.request(metoda, sciezka, body=cialo or None, headers=naglowki)
        odp = polaczenie.getresponse()
        dane = json.loads(odp.read() or b"{}")
        polaczenie.close()
        return odp.status, dane

    def z_biegiem(self, *odpowiedzi):
        kolejka = list(odpowiedzi)
        return mock.patch.object(S.subprocess, "run", side_effect=lambda *a, **k: kolejka.pop(0)), \
            mock.patch.object(S, "polecenie_w_sandbox", side_effect=lambda p, agent_config, config: p)

    def test_stan(self):
        kod, dane = self.zapytaj("GET", "/stan", sekret="")
        self.assertEqual(kod, 200)
        self.assertEqual(set(dane), {"ok", "usluga", "release", "etap", "licznik", "profile", "sloty", "config", "agents", "lex",
                                     "podlaczenie_staging", "w_przekazaniu"})
        self.assertEqual(dane["usluga"], "ekancelaria-lexarena")
        self.assertEqual(dane["etap"], "production")
        self.assertTrue({"w_toku", "w_kolejce", "wykonane", "bledy", "limit_konta"} <= set(dane["licznik"]))
        self.assertEqual(dane["w_przekazaniu"], 0)
        self.assertEqual([p["konto"] for p in dane["profile"]], ["profil-a", "profil-b", "profil-c", "profil-rezerwa"])
        self.assertEqual(dane["config"], {"ok": True, "model": "claude-opus-5-5"})
        self.assertEqual(dane["agents"], {"runda": True, "ocena": True, "skrypt": True})
        self.assertEqual(dane["lex"], {"proxy_przepisow": "http://127.0.0.1:9"})
        self.assertTrue(dane["sloty"]["bez_limitu"])
        self.assertIsNone(dane["podlaczenie_staging"])
        self.assertIsNone(dane["release"])  # poza katalogiem wydania nie ma pliku WYDANIE
        for konto in dane["profile"]:
            self.assertEqual(set(konto["zuzycie"]["okna"]), {"1h", "24h", "7d"})

    def test_stan_pokazuje_niedostepny_config(self):
        with mock.patch.object(S, "CODE_CLI", "/nie/ma/takiego/polecenia"):
            dane = self.zapytaj("GET", "/stan", sekret="")[1]
        self.assertFalse(dane["config"]["ok"])
        self.assertIn("brak polecenia", dane["config"]["blad"])

    def test_release_commit_w_stanie_z_pliku_release(self):
        with mock.patch.object(S.staging, "release", return_value={"commit": "abc12345", "wersja": "1.0.0"}):
            dane = self.zapytaj("GET", "/stan", sekret="")[1]
        self.assertEqual(dane["release"]["commit"], "abc12345")

    def test_upowaznienie_i_walidacja(self):
        for sciezka in ("/zrodla", "/runda", "/ocena", "/skrypt"):
            self.assertEqual(self.zapytaj("POST", sciezka, zlecenie(), sekret="zly")[0], 401, sciezka)
            self.assertEqual(self.zapytaj("POST", sciezka, zlecenie(), sekret="")[0], 401, sciezka)
            self.assertEqual(self.zapytaj("POST", sciezka, zlecenie(), naglowek="X-Engine-Secret")[0], 401, sciezka)
            self.assertEqual(self.zapytaj("POST", sciezka, surowe=b"{zly")[1]["kod"], "zly_json")
            self.assertEqual(self.zapytaj("POST", sciezka, surowe=b"[1]")[1]["kod"], "zly_json")
            self.assertEqual(self.zapytaj("POST", sciezka, surowe=b"")[0], 413)
        self.assertEqual(self.zapytaj("POST", "/analiza", zlecenie())[0], 404)
        self.assertEqual(self.zapytaj("POST", "/asystent", zlecenie())[0], 404)
        self.assertEqual(self.zapytaj("GET", "/inne", sekret="")[0], 404)

    def test_limit_ciala_300000_bajtow(self):
        self.assertEqual(S.MAKS_ZADANIE_B, 300_000)
        kod, dane = self.zapytaj("POST", "/runda", surowe=b" " * 300_001)
        self.assertEqual((kod, dane["kod"]), (413, "zly_rozmiar"))
        pelne = json.dumps(zlecenie(transkrypt=[{"rola": "uzytkownik", "tresc": "x" * 250_000}])).encode()
        self.assertLess(len(pelne), 300_000)
        run, sandbox = self.z_biegiem(koperta("SĘDZIA: Pytanie?"))
        with run, sandbox:
            self.assertEqual(self.zapytaj("POST", "/runda", surowe=pelne)[0], 200)

    def test_bledy_wejscia_maja_kod_400(self):
        self.assertEqual(self.zapytaj("POST", "/runda", zlecenie(kategoria="nieznana")), (400, {"ok": False, "kod": "zla_kategoria"}))
        self.assertEqual(self.zapytaj("POST", "/ocena", zlecenie(brief="krótki")), (400, {"ok": False, "kod": "brak_opisu"}))
        self.assertEqual(self.zapytaj("POST", "/zrodla", zlecenie(kategoria="")), (400, {"ok": False, "kod": "zla_kategoria"}))

    def test_runda_przez_http_zwraca_kontrakt(self):
        run, sandbox = self.z_biegiem(koperta("SĘDZIA: Pytanie?\nPEŁNOMOCNIK PRZECIWNIKA: Zarzut."))
        with run, sandbox:
            kod, dane = self.zapytaj("POST", "/runda", zlecenie())
        self.assertEqual(kod, 200)
        self.assertEqual(set(dane), {"ok", "odpowiedz", "czas_ms", "model", "konto"})
        self.assertEqual(S._licznik["wykonane"], 1)
        self.assertEqual(S._licznik["w_toku"], 0)

    def test_skrypt_przez_http_ma_licznik_naruszen(self):
        run, sandbox = self.z_biegiem(koperta('{"pytania": [], "kierunki_orzecznicze": []}'))
        with run, sandbox:
            kod, dane = self.zapytaj("POST", "/skrypt", zlecenie())
        self.assertEqual((kod, dane["zrodla_naruszenia"]), (200, 0))

    def test_bledy_biegu_maja_kod_503_i_licznik_bledow(self):
        run, sandbox = self.z_biegiem(proces(2, "", "awaria"))
        with run, sandbox:
            kod, dane = self.zapytaj("POST", "/runda", zlecenie())
        self.assertEqual((kod, dane["kod"]), (503, "blad_cli"))
        self.assertEqual(S._licznik["bledy"], 1)
        odmowa = proces(1, "", "usage limit reached")
        run, sandbox = self.z_biegiem(*[odmowa] * 4)
        with run, sandbox:
            kod, dane = self.zapytaj("POST", "/runda", zlecenie())
        self.assertEqual((kod, dane["kod"]), (503, "limit_konta"))
        self.assertEqual(S._licznik["limit_konta"], 1)

    def test_zrodla_bez_code_cli(self):
        wynik = {"wersja": 1, "zapytania": [], "przepisy": [], "orzeczenia": [], "brak": ["baza_obciazona"]}
        with mock.patch.object(S.subprocess, "run", side_effect=AssertionError("Code CLI nie może być uruchamiany")), \
                mock.patch.object(S.zrodla, "pobierz", return_value=wynik) as pobierz:
            kod, dane = self.zapytaj("POST", "/zrodla", {"sesja_id": "s1", "kategoria": "windykacja", "brief": BRIEF})
        self.assertEqual((kod, dane), (200, {"ok": True, "zrodla": wynik}))
        pobierz.assert_called_once_with("windykacja", BRIEF)
        self.assertEqual(S.pula.stan()["zwykle_w_toku"], 0)

    def test_zrodla_przy_niedostepnym_proxy_to_ok_z_brakiem(self):
        # LEXARENA_ENGINE_LEX_URL w testach wskazuje port 9, na którym nic nie słucha.
        kod, dane = self.zapytaj("POST", "/zrodla", {"sesja_id": "s1", "kategoria": "windykacja", "brief": BRIEF})
        self.assertEqual(kod, 200)
        self.assertTrue(dane["ok"])
        self.assertIn("proxy_niedostepny", dane["zrodla"]["brak"])
        self.assertEqual((dane["zrodla"]["przepisy"], dane["zrodla"]["orzeczenia"]), ([], []))

    def test_przekazanie_do_staging_widoczne_w_stanie(self):
        trwa, zwolnij = threading.Event(), threading.Event()

        def przekaz(*_):
            trwa.set()
            zwolnij.wait(5)
            return 200, {"ok": True}

        wyniki = queue.Queue()
        with mock.patch.object(S.staging, "przekazac", return_value={"do": time.time() + 60, "release": "w"}), \
                mock.patch.object(S.staging, "przekaz", side_effect=przekaz):
            watek = threading.Thread(target=lambda: wyniki.put(self.zapytaj("POST", "/runda", zlecenie())))
            watek.start()
            self.assertTrue(trwa.wait(5))
            stan = self.zapytaj("GET", "/stan", sekret="")[1]
            self.assertEqual((stan["w_przekazaniu"], stan["licznik"]["w_toku"], stan["licznik"]["w_kolejce"]), (1, 0, 0))
            zwolnij.set()
            watek.join(5)
        kod, dane = wyniki.get(timeout=5)
        self.assertEqual((kod, dane["staging"]), (200, {"release": "w"}))
        self.assertEqual(self.zapytaj("GET", "/stan", sekret="")[1]["w_przekazaniu"], 0)

    def test_przekazanie_do_staging_wymaga_sekretu(self):
        with mock.patch.object(S.staging, "przekazac", return_value={"do": time.time() + 60, "release": "w"}), \
                mock.patch.object(S.staging, "przekaz") as przekaz:
            self.assertEqual(self.zapytaj("POST", "/runda", zlecenie(), sekret="zly")[0], 401)
        przekaz.assert_not_called()

    def test_main_odmawia_bez_sekretu_i_bez_kont(self):
        with mock.patch.object(S, "SEKRET", ""), self.assertRaises(SystemExit):
            S.main()
        with mock.patch.object(S, "PROFILE", []), self.assertRaises(SystemExit):
            S.main()


class TestBrakuLogowaniaTresci(CzystyStan):
    """Opis sprawy, wypowiedzi i odpowiedzi modelu nie trafiają do dziennika (print) ani do dziennika zużycia."""

    TAJNE_OPIS = "TAJNY-OPIS-Kowalski-PESEL-44051401359 nie zapłacił należności z faktury, sąd wydał nakaz zapłaty"
    TAJNE_WYPOWIEDZ = "TAJNA-WYPOWIEDZ-uczestnika-adres-Zielona-5"
    TAJNA_ODPOWIEDZ = "TAJNA-ODPOWIEDZ-modelu"

    def sprawdz_dziennik(self):
        wypisane = "\n".join(" ".join(map(str, c[0])) for c in self.druk.call_args_list)
        for tajne in ("TAJNY-OPIS", "PESEL", "TAJNA-WYPOWIEDZ", "TAJNA-ODPOWIEDZ", "Kowalski", "Zielona"):
            self.assertNotIn(tajne, wypisane, tajne)
        return wypisane

    def test_przebieg_z_powtorka_wycieciem_i_bledem_nie_loguje_tresci(self):
        zlecenie_tajne = zlecenie(brief=self.TAJNE_OPIS, odpowiedz=self.TAJNA_ODPOWIEDZ, runda=2,
                                  transkrypt=[{"rola": "sedzia", "tresc": "Pytanie?"}, {"rola": "uzytkownik", "tresc": self.TAJNE_WYPOWIEDZ}])
        uzyta = koperta("SĘDZIA: " + self.TAJNA_ODPOWIEDZ + " Zob. II CSK 999/19.")
        wynik, _ = TestKrokow.uruchom(self, "runda", zlecenie_tajne, uzyta, uzyta)
        self.assertTrue(wynik["ok"])
        self.assertIn("TAJNA-ODPOWIEDZ", wynik["odpowiedz"])  # odpowiedź wraca do Workera, ale nie do dziennika
        blad, _ = TestKrokow.uruchom(self, "runda", zlecenie_tajne, proces(2, "", "awaria"))
        self.assertEqual(blad["kod"], "blad_cli")
        odmowa = proces(1, "", "OAuth access token has been revoked " + self.TAJNA_ODPOWIEDZ)
        TestKrokow.uruchom(self, "runda", zlecenie_tajne, *[odmowa] * 4)
        wypisane = self.sprawdz_dziennik()
        self.assertIn("cooldown", wypisane)

    def test_obsluga_http_loguje_tylko_znacznik_sesji_kod_i_czas(self):
        S.Obsluga.log_message = lambda *a: None
        serwer = ThreadingHTTPServer(("127.0.0.1", 0), S.Obsluga)
        threading.Thread(target=serwer.serve_forever, daemon=True).start()
        self.addCleanup(serwer.server_close)
        self.addCleanup(serwer.shutdown)
        polaczenie = http.client.HTTPConnection("127.0.0.1", serwer.server_address[1], timeout=15)
        cialo = json.dumps(zlecenie(brief=self.TAJNE_OPIS)).encode()
        with mock.patch.object(S.subprocess, "run", return_value=koperta("SĘDZIA: " + self.TAJNA_ODPOWIEDZ)), \
                mock.patch.object(S, "polecenie_w_sandbox", side_effect=lambda p, agent_config, config: p):
            polecenie_http = polaczenie.request("POST", "/runda", body=cialo, headers={"X-Lexarena-Engine-Secret": SEKRET, "Content-Length": str(len(cialo))})
            odp = polaczenie.getresponse()
            self.assertEqual(odp.status, 200)
            odp.read()
        wypisane = self.sprawdz_dziennik()
        self.assertIn("ekancelaria-lexarena krok=runda sesja=sesja-12", wypisane)
        self.assertNotIn("sesja-12345678-abc", wypisane)
        self.assertIsNone(polecenie_http)


if __name__ == "__main__":
    unittest.main()
