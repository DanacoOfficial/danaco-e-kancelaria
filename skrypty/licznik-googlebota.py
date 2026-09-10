#!/usr/bin/env python3
"""Dobowy licznik zweryfikowanego Googlebota na grupach stron e-kancelaria.app.

Czyta dzienniki nginx (także .gz), bierze wyłącznie żądania z UA Googlebot, których adres IP
potwierdza odwrotny i prosty DNS (googlebot.com / google.com), i dopisuje wiersz na dobę do
logi/googlebot-dobowo.tsv: data, grupa, pobrania HTML, unikalne adresy, kody 4xx/5xx.
Użycie: licznik-googlebota.py [--dziennik /var/log/nginx/e-kancelaria.access.log*] [--dzien RRRR-MM-DD]
"""
import argparse
import glob
import gzip
import re
import socket
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

WYJSCIE = Path(__file__).resolve().parent.parent / "logi" / "googlebot-dobowo.tsv"
WIERSZ = re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+) [^"]*" (\d{3}) .*?"[^"]*" "([^"]*)"')
GRUPY = [
    ("przepisy-artykul", re.compile(r"^/przepisy/[^/?]+/art-[^/?]+$")),
    ("przepisy-kodeks", re.compile(r"^/przepisy/[^/?]+$")),
    ("przepisy-hub", re.compile(r"^/przepisy$")),
    ("porady", re.compile(r"^/porady(/[^/?]+)?$")),
    ("miasta", re.compile(r"^/miasta(/[^/?]+)?$")),
    ("miasto-temat", re.compile(r"^/(rozwod|alimenty|nakaz-zaplaty|windykacja|prawo-pracy|spadki|pisma-procesowe)/[^/?]+$")),
    ("huby-tematow", re.compile(r"^/(rozwod|alimenty|nakaz-zaplaty|windykacja|prawo-pracy|spadki|pisma-procesowe)$")),
    ("strona-glowna", re.compile(r"^/$")),
    ("zasoby", re.compile(r"^/(_next/|favicon|icon|apple-icon|logo|hero-bg|subpage-bg|manifest)")),
    ("roboty-i-mapy", re.compile(r"^/(robots\.txt|sitemap)")),
]
_potwierdzone = {}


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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dziennik", default="/var/log/nginx/e-kancelaria.access.log*")
    ap.add_argument("--dzien", default=(datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d"))
    a = ap.parse_args()
    cel = datetime.strptime(a.dzien, "%Y-%m-%d").strftime("%d/%b/%Y")
    pob, uniq, bledy = defaultdict(int), defaultdict(set), defaultdict(int)
    for plik in sorted(glob.glob(a.dziennik)):
        otw = gzip.open if plik.endswith(".gz") else open
        with otw(plik, "rt", encoding="utf-8", errors="replace") as f:
            for l in f:
                if "Googlebot" not in l or cel not in l:
                    continue
                m = WIERSZ.match(l)
                if not m or not m.group(2).startswith(cel) or not potwierdz(m.group(1)):
                    continue
                g, kod = grupa(m.group(4)), int(m.group(5))
                pob[g] += 1
                uniq[g].add(m.group(4).split("?")[0])
                if kod >= 400:
                    bledy[g] += 1
    WYJSCIE.parent.mkdir(exist_ok=True)
    nowy = not WYJSCIE.exists()
    with open(WYJSCIE, "a", encoding="utf-8") as f:
        if nowy:
            f.write("data\tgrupa\tpobrania\tunikalne\tbledy_4xx_5xx\n")
        for g in sorted(pob):
            f.write(f"{a.dzien}\t{g}\t{pob[g]}\t{len(uniq[g])}\t{bledy[g]}\n")
    print(f"{a.dzien}: {sum(pob.values())} żądań potwierdzonego Googlebota w {len(pob)} grupach", file=sys.stderr)


if __name__ == "__main__":
    main()
