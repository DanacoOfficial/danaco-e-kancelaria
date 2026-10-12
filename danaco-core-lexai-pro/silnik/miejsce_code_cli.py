"""Wiersz polecenia agentów silnika z miejsc Code CLI (`danaco-code-cli polecenie e-kancelaria/<agent>`).

Program, argumenty i zmienne środowiska pochodzą z konfiguracji złożonej miejsca w `danaco-config` (rodzaj `krotka-odpowiedz`
albo `agent-serwerowy`). Aplikacja dokłada tylko to, co zależy od żądania: treść polecenia, instrukcję agenta, regułę uprawnień sprawy,
wtyczkę, serwer MCP z sekretów i konto biegu. Gdy polecenia miejsca nie da się pobrać, bieg nie startuje: nie ma drugiej,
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
# Składanie ustawia RuntimeMaxSec jako limit czasu z miejsca plus ten zapas na zakończenie procesu.
ZAPAS_JEDNOSTKI_S = 30
PREFIKS_BLEDU = "danaco-code-cli: "
ZMIENNA_KATALOGU_KONFIGURACJI = "CLAUDE_CONFIG_DIR"
# Instrukcję i sesję ustawia aplikacja; w poleceniu miejsca oznaczałyby drugie źródło (tresc.zrodlo: aplikacja).
ARGUMENTY_APLIKACJI = ("--system-prompt-file", "--system-prompt", "--append-system-prompt", "--session-id", "--resume", "--continue")
WZOR_MIEJSCA = re.compile(r"^[a-z0-9][a-z0-9-]{0,62}/[a-z0-9][a-z0-9-]{0,62}$")


class BladMiejsca(Exception):
    """Konfiguracja miejsca jest niedostępna albo niepoprawna; komunikat nie zawiera sekretów."""


@dataclass(frozen=True)
class PolecenieMiejsca:
    miejsce: str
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
        """Limit czasu biegu z miejsca (`RuntimeMaxSec` jednostki bez zapasu składania); None, gdy miejsce go nie ustala."""
        for wpis in self.jednostka:
            klucz, _, wartosc = wpis.partition("=")
            if klucz == "RuntimeMaxSec" and wartosc.isdigit():
                return max(int(wartosc) - ZAPAS_JEDNOSTKI_S, 0)
        return None

    @property
    def katalog(self) -> str:
        """Katalog konfiguracji złożonej miejsca (ustawienia, MCP); piaskownica montuje go tylko do odczytu."""
        return str(Path(self.argument("--settings")).parent)

    def argumenty_biegu(self, zastap: dict | None = None) -> list:
        """Argumenty miejsca bez wiodącego `-p` (treść polecenia wstawia aplikacja zaraz po nim); `zastap` podmienia
        wartość flagi z miejsca, np. `{"--effort": "high"}`."""
        reszta = list(self.argumenty)
        if reszta[:1] == ["-p"]:
            reszta = reszta[1:]
        for flaga, wartosc in (zastap or {}).items():
            if flaga in reszta:
                reszta[reszta.index(flaga) + 1] = wartosc
            else:
                reszta += [flaga, wartosc]
        return reszta

    def zmienne_biegu(self) -> dict:
        """Zmienne miejsca bez pól do uzupełnienia przez uruchomienie (`<…>`); katalog konfiguracji ustawia silnik."""
        return {k: v for k, v in self.zmienne if not v.startswith("<")}


def _blad(miejsce: str, opis: str) -> BladMiejsca:
    return BladMiejsca(f"konfiguracja Code CLI miejsca {miejsce} jest niepoprawna: {opis}")


def z_danych(dane, miejsce: str) -> PolecenieMiejsca:
    """Sprawdza wynik `danaco-code-cli polecenie` i zwraca go jako `PolecenieMiejsca`."""
    if not isinstance(dane, dict):
        raise _blad(miejsce, "wynik nie jest obiektem JSON")
    program, argumenty, zmienne, jednostka = dane.get("program"), dane.get("argumenty"), dane.get("zmienne"), dane.get("jednostka")
    if not isinstance(program, str) or not os.path.isabs(program):
        raise _blad(miejsce, "brak bezwzględnej ścieżki programu")
    if not isinstance(argumenty, list) or not all(isinstance(a, str) for a in argumenty):
        raise _blad(miejsce, "argumenty nie są listą tekstów")
    if not isinstance(zmienne, dict) or not all(isinstance(k, str) and isinstance(v, str) for k, v in zmienne.items()):
        raise _blad(miejsce, "zmienne nie są słownikiem tekstów")
    if not isinstance(jednostka, list) or not all(isinstance(w, str) for w in jednostka):
        raise _blad(miejsce, "właściwości jednostki nie są listą tekstów")
    sporne = sorted(set(argumenty) & set(ARGUMENTY_APLIKACJI))
    if sporne:
        raise _blad(miejsce, f"argumenty {', '.join(sporne)} ustawia aplikacja (tresc.zrodlo: aplikacja)")
    nieustawione = sorted(k for k, v in zmienne.items() if v.startswith("<") and k != ZMIENNA_KATALOGU_KONFIGURACJI)
    if nieustawione:
        raise _blad(miejsce, f"zmienne bez wartości, których aplikacja nie ustawia: {', '.join(nieustawione)}")
    polecenie = PolecenieMiejsca(miejsce, program, tuple(argumenty), tuple(sorted(zmienne.items())), tuple(jednostka))
    if not polecenie.argument("--settings"):
        raise _blad(miejsce, "brak argumentu --settings (pliku ustawień miejsca)")
    if not os.access(program, os.X_OK):
        raise BladMiejsca(f"program Claude Code miejsca {miejsce} ({program}) nie istnieje albo nie jest wykonywalny")
    return polecenie


def _powod(tekst: str) -> str:
    wiersze = [w.strip() for w in tekst.splitlines() if w.strip()]
    return (wiersze[-1] if wiersze else "brak opisu błędu").removeprefix(PREFIKS_BLEDU)[:MAKS_POWODU]


def wczytaj(code_cli: str, miejsce: str, uruchom=subprocess.run) -> PolecenieMiejsca:
    """Pobiera wiersz polecenia miejsca; każdy problem kończy się `BladMiejsca`."""
    if not WZOR_MIEJSCA.match(miejsce):
        raise _blad(miejsce, "nazwa miejsca nie ma postaci projekt/miejsce")
    try:
        wynik = uruchom([code_cli, "polecenie", miejsce], stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                        stdin=subprocess.DEVNULL, timeout=CZAS_POLECENIA_S, check=False,
                        env={"PATH": "/usr/local/bin:/usr/bin:/bin", "LC_ALL": "C.UTF-8"})
    except FileNotFoundError as blad:
        raise BladMiejsca(f"brak polecenia {code_cli}, z którego aplikacja bierze konfigurację Code CLI") from blad
    except subprocess.TimeoutExpired as blad:
        raise BladMiejsca(f"{code_cli} nie podało konfiguracji miejsca {miejsce} w ciągu {CZAS_POLECENIA_S:g} s") from blad
    except OSError as blad:
        raise BladMiejsca(f"nie udało się uruchomić {code_cli} ({blad.strerror})") from blad
    if wynik.returncode != 0:
        raise BladMiejsca(f"konfiguracja Code CLI miejsca {miejsce} jest niedostępna: "
                          + _powod(wynik.stderr.decode("utf-8", errors="replace")))
    try:
        dane = json.loads(wynik.stdout)
    except ValueError as blad:
        raise _blad(miejsce, "wynik nie jest poprawnym JSON") from blad
    return z_danych(dane, miejsce)
