#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Dobowy licznik zweryfikowanego Googlebota na grupach stron e-kancelaria.app.

Czyta dziennik dostępu Caddy (JSON, także rotowane .gz), bierze wyłącznie żądania z UA Googlebot,
których adres potwierdza odwrotny i prosty DNS (googlebot.com / google.com), i dopisuje wiersze
doby do googlebot-dobowo.tsv. Do kontrole-dobowo.tsv trafiają kontrole z dawnego obserwatora
indeksacji: ?dpl= z kodem poniżej 400 (regresja reguły 410), błędy /apple-icon i żądania z podszytym UA Googlebota.
Do boty-google-dobowo.tsv trafiają kody odpowiedzi dla każdego zweryfikowanego robota Google (Googlebot, AdsBot, Google-InspectionTool i inne);
403, 429 i 5xx u prawdziwego robota oznaczają blokadę (np. po włączeniu proxy Cloudflare) i są liczone osobno.
Bez --dzien liczy WSZYSTKIE brakujące doby (do 14 wstecz) aż do wczoraj, np. po przestoju serwera, i ostrzega o luce;
wiersze liczonej doby zastępują dotychczasowe wiersze tej doby (powtórny bieg nie dubluje doby; SEO-26-8).
Użycie: licznik-googlebota.py [--dziennik WZORZEC] [--wyjscie KATALOG] [--dzien RRRR-MM-DD]
"""
import argparse
import glob
import gzip
import json
import os
import re
import socket
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

LOGI = "/danaco-server/danaco-services/logs/danaco-e-kancelaria/production"
GRUPY = [
    ("przepisy-artykul", re.compile(r"^/przepisy/[^/?]+/art-[^/?]+$")),
    ("przepisy-kodeks", re.compile(r"^/przepisy/[^/?]+$")),
    ("przepisy-hub", re.compile(r"^/przepisy$")),
    ("instytucje", re.compile(r"^/instytucje(/.*)?$")),
    ("porady", re.compile(r"^/porady(/[^/?]+)?$")),
    ("miasta", re.compile(r"^/miasta(/[^/?]+)?$")),
    ("miasto-temat", re.compile(r"^/(rozwod|alimenty|nakaz-zaplaty|windykacja|prawo-pracy|spadki|pisma-procesowe)/[^/?]+$")),
    ("huby-tematow", re.compile(r"^/(rozwod|alimenty|nakaz-zaplaty|windykacja|prawo-pracy|spadki|pisma-procesowe)$")),
    ("strona-glowna", re.compile(r"^/$")),
    ("zasoby", re.compile(r"^/(_next/|favicon|icon|apple-icon|logo|hero-bg|subpage-bg|manifest)")),
    ("roboty-i-mapy", re.compile(r"^/(robots\.txt|sitemap)")),
]
_potwierdzone = {}
# Kolejność ma znaczenie: bardziej szczegółowe nazwy przed ogólnymi.
BOTY_GOOGLE = ["Googlebot-Image", "Googlebot-Video", "Google-InspectionTool", "AdsBot-Google-Mobile", "AdsBot-Google",
               "Mediapartners-Google", "GoogleOther", "Storebot-Google", "Google-Read-Aloud", "FeedFetcher-Google", "Googlebot"]


def rodzina_bota(ua):
    for nazwa in BOTY_GOOGLE:
        if nazwa in ua:
            return nazwa
    return None


def potwierdz(ip):
    if ip not in _potwierdzone:
        try:
            host = socket.gethostbyaddr(ip)[0]
            ok = host.endswith((".googlebot.com", ".google.com")) and ip in socket.gethostbyname_ex(host)[2]
        except OSError:
            ok = False
        _potwierdzone[ip] = ok
    return _potwierdzone[ip]


def grupa(sciezka):
    s = sciezka.split("?")[0].rstrip("/") or "/"
    for nazwa, wz in GRUPY:
        if wz.match(s):
            return nazwa
    return "inne"


def wpisy(wzorzec, od, do):
    """Wpisy dziennika z przedziału [od, do); pomija pliki zamknięte przed początkiem doby."""
    for plik in sorted(glob.glob(wzorzec)):
        if os.path.getmtime(plik) < od:
            continue
        otw = gzip.open if plik.endswith(".gz") else open
        with otw(plik, "rt", encoding="utf-8", errors="replace") as f:
            for l in f:
                try:
                    w = json.loads(l)
                except ValueError:
                    continue
                if od <= w.get("ts", 0) < do:
                    yield w


PLIKI = {
    "googlebot-dobowo.tsv": ["data", "grupa", "pobrania", "unikalne", "przekierowania_3xx", "bledy_4xx_5xx"],
    "boty-google-dobowo.tsv": ["data", "robot", "2xx", "3xx", "4xx", "403", "429", "5xx", "podszyte"],
    "kontrole-dobowo.tsv": ["data", "dpl_ponizej_400", "apple_icon_bledy", "googlebot_podszyty"],
}
# kontrole-dobowo.tsv ma jeden wiersz na każdą policzoną dobę (także z zerem żądań), więc wyznacza doby policzone.
PLIK_DOB = "kontrole-dobowo.tsv"
OKNO_NADRABIANIA = 14


def scal(tresc, naglowek, wiersze_dob):
    """Nowa treść pliku TSV: wiersze liczonych dób ZASTĘPUJĄ dotychczasowe wiersze tych dób (bez dopisywania drugiego kompletu),
    identyczne powtórzone wiersze są usuwane, kolejność według daty (stabilnie)."""
    linie = [l for l in (tresc or "").splitlines()[1:] if l.strip()]
    doby = set(wiersze_dob)
    zostaw = [l for l in linie if l.split("\t")[0] not in doby]
    nowe = [("\t".join(str(x) for x in w)) for d in sorted(wiersze_dob) for w in wiersze_dob[d]]
    widziane, wynik = set(), []
    for l in sorted(zostaw + nowe, key=lambda l: l.split("\t")[0]):
        if l in widziane:
            continue
        widziane.add(l)
        wynik.append(l)
    return "\t".join(naglowek) + "\n" + "".join(l + "\n" for l in wynik)


def doby_policzone(tresc):
    return {l.split("\t")[0] for l in (tresc or "").splitlines()[1:] if l.strip()}


def doby_do_policzenia(policzone, wczoraj, okno=OKNO_NADRABIANIA):
    """Wszystkie brakujące doby: od ostatniej policzonej (najdalej `okno` dób wstecz) do wczoraj, także dziury przed ostatnim wierszem."""
    wczoraj = datetime.strptime(wczoraj, "%Y-%m-%d").date()
    poczatek = wczoraj - timedelta(days=okno - 1)
    if policzone:
        poczatek = max(poczatek, min(datetime.strptime(min(policzone), "%Y-%m-%d").date(), wczoraj))
    wynik, d = [], poczatek
    while d <= wczoraj:
        if d.isoformat() not in policzone:
            wynik.append(d.isoformat())
        d += timedelta(days=1)
    return wynik


def policz_dobe(dziennik, dzien):
    """Wiersze trzech plików dla jednej doby: {nazwa pliku: [wiersze]} i podsumowanie."""
    od = datetime.strptime(dzien, "%Y-%m-%d").replace(tzinfo=timezone.utc).timestamp()
    pob, uniq, przek, bledy = defaultdict(int), defaultdict(set), defaultdict(int), defaultdict(int)
    dpl_zle = ikona_zle = podszyte = 0
    boty = defaultdict(lambda: defaultdict(int))
    for w in wpisy(dziennik, od, od + 86400):
        z = w.get("request", {})
        uri, kod = z.get("uri", ""), int(w.get("status", 0))
        if "dpl=dpl_" in uri and kod < 400:
            dpl_zle += 1
        if uri.split("?")[0] in ("/apple-icon", "/apple-icon.png") and kod not in (200, 304):
            ikona_zle += 1
        ua = " ".join(z.get("headers", {}).get("User-Agent", []))
        rodzina = rodzina_bota(ua)
        if rodzina is None:
            continue
        prawdziwy = potwierdz(z.get("client_ip") or z.get("remote_ip", ""))
        wiersz = boty[rodzina]
        if not prawdziwy:
            wiersz["podszyte"] += 1
            if "Googlebot" in ua:
                podszyte += 1
            continue
        wiersz["2xx"] += 200 <= kod < 300
        wiersz["3xx"] += 300 <= kod < 400
        wiersz["4xx"] += 400 <= kod < 500
        wiersz["403"] += kod == 403
        wiersz["429"] += kod == 429
        wiersz["5xx"] += kod >= 500
        if rodzina != "Googlebot":
            continue
        g = grupa(uri)
        pob[g] += 1
        uniq[g].add(uri.split("?")[0])
        przek[g] += 300 <= kod < 400
        bledy[g] += kod >= 400
    wiersze = {
        "googlebot-dobowo.tsv": [(dzien, g, pob[g], len(uniq[g]), przek[g], bledy[g]) for g in sorted(pob)],
        "boty-google-dobowo.tsv": [(dzien, r, w["2xx"], w["3xx"], w["4xx"], w["403"], w["429"], w["5xx"], w["podszyte"]) for r, w in sorted(boty.items())],
        "kontrole-dobowo.tsv": [(dzien, dpl_zle, ikona_zle, podszyte)],
    }
    opis = (f"{dzien}: {sum(pob.values())} żądań potwierdzonego Googlebota w {len(pob)} grupach; "
            f"podszyte={podszyte} dpl_ponizej_400={dpl_zle} apple_icon_bledy={ikona_zle}")
    return wiersze, opis


def przelicz(dziennik, katalog, doby):
    """{nazwa pliku: nowa treść} po policzeniu wskazanych dób (bez zapisu) i opisy dób."""
    policzone = {nazwa: {} for nazwa in PLIKI}
    opisy = []
    for d in doby:
        w, opis = policz_dobe(dziennik, d)
        opisy.append(opis)
        for nazwa in PLIKI:
            policzone[nazwa][d] = w[nazwa]
    tresci = {}
    for nazwa, naglowek in PLIKI.items():
        p = Path(katalog) / nazwa
        tresci[nazwa] = scal(p.read_text(encoding="utf-8") if p.exists() else "", naglowek, policzone[nazwa])
    return tresci, opisy


def wybierz_doby(katalog, dzien=None, wczoraj=None):
    """Doby do policzenia: wskazana (--dzien) albo wszystkie brakujące do wczoraj; ostrzeżenie o luce na stderr."""
    if dzien:
        return [dzien]
    wczoraj = wczoraj or (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")
    p = Path(katalog) / PLIK_DOB
    doby = doby_do_policzenia(doby_policzone(p.read_text(encoding="utf-8") if p.exists() else ""), wczoraj)
    if len(doby) > 1 or (doby and doby[0] != wczoraj):
        print(f"OSTRZEŻENIE: luka w liczniku — niepoliczone doby {', '.join(doby)}; liczę wszystkie", file=sys.stderr)
    return doby


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dziennik", default=f"{LOGI}/caddy/e-kancelaria.access*.log*")
    ap.add_argument("--wyjscie", default=f"{LOGI}/googlebot")
    ap.add_argument("--dzien", help="jedna doba RRRR-MM-DD (domyślnie: wszystkie brakujące do wczoraj)")
    a = ap.parse_args()
    wy = Path(a.wyjscie)
    wy.mkdir(parents=True, exist_ok=True)
    doby = wybierz_doby(wy, a.dzien)
    tresci, opisy = przelicz(a.dziennik, wy, doby)
    for nazwa, tresc in tresci.items():
        (wy / nazwa).write_text(tresc, encoding="utf-8")
    for opis in opisy or ["brak dób do policzenia"]:
        print(opis, file=sys.stderr)


if __name__ == "__main__":
    main()
