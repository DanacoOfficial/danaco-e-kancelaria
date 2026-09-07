#!/usr/bin/env python3
"""Zbieracz statystyk ruchu e-kancelaria.app.

Czyta dzienniki nginx i zapisuje dobowe podsumowania do pliku JSON, ktory
czyta aplikacja. Aplikacja nie dostaje dostepu do dziennikow systemowych —
czyta wylacznie gotowe podsumowanie, bez adresow IP i bez tresci zapytan.

Uruchamiany z zegara co 15 minut. Danaco Core CRS.
"""
import gzip
import hashlib
import json
import os
import re
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone

import glob as _glob


def _dzienniki():
    # Kolejnosc bez znaczenia — kazdy wiersz niesie wlasny znacznik czasu.
    # Glob obejmuje .log, .log.1 oraz skompresowane .log.N.gz z retencji nginx.
    return sorted(_glob.glob("/var/log/nginx/e-kancelaria.access.log*"))


DZIENNIKI = _dzienniki()
WYNIK = "/srv/danaco/e-kancelaria/serwis/statystyki/dzienne.json"
DNI_WSTECZ = int(os.environ.get("STAT_DNI", "30"))
# Sol dla skrotu adresu IP: liczymy unikalnych odwiedzajacych, nie chcemy
# przechowywac adresow. Sol z pliku, zeby skrotu nie dalo sie odwrocic slownikiem.
PLIK_SOLI = "/srv/danaco/e-kancelaria/serwis/statystyki/.sol"

WZORZEC = re.compile(
    r'^(?P<ip>\S+) \S+ \S+ \[(?P<czas>[^\]]+)\] "(?P<metoda>[A-Z]+) (?P<sciezka>[^ "]*)[^"]*" '
    r'(?P<kod>\d{3}) (?P<bajty>\d+|-) "(?P<odsylajacy>[^"]*)" "(?P<klient>[^"]*)"(?: rt=(?P<czas_odp>[\d.]+))?'
)

BOT = re.compile(
    r"bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|curl|wget|python-|"
    r"go-http|java/|libwww|scrapy|semrush|ahrefs|mj12|dotbot|petalbot|yandex|"
    r"uptime|monitor|pingdom|danacoaudyt|danacokontrola",
    re.I,
)
ZASOB = re.compile(r"^/(_next/|favicon|apple-icon|og-image|robots\.txt|sitemap|.*\.(png|jpg|jpeg|webp|svg|ico|css|js|woff2?|txt|xml))", re.I)


def sol() -> bytes:
    os.makedirs(os.path.dirname(PLIK_SOLI), exist_ok=True)
    if not os.path.isfile(PLIK_SOLI):
        with open(PLIK_SOLI, "wb") as f:
            f.write(os.urandom(32))
        os.chmod(PLIK_SOLI, 0o600)
    with open(PLIK_SOLI, "rb") as f:
        return f.read()


def wiersze():
    for sciezka in DZIENNIKI:
        if not os.path.isfile(sciezka):
            continue
        otworz = gzip.open if sciezka.endswith(".gz") else open
        try:
            with otworz(sciezka, "rt", encoding="utf-8", errors="ignore") as f:
                for w in f:
                    yield w
        except OSError:
            continue


def main() -> int:
    SOL = sol()
    granica = datetime.now(timezone.utc) - timedelta(days=DNI_WSTECZ)

    dni = defaultdict(lambda: {
        "odslony": 0, "boty": 0, "zasoby": 0,
        "bledy_4xx": 0, "bledy_5xx": 0,
        "goscie": set(), "czas_suma": 0.0, "czas_ile": 0,
    })
    strony = defaultdict(int)
    bledy_sciezki = defaultdict(int)
    odsylajacy = defaultdict(int)
    lejek = defaultdict(lambda: defaultdict(int))

    for w in wiersze():
        m = WZORZEC.match(w)
        if not m:
            continue
        try:
            czas = datetime.strptime(m.group("czas"), "%d/%b/%Y:%H:%M:%S %z")
        except ValueError:
            continue
        if czas < granica:
            continue
        dzien = czas.strftime("%Y-%m-%d")
        d = dni[dzien]
        sciezka = m.group("sciezka").split("?")[0][:200]
        kod = int(m.group("kod"))
        klient = m.group("klient")

        if ZASOB.match(sciezka):
            d["zasoby"] += 1
            continue
        if BOT.search(klient):
            d["boty"] += 1
            continue

        d["odslony"] += 1
        d["goscie"].add(hashlib.blake2b(SOL + m.group("ip").encode(), digest_size=8).hexdigest())
        if 400 <= kod < 500:
            d["bledy_4xx"] += 1
            bledy_sciezki["%d %s" % (kod, sciezka)] += 1
        elif kod >= 500:
            d["bledy_5xx"] += 1
            bledy_sciezki["%d %s" % (kod, sciezka)] += 1

        if m.group("czas_odp"):
            try:
                d["czas_suma"] += float(m.group("czas_odp"))
                d["czas_ile"] += 1
            except ValueError:
                pass

        if not sciezka.startswith("/api/"):
            strony[sciezka] += 1

        # Lejek: wejscie na formularz i probe zaplaty widac po sciezkach.
        if sciezka == "/zgloszenie":
            lejek[dzien]["formularz"] += 1
        elif sciezka == "/cennik":
            lejek[dzien]["cennik"] += 1
        elif sciezka.startswith("/wynik/"):
            lejek[dzien]["wynik"] += 1
        elif sciezka == "/api/stripe/checkout":
            lejek[dzien]["kasa" if kod == 200 else "kasa_blad"] += 1

        odsyl = m.group("odsylajacy")
        if odsyl and odsyl != "-" and "e-kancelaria.app" not in odsyl:
            odsylajacy[odsyl[:120]] += 1

    wynik = {
        "wygenerowano": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "dni": [],
        "top_strony": sorted(strony.items(), key=lambda x: -x[1])[:20],
        "top_bledy": sorted(bledy_sciezki.items(), key=lambda x: -x[1])[:20],
        "top_odsylajacy": sorted(odsylajacy.items(), key=lambda x: -x[1])[:15],
    }
    for dzien in sorted(dni):
        d = dni[dzien]
        wynik["dni"].append({
            "dzien": dzien,
            "odslony": d["odslony"],
            "goscie": len(d["goscie"]),
            "boty": d["boty"],
            "zasoby": d["zasoby"],
            "bledy_4xx": d["bledy_4xx"],
            "bledy_5xx": d["bledy_5xx"],
            "sredni_czas_ms": round(1000 * d["czas_suma"] / d["czas_ile"]) if d["czas_ile"] else None,
            "lejek": dict(lejek.get(dzien, {})),
        })

    os.makedirs(os.path.dirname(WYNIK), exist_ok=True)
    tymczasowy = WYNIK + ".tmp"
    with open(tymczasowy, "w", encoding="utf-8") as f:
        json.dump(wynik, f, ensure_ascii=False)
    os.replace(tymczasowy, WYNIK)
    os.chmod(WYNIK, 0o644)
    print("statystyki: %d dni, %d stron, %d rodzajow bledow" % (
        len(wynik["dni"]), len(wynik["top_strony"]), len(wynik["top_bledy"])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
