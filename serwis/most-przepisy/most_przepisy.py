#!/usr/bin/env python3
"""Most strefy przepisow e-kancelaria.app: Next.js (SSR) -> API bazy prawa LEX.

Nasluch wylacznie 127.0.0.1 — wola go tylko serwer aplikacji. Biala lista
czynnosci: przepuszcza wylacznie odczyt przepisow i orzecznictwa, nigdy
punktow zapisujacych dane. Semafor ogranicza obciazenie bazy produkcyjnej.
"""

import json
import os
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ADRES = os.environ.get("MOST_ADRES", "127.0.0.1")
PORT = int(os.environ.get("MOST_PORT", "3200"))
API = os.environ.get("MOST_API", "http://10.66.0.2:8761")
KLUCZ = os.environ.get("MOST_KLUCZ", "")
LIMIT_ROWNOLEGLE = int(os.environ.get("MOST_ROWNOLEGLE", "4"))
# Limity czasu 8/25 s (bylo 3/6 s): mediana wyszukiwania w API LEX to ~5,5 s, a odczyt
# przepisu pod obciazeniem bazy przekraczal 3 s — most odpowiadal 504, choc API konczylo
# prace (naprawy po audycie LEX 05.09.2026, poz. 4.1). Bramka API czeka do 30 s.
LIMIT_SZYBKI_S = float(os.environ.get("MOST_LIMIT_SZYBKI", "8"))
LIMIT_SZUKAJ_S = float(os.environ.get("MOST_LIMIT_SZUKAJ", "25"))

# Biala lista: czynnosc -> (sciezka API, limit czasu). Nic poza nia nie przechodzi.
CZYNNOSCI = {
    "artykul":     ("/artykul", LIMIT_SZYBKI_S),
    "metryka":     ("/aktualnosc", LIMIT_SZYBKI_S),
    "komentarz":   ("/komentarz", LIMIT_SZYBKI_S),
    "orzeczenie":  ("/eksport", LIMIT_SZYBKI_S),
    "orzeczenie_pelne": ("/orzeczenie", LIMIT_SZYBKI_S),
    "orzecznictwo":("/orzecznictwo", LIMIT_SZUKAJ_S),
    "szukaj":      ("/szukaj", LIMIT_SZUKAJ_S),
    "pakiet":      ("/pakiet", LIMIT_SZUKAJ_S),
    "stan":        ("/stan", LIMIT_SZYBKI_S),
    # Linia orzecznicza (SPEC wyszukiwarki 11.2, 05.09.2026): graf cytowan liczony
    # na zywo dla frazy. Obie trasy sa wylacznie odczytem, jak reszta bialej listy.
    "linia_orzecznicza": ("/linia_orzecznicza", LIMIT_SZUKAJ_S),
    "cytowane_przez":    ("/cytowane_przez", LIMIT_SZUKAJ_S),
}

_bramka = threading.BoundedSemaphore(LIMIT_ROWNOLEGLE)


class Obsluga(BaseHTTPRequestHandler):
    server_version = "DanacoMostPrzepisy/1.0"

    def log_message(self, format, *args):
        print("most-przepisy %s - %s" % (self.address_string(), format % args), flush=True)

    def _odp(self, kod, ladunek):
        tresc = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def do_GET(self):
        if self.path.rstrip("/") == "/stan":
            self._przekaz("stan", {})
        else:
            self._odp(404, {"ok": False, "kod": "nieznana_sciezka"})

    def do_POST(self):
        czynnosc = self.path.strip("/").split("/")[-1]
        if czynnosc not in CZYNNOSCI:
            self._odp(404, {"ok": False, "kod": "poza_bialą_listą"})
            return
        dlugosc = int(self.headers.get("Content-Length") or 0)
        if dlugosc > 20_000:
            self._odp(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        try:
            dane = json.loads(self.rfile.read(dlugosc) or b"{}")
        except json.JSONDecodeError:
            self._odp(400, {"ok": False, "kod": "zly_json"})
            return
        self._przekaz(czynnosc, dane)

    def _przekaz(self, czynnosc, dane):
        sciezka, limit = CZYNNOSCI[czynnosc]
        if not _bramka.acquire(blocking=True, timeout=8):
            self._odp(503, {"ok": False, "kod": "baza_obciazona"})
            return
        try:
            zad = urllib.request.Request(
                f"{API}{sciezka}",
                data=json.dumps(dane).encode("utf-8"),
                headers={"Content-Type": "application/json",
                         "X-Danaco-Klucz": KLUCZ,
                         "User-Agent": "danaco-most-przepisy"},
                method="POST" if czynnosc != "stan" else "GET",
            )
            if czynnosc == "stan":
                zad = urllib.request.Request(f"{API}/stan",
                                             headers={"X-Danaco-Klucz": KLUCZ,
                                                      "User-Agent": "danaco-most-przepisy"})
            with urllib.request.urlopen(zad, timeout=limit) as o:
                self._odp(o.status, {"ok": True, "dane": json.loads(o.read())})
        except urllib.error.HTTPError as blad:
            self._odp(blad.code, {"ok": False, "kod": "api_odrzucilo"})
        except Exception:
            self._odp(504, {"ok": False, "kod": "przekroczony_czas"})
        finally:
            _bramka.release()


def main():
    if not KLUCZ:
        raise SystemExit("Brak MOST_KLUCZ — usluga nie startuje.")
    serwer = ThreadingHTTPServer((ADRES, PORT), Obsluga)
    print(f"most przepisow: {ADRES}:{PORT} -> {API}, rownolegle {LIMIT_ROWNOLEGLE}", flush=True)
    serwer.serve_forever()


if __name__ == "__main__":
    main()
