# -*- coding: utf-8 -*-
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Generator dokumentów PDF e-kancelaria.app (127.0.0.1). Przyjmuje wynik analizy, zwraca PDF.

POST /pismo   {"pismo": {...}, "sprawa": {"id", "utworzono"?}, "wynik"?: {...}, "dane_pisma"?: {...}}  → application/pdf
POST /raport  {"wynik": {...}, "sprawa": {"id", "utworzono"?}, "dane_pisma"?: {...}, "tytul"?, "opis_serwisu"?}  → application/pdf
`dane_pisma` = dane stron od klienta: {"klient": {"imie_nazwisko", "adres", "kod_pocztowy", "miejscowosc", "pesel"},
"strona_przeciwna": {"nazwa", "adres"}, "sygnatura"} — wszystko opcjonalne; sąd, sygnaturę i termin bierze też z `wynik.sprawa`.
GET  /stan    stan usługi (bez sekretu)
Każde żądanie POST wymaga nagłówka X-Generator-Sekret zgodnego z GENERATOR_PDF_SEKRET."""
import hmac
import json
import logging
import logging.handlers
import os
import pathlib
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import skladanie  # noqa: E402

MAX_WEJSCIA = 2_000_000
# Bez stałego limitu równoległości (decyzja właściciela 12.10.2026, rejestr § 14 pkt 1). Granicą jest wolna pamięć
# serwera (MemAvailable ≥ rezerwa, jak services/e-kancelaria/analysis-proxy/analysis_proxy.py): skład rusza, gdy pamięci wystarcza; do tego czasu
# żądanie czeka najwyżej CZEKANIE_S sekund, potem dostaje 503 z Retry-After, a witryna ponawia.
PAMIEC_REZERWA_MB = int(os.environ.get("GENERATOR_PDF_PAMIEC_REZERWA_MB", "1024"))
CZEKANIE_S = float(os.environ.get("GENERATOR_PDF_CZEKANIE_S", "120"))


def pamiec_wystarczy():
    """Czy serwer ma wolną pamięć na kolejny skład (brak odczytu /proc/meminfo = tak)."""
    try:
        with open("/proc/meminfo", encoding="ascii") as plik:
            for wiersz in plik:
                if wiersz.startswith("MemAvailable:"):
                    return int(wiersz.split()[1]) // 1024 >= PAMIEC_REZERWA_MB
    except (OSError, ValueError, IndexError):
        return True
    return True


def poczekaj_na_pamiec():
    """True, gdy pamięci wystarcza (od razu albo po oczekiwaniu do CZEKANIE_S); False = przeciążenie."""
    koniec = time.monotonic() + CZEKANIE_S
    while not pamiec_wystarczy():
        if time.monotonic() >= koniec:
            return False
        time.sleep(0.5)
    return True



LOG = logging.getLogger("generator-pdf")
LICZNIK = {"pismo": 0, "raport": 0, "bledy": 0}
START = time.time()


class BladWejscia(ValueError):
    pass


def sekret():
    return os.environ.get("GENERATOR_PDF_SEKRET", "")


def zloz(rodzaj, dane):
    """Dane żądania → (bajty PDF, nazwa pliku). BladWejscia przy brakujących polach."""
    if not isinstance(dane, dict):
        raise BladWejscia("oczekiwano obiektu JSON")
    sprawa = dane.get("sprawa") if isinstance(dane.get("sprawa"), dict) else {}
    if not isinstance(sprawa.get("id"), str) or not sprawa["id"].strip():
        raise BladWejscia("brak sprawa.id")
    wynik = dane.get("wynik") if isinstance(dane.get("wynik"), dict) else None
    dane_pisma = dane.get("dane_pisma") if isinstance(dane.get("dane_pisma"), dict) else None
    if rodzaj == "pismo":
        pismo = dane.get("pismo") if isinstance(dane.get("pismo"), dict) else (wynik or {}).get("pismo")
        if not isinstance(pismo, dict) or not (pismo.get("petitum") or pismo.get("uzasadnienie")):
            raise BladWejscia("brak treści pisma")
        html = skladanie.pismo_html(pismo, sprawa, wynik, dane_pisma)
    else:
        if wynik is None:
            raise BladWejscia("brak wyniku analizy")
        html = skladanie.raport_html(wynik, sprawa, dane_pisma, dane.get("tytul"), dane.get("opis_serwisu"))
    numer = skladanie.numer_dokumentu(sprawa, wynik).replace("/", "-")
    return skladanie.pdf(html), f"{rodzaj}-{numer}.pdf"


class Obsluga(BaseHTTPRequestHandler):
    server_version = "ekancelaria-pdf-generator"

    def log_message(self, fmt, *args):
        LOG.info("%s %s", self.address_string(), fmt % args)

    def _json(self, kod, tresc):
        b = json.dumps(tresc, ensure_ascii=False).encode()
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path.split("?")[0] != "/stan":
            return self._json(404, {"blad": "nie ma takiej ścieżki"})
        self._json(200, {"ok": True, "czas_pracy_s": int(time.time() - START), "licznik": LICZNIK,
                         "sekret_ustawiony": bool(sekret())})

    def do_POST(self):
        rodzaj = self.path.split("?")[0].strip("/")
        if rodzaj not in ("pismo", "raport"):
            return self._json(404, {"blad": "nie ma takiej ścieżki"})
        podany = self.headers.get("X-Generator-Sekret", "")
        if not sekret() or not hmac.compare_digest(podany.encode(), sekret().encode()):
            return self._json(401, {"blad": "brak uprawnień"})
        try:
            dlugosc = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            dlugosc = -1
        if dlugosc <= 0 or dlugosc > MAX_WEJSCIA:
            return self._json(413 if dlugosc > MAX_WEJSCIA else 400, {"blad": "nieprawidłowa długość treści"})
        try:
            dane = json.loads(self.rfile.read(dlugosc))
        except (json.JSONDecodeError, UnicodeDecodeError):
            return self._json(400, {"blad": "nieprawidłowy JSON"})
        if not poczekaj_na_pamiec():
            LOG.warning("skład %s odrzucony: brak wolnej pamięci", rodzaj)
            b = json.dumps({"blad": "serwer przeciążony, spróbuj ponownie"}, ensure_ascii=False).encode()
            self.send_response(503)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Retry-After", "30")
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)
            return
        t0 = time.time()
        try:
            plik, nazwa = zloz(rodzaj, dane)
        except BladWejscia as e:
            return self._json(422, {"blad": str(e)})
        except Exception:  # noqa: BLE001 — każdy błąd składu to 500 z wpisem w dzienniku
            LICZNIK["bledy"] += 1
            LOG.exception("skład %s nieudany", rodzaj)
            return self._json(500, {"blad": "nie udało się złożyć dokumentu"})
        LICZNIK[rodzaj] += 1
        LOG.info("%s: %s, %d B, %.2f s", rodzaj, nazwa, len(plik), time.time() - t0)
        self.send_response(200)
        self.send_header("Content-Type", "application/pdf")
        self.send_header("Content-Length", str(len(plik)))
        self.send_header("X-Nazwa-Pliku", nazwa)
        self.end_headers()
        self.wfile.write(plik)


def main():
    dziennik = os.environ.get("GENERATOR_PDF_DZIENNIK")
    obsluga = [logging.StreamHandler(sys.stdout)]
    if dziennik:
        pathlib.Path(dziennik).parent.mkdir(parents=True, exist_ok=True)
        obsluga.append(logging.handlers.WatchedFileHandler(dziennik, encoding="utf-8"))
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s", handlers=obsluga)
    if len(sekret()) < 32:
        LOG.error("GENERATOR_PDF_SEKRET musi mieć co najmniej 32 znaki")
        sys.exit(2)
    port = int(os.environ.get("GENERATOR_PDF_PORT", "3500"))
    serwer = ThreadingHTTPServer(("127.0.0.1", port), Obsluga)
    LOG.info("generator PDF słucha na 127.0.0.1:%d", port)
    serwer.serve_forever()


if __name__ == "__main__":
    main()
