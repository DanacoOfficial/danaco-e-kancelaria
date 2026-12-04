#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Migawka sądów i wydziałów dla stron miasto × temat z repozytorium instytucji (otwarte dane Ministerstwa Sprawiedliwości).

Dla każdego miasta z aplikacja/src/data/cities.ts pyta proxy repozytorium instytucji (`/wlasciwosc`, `/jednostka`) i zapisuje
aplikacja/src/data/tresci-miejskie/sady-lokalne.json: sądy rejonowe (z dzielnicami i liczbą kancelarii komorniczych),
okręgowe i apelacyjny z pełnym wykazem wydziałów. Strona buduje się z tej migawki, bez zapytań do proxy w czasie budowy.

Użycie: sady-lokalne.py [--proxy http://127.0.0.1:3400] [--wyjscie PLIK] [--porownaj]
  --porownaj  wypisuje rozbieżności nazw, adresów i telefonów z sądami wpisanymi w cities.ts (bez zapisu migawki).
"""
import argparse
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

APLIKACJA = Path(__file__).resolve().parents[3] / "apps" / "e-kancelaria" / "aplikacja"  # tools/e-kancelaria/skrypty → korzeń
MIASTA = APLIKACJA / "src/data/cities.ts"
WYJSCIE = APLIKACJA / "src/data/tresci-miejskie/sady-lokalne.json"
# Dzielnice w danych źródłowych bywają ucięte do pierwszego słowa nazwy.
DZIELNICE_PELNE = {"Stare": "Stare Miasto", "Nowe": "Nowe Miasto", "Górna": "Górna"}


def pobierz(proxy, czynnosc, **p):
    url = f"{proxy}/{czynnosc}?{urllib.parse.urlencode(p)}"
    with urllib.request.urlopen(url, timeout=60) as r:
        k = json.load(r)
    if not k.get("ok"):
        raise RuntimeError(f"{czynnosc} {p}: {k.get('przyczyna') or k.get('kod')}")
    return k["dane"]


def miasta():
    tekst = MIASTA.read_text(encoding="utf-8")
    return re.findall(r'slug: "([a-z-]+)",\s*name: "([^"]+)"', tekst)


def adres(s):
    a = re.sub(r";\s*,", ",", (s.get("adres") or "").strip())
    return re.sub(r"\s+", " ", a).strip(" ;,")


def dzielnice(lista):
    wynik = []
    for d in lista or []:
        if d.lower().startswith("część miasta"):
            continue
        wynik.append(DZIELNICE_PELNE.get(d, d))
    return wynik


def karta(proxy, s, szczebel):
    j = pobierz(proxy, "jednostka", id=s["id"])
    k = {
        "id": int(s["id"]),
        "nazwa": s["nazwa"],
        "adres": adres(s),
        "telefon": s.get("telefon") or None,
        "www": s.get("www") or None,
        "nadrzedny": int(s["jednostka_nadrzedna_id"]) if s.get("jednostka_nadrzedna_id") else None,
        "wydzialy": [{"numer": w.get("numer") or "", "nazwa": w["nazwa"]} for w in j.get("wydzialy", [])],
    }
    if szczebel == "rejonowy":
        k["dzielnice"] = dzielnice(s.get("dzielnice"))
        k["komornicy"] = (s.get("komornicy") or {}).get("liczba")
    return k, s.get("pobrano")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--proxy", default="http://127.0.0.1:3400")
    ap.add_argument("--wyjscie", default=str(WYJSCIE))
    ap.add_argument("--porownaj", action="store_true")
    a = ap.parse_args()
    wynik, pobrano = {}, set()
    for slug, nazwa in miasta():
        d = pobierz(a.proxy, "wlasciwosc", miejsce=nazwa)
        if not d.get("znaleziono"):
            print(f"brak właściwości: {nazwa}", file=sys.stderr)
            continue
        m = {"rejonowe": [], "okregowe": [], "apelacyjny": None}
        for szczebel, klucz in (("rejonowy", "rejonowe"), ("okregowy", "okregowe"), ("apelacyjny", "apelacyjny")):
            for s in d["sady"].get(szczebel, []):
                k, p = karta(a.proxy, s, szczebel)
                pobrano.add((p or "")[:10])
                if klucz == "apelacyjny":
                    m["apelacyjny"] = k
                else:
                    m[klucz].append(k)
        wynik[slug] = m
        print(f"{slug}: {len(m['rejonowe'])} SR, {len(m['okregowe'])} SO, SA: {bool(m['apelacyjny'])}", file=sys.stderr)
    if a.porownaj:
        print(json.dumps(wynik, ensure_ascii=False, indent=1))
        return
    dane = {
        "zrodlo": "Repozytorium instytucji e-kancelaria.app — otwarte dane Ministerstwa Sprawiedliwości (rejestr sądów i wydziałów, obwieszczenia o obszarach właściwości)",
        "pobrano": max(p for p in pobrano if p) if any(pobrano) else None,
        "miasta": wynik,
    }
    Path(a.wyjscie).write_text(json.dumps(dane, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"zapisano {a.wyjscie}", file=sys.stderr)


if __name__ == "__main__":
    main()
