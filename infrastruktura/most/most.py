#!/usr/bin/env python3
"""Most e-kancelaria.app: publiczny wywolujacy -> silnik Claude Code CLI w tunelu.

Wejscie chronione podpisem HMAC-SHA256 (ten sam schemat, co most Next -> Worker).
Wyjscie idzie wylacznie na adres tunelu WireGuard.
"""

import base64
import hashlib
import hmac
import json
import os
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ADRES = os.environ.get("MOST_ADRES", "127.0.0.1")
PORT = int(os.environ.get("MOST_PORT", "3100"))
SEKRET_WEJSCIA = os.environ.get("MOST_SEKRET", "")
SILNIK_URL = os.environ.get("MOST_SILNIK_URL", "http://127.0.0.1:8792")
SILNIK_SEKRET = os.environ.get("MOST_SILNIK_SEKRET", "")
# Obejmuje czas w kolejce silnika i sam bieg; bieg ogranicza silnik (SILNIK_LIMIT_CZASU).
LIMIT_CZASU_S = int(os.environ.get("MOST_LIMIT_CZASU", "7200"))
DRYF_S = int(os.environ.get("MOST_DRYF", "300"))
DZIENNIK = os.environ.get("MOST_DZIENNIK", "/danaco-services/logs/e-kancelaria-app/production/mosty/ekancelaria-most.log")
# Rozdzial dwoch uslug AI (P-9, § 5.2): ten most obsluguje ANALIZE PRAWNA.
# Wyszukiwarka idzie osobnym mostem (3200) i pisze do osobnego dziennika.
USLUGA = os.environ.get("MOST_USLUGA", "analiza")
# Oddzwonienie: analiza trwa dluzej niz zniesie polaczenie wychodzace z Workera
# (Cloudflare zrywa subzadanie po ~100 s), wiec zlecenie konczy sie od razu,
# a gotowy wynik most odsyla sam pod adres Workera.
WORKER_SEKRET = os.environ.get("MOST_WORKER_SEKRET", "")
ODDZWON_URL = os.environ.get("MOST_ODDZWON_URL", "https://api.e-kancelaria.app")
ODDZWON_LIMIT_S = int(os.environ.get("MOST_ODDZWON_LIMIT", "30"))
# Dokumenty klienta: Worker podaje w zleceniu same metadane, tresc most pobiera
# z /internal/plik/<klucz> i przekazuje silnikowi w base64 (lacze lokalne).
PLIK_MAX_B = int(os.environ.get("MOST_PLIK_MAX", str(20 * 1024 * 1024)))
PLIKI_MAX_B = int(os.environ.get("MOST_PLIKI_MAX", str(60 * 1024 * 1024)))
PLIK_LIMIT_S = int(os.environ.get("MOST_PLIK_LIMIT", "60"))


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


# Zlecenia przyjęte i jeszcze nieoddzwonione (czekają w kolejce silnika albo się liczą),
# po jednym wpisie na sprawę. Worker pyta o nie przed uznaniem braku oddzwonienia za
# nieudany bieg: kolejka przy dwóch równoległych biegach potrafi przekroczyć próg strażnika.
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


