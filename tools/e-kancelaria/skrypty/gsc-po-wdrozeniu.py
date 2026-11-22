#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Zgłoszenia do Google Search Console po wdrożeniu witryny (uruchamia sesja wdrażająca PO przełączeniu wydania).

Kolejno:
  1. sprawdza na produkcji, że indeks map, wszystkie segmenty i każdy adres z map odpowiadają 200, a adresy z listy
     kontrolnej (gsc-lista-kontrolna.tsv) 200 albo przekierowaniem trwałym (301/308); bez tego niczego nie zgłasza;
  2. sprawdza, które zmiany z listy kontrolnej są w bieżącym wydaniu (plik `znacznik` w releases/current);
  3. zgłasza ponownie sitemap-index.xml i wszystkie segmenty (PUT sitemaps; Google pobiera je ponownie);
  4. robi inspekcję URL adresów z listy kontrolnej i zapisuje punkt odniesienia do porównań po 7, 14 i 28 dniach
     (te same adresy mierzy codziennie gsc-kontrola-cykliczna.py).

API nie ma „Poproś o zindeksowanie” dla zwykłych stron (Indexing API obejmuje tylko JobPosting i BroadcastEvent).
Użycie:  python3 gsc-po-wdrozeniu.py [--bez-zgloszen] [--wynik plik.json]
"""
import argparse
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter

import gsc_klient as g

ZAKRES_ZAPISU = "https://www.googleapis.com/auth/webmasters"


def kod_bez_przekierowan(sciezka):
    class Stop(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k):
            return None

    zad = urllib.request.Request(g.BAZA + sciezka, headers={"User-Agent": "e-kancelaria-kontrola"})
    try:
        with urllib.request.build_opener(Stop).open(zad, timeout=30) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--bez-zgloszen", action="store_true", help="bez ponownego zgłaszania map (tylko kontrola i inspekcja)")
    ap.add_argument("--wynik", default="gsc-po-wdrozeniu.json")
    a = ap.parse_args()

    mapy, adresy = g.adresy_z_map()
    if not mapy:
        sys.exit("BŁĄD: sitemap-index.xml nie zwrócił żadnej mapy.")
    bledy = []
    for m in mapy:
        st, _ = g.pobierz(m)
        if st != 200:
            bledy.append(f"{m} → {st}")
    for u in adresy:
        st, _ = g.pobierz(u)
        if st != 200:
            bledy.append(f"{u} → {st}")
    lista = g.lista_kontrolna()
    for w in lista:
        st = kod_bez_przekierowan(w["adres"])
        if st not in (200, 301, 308):
            bledy.append(f"{w['adres']} (lista kontrolna) → {st}")
    if bledy:
        sys.exit("BŁĄD: produkcja nie jest gotowa do zgłoszenia:\n  " + "\n  ".join(bledy[:30]))
    print(f"Produkcja: {len(mapy)} map, {len(adresy)} adresów z map i {len(lista)} adresów listy kontrolnej odpowiadają poprawnie.")

    wdrozone = g.daty_wdrozen(lista, {})
    for zmiana in sorted({w["zmiana"] for w in lista}):
        print(f"zmiana {zmiana}: " + (f"w bieżącym wydaniu (data wydania {wdrozone[zmiana]})" if zmiana in wdrozone else "BRAK w bieżącym wydaniu"))

    T = g.token(ZAKRES_ZAPISU)
    q = urllib.parse.quote(g.WITRYNA, safe="")
    if not a.bez_zgloszen:
        for m in [f"{g.BAZA}/sitemap-index.xml"] + mapy:
            st, _ = g.wolaj(T, "PUT", f"{g.API_WM}/sites/{q}/sitemaps/{urllib.parse.quote(m, safe='')}")
            print(f"zgłoszenie {m.replace(g.BAZA, '')}: {st}")

    wyniki = g.inspekcje(T, sorted({g.BAZA + w["adres"] for w in lista}))
    json.dump(wyniki, open(a.wynik, "w"), ensure_ascii=False, indent=1)
    licz = Counter(w.get("kategoria") or f"błąd {w.get('blad')}" for w in wyniki)
    for k, v in licz.most_common():
        print(v, k)
    print(f"Wynik: {a.wynik}")


if __name__ == "__main__":
    main()
