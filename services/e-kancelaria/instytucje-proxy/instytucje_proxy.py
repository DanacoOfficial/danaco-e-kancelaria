#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Proxy repozytorium instytucji e-kancelaria.app: Next.js (SSR) -> API instytucji (127.0.0.1:8772).

Wzorzec: przepisy_proxy.py (strefa przepisow). Nasluch wylacznie 127.0.0.1:3400 —
wola go tylko serwer aplikacji. Biala lista czynnosci (wylacznie odczyt), semafor
ograniczajacy rownoleglosc, limity czasu, token w naglowku X-Danaco-Instytucje-Token.
Odpowiedz zawsze w kopercie {"ok": bool, "dane": ..., "kod": ...}.

Instalacja: jednostka danaco-e-kancelaria-instytucje-proxy.service uruchamia ten plik z repozytorium,
konfiguracja /etc/danaco/secrets/e-kancelaria-app/ekancelaria-instytucje-proxy.env (PROXY_TOKEN).
"""

import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ADRES = os.environ.get("PROXY_ADRES", "127.0.0.1")
PORT = int(os.environ.get("PROXY_PORT", "3400"))
API = os.environ.get("PROXY_API", "http://127.0.0.1:8772")
TOKEN = os.environ.get("PROXY_TOKEN", "")
# Bez stałego limitu równoległości i bez kolejki (decyzja właściciela 12.10.2026, rejestr § 14 pkt 1).
# Współbieżność zapytań porządkuje sam serwer API instytucji: ma własną przepustkę (DANACO_SZUKAJ_RUCH)
# i kolejkę połączeń w gnieździe (request_queue_size 128), więc proxy nie dubluje jej semaforem. Proxy przyjmuje
# żądanie, gdy serwer ma wolną pamięć (MemAvailable ≥ PROXY_PAMIEC_REZERWA_MB), jak services/e-kancelaria/analysis-proxy/analysis_proxy.py.
PAMIEC_REZERWA_MB = int(os.environ.get("PROXY_PAMIEC_REZERWA_MB", "1024"))
# Limit CAŁKOWITY żądania (INT-07-04): oczekiwanie na semafor i odpowiedź API. Klient
# (aplikacja/src/lib/instytucje.ts) musi czekać dłużej niż ten limit, inaczej zdrowa, wolniejsza
# odpowiedź proxy przychodzi po przerwaniu i wygląda jak awaria.
LIMIT_S = float(os.environ.get("PROXY_LIMIT_S", "8"))
MIN_NA_API_S = 1.0
MAKS_CIALO = 8_000

# Biala lista: czynnosc -> sciezka API. Wszystko jest odczytem po kluczu / indeksie.
CZYNNOSCI = {
    "zdrowie": "/zdrowie",
    "stan": "/stan",
    "szukaj": "/szukaj",
    "jednostka": "/jednostka",
    "wydzialy": "/wydzialy",
    "wlasciwosc": "/wlasciwosc",
    "komornicy": "/komornicy",
    "przegladaj": "/przegladaj",
    "slowniki": "/slowniki",
}


def pamiec_wystarczy() -> bool:
    """Czy serwer ma wolną pamięć na kolejne żądanie (brak odczytu /proc/meminfo = tak)."""
    try:
        with open("/proc/meminfo", encoding="ascii") as plik:
            for wiersz in plik:
                if wiersz.startswith("MemAvailable:"):
                    return int(wiersz.split()[1]) // 1024 >= PAMIEC_REZERWA_MB
    except (OSError, ValueError, IndexError):
        return True
    return True


class Obsluga(BaseHTTPRequestHandler):
    server_version = "DanacoLexInstytucjeProxy/1.0"

    def log_message(self, format, *args):
        print("instytucje-proxy %s - %s" % (self.address_string(), format % args), flush=True)

    def _odp(self, kod, ladunek):
        tresc = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def _czynnosc(self):
        czesci = urllib.parse.urlsplit(self.path)
        return czesci.path.strip("/").split("/")[-1], czesci.query

    def do_GET(self):
        czynnosc, zapytanie = self._czynnosc()
        if czynnosc not in CZYNNOSCI:
            self._odp(404, {"ok": False, "kod": "nieznana_sciezka"})
            return
        dane = {k: v[0] for k, v in urllib.parse.parse_qs(zapytanie).items()}
        self._przekaz(czynnosc, dane)

    def do_POST(self):
        czynnosc, _ = self._czynnosc()
        if czynnosc not in CZYNNOSCI:
            self._odp(404, {"ok": False, "kod": "poza_biala_lista"})
            return
        try:
            dlugosc = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            dlugosc = -1
        # Nienumeryczny albo ujemny Content-Length konczyl watek wyjatkiem (BEZ-7).
        if dlugosc < 0 or dlugosc > MAKS_CIALO:
            self._odp(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        try:
            dane = json.loads(self.rfile.read(dlugosc) or b"{}")
            if not isinstance(dane, dict):
                raise ValueError
        except ValueError:
            self._odp(400, {"ok": False, "kod": "zly_json"})
            return
        self._przekaz(czynnosc, dane)

    def _przekaz(self, czynnosc, dane):
        sciezka = CZYNNOSCI[czynnosc]
        koniec = time.monotonic() + LIMIT_S
        if not pamiec_wystarczy():
            self._odp(503, {"ok": False, "kod": "api_obciazone"})
            return
        try:
            naglowki = {"X-Danaco-Instytucje-Token": TOKEN, "User-Agent": "danaco-instytucje-proxy"}
            if czynnosc in ("zdrowie", "stan"):
                zad = urllib.request.Request(f"{API}{sciezka}", headers=naglowki)
            else:
                naglowki["Content-Type"] = "application/json"
                zad = urllib.request.Request(f"{API}{sciezka}", data=json.dumps(dane).encode("utf-8"),
                                             headers=naglowki, method="POST")
            with urllib.request.urlopen(zad, timeout=max(MIN_NA_API_S, koniec - time.monotonic())) as o:
                self._odp(200, {"ok": True, "dane": json.loads(o.read())})
        except urllib.error.HTTPError as blad:
            przyczyna = None
            try:
                przyczyna = json.loads(blad.read().decode("utf-8")).get("przyczyna")
            except Exception:
                pass
            kod = "nie_znaleziono" if blad.code == 404 else ("zle_zapytanie" if blad.code == 400 else "api_odrzucilo")
            self._odp(blad.code, {"ok": False, "kod": kod, "przyczyna": przyczyna})
        except ValueError:
            self._odp(502, {"ok": False, "kod": "zla_odpowiedz_api"})
        except Exception:
            self._odp(504, {"ok": False, "kod": "przekroczony_czas"})


def main():
    if not TOKEN:
        raise SystemExit("Brak PROXY_TOKEN — usluga nie startuje.")
    serwer = ThreadingHTTPServer((ADRES, PORT), Obsluga)
    print(f"instytucje-proxy: {ADRES}:{PORT} -> {API}, rezerwa pamieci {PAMIEC_REZERWA_MB} MiB, limit {LIMIT_S:.0f} s", flush=True)
    serwer.serve_forever()


if __name__ == "__main__":
    main()
