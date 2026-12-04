#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Kontrola wydania: obchód map witryny na wskazanej instancji i kontrole SEO.

Użycie: kontrola-witryny.py [BAZA] [--raport PLIK]   (domyślnie http://127.0.0.1:4001)
Kontrole (kod wyjścia 2 przy którejkolwiek): indeks map albo segment mapy ≠ 200 lub bez adresów, mniej adresów niż
--min-adresow; adres z mapy ≠ 200; noindex w mapie; canonical ≠ adres;
brak lub więcej niż jeden H1; zdublowany title; odsyłacz wewnętrzny do 404/5xx; strona artykułu
przepisu bez bloku cytatu źródłowego. Informacyjnie: długości title/opisu, słowa.
"""
import argparse
import html
import json
import re
import sys
import time
import urllib.request
from collections import Counter, defaultdict

KANON = "https://e-kancelaria.app"


def pobierz(baza, sciezka):
    req = urllib.request.Request(baza.rstrip("/") + sciezka, headers={"User-Agent": "e-kancelaria-audyt/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:  # noqa: BLE001
        return 0, str(e)


def g(p, s):
    m = re.search(p, s, re.S | re.I)
    return html.unescape(m.group(1)) if m else None


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("baza", nargs="?", default="http://127.0.0.1:4001")
    ap.add_argument("--raport", default="")
    ap.add_argument("--min-adresow", type=int, default=1, help="najmniej adresów w mapach (zanik tras = błąd)")
    a = ap.parse_args(argv)
    sciezki, bledy, info, tytuly = [], defaultdict(list), {}, Counter()
    # Pokrycie jest kontrolą samo w sobie (audyt 08.10.2026, OPS-06): indeks i każdy segment mapy muszą odpowiedzieć 200
    # z co najmniej jednym <loc>, inaczej „zero błędów” znaczyłoby tylko „nic nie sprawdzono”.
    st, indeks = pobierz(a.baza, "/sitemap-index.xml")
    mapy = re.findall(r"<loc>([^<]+)</loc>", indeks) if st == 200 else []
    if st != 200 or not mapy:
        bledy["mapa_indeks"].append(f"/sitemap-index.xml → {st}, map: {len(mapy)}")
    for mapa in mapy:
        st, xml = pobierz(a.baza, mapa.replace(KANON, ""))
        adresy = re.findall(r"<loc>([^<]+)</loc>", xml) if st == 200 else []
        if st != 200 or not adresy:
            bledy["mapa_segment"].append(f"{mapa} → {st}, adresów: {len(adresy)}")
        sciezki += [l.replace(KANON, "") or "/" for l in adresy]
    if len(sciezki) < a.min_adresow:
        bledy["pokrycie"].append(f"adresów w mapach: {len(sciezki)} (minimum {a.min_adresow})")
    odsylacze = set()
    for p in sciezki:
        st, s = pobierz(a.baza, p)
        if st != 200:
            bledy["status"].append(f"{p} → {st}")
            continue
        rob = g(r'<meta name="robots" content="([^"]*)"', s) or ""
        can = (g(r'<link rel="canonical" href="([^"]*)"', s) or "").replace(KANON, "") or "/"
        tyt = g(r"<title>(.*?)</title>", s) or ""
        opis = g(r'<meta name="description" content="([^"]*)"', s) or ""
        h1 = len(re.findall(r"<h1[\s>]", s))
        if "noindex" in rob:
            bledy["noindex_w_mapie"].append(p)
        if can.rstrip("/") != p.rstrip("/"):
            bledy["canonical"].append(f"{p} → {can}")
        if h1 != 1:
            bledy["h1"].append(f"{p}: {h1}")
        if re.match(r"^/przepisy/[^/]+/art-", p) and "<blockquote" not in s:
            bledy["artykul_bez_cytatu"].append(p)
        tytuly[tyt] += 1
        m = re.search(r"<main[^>]*>(.*?)</main>", s, re.S)
        tresc = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<script.*?</script>", "", m.group(1) if m else "", flags=re.S))))
        info[p] = {"title_len": len(tyt), "opis_len": len(opis), "slowa_main": len(tresc.split())}
        odsylacze |= {h.split("#")[0].split("?")[0] for h in re.findall(r'href="(/[^"]*)"', s) if not h.startswith("/_next")}
        time.sleep(0.05)
    for t, n in tytuly.items():
        if n > 1:
            bledy["title_duplikat"].append(f"{n}× {t}")
    for o in sorted(odsylacze - set(sciezki)):
        st, _ = pobierz(a.baza, o)
        if st >= 400 or st == 0:
            bledy["odsylacz_martwy"].append(f"{o} → {st}")
    podsum = {k: len(v) for k, v in bledy.items()}
    print(f"ADRESOW {len(sciezki)}  ODSYLACZY_SPOZA_MAPY {len(odsylacze - set(sciezki))}  BLEDY {podsum}")
    for k, v in bledy.items():
        for x in v[:15]:
            print(f"  [{k}] {x}")
    if a.raport:
        json.dump({"adresy": len(sciezki), "bledy": bledy, "strony": info}, open(a.raport, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    sys.exit(2 if bledy else 0)


if __name__ == "__main__":
    main()
