# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy adaptera config Code CLI: sprawdzanie wyniku `danaco-code-cli command e-kancelaria/lexarena` i błędy pobrania.

Uruchomienie z katalogu engine: python3 -B -m unittest test_code_cli_config
"""

import json
import os
import subprocess
import tempfile
import unittest

import code_cli_config as m

CONFIG = "e-kancelaria/lexarena"
TMP = tempfile.TemporaryDirectory()
PROGRAM = os.path.join(TMP.name, "claude")
with open(PROGRAM, "w", encoding="utf-8") as f:
    f.write("#!/bin/sh\nexit 0\n")
os.chmod(PROGRAM, 0o755)


def dane(**zmiany):
    wynik = {
        "miejsce": CONFIG,
        "program": PROGRAM,
        "argumenty": ["-p", "--model", "claude-opus-5-5", "--effort", "low", "--settings", "/m/lexarena/ustawienia.json", "--tools", ""],
        "zmienne": {"DISABLE_AUTOUPDATER": "1", "CLAUDE_CONFIG_DIR": "<katalog konfiguracji miejsca>"},
        "jednostka": ["User=ekancelaria-silnik", "RuntimeMaxSec=84"],
    }
    wynik.update(zmiany)
    return wynik


def uruchomienie(kod=0, stdout=b"", stderr=b"", wyjatek=None):
    def uruchom(polecenie, **opcje):
        uruchom.wywolania.append((polecenie, opcje))
        if wyjatek:
            raise wyjatek
        return subprocess.CompletedProcess(polecenie, kod, stdout, stderr)
    uruchom.wywolania = []
    return uruchom


class SprawdzanieWyniku(unittest.TestCase):
    def test_poprawne_polecenie_daje_wlasciwosci(self):
        p = m.z_danych(dane(), CONFIG)
        self.assertEqual((p.model, p.wysilek, p.limit_czasu_s, p.katalog), ("claude-opus-5-5", "low", 54, "/m/lexarena"))
        self.assertEqual(p.zmienne_biegu(), {"DISABLE_AUTOUPDATER": "1"})

    def test_argumenty_biegu_bez_wiodacego_p_i_z_podmiana_flagi(self):
        p = m.z_danych(dane(), CONFIG)
        self.assertEqual(p.argumenty_biegu()[:3], ["--model", "claude-opus-5-5", "--effort"])
        a = p.argumenty_biegu({"--effort": "high"})
        self.assertEqual(a[a.index("--effort") + 1], "high")
        self.assertEqual(a.count("--effort"), 1)
        self.assertEqual(p.argumenty_biegu({"--max-turns": "3"})[-2:], ["--max-turns", "3"])

    def test_brak_limitu_w_jednostce(self):
        self.assertIsNone(m.z_danych(dane(jednostka=["User=a"]), CONFIG).limit_czasu_s)

    def test_odrzuca_niepoprawne_dane(self):
        przypadki = {
            "nie obiekt": [],
            "program wzgledny": dane(program="claude"),
            "argumenty nie lista": dane(argumenty="x"),
            "argument nie tekst": dane(argumenty=["-p", 1]),
            "zmienne nie slownik": dane(zmienne=[]),
            "jednostka nie lista": dane(jednostka="User=a"),
            "instrukcja z config": dane(argumenty=["--system-prompt-file", "x", "--settings", "s"]),
            "sesja z config": dane(argumenty=["--resume", "x", "--settings", "s"]),
            "zmienna do uzupelnienia": dane(zmienne={"INNA": "<cos>"}),
            "brak ustawien": dane(argumenty=["-p", "--model", "x"]),
        }
        for nazwa, wejscie in przypadki.items():
            with self.subTest(nazwa), self.assertRaises(m.BladConfig):
                m.z_danych(wejscie, CONFIG)

    def test_program_niewykonywalny(self):
        with self.assertRaises(m.BladConfig) as k:
            m.z_danych(dane(program=os.path.join(TMP.name, "brak")), CONFIG)
        self.assertIn("nie istnieje", str(k.exception))


# Program startu sesji (pole miejsca `katalog_startowy: sesje`, danaco-config 3025c07f0, 17.10.2026): argv[1] to silnik,
# reszta idzie do silnika. Atrapa trzyma ten sam kontrakt (bez zmiany katalogu); silnik wypisuje swoje argumenty.
START_SESJI = os.path.join(TMP.name, "start-sesji")
with open(START_SESJI, "w", encoding="utf-8") as f:
    f.write("#!/usr/bin/python3 -I\nimport os, sys\nos.execv(sys.argv[1], [sys.argv[1], *sys.argv[2:]])\n")
os.chmod(START_SESJI, 0o755)
SILNIK = os.path.join(TMP.name, "silnik")
with open(SILNIK, "w", encoding="utf-8") as f:
    f.write("#!/usr/bin/python3 -I\nimport json, sys\nprint(json.dumps(sys.argv[1:]))\n")
os.chmod(SILNIK, 0o755)


def dane_startu_sesji(**zmiany):
    """Polecenie miejsca w postaci od 17.10.2026: program startu sesji, silnik jako pierwszy argument przed `-p`."""
    wynik = dane(program=START_SESJI, argumenty=[SILNIK, *dane()["argumenty"]])
    wynik.update(zmiany)
    return wynik


class ProgramStartuSesji(unittest.TestCase):
    def test_tresc_polecenia_po_p_a_nie_zaraz_po_programie(self):
        p = m.z_danych(dane_startu_sesji(), CONFIG)
        self.assertEqual(p.przedrostek, (SILNIK,))
        self.assertEqual(p.programy, (START_SESJI, SILNIK))
        self.assertEqual(p.poczatek_biegu("Runda?"), [START_SESJI, SILNIK, "-p", "Runda?"])
        self.assertEqual(p.argumenty_biegu()[:3], ["--model", "claude-opus-5-5", "--effort"])
        self.assertNotIn(SILNIK, p.argumenty_biegu())
        self.assertEqual((p.model, p.wysilek, p.katalog), ("claude-opus-5-5", "low", "/m/lexarena"))

    def test_dawna_postac_bez_przedrostka(self):
        p = m.z_danych(dane(), CONFIG)
        self.assertEqual(p.przedrostek, ())
        self.assertEqual(p.programy, (PROGRAM,))
        self.assertEqual(p.poczatek_biegu("Runda?"), [PROGRAM, "-p", "Runda?"])

    def test_silnik_dostaje_p_i_tresc_jako_pierwsze_argumenty(self):
        """Prawdziwe uruchomienie wiersza polecenia z atrapami: przed poprawką program startu sesji dostawał `-p`
        jako ścieżkę silnika i kończył się błędem (LexArena 19.10.2026: /runda 503 blad_cli po 0,05 s)."""
        p = m.z_danych(dane_startu_sesji(), CONFIG)
        wynik = subprocess.run([*p.poczatek_biegu("Runda próbna?"), *p.argumenty_biegu()], capture_output=True, text=True,
                               timeout=30, check=False)
        self.assertEqual(wynik.returncode, 0, wynik.stderr)
        self.assertEqual(json.loads(wynik.stdout)[:4], ["-p", "Runda próbna?", "--model", "claude-opus-5-5"])

    def test_odrzuca_zly_przedrostek(self):
        przypadki = {
            "flaga przed -p": dane(argumenty=["--model", "x", "-p", "--settings", "s"]),
            "silnik wzgledny": dane_startu_sesji(argumenty=["silnik", *dane()["argumenty"]]),
            "brak silnika": dane_startu_sesji(argumenty=[os.path.join(TMP.name, "brak"), *dane()["argumenty"]]),
        }
        for nazwa, wejscie in przypadki.items():
            with self.subTest(nazwa), self.assertRaises(m.BladConfig):
                m.z_danych(wejscie, CONFIG)


class Pobieranie(unittest.TestCase):
    def test_wywolanie_bez_wejscia_z_ograniczonym_srodowiskiem(self):
        u = uruchomienie(stdout=json.dumps(dane()).encode())
        p = m.wczytaj("/usr/local/sbin/danaco-code-cli", CONFIG, u)
        polecenie, opcje = u.wywolania[0]
        self.assertEqual(polecenie, ["/usr/local/sbin/danaco-code-cli", "command", CONFIG])
        self.assertEqual(opcje["stdin"], subprocess.DEVNULL)
        self.assertEqual(set(opcje["env"]), {"PATH", "LC_ALL"})
        self.assertEqual(p.program, PROGRAM)

    def test_bledy_pobrania_maja_czytelny_opis(self):
        przypadki = {
            "kod bledu": (uruchomienie(1, stderr="danaco-code-cli: e-kancelaria/lexarena: brak konfiguracji złożonej\n".encode()),
                          "brak konfiguracji złożonej"),
            "brak polecenia": (uruchomienie(wyjatek=FileNotFoundError()), "brak polecenia"),
            "przekroczony czas": (uruchomienie(wyjatek=subprocess.TimeoutExpired("x", 20)), "w ciągu 20 s"),
            "blad systemu": (uruchomienie(wyjatek=PermissionError(13, "Permission denied")), "Permission denied"),
            "zly json": (uruchomienie(stdout=b"nie json"), "poprawnym JSON"),
        }
        for nazwa, (u, fragment) in przypadki.items():
            with self.subTest(nazwa), self.assertRaises(m.BladConfig) as k:
                m.wczytaj("/usr/local/sbin/danaco-code-cli", CONFIG, u)
            self.assertIn(fragment, str(k.exception))

    def test_zla_nazwa_config_nie_uruchamia_polecenia(self):
        u = uruchomienie()
        for nazwa in ("lexarena", "../x/y", "E-kancelaria/lexarena", "a/b/c"):
            with self.subTest(nazwa), self.assertRaises(m.BladConfig):
                m.wczytaj("/x", nazwa, u)
        self.assertEqual(u.wywolania, [])


class MigawkaConfig(unittest.TestCase):
    """Migawka testy/polecenia-config/lexarena.json (wiersz polecenia złożonego config) przechodzi sprawdzenie adaptera."""

    def test_migawka_jest_poprawnym_poleceniem_config(self):
        sciezka = os.path.join(os.path.dirname(os.path.abspath(__file__)), "testy", "polecenia-config", "lexarena.json")
        with open(sciezka, encoding="utf-8") as f:
            tresc = f.read().replace("{PROGRAM}", PROGRAM).replace("{KATALOG}", "/m/lexarena")
        p = m.z_danych(json.loads(tresc), CONFIG)
        self.assertEqual((p.model, p.limit_czasu_s), ("claude-opus-5-5", 54))
        self.assertEqual(p.argument("--tools"), "")
        self.assertEqual(p.zmienne_biegu()["DANACO_PROFILE"], CONFIG)


if __name__ == "__main__":
    unittest.main()
