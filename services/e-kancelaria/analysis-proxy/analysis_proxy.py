#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Proxy e-kancelaria.app: publiczny wywolujacy -> engine Claude Code CLI w tunelu.

Wejscie chronione podpisem HMAC-SHA256 (ten sam schemat, co proxy Next -> Worker).
Wyjscie idzie wylacznie na adres tunelu WireGuard.
"""

import base64
import hashlib
import hmac
import json
import os
import re
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ADRES = os.environ.get("PROXY_ADRES", "127.0.0.1")
PORT = int(os.environ.get("PROXY_PORT", "3100"))
SEKRET_WEJSCIA = os.environ.get("PROXY_SECRET", "")
ENGINE_URL = os.environ.get("PROXY_ENGINE_URL", "http://127.0.0.1:8792")
ENGINE_SECRET = os.environ.get("PROXY_ENGINE_SECRET", "")
# Osobny engine LexArena (arena wielu agentów, własny sekret i własny port); Worker woła go przez /engine/lexarena/*.
LEXARENA_ENGINE_URL = os.environ.get("PROXY_LEXARENA_ENGINE_URL", "http://127.0.0.1:8798")
LEXARENA_ENGINE_SECRET = os.environ.get("PROXY_LEXARENA_ENGINE_SECRET", "")
LEXARENA_ENGINE_MAX_LADUNEK = 300_000
LEXARENA_ENGINE_LIMIT_S = 60
LEXARENA_ENGINE_ZRODLA_LIMIT_S = 55
LEXARENA_ENGINE_TRASY = {"zrodla": LEXARENA_ENGINE_ZRODLA_LIMIT_S, "runda": LEXARENA_ENGINE_LIMIT_S,
                  "ocena": LEXARENA_ENGINE_LIMIT_S, "skrypt": LEXARENA_ENGINE_LIMIT_S}
# Obejmuje czas w kolejce engine i sam bieg; bieg ogranicza engine (ENGINE_LIMIT_CZASU).
LIMIT_CZASU_S = int(os.environ.get("PROXY_LIMIT_CZASU", "7200"))
DRYF_S = int(os.environ.get("PROXY_DRYF", "300"))
DZIENNIK = os.environ.get("PROXY_DZIENNIK", "/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/proxy/ekancelaria-analysis-proxy.log")
# Rozdzial dwoch uslug AI (P-9, § 5.2): ten proxy obsluguje ANALIZE PRAWNA.
# Wyszukiwarka idzie osobnym proxy (3200) i pisze do osobnego dziennika.
USLUGA = os.environ.get("PROXY_USLUGA", "analiza")
# Oddzwonienie: analiza trwa dluzej niz zniesie polaczenie wychodzace z Workera
# (Cloudflare zrywa subzadanie po ~100 s), wiec zlecenie konczy sie od razu,
# a gotowy wynik proxy odsyla sam pod adres Workera.
WORKER_SEKRET = os.environ.get("PROXY_WORKER_SECRET", "")
ODDZWON_URL = os.environ.get("PROXY_ODDZWON_URL", "https://api.e-kancelaria.app")
ODDZWON_LIMIT_S = int(os.environ.get("PROXY_ODDZWON_LIMIT", "30"))
# Dokumenty klienta: Worker podaje w zleceniu same metadane, tresc proxy pobiera
# z /internal/plik/<klucz> i przekazuje engine w base64 (lacze lokalne).
PLIK_MAX_B = int(os.environ.get("PROXY_PLIK_MAX", str(20 * 1024 * 1024)))
PLIKI_MAX_B = int(os.environ.get("PROXY_PLIKI_MAX", str(60 * 1024 * 1024)))
PLIK_LIMIT_S = int(os.environ.get("PROXY_PLIK_LIMIT", "60"))
# Trwały stan proxy (INT-07-01): zlecenia przyjęte (przed odpowiedzią 202) i wyniki czekające na doręczenie
# przeżywają restart i dłuższą niedostępność Workera. Pusta wartość = tryb bez zapisu (tylko pamięć procesu).
KATALOG_STANU = os.environ.get("PROXY_KATALOG_STANU", "/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/analysis-proxy")
PONOWIENIE_S = int(os.environ.get("PROXY_PONOWIENIE", "60"))
DOSTAWA_MAKS_S = int(os.environ.get("PROXY_DOSTAWA_MAKS", str(48 * 3600)))
# Bez limitu liczby zleceń (decyzja właściciela 12.10.2026; PROXY_ROWNOLEGLE_PLIKI i PROXY_MAKS_OCZEKUJACYCH
# nie są czytane). Jedyną granicą jest pamięć serwera: zlecenie z dokumentami trzyma ich treść (do 60 MiB,
# ok. 80 MiB w base64), więc nowe zlecenie przyjmujemy i dokumenty pobieramy, gdy wolnej pamięci
# (MemAvailable) jest co najmniej PAMIEC_REZERWA_MB.
PAMIEC_REZERWA_MB = int(os.environ.get("PROXY_PAMIEC_REZERWA_MB", "2048"))


def pamiec_wystarczy() -> bool:
    """Czy serwer ma wolną pamięć na kolejne zlecenie (brak odczytu /proc/meminfo = tak)."""
    try:
        with open("/proc/meminfo", encoding="ascii") as plik:
            for wiersz in plik:
                if wiersz.startswith("MemAvailable:"):
                    return int(wiersz.split()[1]) // 1024 >= PAMIEC_REZERWA_MB
    except (OSError, ValueError, IndexError):
        return True
    return True


# Podpisy przyjete w oknie DRYF_S (BEZ-7): powtorka tego samego zadania jest odrzucana.
# Worker podpisuje kazde zlecenie i kazde ponowienie od nowa (swiezy znacznik czasu).
_uzyte_podpisy: dict = {}
_zamek_podpisow = threading.Lock()


def _pierwsze_uzycie(podpis: str) -> bool:
    teraz = time.time()
    with _zamek_podpisow:
        for stary in [k for k, v in _uzyte_podpisy.items() if v < teraz]:
            del _uzyte_podpisy[stary]
        if podpis in _uzyte_podpisy:
            return False
        _uzyte_podpisy[podpis] = teraz + 2 * DRYF_S + 1
        return True


# Zlecenia przyjęte i jeszcze nieoddzwonione (czekają w kolejce engine albo się liczą),
# po jednym wpisie na sprawę. Worker pyta o nie przed uznaniem braku oddzwonienia za
# nieudany bieg: kolejka przy dwóch równoległych biegach potrafi przekroczyć próg monitor.
_w_toku: dict = {}
_zamek_w_toku = threading.Lock()


def zacznij_zlecenie(sprawa: str) -> None:
    with _zamek_w_toku:
        wpis = _w_toku.setdefault(sprawa, {"od": time.time(), "zlecen": 0})
        wpis["zlecen"] += 1


def zakoncz_zlecenie(sprawa: str) -> None:
    with _zamek_w_toku:
        wpis = _w_toku.get(sprawa)
        if not wpis:
            return
        wpis["zlecen"] -= 1
        if wpis["zlecen"] <= 0:
            del _w_toku[sprawa]


def zlecen_w_toku() -> int:
    with _zamek_w_toku:
        return sum(w["zlecen"] for w in _w_toku.values())


# Wyniki gotowe, które czekają na doręczenie do Workera (sprawa -> czas wyniku). Monitor Workera widzi je
# jako zlecenie w toku: wynik jest policzony, a brak oddzwonienia nie jest nieudanym biegiem.
_dostawy: dict = {}


def stan_zlecenia(sprawa: str) -> dict:
    with _zamek_w_toku:
        wpis = _w_toku.get(sprawa)
        if not wpis:
            od = _dostawy.get(sprawa)
            if od is not None:
                return {"w_toku": True, "od_s": int(time.time() - od), "zlecen": 0, "dostawa": True}
            return {"w_toku": False, "od_s": None, "zlecen": 0}
        return {"w_toku": True, "od_s": int(time.time() - wpis["od"]), "zlecen": wpis["zlecen"]}


def _katalog(nazwa: str):
    """Podkatalog stanu (0700) albo None w trybie bez zapisu albo przy braku uprawnień."""
    if not KATALOG_STANU:
        return None
    sciezka = os.path.join(KATALOG_STANU, nazwa)
    try:
        os.makedirs(sciezka, mode=0o700, exist_ok=True)
    except OSError:
        return None
    return sciezka


def _bezpieczna(tekst) -> str:
    return re.sub(r"[^A-Za-z0-9-]", "", str(tekst or ""))[:64] or "bez-id"


def _zapisz_json(sciezka: str, dane: dict) -> bool:
    """Zapis atomowy (plik tymczasowy i rename) z prawami 0600: dane klienta."""
    tymczasowy = sciezka + ".tmp"
    try:
        uchwyt = os.open(tymczasowy, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(uchwyt, "w", encoding="utf-8") as f:
            json.dump(dane, f, ensure_ascii=False)
        os.replace(tymczasowy, sciezka)
        return True
    except OSError as blad:
        zapisz(f"blad zapisu stanu {os.path.basename(sciezka)}: {blad}")
        return False


def _usun(sciezka) -> None:
    if sciezka:
        try:
            os.remove(sciezka)
        except OSError:
            pass


def dlugosc_tresci(naglowki) -> int:
    """Content-Length jako liczba; -1 dla wartosci nienumerycznej (odpowiedz 413)."""
    try:
        return int(naglowki.get("Content-Length") or 0)
    except ValueError:
        return -1


def podpis_zgodny(naglowki, cialo: bytes) -> bool:
    if not SEKRET_WEJSCIA:
        return False
    znacznik = naglowki.get("X-Worker-Timestamp", "")
    podpis = naglowki.get("X-Worker-Signature", "")
    if not znacznik or not podpis:
        return False
    try:
        czas = int(znacznik)
    except ValueError:
        return False
    if abs(int(time.time()) - czas) > DRYF_S:
        return False
    oczekiwany = hmac.new(
        SEKRET_WEJSCIA.encode("utf-8"),
        f"{znacznik}.".encode("utf-8") + cialo,
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(oczekiwany, podpis):
        return False
    if not _pierwsze_uzycie(podpis):
        zapisz("odrzucone: powtorka podpisu")
        return False
    return True


def zapisz(wiersz: str) -> None:
    try:
        os.makedirs(os.path.dirname(DZIENNIK), exist_ok=True)
        with open(DZIENNIK, "a", encoding="utf-8") as f:
            f.write(f"{time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())} usluga={USLUGA} {wiersz}\n")
    except OSError:
        pass


class Obsluga(BaseHTTPRequestHandler):
    server_version = "DanacoEkancelariaEngineProxy/1.0"

    def log_message(self, format, *args):
        print("proxy %s - %s" % (self.address_string(), format % args), flush=True)

    def _odpowiedz(self, kod: int, ladunek: dict):
        tresc = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(tresc)))
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.end_headers()
        self.wfile.write(tresc)

    def _sciezka_zgodna(self) -> None:
        """Dawny adres /silnik/* (Worker sprzed zmiany nazw 2026-10) obsługujemy jak /engine/* do końca okna wydania;
        alias zostaje usunięty razem z handle /silnik/* w Caddy."""
        if self.path == "/silnik" or self.path.startswith("/silnik/"):
            self.path = "/engine" + self.path[len("/silnik"):]

    def do_GET(self):
        self._sciezka_zgodna()
        if self.path.rstrip("/") in ("/engine/stan", "/stan"):
            self._odpowiedz(200, {"ok": True, "usluga": "ekancelaria-analysis-proxy"})
            return
        if self.path.rstrip("/") == "/engine/lexarena/stan":
            self._stan_lexareny()
            return
        self._odpowiedz(404, {"ok": False, "kod": "nieznana_sciezka"})

    def _stan_lexareny(self):
        """GET /engine/lexarena/stan: /stan engine LexArena bez podpisu (jak /stan engine; bez sekretów)."""
        start = time.time()
        try:
            with urllib.request.urlopen(f"{LEXARENA_ENGINE_URL}/stan", timeout=5) as odp:
                kod, tresc = odp.status, odp.read()
        except urllib.error.HTTPError as blad:
            kod, tresc = blad.code, blad.read()
        except Exception as blad:  # noqa: BLE001 — kazdy blad ma wrocic kontraktem
            zapisz(f"/stan engine=lexarena blad proxy: {blad}")
            self._odpowiedz(504, {"ok": False, "kod": "engine_nieosiagalny"})
            return
        kod, ladunek = koperta_engine(kod, tresc)
        ladunek["czas_proxy_ms"] = int((time.time() - start) * 1000)
        self._odpowiedz(kod, ladunek)

    def _przekaz(self, cel: str, limit_s: int, max_ladunek: int = 20_000, url=None, sekret=None):
        """Podpisane zlecenie Workera -> engine. Domyślnie engine (X-Engine-Secret); z `url` i `sekret`
        engine LexArena (X-Lexarena-Engine-Secret), a wiersze dziennika dostają znacznik engine=lexarena."""
        lexarena = url is not None
        znacznik = " engine=lexarena" if lexarena else ""
        dlugosc = dlugosc_tresci(self.headers)
        if dlugosc <= 0 or dlugosc > max_ladunek:
            self._odpowiedz(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        cialo = self.rfile.read(dlugosc)
        if not podpis_zgodny(self.headers, cialo):
            zapisz(f"{cel}{znacznik} odrzucone: zly podpis")
            self._odpowiedz(401, {"ok": False, "kod": "brak_upowaznienia"})
            return
        if lexarena and not sekret:
            zapisz(f"{cel}{znacznik} brak PROXY_LEXARENA_ENGINE_SECRET")
            self._odpowiedz(503, {"ok": False, "kod": "brak_konfiguracji_lexareny"})
            return
        naglowek = "X-Lexarena-Engine-Secret" if lexarena else "X-Engine-Secret"
        zadanie = urllib.request.Request(
            f"{url if lexarena else ENGINE_URL}{cel}", data=cialo,
            headers={"Content-Type": "application/json",
                     naglowek: sekret if lexarena else ENGINE_SECRET},
            method="POST")
        start = time.time()
        try:
            with urllib.request.urlopen(zadanie, timeout=limit_s) as odp:
                kod, tresc = odp.status, odp.read()
        except urllib.error.HTTPError as blad:
            kod, tresc = blad.code, blad.read()
        except Exception as blad:  # noqa: BLE001 — kazdy blad ma wrocic kontraktem
            zapisz(f"{cel}{znacznik} blad proxy: {type(blad).__name__}")
            self._odpowiedz(504, {"ok": False, "kod": "engine_nieosiagalny"})
            return
        czas_ms = int((time.time() - start) * 1000)
        kod, ladunek = koperta_engine(kod, tresc)
        ladunek["czas_proxy_ms"] = czas_ms
        zapisz(f"{cel}{znacznik} kod={kod} czas_ms={czas_ms}")
        self._odpowiedz(kod, ladunek)

    def _stan_sprawy(self):
        """POST /engine/sprawa {"sprawa_id": ...}: czy proxy trzyma zlecenie tej sprawy (podpisane jak zlecenie)."""
        dlugosc = dlugosc_tresci(self.headers)
        if dlugosc <= 0 or dlugosc > 2_000:
            self._odpowiedz(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        cialo = self.rfile.read(dlugosc)
        if not podpis_zgodny(self.headers, cialo):
            zapisz("/sprawa odrzucone: zly podpis")
            self._odpowiedz(401, {"ok": False, "kod": "brak_upowaznienia"})
            return
        try:
            sprawa = (json.loads(cialo) or {}).get("sprawa_id") or ""
        except (json.JSONDecodeError, AttributeError):
            self._odpowiedz(400, {"ok": False, "kod": "zle_zadanie"})
            return
        if not isinstance(sprawa, str) or not sprawa:
            self._odpowiedz(400, {"ok": False, "kod": "brak_sprawy"})
            return
        self._odpowiedz(200, {"ok": True, "sprawa_id": sprawa, **stan_zlecenia(sprawa)})

    def do_POST(self):
        self._sciezka_zgodna()
        sciezka = self.path.rstrip("/")
        if sciezka in ("/engine/sprawa", "/sprawa"):
            self._stan_sprawy()
            return
        if sciezka.startswith("/engine/lexarena/") and sciezka.rsplit("/", 1)[1] in LEXARENA_ENGINE_TRASY:
            trasa = sciezka.rsplit("/", 1)[1]
            self._przekaz(f"/{trasa}", LEXARENA_ENGINE_TRASY[trasa], LEXARENA_ENGINE_MAX_LADUNEK,
                          url=LEXARENA_ENGINE_URL, sekret=LEXARENA_ENGINE_SECRET)
            return
        if sciezka in ("/engine/asystent", "/asystent"):
            self._przekaz("/asystent", 60)
            return
        if sciezka in ("/engine/poczta", "/poczta"):
            self._przekaz("/poczta", 60, 100_000)
            return
        if sciezka not in ("/engine/analiza", "/analiza", "/engine/zlec", "/zlec"):
            self._odpowiedz(404, {"ok": False, "kod": "nieznana_sciezka"})
            return
        dlugosc = dlugosc_tresci(self.headers)
        if dlugosc <= 0 or dlugosc > 2_000_000:
            self._odpowiedz(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        cialo = self.rfile.read(dlugosc)
        if not podpis_zgodny(self.headers, cialo):
            zapisz("odrzucone: zly podpis")
            self._odpowiedz(401, {"ok": False, "kod": "brak_upowaznienia"})
            return

        if sciezka in ("/engine/zlec", "/zlec"):
            try:
                zlecenie = json.loads(cialo)
            except json.JSONDecodeError:
                self._odpowiedz(400, {"ok": False, "kod": "zle_zadanie"})
                return
            sprawa = zlecenie.get("sprawa_id") if isinstance(zlecenie, dict) else None
            if not sprawa or not isinstance(sprawa, str):
                self._odpowiedz(400, {"ok": False, "kod": "brak_sprawy"})
                return
            if not WORKER_SEKRET:
                self._odpowiedz(500, {"ok": False, "kod": "brak_sekretu_oddzwonienia"})
                return
            # Brak pamięci serwera odrzucamy od razu: Worker ponowi zlecenie, a monitor podejmie sprawę później.
            if not pamiec_wystarczy():
                zapisz(f"zlecenie odrzucone (przeciazenie) sprawa={sprawa}")
                self._odpowiedz(503, {"ok": False, "kod": "przeciazenie"})
                return
            # 202 dopiero po trwałym zapisie zlecenia (INT-07-01): restart proxy nie gubi przyjętej pracy.
            plik = przyjmij_zlecenie(cialo, sprawa, zlecenie.get("proba_id"))
            if plik is False:
                self._odpowiedz(503, {"ok": False, "kod": "brak_zapisu_zlecenia"})
                return
            # Wpis powstaje przed odpowiedzią 202, żeby Worker nie zastał luki między zleceniem a pierwszym pytaniem.
            zacznij_zlecenie(sprawa)
            threading.Thread(target=watek_zlecenia, args=(cialo, sprawa, plik), daemon=True).start()
            zapisz(f"zlecenie przyjete sprawa={sprawa}")
            self._odpowiedz(202, {"ok": True, "kod": "przyjete", "sprawa_id": sprawa})
            return

        kod, ladunek, czas_ms = wywolaj_engine(cialo)
        ladunek["czas_proxy_ms"] = czas_ms
        zapisz(f"analiza kod={kod} czas_ms={czas_ms} sprawa={ladunek.get('sprawa_id')}")
        self._odpowiedz(kod, ladunek)


def pobierz_plik(klucz: str) -> bytes:
    """Tresc jednego dokumentu z Workera; trzy proby, limit rozmiaru."""
    adres = f"{ODDZWON_URL}/internal/plik/{urllib.request.quote(klucz, safe='/')}"
    ostatni = None
    for proba in range(1, 4):
        try:
            zadanie = urllib.request.Request(adres, headers={
                "X-Worker-Secret": WORKER_SEKRET, "User-Agent": "DanacoEkancelariaEngineProxy/1.0"})
            with urllib.request.urlopen(zadanie, timeout=PLIK_LIMIT_S) as odp:
                dane = odp.read(PLIK_MAX_B + 1)
            if len(dane) > PLIK_MAX_B:
                raise ValueError("plik ponad limit")
            return dane
        except urllib.error.HTTPError as blad:
            ostatni = blad
            if 400 <= blad.code < 500 and blad.code not in (408, 429):
                break
        except Exception as blad:  # noqa: BLE001
            ostatni = blad
            if isinstance(blad, ValueError):
                break
        time.sleep(proba)
    raise RuntimeError(str(ostatni)[:200])


def dolacz_pliki(cialo: bytes) -> bytes:
    """Dopisuje do zlecenia tresc dokumentow (tresc_b64) albo opis bledu pobrania."""
    try:
        zlecenie = json.loads(cialo)
    except json.JSONDecodeError:
        return cialo
    pliki = zlecenie.get("pliki") if isinstance(zlecenie, dict) else None
    if not isinstance(pliki, list) or not pliki:
        return cialo
    sprawa = zlecenie.get("sprawa_id") or "?"
    if not WORKER_SEKRET:
        for plik in pliki:
            if isinstance(plik, dict):
                plik["blad"] = "brak_sekretu_proxy"
        return json.dumps(zlecenie, ensure_ascii=False).encode("utf-8")
    lacznie = 0
    for plik in pliki:
        if not isinstance(plik, dict):
            continue
        klucz = str(plik.get("klucz") or "")
        if not klucz.startswith(f"{sprawa}/"):
            plik["blad"] = "zly_klucz"
            continue
        try:
            dane = pobierz_plik(klucz)
        except Exception as blad:  # noqa: BLE001
            plik["blad"] = "pobranie_nieudane"
            zapisz(f"plik nieudany sprawa={sprawa} klucz={klucz[-40:]}: {blad}")
            continue
        if lacznie + len(dane) > PLIKI_MAX_B:
            plik["blad"] = "limit_lacznego_rozmiaru"
            continue
        lacznie += len(dane)
        plik["tresc_b64"] = base64.b64encode(dane).decode("ascii")
    zapisz(f"pliki sprawa={sprawa} liczba={len(pliki)} bajty={lacznie}")
    return json.dumps(zlecenie, ensure_ascii=False).encode("utf-8")


def koperta_engine(kod: int, tresc: bytes):
    """Odpowiedź engine jako (kod, słownik). Poprawny JSON innego typu niż obiekt ([], null, liczba, napis),
    błędny UTF-8 albo JSON jest jednoznacznym błędem 502 doręczanym jak każdy inny (INT-07-06)."""
    try:
        ladunek = json.loads(tresc)
    except (json.JSONDecodeError, UnicodeDecodeError, ValueError):
        ladunek = None
    if not isinstance(ladunek, dict):
        return (502 if 200 <= kod < 300 else kod), {"ok": False, "kod": "zla_odpowiedz_engine"}
    return kod, ladunek


def wywolaj_engine(cialo: bytes):
    """Synchroniczne wywolanie engine. Zwraca (kod HTTP, ladunek, czas w ms).
    Zlecenie z dokumentami czeka tylko na wolną pamięć serwera (bez limitu liczby), a czas proxy liczy się od przyjęcia."""
    start = time.time()
    z_plikami = b'"pliki"' in cialo
    while z_plikami and not pamiec_wystarczy():
        if time.time() - start >= LIMIT_CZASU_S:
            return 503, {"ok": False, "kod": "przeciazenie"}, int((time.time() - start) * 1000)
        time.sleep(1.0)
    zadanie = urllib.request.Request(
        f"{ENGINE_URL}/analiza",
        data=dolacz_pliki(cialo) if z_plikami else cialo,
        headers={"Content-Type": "application/json", "X-Engine-Secret": ENGINE_SECRET},
        method="POST",
    )
    reszta = max(1, LIMIT_CZASU_S - int(time.time() - start))
    try:
        with urllib.request.urlopen(zadanie, timeout=reszta) as odp:
            kod, tresc = odp.status, odp.read()
    except urllib.error.HTTPError as blad:
        kod, tresc = blad.code, blad.read()
    except Exception as blad:  # noqa: BLE001 — kazdy blad ma wrocic kontraktem
        zapisz(f"blad proxy: {blad}")
        return 504, {"ok": False, "kod": "engine_nieosiagalny"}, int((time.time() - start) * 1000)
    czas_ms = int((time.time() - start) * 1000)
    kod, ladunek = koperta_engine(kod, tresc)
    return kod, ladunek, czas_ms


def przyjmij_zlecenie(cialo: bytes, sprawa: str, proba=None):
    """Zapis zlecenia przed 202: ścieżka pliku, None (tryb bez zapisu) albo False (zapis nieudany)."""
    katalog = _katalog("przyjete")
    if katalog is None:
        return None
    sciezka = os.path.join(katalog, f"{_bezpieczna(sprawa)}-{_bezpieczna(proba or uuid_krotki())}.json")
    return sciezka if _zapisz_json(sciezka, {"sprawa": sprawa, "cialo": cialo.decode("utf-8", "replace"),
                                             "przyjete": time.time()}) else False


def uuid_krotki() -> str:
    return hashlib.sha256(os.urandom(16)).hexdigest()[:16]


def dostarcz(sprawa: str, dane: bytes, proby: int) -> str:
    """Doręczenie wyniku do Workera: "dostarczone", "odrzucone" (4xx poza 408/429) albo "nieudane"."""
    adres = f"{ODDZWON_URL}/wynik-cli/{sprawa}"
    for proba in range(1, proby + 1):
        try:
            zadanie = urllib.request.Request(
                adres,
                data=dane,
                headers={
                    "Content-Type": "application/json",
                    "X-Worker-Secret": WORKER_SEKRET,
                    # Domyslna sygnatura urllib jest blokowana przez Cloudflare (blad 1010).
                    "User-Agent": "DanacoEkancelariaEngineProxy/1.0",
                },
                method="POST",
            )
            with urllib.request.urlopen(zadanie, timeout=ODDZWON_LIMIT_S) as odp:
                zapisz(f"oddzwonienie dostarczone sprawa={sprawa} kod={odp.status}")
                return "dostarczone"
        except urllib.error.HTTPError as blad:
            # 401 = rozjazd PROXY_WORKER_SECRET z WORKER_SECRET; 4xx nie ponawiamy.
            zapisz(f"oddzwonienie odrzucone ({proba}/{proby}) sprawa={sprawa} kod={blad.code}")
            if 400 <= blad.code < 500 and blad.code not in (408, 429):
                return "odrzucone"
        except Exception as blad:  # noqa: BLE001
            zapisz(f"oddzwonienie nieudane ({proba}/{proby}) sprawa={sprawa}: {blad}")
        if proba < proby:
            time.sleep(2 * proba)
    return "nieudane"


def _odrzuc(sciezka, sprawa: str, powod: str) -> None:
    """Wynik, którego Worker nie przyjmie: plik do odrzucone/ i wiersz ALARM dla monitor i człowieka."""
    zapisz(f"ALARM oddzwonienie_porzucone sprawa={sprawa} powod={powod}")
    with _zamek_w_toku:
        _dostawy.pop(sprawa, None)
    katalog = _katalog("odrzucone")
    if sciezka and katalog:
        try:
            os.replace(sciezka, os.path.join(katalog, os.path.basename(sciezka)))
        except OSError:
            pass


def wykonaj_i_oddzwon(cialo: bytes, sprawa: str, plik_przyjecia=None) -> None:
    """Liczy analize w tle i odsyla wynik do Workera. Blad tez jest odsylany.
    Wynik trafia do trwałej kolejki doręczeń przed pierwszą próbą (INT-07-01): trzy nieudane próby nie
    porzucają go, tylko zostawiają do ponowienia (ponow_dostawy), także po restarcie proxy."""
    try:
        kod, ladunek, czas_ms = wywolaj_engine(cialo)
    except Exception as blad:  # noqa: BLE001 — niespodziewany błąd też ma wrócić do Workera
        kod, ladunek, czas_ms = 502, {"ok": False, "kod": "blad_proxy", "opis": str(blad)[:200]}, 0
    ladunek["czas_proxy_ms"] = czas_ms
    try:
        zlecenie = json.loads(cialo)
        proba = zlecenie.get("proba_id") if isinstance(zlecenie, dict) else None
    except (json.JSONDecodeError, UnicodeDecodeError):
        proba = None
    if isinstance(proba, str) and proba:
        # Próba z Workera wraca w oddzwonieniu: Worker liczy jedną dostawę na próbę (API-04).
        ladunek["proba_id"] = proba
    zapisz(f"oddzwonienie sprawa={sprawa} kod={kod} czas_ms={czas_ms}")
    dane = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
    katalog = _katalog("dostawy")
    sciezka = None
    if katalog:
        sciezka = os.path.join(katalog, os.path.basename(plik_przyjecia) if plik_przyjecia
                               else f"{_bezpieczna(sprawa)}-{uuid_krotki()}.json")
        teraz = time.time()
        # Pierwsze próby idą od razu; pętla ponowień nie bierze wpisu wcześniej niż za 2 minuty.
        if not _zapisz_json(sciezka, {"sprawa": sprawa, "ladunek": ladunek, "proby": 0, "od": teraz,
                                      "nastepna": teraz + 120}):
            sciezka = None
    with _zamek_w_toku:
        _dostawy[sprawa] = time.time()
    _usun(plik_przyjecia)
    wynik = dostarcz(sprawa, dane, 3)
    if wynik == "dostarczone":
        with _zamek_w_toku:
            _dostawy.pop(sprawa, None)
        _usun(sciezka)
    elif wynik == "odrzucone":
        _odrzuc(sciezka, sprawa, "odrzucone_przez_workera")
    elif sciezka:
        zapisz(f"oddzwonienie odlozone sprawa={sprawa} (ponowienie z kolejki doreczen)")
    else:
        _odrzuc(None, sprawa, "brak_kolejki_doreczen")


def ponow_dostawy(teraz=None) -> int:
    """Jedno przejście kolejki doręczeń: wpisy z minionym terminem dostają jedną próbę; odstęp rośnie do godziny,
    a wpis starszy niż DOSTAWA_MAKS_S trafia do odrzucone/ z alarmem. Zwraca liczbę doręczonych."""
    katalog = _katalog("dostawy")
    if not katalog:
        return 0
    teraz = teraz or time.time()
    dostarczone = 0
    for nazwa in sorted(os.listdir(katalog)):
        if not nazwa.endswith(".json"):
            continue
        sciezka = os.path.join(katalog, nazwa)
        try:
            with open(sciezka, encoding="utf-8") as f:
                wpis = json.load(f)
            sprawa = str(wpis["sprawa"])
        except (OSError, ValueError, KeyError, TypeError):
            continue
        with _zamek_w_toku:
            _dostawy.setdefault(sprawa, float(wpis.get("od") or teraz))
        if float(wpis.get("nastepna") or 0) > teraz:
            continue
        wynik = dostarcz(sprawa, json.dumps(wpis.get("ladunek") or {}, ensure_ascii=False).encode("utf-8"), 1)
        if wynik == "dostarczone":
            dostarczone += 1
            with _zamek_w_toku:
                _dostawy.pop(sprawa, None)
            _usun(sciezka)
        elif wynik == "odrzucone":
            _odrzuc(sciezka, sprawa, "odrzucone_przez_workera")
        elif teraz - float(wpis.get("od") or teraz) > DOSTAWA_MAKS_S:
            _odrzuc(sciezka, sprawa, "termin_doreczenia_minal")
        else:
            wpis["proby"] = int(wpis.get("proby") or 0) + 1
            wpis["nastepna"] = teraz + min(3600, PONOWIENIE_S * 2 ** min(wpis["proby"], 6))
            _zapisz_json(sciezka, wpis)
    return dostarczone


def odtworz_przyjete() -> int:
    """Po restarcie: zlecenia przyjęte i nieskończone wracają do engine (trwający bieg tej sprawy engine
    łączy z ponownym zleceniem, więc praca nie liczy się drugi raz)."""
    katalog = _katalog("przyjete")
    if not katalog:
        return 0
    odtworzone = 0
    for nazwa in sorted(os.listdir(katalog)):
        if not nazwa.endswith(".json"):
            continue
        sciezka = os.path.join(katalog, nazwa)
        try:
            with open(sciezka, encoding="utf-8") as f:
                wpis = json.load(f)
            sprawa, cialo = str(wpis["sprawa"]), str(wpis["cialo"]).encode("utf-8")
        except (OSError, ValueError, KeyError, TypeError):
            continue
        zacznij_zlecenie(sprawa)
        threading.Thread(target=watek_zlecenia, args=(cialo, sprawa, sciezka), daemon=True).start()
        zapisz(f"zlecenie odtworzone po restarcie sprawa={sprawa}")
        odtworzone += 1
    return odtworzone


def petla_dostaw() -> None:
    while True:
        time.sleep(PONOWIENIE_S)
        try:
            ponow_dostawy()
        except Exception as blad:  # noqa: BLE001 — pętla nie może umrzeć
            zapisz(f"blad petli doreczen: {blad}")


def watek_zlecenia(cialo: bytes, sprawa: str, plik_przyjecia=None) -> None:
    try:
        wykonaj_i_oddzwon(cialo, sprawa, plik_przyjecia)
    finally:
        zakoncz_zlecenie(sprawa)


def main():
    if not SEKRET_WEJSCIA or not ENGINE_SECRET:
        raise SystemExit("Brak PROXY_SECRET lub PROXY_ENGINE_SECRET — usluga nie startuje.")
    if not WORKER_SEKRET:
        print("UWAGA: brak PROXY_WORKER_SECRET — tryb oddzwonienia nieczynny", flush=True)
    if KATALOG_STANU and _katalog("dostawy") is None:
        print(f"UWAGA: katalog stanu {KATALOG_STANU} niedostepny — zlecenia i wyniki tylko w pamieci procesu", flush=True)
    ponow_dostawy()
    print(f"proxy e-kancelaria: odtworzone zlecenia po restarcie: {odtworz_przyjete()}", flush=True)
    threading.Thread(target=petla_dostaw, daemon=True).start()
    serwer = ThreadingHTTPServer((ADRES, PORT), Obsluga)
    print(f"proxy e-kancelaria ({USLUGA}): nasluch {ADRES}:{PORT} -> {ENGINE_URL}", flush=True)
    zapisz(f"start port={PORT} engine={ENGINE_URL}")
    serwer.serve_forever()


if __name__ == "__main__":
    main()
