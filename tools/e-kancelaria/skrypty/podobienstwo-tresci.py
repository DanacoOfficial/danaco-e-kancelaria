#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Kontrola podobieństwa treści: odsetek ciągów 5-wyrazowych <main> wspólnych z inną stroną tej samej grupy.

Użycie: podobienstwo-tresci.py BAZA_URL PLIK_ADRESOW [--prog 0.10] [--grupa-wg 1]
  PLIK_ADRESOW — jedna ścieżka na wiersz (np. /rozwod/katowice).
  --grupa-wg N  — grupa = N-ty segment ścieżki (1 → temat w /rozwod/katowice); 0 = wszystkie razem.
Miara dla strony A: max po B z |S(A) ∩ S(B)| / |S(A)|. Kod wyjścia 0 — wszystkie ≤ progu, 2 — przekroczenia.
"""
import argparse
import html
import json
import re
import sys
import time
import urllib.request
from collections import defaultdict
from itertools import combinations


def tekst_main(s):
    m = re.search(r"<main[^>]*>(.*?)</main>", s, re.S | re.I)
    body = m.group(1) if m else s
    body = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", body, flags=re.S | re.I)
    body = re.sub(r"<[^>]+>", " ", body)
    return re.sub(r"\s+", " ", html.unescape(body)).strip().lower()


def ciagi(t, n=5):
    w = re.findall(r"\w+", t)
    return {" ".join(w[i:i + n]) for i in range(max(0, len(w) - n + 1))}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("baza")
    ap.add_argument("plik")
    ap.add_argument("--prog", type=float, default=0.10)
    ap.add_argument("--grupa-wg", type=int, default=1)
    ap.add_argument("--json", default="")
    a = ap.parse_args()
    sciezki = [l.strip() for l in open(a.plik, encoding="utf-8") if l.strip()]
    zbiory, slowa = {}, {}
    for p in sciezki:
        req = urllib.request.Request(a.baza.rstrip("/") + p, headers={"User-Agent": "e-kancelaria-audyt/1.0"})
        with urllib.request.urlopen(req, timeout=30) as r:
            t = tekst_main(r.read().decode("utf-8", "replace"))
        zbiory[p], slowa[p] = ciagi(t), len(t.split())
        time.sleep(0.2)
    grupy = defaultdict(list)
    for p in sciezki:
        seg = [x for x in p.split("/") if x]
        grupy[seg[a.grupa_wg - 1] if a.grupa_wg and len(seg) >= a.grupa_wg else "*"].append(p)
    wynik = {}
    for g, lista in grupy.items():
        for p in lista:
            wynik[p] = {"grupa": g, "slowa": slowa[p], "max": 0.0, "z": None}
        for x, y in combinations(lista, 2):
            wsp = len(zbiory[x] & zbiory[y])
            for p, q in ((x, y), (y, x)):
                u = wsp / len(zbiory[p]) if zbiory[p] else 1.0
                if u > wynik[p]["max"]:
                    wynik[p]["max"], wynik[p]["z"] = u, q
    przekr = {p: w for p, w in wynik.items() if w["max"] > a.prog}
    for p, w in sorted(wynik.items(), key=lambda kv: -kv[1]["max"]):
        print(f"{w['max']:.3f}\t{w['slowa']}\t{p}\t~ {w['z']}")
    print(f"STRON {len(wynik)}  PRZEKROCZEN {len(przekr)}  PROG {a.prog}", file=sys.stderr)
    if a.json:
        json.dump(wynik, open(a.json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    sys.exit(2 if przekr else 0)


if __name__ == "__main__":
    main()