def stan_zlecenia(sprawa: str) -> dict:
    with _zamek_w_toku:
        wpis = _w_toku.get(sprawa)
        if not wpis:
            return {"w_toku": False, "od_s": None, "zlecen": 0}
        return {"w_toku": True, "od_s": int(time.time() - wpis["od"]), "zlecen": wpis["zlecen"]}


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
    server_version = "DanacoEkancelariaMost/1.0"

    def log_message(self, format, *args):
        print("most %s - %s" % (self.address_string(), format % args), flush=True)

    def _odpowiedz(self, kod: int, ladunek: dict):
        tresc = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(tresc)))
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.end_headers()
        self.wfile.write(tresc)

    def do_GET(self):
        if self.path.rstrip("/") in ("/silnik/stan", "/stan"):
            self._odpowiedz(200, {"ok": True, "usluga": "ekancelaria-most"})
            return
        self._odpowiedz(404, {"ok": False, "kod": "nieznana_sciezka"})

    def _przekaz(self, cel: str, limit_s: int, max_ladunek: int = 20_000):
        dlugosc = dlugosc_tresci(self.headers)
        if dlugosc <= 0 or dlugosc > max_ladunek:
            self._odpowiedz(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        cialo = self.rfile.read(dlugosc)
        if not podpis_zgodny(self.headers, cialo):
            zapisz(f"{cel} odrzucone: zly podpis")
            self._odpowiedz(401, {"ok": False, "kod": "brak_upowaznienia"})
            return
        zadanie = urllib.request.Request(
            f"{SILNIK_URL}{cel}", data=cialo,
            headers={"Content-Type": "application/json",
                     "X-Silnik-Sekret": SILNIK_SEKRET},
            method="POST")
        start = time.time()
        try:
            with urllib.request.urlopen(zadanie, timeout=limit_s) as odp:
                kod, tresc = odp.status, odp.read()
        except urllib.error.HTTPError as blad:
            kod, tresc = blad.code, blad.read()
        except Exception as blad:  # noqa: BLE001 — kazdy blad ma wrocic kontraktem
            zapisz(f"{cel} blad mostu: {blad}")
            self._odpowiedz(504, {"ok": False, "kod": "silnik_nieosiagalny"})
            return
        czas_ms = int((time.time() - start) * 1000)
        try:
            ladunek = json.loads(tresc)
        except json.JSONDecodeError:
            ladunek = {"ok": False, "kod": "zla_odpowiedz_silnika"}
        ladunek["czas_mostu_ms"] = czas_ms
        zapisz(f"{cel} kod={kod} czas_ms={czas_ms}")
        self._odpowiedz(kod, ladunek)

    def _stan_sprawy(self):
        """POST /silnik/sprawa {"sprawa_id": ...}: czy most trzyma zlecenie tej sprawy (podpisane jak zlecenie)."""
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
        sciezka = self.path.rstrip("/")
        if sciezka in ("/silnik/sprawa", "/sprawa"):
            self._stan_sprawy()
            return
        if sciezka in ("/silnik/asystent", "/asystent"):
            self._przekaz("/asystent", 60)
            return
        if sciezka in ("/silnik/poczta", "/poczta"):
            self._przekaz("/poczta", 60, 100_000)
            return
        if sciezka not in ("/silnik/analiza", "/analiza", "/silnik/zlec", "/zlec"):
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

        if sciezka in ("/silnik/zlec", "/zlec"):
            try:
                sprawa = (json.loads(cialo) or {}).get("sprawa_id") or ""
            except json.JSONDecodeError:
                self._odpowiedz(400, {"ok": False, "kod": "zle_zadanie"})
                return
            if not sprawa:
                self._odpowiedz(400, {"ok": False, "kod": "brak_sprawy"})
                return
            if not WORKER_SEKRET:
                self._odpowiedz(500, {"ok": False, "kod": "brak_sekretu_oddzwonienia"})
                return
            # Wpis powstaje przed odpowiedzią 202, żeby Worker nie zastał luki między zleceniem a pierwszym pytaniem.
            zacznij_zlecenie(sprawa)
            threading.Thread(target=watek_zlecenia, args=(cialo, sprawa), daemon=True).start()
            zapisz(f"zlecenie przyjete sprawa={sprawa}")
            self._odpowiedz(202, {"ok": True, "kod": "przyjete", "sprawa_id": sprawa})
            return

        kod, ladunek, czas_ms = wywolaj_silnik(cialo)
        ladunek["czas_mostu_ms"] = czas_ms
        zapisz(f"analiza kod={kod} czas_ms={czas_ms} sprawa={ladunek.get('sprawa_id')}")
        self._odpowiedz(kod, ladunek)


def pobierz_plik(klucz: str) -> bytes:
    """Tresc jednego dokumentu z Workera; trzy proby, limit rozmiaru."""
    adres = f"{ODDZWON_URL}/internal/plik/{urllib.request.quote(klucz, safe='/')}"
    ostatni = None
    for proba in range(1, 4):
        try:
            zadanie = urllib.request.Request(adres, headers={
                "X-Worker-Secret": WORKER_SEKRET, "User-Agent": "DanacoEkancelariaMost/1.0"})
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
                plik["blad"] = "brak_sekretu_mostu"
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


def wywolaj_silnik(cialo: bytes):
    """Synchroniczne wywolanie silnika. Zwraca (kod HTTP, ladunek, czas w ms)."""
    cialo = dolacz_pliki(cialo)
    zadanie = urllib.request.Request(
        f"{SILNIK_URL}/analiza",
        data=cialo,
        headers={"Content-Type": "application/json", "X-Silnik-Sekret": SILNIK_SEKRET},
        method="POST",
    )
    start = time.time()
    try:
        with urllib.request.urlopen(zadanie, timeout=LIMIT_CZASU_S) as odp:
            kod, tresc = odp.status, odp.read()
    except urllib.error.HTTPError as blad:
        kod, tresc = blad.code, blad.read()
    except Exception as blad:  # noqa: BLE001 — kazdy blad ma wrocic kontraktem
        zapisz(f"blad mostu: {blad}")
        return 504, {"ok": False, "kod": "silnik_nieosiagalny"}, int((time.time() - start) * 1000)
    czas_ms = int((time.time() - start) * 1000)
    try:
        ladunek = json.loads(tresc)
    except json.JSONDecodeError:
        ladunek = {"ok": False, "kod": "zla_odpowiedz_silnika"}
    return kod, ladunek, czas_ms


def wykonaj_i_oddzwon(cialo: bytes, sprawa: str) -> None:
    """Liczy analize w tle i odsyla wynik do Workera. Blad tez jest odsylany."""
    kod, ladunek, czas_ms = wywolaj_silnik(cialo)
    ladunek["czas_mostu_ms"] = czas_ms
    zapisz(f"oddzwonienie sprawa={sprawa} kod={kod} czas_ms={czas_ms}")
    dane = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
    adres = f"{ODDZWON_URL}/wynik-cli/{sprawa}"
    for proba in range(1, 4):
        try:
            zadanie = urllib.request.Request(
                adres,
                data=dane,
                headers={
                    "Content-Type": "application/json",
                    "X-Worker-Secret": WORKER_SEKRET,
                    # Domyslna sygnatura urllib jest blokowana przez Cloudflare (blad 1010).
                    "User-Agent": "DanacoEkancelariaMost/1.0",
                },
                method="POST",
            )
            with urllib.request.urlopen(zadanie, timeout=ODDZWON_LIMIT_S) as odp:
                zapisz(f"oddzwonienie dostarczone sprawa={sprawa} kod={odp.status}")
                return
        except urllib.error.HTTPError as blad:
            # 401 = rozjazd MOST_WORKER_SEKRET z WORKER_SECRET; 4xx nie ponawiamy.
            zapisz(f"oddzwonienie odrzucone ({proba}/3) sprawa={sprawa} kod={blad.code}")
            if 400 <= blad.code < 500 and blad.code not in (408, 429):
                return
            time.sleep(2 * proba)
        except Exception as blad:  # noqa: BLE001
            zapisz(f"oddzwonienie nieudane ({proba}/3) sprawa={sprawa}: {blad}")
            time.sleep(2 * proba)


def watek_zlecenia(cialo: bytes, sprawa: str) -> None:
    try:
        wykonaj_i_oddzwon(cialo, sprawa)
    finally:
        zakoncz_zlecenie(sprawa)


def main():
    if not SEKRET_WEJSCIA or not SILNIK_SEKRET:
        raise SystemExit("Brak MOST_SEKRET lub MOST_SILNIK_SEKRET — usluga nie startuje.")
    if not WORKER_SEKRET:
        print("UWAGA: brak MOST_WORKER_SEKRET — tryb oddzwonienia nieczynny", flush=True)
    serwer = ThreadingHTTPServer((ADRES, PORT), Obsluga)
    print(f"most e-kancelaria ({USLUGA}): nasluch {ADRES}:{PORT} -> {SILNIK_URL}", flush=True)
    zapisz(f"start port={PORT} silnik={SILNIK_URL}")
    serwer.serve_forever()


if __name__ == "__main__":
    main()
