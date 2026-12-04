# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Wiersz polecenia agentów engine z config Code CLI (`danaco-code-cli command e-kancelaria/<agent>`).

Program, argumenty i zmienne środowiska pochodzą z konfiguracji złożonej w `danaco-config` (rodzaj `krotka-odpowiedz`
albo `agent-serwerowy`). Aplikacja dokłada tylko to, co zależy od żądania: treść polecenia, instrukcję agenta, regułę uprawnień sprawy,
plugin, serwer MCP z sekretów i konto biegu. Gdy polecenia config nie da się pobrać, bieg nie startuje: nie ma drugiej,
zapasowej konfiguracji w aplikacji.
"""

import json
import os
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path

CZAS_POLECENIA_S = 20.0
MAKS_POWODU = 300
# Składanie ustawia RuntimeMaxSec jako limit czasu z config plus ten zapas na zakończenie procesu.
ZAPAS_JEDNOSTKI_S = 30
PREFIKS_BLEDU = "danaco-code-cli: "
ZMIENNA_KATALOGU_KONFIGURACJI = "CLAUDE_CONFIG_DIR"
# Instrukcję i sesję ustawia aplikacja; w poleceniu config oznaczałyby drugie źródło (tresc.zrodlo: aplikacja).
ARGUMENTY_APLIKACJI = ("--system-prompt-file", "--system-prompt", "--append-system-prompt", "--session-id", "--resume", "--continue")
WZOR_CONFIG = re.compile(r"^[a-z0-9][a-z0-9-]{0,62}/[a-z0-9][a-z0-9-]{0,62}$")


class BladConfig(Exception):
    """Config jest niedostępna albo niepoprawna; komunikat nie zawiera sekretów."""


@dataclass(frozen=True)
class PolecenieConfig:
    nazwa: str
    program: str
    argumenty: tuple
    zmienne: tuple
    jednostka: tuple

    def argument(self, nazwa: str):
        """Wartość flagi z argumentów (`--model x` daje `x`); None, gdy flagi nie ma."""
        if nazwa not in self.argumenty:
            return None
        indeks = self.argumenty.index(nazwa) + 1
        return self.argumenty[indeks] if indeks < len(self.argumenty) else None

    @property
    def model(self):
        return self.argument("--model")

    @property
    def wysilek(self):
        return self.argument("--effort")

    @property
    def limit_czasu_s(self):
        """Limit czasu biegu z config (`RuntimeMaxSec` jednostki bez zapasu składania); None, gdy config go nie ustala."""
        for wpis in self.jednostka:
            klucz, _, wartosc = wpis.partition("=")
            if klucz == "RuntimeMaxSec" and wartosc.isdigit():
                return max(int(wartosc) - ZAPAS_JEDNOSTKI_S, 0)
        return None

    @property
    def katalog(self) -> str:
        """Katalog konfiguracji złożonej (ustawienia, MCP); sandbox montuje go tylko do odczytu."""
        return str(Path(self.argument("--settings")).parent)

    @property
    def przedrostek(self) -> tuple:
        """Argumenty config przed `-p`. Miejsce z `katalog_startowy: sesje` (danaco-config 3025c07f0, 17.10.2026) ma
        program `danaco-code-cli-session-start`, a silnik CLI jako pierwszy argument (`[silnik, "-p", …]`); treść
        polecenia idzie po `-p`, nie zaraz po programie. Puste, gdy argumenty zaczynają się od `-p` albo go nie mają."""
        if "-p" not in self.argumenty:
            return ()
        return self.argumenty[:self.argumenty.index("-p")]

    @property
    def programy(self) -> tuple:
        """Program config i programy z przedrostka (silnik): sandbox udostępnia łańcuch dowiązań każdego z nich."""
        return (self.program, *self.przedrostek)

    def poczatek_biegu(self, tresc: str) -> list:
        """Początek wiersza polecenia biegu: program, przedrostek config (silnik), `-p` i treść polecenia."""
        return [self.program, *self.przedrostek, "-p", tresc]

    def argumenty_biegu(self, zastap: dict | None = None) -> list:
        """Argumenty config po `-p` (bez przedrostka i `-p`; treść polecenia wstawia `poczatek_biegu`); `zastap`
        podmienia wartość flagi z config, np. `{"--effort": "high"}`."""
        reszta = list(self.argumenty)
        if "-p" in reszta:
            reszta = reszta[reszta.index("-p") + 1:]
        for flaga, wartosc in (zastap or {}).items():
            if flaga in reszta:
                reszta[reszta.index(flaga) + 1] = wartosc
            else:
                reszta += [flaga, wartosc]
        return reszta

    def zmienne_biegu(self) -> dict:
        """Zmienne config bez pól do uzupełnienia przez uruchomienie (`<…>`); katalog konfiguracji ustawia engine."""
        return {k: v for k, v in self.zmienne if not v.startswith("<")}


def _blad(nazwa: str, opis: str) -> BladConfig:
    return BladConfig(f"konfiguracja Code CLI {nazwa} jest niepoprawna: {opis}")


def z_danych(dane, nazwa: str) -> PolecenieConfig:
    """Sprawdza wynik `danaco-code-cli command` i zwraca go jako `PolecenieConfig`."""
    if not isinstance(dane, dict):
        raise _blad(nazwa, "wynik nie jest obiektem JSON")
    program, argumenty, zmienne, jednostka = dane.get("program"), dane.get("argumenty"), dane.get("zmienne"), dane.get("jednostka")
    if not isinstance(program, str) or not os.path.isabs(program):
        raise _blad(nazwa, "brak bezwzględnej ścieżki programu")
    if not isinstance(argumenty, list) or not all(isinstance(a, str) for a in argumenty):
        raise _blad(nazwa, "argumenty nie są listą tekstów")
    if not isinstance(zmienne, dict) or not all(isinstance(k, str) and isinstance(v, str) for k, v in zmienne.items()):
        raise _blad(nazwa, "zmienne nie są słownikiem tekstów")
    if not isinstance(jednostka, list) or not all(isinstance(w, str) for w in jednostka):
        raise _blad(nazwa, "właściwości jednostki nie są listą tekstów")
    sporne = sorted(set(argumenty) & set(ARGUMENTY_APLIKACJI))
    if sporne:
        raise _blad(nazwa, f"argumenty {', '.join(sporne)} ustawia aplikacja (tresc.zrodlo: aplikacja)")
    nieustawione = sorted(k for k, v in zmienne.items() if v.startswith("<") and k != ZMIENNA_KATALOGU_KONFIGURACJI)
    if nieustawione:
        raise _blad(nazwa, f"zmienne bez wartości, których aplikacja nie ustawia: {', '.join(nieustawione)}")
    polecenie = PolecenieConfig(nazwa, program, tuple(argumenty), tuple(sorted(zmienne.items())), tuple(jednostka))
    if not polecenie.argument("--settings"):
        raise _blad(nazwa, "brak argumentu --settings (pliku ustawień config)")
    if not os.access(program, os.X_OK):
        raise BladConfig(f"program Claude Code config {nazwa} ({program}) nie istnieje albo nie jest wykonywalny")
    for silnik in polecenie.przedrostek:
        # Przed `-p` stoją wyłącznie programy (silnik CLI dla programu startu sesji), nie flagi.
        if not os.path.isabs(silnik):
            raise _blad(nazwa, f"argument {silnik[:80]} przed -p nie jest bezwzględną ścieżką programu")
        if not os.access(silnik, os.X_OK):
            raise BladConfig(f"silnik Claude Code config {nazwa} ({silnik}) nie istnieje albo nie jest wykonywalny")
    return polecenie


def _powod(tekst: str) -> str:
    wiersze = [w.strip() for w in tekst.splitlines() if w.strip()]
    return (wiersze[-1] if wiersze else "brak opisu błędu").removeprefix(PREFIKS_BLEDU)[:MAKS_POWODU]


def wczytaj(code_cli: str, nazwa: str, uruchom=subprocess.run) -> PolecenieConfig:
    """Pobiera wiersz polecenia config; każdy problem kończy się `BladConfig`."""
    if not WZOR_CONFIG.match(nazwa):
        raise _blad(nazwa, "nazwa config nie ma postaci projekt/config")
    try:
        wynik = uruchom([code_cli, "command", nazwa], stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                        stdin=subprocess.DEVNULL, timeout=CZAS_POLECENIA_S, check=False,
                        env={"PATH": "/usr/local/bin:/usr/bin:/bin", "LC_ALL": "C.UTF-8"})
    except FileNotFoundError as blad:
        raise BladConfig(f"brak polecenia {code_cli}, z którego aplikacja bierze konfigurację Code CLI") from blad
    except subprocess.TimeoutExpired as blad:
        raise BladConfig(f"{code_cli} nie podało konfiguracji {nazwa} w ciągu {CZAS_POLECENIA_S:g} s") from blad
    except OSError as blad:
        raise BladConfig(f"nie udało się uruchomić {code_cli} ({blad.strerror})") from blad
    if wynik.returncode != 0:
        raise BladConfig(f"konfiguracja Code CLI {nazwa} jest niedostępna: "
                          + _powod(wynik.stderr.decode("utf-8", errors="replace")))
    try:
        dane = json.loads(wynik.stdout)
    except ValueError as blad:
        raise _blad(nazwa, "wynik nie jest poprawnym JSON") from blad
    return z_danych(dane, nazwa)
