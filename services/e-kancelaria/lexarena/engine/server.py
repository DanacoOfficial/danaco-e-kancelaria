#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Engine Danaco Core LexArena — symulator rozprawy e-kancelaria.app (Claude Code CLI, config e-kancelaria/lexarena).

Osobny engine, niezależny od Danaco Core LexAI Pro. Bezstanowy: źródłem prawdy o sesji jest baza Workera, który przy
każdym wywołaniu przysyła cały opis, źródła z LEX i pełny transkrypt (sesja.py składa z nich wejście modelu).

Trasy (kontrakt HTTP w README engine):
  GET  /stan     bez autoryzacji, stan usługi
  POST /zrodla   wyszukanie przepisów i orzeczeń w LEX (bez modelu), raz przy zakładaniu sesji
  POST /runda    kolejna runda pytań sędziego i zarzutów przeciwnika
  POST /ocena    ocena sesji (JSON), krok raportu
  POST /skrypt   skrypt przygotowawczy (JSON), krok raportu
Autoryzacja: nagłówek X-Lexarena-Engine-Secret. Nasłuch tylko na LEXARENA_ENGINE_ADRES (domyślnie 127.0.0.1). Treść opisu i
transkryptu nie jest nigdy zapisywana w dzienniku.
"""

import calendar
import hmac
import itertools
import json
import os
import re
import shutil
import subprocess
import threading
import time
import types
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import konta
import code_cli_config
import staging
import sesja
import walidacja_zrodel
import zrodla

# realpath: przełączenie dowiązania środowiska na inne wydanie nie zmienia kodu działającego procesu.
KATALOG = os.path.dirname(os.path.realpath(__file__))
NAZWA_USLUGI = "ekancelaria-lexarena"
KORZEN_PROJEKTU = "/danaco-server/danaco-projects/danaco-e-kancelaria"

ADRES = os.environ.get("LEXARENA_ENGINE_ADRES", "127.0.0.1")
PORT = int(os.environ.get("LEXARENA_ENGINE_PORT", "8798"))
SEKRET = os.environ.get("LEXARENA_ENGINE_SECRET", "")
NAGLOWEK_SEKRETU = staging.NAGLOWEK_SEKRETU
# Limit ciała żądania: pełny transkrypt sesji z źródłami (Worker ogranicza transkrypt do 200 KB).
MAKS_ZADANIE_B = int(os.environ.get("LEXARENA_ENGINE_MAKS_ZADANIE", "300000"))
KATALOG_DANYCH = os.environ.get("LEXARENA_ENGINE_KATALOG_DANYCH", staging.KATALOG_DANYCH_DOMYSLNY).rstrip("/") or "/"
# Katalog roboczy procesu CLI i ulotna konfiguracja CLI (poza profilami kont, które engine tylko czyta).
KATALOG_PRACY = os.environ.get("LEXARENA_ENGINE_KATALOG_PRACY", os.path.join(KATALOG_DANYCH, "praca"))
CODE_CLI = os.environ.get("LEXARENA_ENGINE_CODE_CLI", "/usr/local/sbin/danaco-code-cli")
CONFIG = "e-kancelaria/lexarena"
MAKS_PRZEBIEG_ZNAKI = int(os.environ.get("LEXARENA_ENGINE_MAKS_PRZEBIEG_ZNAKI", "60000"))
LIMIT_ZNAKOW_RUNDY = int(os.environ.get("LEXARENA_ENGINE_ZNAKI_RUNDY", "1400"))

# Konta modelu (katalogi profili z plikiem oauth-token), współdzielone z engine LexAI Pro; lista pochodzi z konfiguracji
# usługi (LEXARENA_ENGINE_PROFILE), w kodzie nie ma ścieżek kont. Rezerwa: konta wspólne z innymi aplikacjami.
PROFILE = [s.strip() for s in os.environ.get("LEXARENA_ENGINE_PROFILE", "").split(",") if s.strip()]
PROFILE_REZERWA = [s.strip() for s in os.environ.get(
    "LEXARENA_ENGINE_PROFILE_REZERWA", "").split(",") if s.strip() and s.strip() not in PROFILE]
WSZYSTKIE_PROFILE = PROFILE + PROFILE_REZERWA
_zamek_profilu = threading.Lock()
# Biegi CLI liczone teraz na danym koncie (pula wybiera najpierw konto najmniej obciążone).
_zajete: dict[str, int] = {}

# Cooldowns kont: profil -> czas (epoch), do którego go nie ruszamy. Podstawą jest czas resetu z komunikatu CLI;
# stałe poniżej są zapasowe.
COOLDOWN_LIMITU_S = int(os.environ.get("LEXARENA_ENGINE_COOLDOWN_LIMITU", "3600"))
COOLDOWN_TYGODNIA_S = int(os.environ.get("LEXARENA_ENGINE_COOLDOWN_TYGODNIA", "86400"))
COOLDOWN_MARGINES_S = int(os.environ.get("LEXARENA_ENGINE_COOLDOWN_MARGINES", "120"))
COOLDOWN_MAKS_S = int(os.environ.get("LEXARENA_ENGINE_COOLDOWN_MAKS", "691200"))
COOLDOWN_KONTA_S = int(os.environ.get("LEXARENA_ENGINE_COOLDOWN_KONTA", "21600"))
ODSWIEZANIE_COOLDOWN_S = float(os.environ.get("LEXARENA_ENGINE_ODSWIEZANIE_COOLDOWN", "60"))
_limity: dict[str, float] = {}
_powody: dict[str, str] = {}

WZORCE_LIMITU = ("session limit", "usage limit", "weekly limit", "rate limit", "\"api_error_status\":429")


def _to_limit(tekst: str) -> bool:
    t = (tekst or "").lower()
    return any(w in t for w in WZORCE_LIMITU)


WZORCE_KONTA = ("failed to authenticate", "could not be refreshed", "has been revoked", "disabled claude subscription",
                "invalid api key", "oauth token has expired", "please run /login", "not logged in")


def _to_odmowa_konta(tekst: str) -> bool:
    t = (tekst or "").lower()
    return any(w in t for w in WZORCE_KONTA)


def oznacz_konto(profil: str, surowe: str = "") -> None:
    """Konto wyłączone albo token unieważniony: odstawiamy profil na dłużej. Treść odmowy nie trafia do dziennika."""
    with _zamek_profilu:
        _limity[profil] = time.time() + COOLDOWN_KONTA_S
        _powody[profil] = "konto"
    print("%s cooldown konto=%s zrodlo=odmowa_konta sekund=%d" % (
        NAZWA_USLUGI, os.path.basename(profil), COOLDOWN_KONTA_S), flush=True)
    zuzycie.cooldown(os.path.basename(profil), "konto", COOLDOWN_KONTA_S)
    _zglos_wyczerpanie()


def _limit_tygodniowy(tekst: str) -> bool:
    return "weekly limit" in (tekst or "").lower()


# CLI podaje czas resetu w samym komunikacie, np. "resets Sep 5, 6am (UTC)" albo "resets 11pm (UTC)".
_MIESIACE = {"jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
             "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12}
_WZORZEC_RESETU = re.compile(
    r"resets?\s+(?:at\s+)?(?:(?P<mies>[A-Za-z]{3})[a-z]*\s+(?P<dzien>\d{1,2})\s*,?\s*)?"
    r"(?P<godz>\d{1,2})(?::(?P<min>\d{2}))?\s*(?P<pol>am|pm)?",
    re.IGNORECASE)


def czas_resetu(tekst: str, teraz: float = 0.0) -> float:
    """Znacznik czasu UTC resetu limitu odczytany z komunikatu CLI; 0.0, gdy komunikat nie niesie czasu."""
    dopasowanie = _WZORZEC_RESETU.search(tekst or "")
    if not dopasowanie:
        return 0.0
    teraz = teraz or time.time()
    baza = time.gmtime(teraz)
    godzina = int(dopasowanie.group("godz"))
    minuta = int(dopasowanie.group("min") or 0)
    polowa = (dopasowanie.group("pol") or "").lower()
    if polowa == "pm" and godzina < 12:
        godzina += 12
    if polowa == "am" and godzina == 12:
        godzina = 0
    if godzina > 23 or minuta > 59:
        return 0.0
    mies = _MIESIACE.get((dopasowanie.group("mies") or "").lower()[:3], 0)
    dzien = int(dopasowanie.group("dzien") or 0)
    if mies and dzien:
        najlepszy = 0.0
        for rok in (baza.tm_year - 1, baza.tm_year, baza.tm_year + 1):
            try:
                kandydat = calendar.timegm((rok, mies, dzien, godzina, minuta, 0, 0, 0, 0))
            except (ValueError, OverflowError):
                continue
            if kandydat > teraz and (not najlepszy or kandydat < najlepszy):
                najlepszy = kandydat
        return najlepszy
    dzisiaj = calendar.timegm((baza.tm_year, baza.tm_mon, baza.tm_mday, godzina, minuta, 0, 0, 0, 0))
    return dzisiaj if dzisiaj > teraz else dzisiaj + 86400


def oznacz_limit(profil: str, surowe: str = "") -> float:
    """Cooldown nigdy krótsza niż czas do resetu limitu."""
    teraz = time.time()
    reset = czas_resetu(surowe, teraz)
    if teraz < reset <= teraz + COOLDOWN_MAKS_S:
        okres = reset - teraz + COOLDOWN_MARGINES_S
        zrodlo = "reset"
    else:
        okres = COOLDOWN_TYGODNIA_S if _limit_tygodniowy(surowe) else COOLDOWN_LIMITU_S
        zrodlo = "stala"
    with _zamek_profilu:
        _limity[profil] = teraz + okres
        _powody[profil] = "limit"
    print("%s cooldown konto=%s zrodlo=%s sekund=%d do=%s" % (
        NAZWA_USLUGI, os.path.basename(profil), zrodlo, int(okres),
        time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(teraz + okres))), flush=True)
    zuzycie.cooldown(os.path.basename(profil), "limit", okres)
    _zglos_wyczerpanie()
    return okres


def stan_profili() -> list:
    teraz = time.time()
    with _zamek_profilu:
        profile = [{"konto": os.path.basename(p),
                    "rezerwa": p in PROFILE_REZERWA,
                    "cooldown_s": max(0, int(_limity.get(p, 0) - teraz)),
                    "biegi": _zajete.get(p, 0),
                    "powod": _powody.get(p, "") if _limity.get(p, 0) > teraz else ""}
                   for p in WSZYSTKIE_PROFILE]
    for wpis in profile:
        wpis["zuzycie"] = zuzycie.podsumowanie(wpis["konto"])
    return profile


def wyczerpane_konta() -> tuple[int, int]:
    """(konta główne na cooldown, wszystkie konta główne). Rezerwa nie wlicza się do większości."""
    teraz = time.time()
    with _zamek_profilu:
        return sum(1 for p in PROFILE if _limity.get(p, 0) > teraz), len(PROFILE)


def _zglos_wyczerpanie() -> None:
    """Wiersz dziennika, gdy większość kont głównych jest na cooldown; czyta go monitor i człowiek."""
    wyczerpane, wszystkie = wyczerpane_konta()
    if wyczerpane * 2 > wszystkie:
        print("%s ALARM limity_kont wyczerpane=%d/%d" % (NAZWA_USLUGI, wyczerpane, wszystkie), flush=True)


def _odmowa(proces, surowe: str) -> str:
    """Klasyfikacja nieudanego biegu: "limit", "konto" albo "".
    Wzorce sprawdzamy tylko przy błędzie — treść odpowiedzi modelu może je zawierać."""
    blad = proces.returncode != 0
    if not blad:
        try:
            blad = bool(json.loads(proces.stdout or "{}").get("is_error"))
        except (json.JSONDecodeError, AttributeError):
            blad = False
    if not blad:
        return ""
    if _to_limit(surowe):
        return "limit"
    if _to_odmowa_konta(surowe):
        return "konto"
    return ""


# Agent configs: katalog agents/<krok> z promptem systemowym; model, wysiłek, narzędzia, tryb uprawnień i limit czasu
# biegu (limity.czas_s) wybiera config Code CLI e-kancelaria/lexarena (danaco-config), wspólne dla trzech kroków.
KATALOG_AGENTOW = os.path.realpath(os.environ.get("LEXARENA_ENGINE_AGENTS", os.path.join(os.path.dirname(KATALOG), "agents")))
KROKI = ("runda", "ocena", "skrypt")


def _agent_config(nazwa: str) -> types.SimpleNamespace:
    katalog = os.path.join(KATALOG_AGENTOW, nazwa)
    return types.SimpleNamespace(nazwa=nazwa, katalog=katalog, prompt=os.path.join(katalog, "prompt-systemowy.md"))


AGENT_CONFIGS = {n: _agent_config(n) for n in KROKI}


def config_agenta() -> code_cli_config.PolecenieConfig:
    """Polecenie config e-kancelaria/lexarena, pobierane przy każdym biegu: zmiana config działa od następnego biegu."""
    return code_cli_config.wczytaj(CODE_CLI, CONFIG)


def argumenty_agenta(agent_config: types.SimpleNamespace, config: code_cli_config.PolecenieConfig, zastap: dict | None = None) -> list:
    """Argumenty config po -p (bez przedrostka; początek wiersza daje `poczatek_biegu`) oraz prompt systemowy agenta
    (tresc.zrodlo: aplikacja)."""
    return [*config.argumenty_biegu(zastap), "--system-prompt-file", agent_config.prompt]


STAN_CONFIG_WAZNOSC_S = 30
_stan_config: dict = {"czas": 0.0, "wynik": {}}


def stan_config() -> dict:
    """Dostępność konfiguracji Code CLI config LexAreny (odpowiedź /stan); sprawdzana co najwyżej raz na STAN_CONFIG_WAZNOSC_S."""
    teraz = time.monotonic()
    if teraz - _stan_config["czas"] >= STAN_CONFIG_WAZNOSC_S or not _stan_config["wynik"]:
        try:
            wynik = {"ok": True, "model": config_agenta().model}
        except code_cli_config.BladConfig as blad:
            wynik = {"ok": False, "blad": str(blad)[:200]}
        _stan_config.update(czas=teraz, wynik=wynik)
    return _stan_config["wynik"]


def blad_config(blad: code_cli_config.BladConfig, **dodatki) -> dict:
    """Wynik biegu, który nie wystartował, bo konfiguracja config jest niedostępna; konto nie jest zajmowane ani liczone."""
    print("%s config niedostepne opis=%s" % (NAZWA_USLUGI, str(blad)[:200]), flush=True)
    return {"ok": False, "kod": "brak_konfiguracji_cli", "opis": str(blad)[:200], **dodatki}


KATEGORIE = {
    "pismo-sad": "pismo z sądu",
    "umowa-podpis": "umowa do podpisu",
    "sprawa-umowa": "sprawa z umową",
    "rozwod": "sprawa rozwodowa",
    "windykacja": "windykacja",
    "wyrok-odwolanie": "odwołanie od wyroku",
    "podejrzany": "sprawa karna",
    "praca": "prawo pracy",
    "firma": "sprawa firmowa",
    "spadek": "sprawa spadkowa",
    "konsument": "sprawa konsumencka",
    "inne": "sprawa prawna",
}

# Pamięć serwera: engine działa na tym samym serwerze co witryna, a każdy bieg CLI to osobny proces (ok. 300 MB i więcej).
# Bez stałych limitów równoległości (decyzja właściciela 12.10.2026) bieg startuje, gdy w systemie zostaje co najmniej
# PAMIEC_REZERWA_MB wolnej pamięci; inaczej czeka najwyżej CZEKANIE_PAMIECI_S, potem odpowiada zajętością.
PAMIEC_REZERWA_MB = int(os.environ.get("LEXARENA_ENGINE_PAMIEC_REZERWA_MB", "4096"))
CZEKANIE_PAMIECI_S = float(os.environ.get("LEXARENA_ENGINE_CZEKANIE_PAMIECI", "20"))
# Najkrótszy sensowny bieg modelu i najmniejsza reszta budżetu, w której opłaca się powtórzyć bieg po naruszeniu źródeł.
MIN_BIEGU_S = float(os.environ.get("LEXARENA_ENGINE_MIN_BIEGU", "10"))
MIN_POWTORKI_S = float(os.environ.get("LEXARENA_ENGINE_MIN_POWTORKI", "20"))


def pamiec_dostepna_mb() -> int | None:
    """MemAvailable z /proc/meminfo w MB; None, gdy odczyt się nie udał."""
    try:
        with open("/proc/meminfo", encoding="ascii") as plik:
            for wiersz in plik:
                if wiersz.startswith("MemAvailable:"):
                    return int(wiersz.split()[1]) // 1024
    except (OSError, ValueError, IndexError):
        return None
    return None


def pamiec_wystarczy() -> bool:
    """Czy można uruchomić kolejny proces CLI bez zagrożenia pamięci serwera (brak odczytu = tak)."""
    wolne = pamiec_dostepna_mb()
    return wolne is None or wolne >= PAMIEC_REZERWA_MB


def sciezka_zuzycia(etap: str, srodowisko) -> str:
    """Dziennik zużycia instancji. Staging dziedziczy plik bazowy produkcji (EnvironmentFile), więc ścieżka
    spoza jego LEXARENA_ENGINE_KATALOG_DANYCH wraca do własnego katalogu: wspólny plik mieszał biegi i przepisywał cudze wiersze."""
    dane = srodowisko.get("LEXARENA_ENGINE_KATALOG_DANYCH", staging.KATALOG_DANYCH_DOMYSLNY).rstrip("/") or "/"
    domyslna = os.path.join(dane, "zuzycie-kont.jsonl")
    sciezka = srodowisko.get("LEXARENA_ENGINE_ZUZYCIE", domyslna)
    if etap == "staging" and sciezka and os.path.dirname(os.path.abspath(sciezka)) != os.path.abspath(dane):
        print("%s zuzycie_poza_katalogiem_staging %s -> %s" % (NAZWA_USLUGI, sciezka, domyslna), flush=True)
        return domyslna
    return sciezka


def domyslne_zuzycie_inne(etap: str, korzen: str = KORZEN_PROJEKTU) -> list:
    """Dzienniki zużycia pozostałych instancji na tych samych kontach: drugi etap LexAreny i oba etapy LexAI Pro."""
    dane = os.path.join(korzen, "environments")
    lexarena = {"production": os.path.join(dane, "staging", "data", "lexarena"), "staging": os.path.join(dane, "production", "data", "lexarena")}
    wspolne = [os.path.join(dane, "production", "data", "engine"), os.path.join(dane, "production", "data", "engine", "staging"),
               os.path.join(dane, "staging", "data", "engine")]
    return [os.path.join(k, "zuzycie-kont.jsonl") for k in [lexarena.get(etap, lexarena["production"])] + wspolne]


ZUZYCIE_PLIK = sciezka_zuzycia(staging.ETAP, os.environ)
zuzycie = konta.ZuzycieKont(ZUZYCIE_PLIK)
ZUZYCIE_INNE = [s.strip() for s in os.environ.get("LEXARENA_ENGINE_ZUZYCIE_INNE", ",".join(domyslne_zuzycie_inne(staging.ETAP))).split(",")
                if s.strip() and os.path.abspath(s.strip()) != os.path.abspath(ZUZYCIE_PLIK or "/")]
# Okno obciążenia konta przy wyborze: limit sesji abonamentu liczy się w oknach 5-godzinnych.
OKNO_OBCIAZENIA_S = int(os.environ.get("LEXARENA_ENGINE_OKNO_OBCIAZENIA", "18000"))


def obciazenie_konta(profil: str) -> float:
    return zuzycie.czas(os.path.basename(profil), OKNO_OBCIAZENIA_S)


# Pula bez slotów (sloty_na_konto = 0): ograniczają ją wyłącznie cooldowns kont i pamięć serwera.
pula = konta.PulaSlotow(PROFILE, PROFILE_REZERWA, 0, 1,
                        lambda profil: _limity.get(profil, 0) > time.time(),
                        zamek=_zamek_profilu, zajete=_zajete, obciazenie=obciazenie_konta,
                        pamiec_wystarczy=pamiec_wystarczy)


def _zastosuj_cooldowns(zrodla_cooldown: list) -> list:
    """Przedłuża cooldowns kont według podanych źródeł ({konto: (koniec, powód)}); zwraca nazwy kont, których cooldown się zmieniła."""
    teraz = time.time()
    zmienione = []
    with _zamek_profilu:
        for profil in WSZYSTKIE_PROFILE:
            for cooldowns in zrodla_cooldown:
                koniec, powod = cooldowns.get(os.path.basename(profil), (0, ""))
                if koniec > max(teraz, _limity.get(profil, 0)):
                    _limity[profil], _powody[profil] = koniec, powod
                    if os.path.basename(profil) not in zmienione:
                        zmienione.append(os.path.basename(profil))
    for profil in WSZYSTKIE_PROFILE:
        if os.path.basename(profil) in zmienione:
            print("%s cooldown_przywrocona konto=%s do=%s" % (
                NAZWA_USLUGI, os.path.basename(profil), time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(_limity[profil]))), flush=True)
    return zmienione


def przywroc_cooldowns() -> int:
    """Cooldowns sprzed restartu (własny dziennik zużycia i dzienniki ZUZYCIE_INNE) wracają do rotacji."""
    teraz = time.time()
    return len(_zastosuj_cooldowns([zuzycie.cooldowns()] + [konta.cooldowns_z_pliku(p, teraz) for p in ZUZYCIE_INNE]))


_odczytane_dzienniki: dict[str, tuple] = {}


def odswiez_cooldowns() -> int:
    """Cooldowns z cudzych dzienników (LexAI Pro, drugi etap LexAreny) na wspólnych kontach; wołane co ODSWIEZANIE_COOLDOWN_S.
    Dziennik, który się nie zmienił od ostatniego odczytu, jest pomijany; w dzienniku engine trafia tylko zmiana cooldown."""
    teraz = time.time()
    zrodla_cooldown = []
    for sciezka in ZUZYCIE_INNE:
        try:
            informacja = os.stat(sciezka)
        except OSError:
            continue
        odcisk = (informacja.st_mtime_ns, informacja.st_size)
        if _odczytane_dzienniki.get(sciezka) == odcisk:
            continue
        _odczytane_dzienniki[sciezka] = odcisk
        zrodla_cooldown.append(konta.cooldowns_z_pliku(sciezka, teraz))
    return len(_zastosuj_cooldowns(zrodla_cooldown)) if zrodla_cooldown else 0


def petla_odswiezania(zatrzymaj: threading.Event, okres_s: float = ODSWIEZANIE_COOLDOWN_S) -> None:
    while not zatrzymaj.wait(okres_s):
        try:
            odswiez_cooldowns()
        except Exception as blad:  # noqa: BLE001 — błąd odczytu cudzego dziennika nie zatrzymuje wątku
            print("%s odswiezanie_cooldown_blad %s" % (NAZWA_USLUGI, type(blad).__name__), flush=True)


def uruchom_odswiezanie_cooldown(okres_s: float = ODSWIEZANIE_COOLDOWN_S) -> tuple:
    """Wątek tła odświeżający cooldowns co `okres_s`; zwraca (wątek, zdarzenie zatrzymania)."""
    zatrzymaj = threading.Event()
    watek = threading.Thread(target=petla_odswiezania, args=(zatrzymaj, okres_s), name="odswiezanie-cooldown", daemon=True)
    watek.start()
    return watek, zatrzymaj


_licznik = {"w_toku": 0, "w_kolejce": 0, "wykonane": 0, "bledy": 0, "limit_konta": 0,
            "zrodla_powtorki": 0, "zrodla_naruszenia": 0}
_zamek = threading.Lock()
# Zlecenia przekazane do staging i jeszcze bez odpowiedzi; /stan („w_przekazaniu”) blokuje nimi restart w wydaniu.
_przekazane = {"w_toku": 0}


# Sandbox procesu CLI: model widzi system plików tylko do odczytu, bez danych engine, sekretów /etc/danaco,
# katalogów projektów i innych profili; zapis tylko w ulotnym /tmp. Własna przestrzeń PID odcina /proc procesu engine.
SANDBOX = os.environ.get("LEXARENA_ENGINE_SANDBOX", "bwrap")
BWRAP = os.environ.get("LEXARENA_ENGINE_BWRAP", "/usr/bin/bwrap")
UKRYTE_W_SANDBOX = (
    "/var/lib", "/etc/danaco", "/run", "/tmp", "/home", "/root", "/srv", "/mnt", "/opt",
    "/danaco-server",
    # Konfiguracja zarządzana Claude Code serwera (CLAUDE.md, ustawienia, hooki) nie należy do żadnego agenta.
    "/etc/claude-code",
)
# Konfiguracja CLI w biegu: ulotny katalog w /tmp sandbox, osobny dla każdego biegu (bez profilu konta).
KONFIGURACJA_CLI_W_SANDBOX = "/tmp/konfiguracja-cli"
ODCZYT_W_SANDBOX = ("/run/systemd/resolve",)


def katalogi_cli(polecenie: str) -> list[str]:
    """Katalogi całego łańcucha dowiązań programu CLI (np. …/code-cli/bin/claude-produkcja → …/wersje/2.1.296/claude).
    Ukryte katalogi sandbox zasłaniały cel dowiązania po zmianie układu serwera 07.10.2026 (bwrap: execvp claude)."""
    sciezka = shutil.which(polecenie, path=os.environ.get("PATH", "/usr/local/bin:/usr/bin:/bin"))
    katalogi: list[str] = []
    for _ in range(10):
        if not sciezka:
            break
        katalog = os.path.dirname(os.path.abspath(sciezka))
        if katalog not in katalogi:
            katalogi.append(katalog)
        if not os.path.islink(sciezka):
            break
        cel = os.readlink(sciezka)
        sciezka = cel if os.path.isabs(cel) else os.path.normpath(os.path.join(katalog, cel))
    return katalogi


# Zmienne przekazywane procesowi CLI. Reszta środowiska usługi (LEXARENA_ENGINE_SECRET) nie trafia do modelu.
ZMIENNE_CLI = ("PATH", "LANG", "LC_ALL", "LC_CTYPE", "TZ", "PYTHONUNBUFFERED")


def srodowisko_cli(profil: str, katalog_roboczy: str, zmienne_config: dict) -> dict:
    """Środowisko procesu CLI z białej listy i zmiennych config Code CLI (izolacja kontekstu fabrycznego: CLAUDE.md, pamięć,
    skille i agenci wbudowani) plus token jednego profilu. Profil konta jest tylko do odczytu (token); katalog konfiguracji
    CLI i HOME leżą w katalogu roboczym LexAreny, a w sandbox bwrap zastępuje je ulotny /tmp."""
    srodowisko = {k: v for k, v in os.environ.items() if k in ZMIENNE_CLI}
    srodowisko.update(zmienne_config)
    srodowisko.setdefault("PATH", "/usr/local/bin:/usr/bin:/bin")
    srodowisko["CLAUDE_CONFIG_DIR"] = os.path.join(katalog_roboczy, "konfiguracja-cli")
    srodowisko["HOME"] = katalog_roboczy
    plik_tokenu = os.path.join(profil, "oauth-token")
    if os.path.isfile(plik_tokenu):
        with open(plik_tokenu, encoding="utf-8") as f:
            srodowisko["CLAUDE_CODE_OAUTH_TOKEN"] = f.read().strip()
    return srodowisko


def polecenie_w_sandbox(polecenie: list, agent_config: types.SimpleNamespace, config: code_cli_config.PolecenieConfig) -> list:
    """Polecenie CLI owinięte w bwrap. agent_config = agent, którego katalog (prompt) jest jedynym widocznym agent_config;
    config = jego konfiguracja Code CLI (ustawienia widoczne tylko do odczytu, program z łańcuchem dowiązań).
    Profil konta nie jest montowany: token idzie zmienną, konfiguracja CLI jest ulotna, katalog roboczy to ulotny /tmp."""
    if SANDBOX != "bwrap":
        return polecenie
    if not os.path.isfile(BWRAP):
        raise RuntimeError("brak_sandbox: " + BWRAP)
    w = [BWRAP, "--die-with-parent", "--unshare-pid", "--unshare-ipc", "--unshare-uts",
         "--unshare-cgroup-try", "--ro-bind", "/", "/", "--dev", "/dev", "--proc", "/proc"]
    for sciezka in UKRYTE_W_SANDBOX:
        # Dowiązanie (np. /danaco-server/danaco-cache -> /danaco-server/...) nie przyjmie tmpfs; jego cel jest ukryty osobno.
        if os.path.isdir(sciezka) and not os.path.islink(sciezka):
            w += ["--tmpfs", sciezka]
    # Program config i silnik z przedrostka (program startu sesji, 17.10.2026): łańcuch dowiązań każdego z nich.
    katalogi = dict.fromkeys(k for program in config.programy for k in katalogi_cli(program))
    for sciezka in ODCZYT_W_SANDBOX + tuple(katalogi):
        w += ["--ro-bind-try", sciezka, sciezka]
    for sciezka in (agent_config.katalog, config.katalog):
        if sciezka and os.path.exists(sciezka):
            w += ["--ro-bind", sciezka, sciezka]
    w += ["--setenv", "CLAUDE_CONFIG_DIR", KONFIGURACJA_CLI_W_SANDBOX, "--setenv", "HOME", "/tmp", "--chdir", "/tmp", "--"]
    return w + polecenie


_SKROTY = ("art", "ust", "par", "nr", "tj", "np", "pkt", "zd", "poz", "sygn", "lit")


def _bez_markdown(tekst: str) -> str:
    # Model bywa używa markdown (**pogrubienie**, *kursywa*, nagłówki), a interfejs renderuje czysty tekst.
    tekst = re.sub(r"\*\*(.+?)\*\*", r"\1", tekst)
    tekst = re.sub(r"(?<!\w)\*(.+?)\*(?!\w)", r"\1", tekst)
    tekst = re.sub(r"(?m)^\s{0,3}#{1,6}\s*", "", tekst)
    return tekst.replace("`", "")


def _zamyka_zdanie(tekst: str, i: int) -> bool:
    # Kropka na pozycji i kończy zdanie tylko jeśli nie jest częścią skrótu (art., ust., np.).
    if tekst[i] in "!?":
        return True
    poprz = tekst[:i].rsplit(" ", 1)[-1].strip("(„\"'„”").lower()
    return poprz not in _SKROTY


def przytnij_runde(tekst: str, limit: int) -> str:
    """Odpowiedź rundy bez markdown, z zachowanymi liniami ról; długa jest ucinana na końcu zdania."""
    linie = [_bez_markdown(" ".join(l.split())) for l in (tekst or "").splitlines()]
    tekst = "\n".join(l for l in linie if l)
    if len(tekst) <= limit:
        return tekst
    tekst = tekst[:limit]
    for i in range(len(tekst) - 1, 39, -1):
        if tekst[i] in ".!?" and _zamyka_zdanie(tekst, i):
            return tekst[:i + 1]
    return re.sub(r"[ ,;:\-„„]+$", "", tekst) + "…"


def odpowiedz_kroku(krok: str, surowa: str) -> str:
    """Runda: tekst z liniami ról. Ocena i skrypt: blok od pierwszego „{” do ostatniego „}” (bez bloku kodu)."""
    if krok == "runda":
        return przytnij_runde(surowa, LIMIT_ZNAKOW_RUNDY)
    start, koniec = surowa.find("{"), surowa.rfind("}")
    return surowa[start:koniec + 1].strip() if 0 <= start < koniec else ""


def _bieg_modelu(krok: str, konfiguracja: code_cli_config.PolecenieConfig, wejscie: str, koniec: float) -> dict:
    """Jeden bieg modelu kroku `krok` na koncie z puli. Odmowa dostawcy (limit, konto) odstawia konto i bieg idzie na kolejne;
    czekanie na pamięć i kolejne próby mieszczą się w budżecie do `koniec` (czas monotoniczny)."""
    agent_config = AGENT_CONFIGS[krok]
    polecenie_bazowe = [*konfiguracja.poczatek_biegu(wejscie), *argumenty_agenta(agent_config, konfiguracja)]
    kod_odmowy, proby = "", 0
    while True:
        reszta = koniec - time.monotonic()
        if reszta < MIN_BIEGU_S:
            return {"ok": False, "kod": kod_odmowy or "przekroczony_czas"}
        with _zamek:
            _licznik["w_kolejce"] += 1
        try:
            miejsce = pula.zajmij(False, "", min(CZEKANIE_PAMIECI_S, max(0.0, reszta - MIN_BIEGU_S)))
        except konta.BrakMiejsca as brak:
            if kod_odmowy:
                return {"ok": False, "kod": kod_odmowy}
            return {"ok": False, "kod": "limit_konta" if brak.powod == "cooldown" else "brak_slotu"}
        finally:
            with _zamek:
                _licznik["w_kolejce"] -= 1
        profil = miejsce.profil
        limit_s = koniec - time.monotonic()
        if limit_s < MIN_BIEGU_S:
            miejsce.zwolnij()
            return {"ok": False, "kod": kod_odmowy or "przekroczony_czas"}
        try:
            polecenie = polecenie_w_sandbox(list(polecenie_bazowe), agent_config, konfiguracja)
        except RuntimeError as blad:
            miejsce.zwolnij()
            return {"ok": False, "kod": "brak_sandbox", "opis": str(blad)[:200]}
        konto = os.path.basename(profil)
        start = time.time()
        try:
            proces = subprocess.run(
                polecenie, cwd=KATALOG_PRACY, env=srodowisko_cli(profil, KATALOG_PRACY, konfiguracja.zmienne_biegu()),
                stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=limit_s)
        except subprocess.TimeoutExpired:
            zuzycie.bieg(konto, "przerwany", limit_s, "lexarena", krok)
            return {"ok": False, "kod": "przekroczony_czas", "czas_ms": int(limit_s * 1000)}
        finally:
            miejsce.zwolnij()
        czas_ms = int((time.time() - start) * 1000)
        surowe = (proces.stdout or "") + (proces.stderr or "")
        odmowa = _odmowa(proces, surowe)
        zuzycie.bieg(konto, odmowa or ("blad" if proces.returncode != 0 else "ok"), czas_ms / 1000, "lexarena", krok)
        if odmowa:
            if odmowa == "limit":
                oznacz_limit(profil, surowe)
            else:
                oznacz_konto(profil, surowe)
            kod_odmowy = "limit_konta" if odmowa == "limit" else "brak_autoryzacji"
            proby += 1
            if proby > len(WSZYSTKIE_PROFILE):
                return {"ok": False, "kod": kod_odmowy}
            continue
        if proces.returncode != 0:
            return {"ok": False, "kod": "blad_cli", "opis": surowe.strip()[:300], "czas_ms": czas_ms}
        try:
            tekst = str(json.loads(proces.stdout).get("result") or "").strip()
        except (json.JSONDecodeError, AttributeError):
            tekst = (proces.stdout or "").strip()
        return {"ok": True, "tekst": tekst, "czas_ms": czas_ms, "konto": konto}


def uwaga_o_zrodlach(naruszenia: list) -> str:
    """Dopisek do wejścia powtórzonego biegu: wskazuje sygnatury spoza źródeł z poprzedniej odpowiedzi."""
    lista = ", ".join(sorted({" ".join(n.split()) for n in naruszenia})[:5])
    return ("UWAGA: poprzednia odpowiedź zawierała sygnatury spoza sekcji ŹRÓDŁA Z LEX (" + lista + "). "
            "Sygnatury i tezy orzeczeń powołujesz wyłącznie ze źródeł, dosłownie; gdy źródeł brak, nie podajesz żadnej sygnatury. "
            "Zapisz odpowiedź ponownie w wymaganym formacie.")


def wykonaj_krok(krok: str, dane: dict) -> dict:
    """Runda, ocena albo skrypt: wejście z pełnej pamięci sesji, bieg modelu, kontrola sygnatur (jedna powtórka biegu,
    potem wycięcie). Cały krok mieści się w limicie czasu config (limity.czas_s), który liczymy od wejścia do tej funkcji."""
    start = time.monotonic()
    brief = str(dane.get("brief") or "").strip()
    if len(brief) < 20:
        return {"ok": False, "kod": "brak_opisu"}
    kategoria = str(dane.get("kategoria") or "")
    if kategoria not in KATEGORIE:
        return {"ok": False, "kod": "zla_kategoria"}
    try:
        konfiguracja = config_agenta()
    except code_cli_config.BladConfig as blad:
        return blad_config(blad)
    if not konfiguracja.limit_czasu_s:
        return blad_config(code_cli_config.BladConfig(f"config {konfiguracja.nazwa} nie ustala limitu czasu (limity.czas_s)"))
    koniec = start + konfiguracja.limit_czasu_s
    zrodla_sesji = sesja.normalizuj_zrodla(dane.get("zrodla"))
    lista = sesja.wpisy(dane.get("transkrypt"))
    dozwolone = walidacja_zrodel.dozwolone(
        zrodla_sesji["orzeczenia"], brief, *[t for r, t in lista if r == "uzytkownik"], str(dane.get("odpowiedz") or ""))
    uwaga, odpowiedz, konto, naruszenia = "", "", "", []
    for proba in (1, 2):
        wejscie = sesja.wejscie(krok, dane, KATEGORIE[kategoria], MAKS_PRZEBIEG_ZNAKI, uwaga)
        bieg = _bieg_modelu(krok, konfiguracja, wejscie, koniec)
        if not bieg["ok"]:
            if odpowiedz:
                break  # powtórka nie wyszła: zostaje pierwsza odpowiedź, z wyciętymi sygnaturami
            return bieg
        nowa = odpowiedz_kroku(krok, bieg["tekst"])
        if not nowa:
            if odpowiedz:
                break
            return {"ok": False, "kod": "pusta_odpowiedz", "czas_ms": bieg["czas_ms"]}
        odpowiedz, konto = nowa, bieg["konto"]
        naruszenia = walidacja_zrodel.naruszenia(odpowiedz, dozwolone)
        if not naruszenia or proba == 2 or koniec - time.monotonic() < MIN_POWTORKI_S:
            break
        with _zamek:
            _licznik["zrodla_powtorki"] += 1
        uwaga = uwaga_o_zrodlach(naruszenia)
    wyciete = 0
    if naruszenia:
        odpowiedz, lista_wycietych = walidacja_zrodel.przetworz(odpowiedz, dozwolone)
        wyciete = len(lista_wycietych)
        with _zamek:
            _licznik["zrodla_naruszenia"] += wyciete
        if not odpowiedz.strip():
            return {"ok": False, "kod": "pusta_odpowiedz", "czas_ms": int((time.monotonic() - start) * 1000)}
    wynik = {"ok": True, "odpowiedz": odpowiedz, "czas_ms": int((time.monotonic() - start) * 1000),
             "model": konfiguracja.model, "konto": konto}
    if krok == "skrypt":
        wynik["zrodla_naruszenia"] = wyciete
    return wynik


def wykonaj_zrodla(dane: dict) -> dict:
    """Źródła sesji z LEX (bez modelu i bez Code CLI); niedostępność bazy nie jest błędem — wraca w polu `brak`."""
    brief = str(dane.get("brief") or "").strip()
    if len(brief) < 20:
        return {"ok": False, "kod": "brak_opisu"}
    kategoria = str(dane.get("kategoria") or "")
    if kategoria not in KATEGORIE:
        return {"ok": False, "kod": "zla_kategoria"}
    return {"ok": True, "zrodla": zrodla.pobierz(kategoria, brief)}


def dlugosc_tresci(naglowki) -> int:
    """Content-Length jako liczba; -1 dla wartości nienumerycznej (odpowiedź 400/413)."""
    try:
        return int(naglowki.get("Content-Length") or 0)
    except ValueError:
        return -1


def _znacznik_sesji(dane: dict) -> str:
    return re.sub(r"[^A-Za-z0-9-]", "", str(dane.get("sesja_id") or ""))[:8] or "-"


KODY_WEJSCIA = ("brak_opisu", "zla_kategoria", "zly_json")
TRASY = {"/zrodla": "zrodla", "/runda": "runda", "/ocena": "ocena", "/skrypt": "skrypt"}


class Obsluga(BaseHTTPRequestHandler):
    server_version = "DanacoEkancelariaLexArena/1.0"

    def log_message(self, format, *args):
        print("lexarena %s - %s" % (self.address_string(), format % args), flush=True)

    def _odpowiedz(self, kod: int, ladunek: dict):
        tresc = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def _upowazniony(self) -> bool:
        podany = self.headers.get(NAGLOWEK_SEKRETU, "")
        return bool(SEKRET) and hmac.compare_digest(podany, SEKRET)

    def do_GET(self):
        if self.path != "/stan":
            self._odpowiedz(404, {"ok": False, "kod": "nieznana_sciezka"})
            return
        with _zamek:
            stan = dict(_licznik)
            w_przekazaniu = _przekazane["w_toku"]
        self._odpowiedz(200, {
            "ok": True, "usluga": NAZWA_USLUGI, "release": staging.release(KATALOG), "etap": staging.ETAP,
            "licznik": stan, "profile": stan_profili(), "sloty": pula.stan(), "config": stan_config(),
            "agents": {n: os.path.isfile(z.prompt) for n, z in AGENT_CONFIGS.items()},
            "lex": {"proxy_przepisow": zrodla.LEX_URL},
            "podlaczenie_staging": staging.podlaczenie() if staging.ETAP != "staging" else None,
            "w_przekazaniu": w_przekazaniu,
        })

    def _do_staging(self, podlaczenie: dict):
        """Zlecenie produkcji obsługuje staging (chwilowe podłączenie); odpowiedź oznaczona polem staging."""
        if not self._upowazniony():
            self._odpowiedz(401, {"ok": False, "kod": "brak_upowaznienia"})
            return
        dlugosc = dlugosc_tresci(self.headers)
        if dlugosc <= 0 or dlugosc > MAKS_ZADANIE_B:
            self._odpowiedz(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        with _zamek:
            _przekazane["w_toku"] += 1
        try:
            kod, ladunek = staging.przekaz(self.path, self.rfile.read(dlugosc), SEKRET, staging.LIMIT_PRZEKAZANIA_S)
        finally:
            with _zamek:
                _przekazane["w_toku"] -= 1
        ladunek["staging"] = {"release": podlaczenie.get("release")}
        print(f"staging {self.path} kod={kod} release={podlaczenie.get("release")}", flush=True)
        self._odpowiedz(kod, ladunek)

    def do_POST(self):
        sciezka = self.path
        krok = TRASY.get(sciezka)
        if not krok:
            self._odpowiedz(404, {"ok": False, "kod": "nieznana_sciezka"})
            return
        podlaczenie = staging.przekazac(sciezka)
        if podlaczenie:
            self._do_staging(podlaczenie)
            return
        if not self._upowazniony():
            self._odpowiedz(401, {"ok": False, "kod": "brak_upowaznienia"})
            return
        dlugosc = dlugosc_tresci(self.headers)
        if dlugosc <= 0 or dlugosc > MAKS_ZADANIE_B:
            self._odpowiedz(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        try:
            dane = json.loads(self.rfile.read(dlugosc))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._odpowiedz(400, {"ok": False, "kod": "zly_json"})
            return
        if not isinstance(dane, dict):
            self._odpowiedz(400, {"ok": False, "kod": "zly_json"})
            return
        with _zamek:
            _licznik["w_toku"] += 1
        try:
            wynik = wykonaj_zrodla(dane) if krok == "zrodla" else wykonaj_krok(krok, dane)
        except Exception as blad:  # noqa: BLE001 — każdy błąd ma wrócić kontraktem; typ błędu bez treści sesji
            wynik = {"ok": False, "kod": "blad_engine", "opis": type(blad).__name__}
        with _zamek:
            _licznik["w_toku"] -= 1
            if wynik.get("ok"):
                _licznik["wykonane"] += 1
            elif wynik.get("kod") == "limit_konta":
                _licznik["limit_konta"] += 1
            else:
                _licznik["bledy"] += 1
        print("%s krok=%s sesja=%s wynik=%s czas_ms=%s konto=%s" % (
            NAZWA_USLUGI, krok, _znacznik_sesji(dane), "ok" if wynik.get("ok") else wynik.get("kod"),
            wynik.get("czas_ms", "-"), wynik.get("konto", "-")), flush=True)
        self._odpowiedz(200 if wynik.get("ok") else (400 if wynik.get("kod") in KODY_WEJSCIA else 503), wynik)


def main():
    if not SEKRET:
        raise SystemExit("Brak LEXARENA_ENGINE_SECRET — usługa nie startuje.")
    if not PROFILE:
        raise SystemExit("Brak LEXARENA_ENGINE_PROFILE (katalogi profili kont modelu) — usługa nie startuje.")
    # Katalog roboczy i dziennik zużycia: tylko konto usługi.
    os.umask(0o077)
    os.makedirs(KATALOG_PRACY, mode=0o700, exist_ok=True)
    print("%s zuzycie_wczytane zdarzen=%d" % (NAZWA_USLUGI, zuzycie.wczytaj()), flush=True)
    przywroc_cooldowns()
    uruchom_odswiezanie_cooldown()
    serwer = ThreadingHTTPServer((ADRES, PORT), Obsluga)
    print(f"{NAZWA_USLUGI}: nasłuch {ADRES}:{PORT}, etap {staging.ETAP}, konta {len(PROFILE)}", flush=True)
    serwer.serve_forever()


if __name__ == "__main__":
    main()
