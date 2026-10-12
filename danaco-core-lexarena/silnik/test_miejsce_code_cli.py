"""Testy adaptera miejsc Code CLI: sprawdzanie wyniku `danaco-code-cli polecenie e-kancelaria/lexarena` i błędy pobrania.

Uruchomienie z katalogu silnika: python3 -B -m unittest test_miejsce_code_cli
"""

import json
import os
import subprocess
import tempfile
import unittest

import miejsce_code_cli as m

MIEJSCE = "e-kancelaria/lexarena"
TMP = tempfile.TemporaryDirectory()
PROGRAM = os.path.join(TMP.name, "claude")
with open(PROGRAM, "w", encoding="utf-8") as f:
    f.write("#!/bin/sh\nexit 0\n")
os.chmod(PROGRAM, 0o755)


def dane(**zmiany):
    wynik = {
        "miejsce": MIEJSCE,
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
        p = m.z_danych(dane(), MIEJSCE)
        self.assertEqual((p.model, p.wysilek, p.limit_czasu_s, p.katalog), ("claude-opus-5-5", "low", 54, "/m/lexarena"))
        self.assertEqual(p.zmienne_biegu(), {"DISABLE_AUTOUPDATER": "1"})

    def test_argumenty_biegu_bez_wiodacego_p_i_z_podmiana_flagi(self):
        p = m.z_danych(dane(), MIEJSCE)
        self.assertEqual(p.argumenty_biegu()[:3], ["--model", "claude-opus-5-5", "--effort"])
        a = p.argumenty_biegu({"--effort": "high"})
        self.assertEqual(a[a.index("--effort") + 1], "high")
        self.assertEqual(a.count("--effort"), 1)
        self.assertEqual(p.argumenty_biegu({"--max-turns": "3"})[-2:], ["--max-turns", "3"])

    def test_brak_limitu_w_jednostce(self):
        self.assertIsNone(m.z_danych(dane(jednostka=["User=a"]), MIEJSCE).limit_czasu_s)

    def test_odrzuca_niepoprawne_dane(self):
        przypadki = {
            "nie obiekt": [],
            "program wzgledny": dane(program="claude"),
            "argumenty nie lista": dane(argumenty="x"),
            "argument nie tekst": dane(argumenty=["-p", 1]),
            "zmienne nie slownik": dane(zmienne=[]),
            "jednostka nie lista": dane(jednostka="User=a"),
            "instrukcja z miejsca": dane(argumenty=["--system-prompt-file", "x", "--settings", "s"]),
            "sesja z miejsca": dane(argumenty=["--resume", "x", "--settings", "s"]),
            "zmienna do uzupelnienia": dane(zmienne={"INNA": "<cos>"}),
            "brak ustawien": dane(argumenty=["-p", "--model", "x"]),
        }
        for nazwa, wejscie in przypadki.items():
            with self.subTest(nazwa), self.assertRaises(m.BladMiejsca):
                m.z_danych(wejscie, MIEJSCE)

    def test_program_niewykonywalny(self):
        with self.assertRaises(m.BladMiejsca) as k:
            m.z_danych(dane(program=os.path.join(TMP.name, "brak")), MIEJSCE)
        self.assertIn("nie istnieje", str(k.exception))


class Pobieranie(unittest.TestCase):
    def test_wywolanie_bez_wejscia_z_ograniczonym_srodowiskiem(self):
        u = uruchomienie(stdout=json.dumps(dane()).encode())
        p = m.wczytaj("/usr/local/sbin/danaco-code-cli", MIEJSCE, u)
        polecenie, opcje = u.wywolania[0]
        self.assertEqual(polecenie, ["/usr/local/sbin/danaco-code-cli", "polecenie", MIEJSCE])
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
            with self.subTest(nazwa), self.assertRaises(m.BladMiejsca) as k:
                m.wczytaj("/usr/local/sbin/danaco-code-cli", MIEJSCE, u)
            self.assertIn(fragment, str(k.exception))

    def test_zla_nazwa_miejsca_nie_uruchamia_polecenia(self):
        u = uruchomienie()
        for nazwa in ("lexarena", "../x/y", "E-kancelaria/lexarena", "a/b/c"):
            with self.subTest(nazwa), self.assertRaises(m.BladMiejsca):
                m.wczytaj("/x", nazwa, u)
        self.assertEqual(u.wywolania, [])


class MigawkaMiejsca(unittest.TestCase):
    """Migawka testy/polecenia-miejsc/lexarena.json (wiersz polecenia złożonego miejsca) przechodzi sprawdzenie adaptera."""

    def test_migawka_jest_poprawnym_poleceniem_miejsca(self):
        sciezka = os.path.join(os.path.dirname(os.path.abspath(__file__)), "testy", "polecenia-miejsc", "lexarena.json")
        with open(sciezka, encoding="utf-8") as f:
            tresc = f.read().replace("{PROGRAM}", PROGRAM).replace("{KATALOG}", "/m/lexarena")
        p = m.z_danych(json.loads(tresc), MIEJSCE)
        self.assertEqual((p.model, p.limit_czasu_s), ("claude-opus-5-5", 54))
        self.assertEqual(p.argument("--tools"), "")
        self.assertEqual(p.zmienne_biegu()["DANACO_MIEJSCE"], MIEJSCE)


if __name__ == "__main__":
    unittest.main()
