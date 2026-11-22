#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Pomiar tekstu unikalnego w <main> stron /przepisy (SEO-GOOGLE-3).

Użycie: slowa-przepisow.py BAZA_URL PLIK_ADRESOW [--json WYNIK.json] [--zapisz KATALOG] [--z-katalogu KATALOG]
  PLIK_ADRESOW — jedna ścieżka na wiersz (np. /przepisy/kodeks-cywilny/art-415).
  --zapisz KAT     zapisuje pobrany HTML (po jednym pliku na adres), żeby pomiar dało się powtórzyć bez sieci;
  --z-katalogu KAT czyta HTML z katalogu zamiast z sieci.

Miary na stronę (wszystkie na treści wewnątrz <main>, bez skryptów i stylów):
  main      wszystkie słowa w <main> (jak w audycie: mediana 191);
  unikalne  słowa z bloków, które NIE są (a) brzmieniem przepisu (blok z klasą whitespace-pre-line)
            ani (b) tekstem powtórzonym dosłownie na co najmniej 20% pozostałych stron
            (okruszki, wezwanie do działania, zastrzeżenia, lista „Inne artykuły”);
  nowe6     odsetek 6-wyrazowych ciągów z bloków unikalnych, których nie ma w żadnej innej mierzonej stronie
            (miara szablonowości: zdania podstawiane z danych dają ciągi wspólne dla wielu stron).
Kontrola nie jest zdaniem o jakości — mierzy tylko, ile tekstu nie jest kopią przepisu ani powtórką szablonu.
"""
import argparse
import html
import json
import re
import statistics
import sys
import urllib.request
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

BLOKOWE = {"p", "li", "h1", "h2", "h3", "h4", "h5", "h6", "div", "section", "nav", "ul", "ol", "details",
           "summary", "dd", "dt", "dl", "blockquote", "article", "aside", "header", "footer", "table", "tr", "td", "th", "br"}
POMIJANE = {"script", "style", "noscript", "template"}
PROG_POWTORZEN = 0.20


class Rozbior(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.w_main = 0
        self.stos = []          # (tag, brzmienie?)
        self.pomijaj = 0
        self.bufor = []
        self.bloki = []         # (tekst, czy_brzmienie)

    def _flush(self):
        t = re.sub(r"\s+", " ", "".join(self.bufor)).strip()
        self.bufor = []
        if t:
            self.bloki.append((t, any(b for _, b in self.stos)))

    def handle_starttag(self, tag, attrs):
        if tag == "main":
            self.w_main += 1
            return
        if not self.w_main:
            return
        if tag in POMIJANE:
            self.pomijaj += 1
            return
        if tag in BLOKOWE:
            self._flush()
        if tag in ("br", "img", "input", "hr", "meta", "link"):
            return
        klasa = dict(attrs).get("class") or ""
        self.stos.append((tag, "whitespace-pre-line" in klasa or "data-brzmienie" in dict(attrs)))

    def handle_endtag(self, tag):
        if tag == "main":
            self._flush()
            self.w_main -= 1
            return
        if not self.w_main:
            return
        if tag in POMIJANE:
            self.pomijaj = max(0, self.pomijaj - 1)
            return
        if tag in BLOKOWE:
            self._flush()
        for i in range(len(self.stos) - 1, -1, -1):
            if self.stos[i][0] == tag:
                del self.stos[i:]
                break

    def handle_data(self, data):
        if self.w_main and not self.pomijaj:
            self.bufor.append(data)


def bloki_strony(tekst_html):
    r = Rozbior()
    r.feed(tekst_html)
    r._flush()
    return r.bloki


def slowa(t):
    return re.findall(r"\w+", t.lower())


def ciagi(lista, n=6):
    return {" ".join(lista[i:i + n]) for i in range(max(0, len(lista) - n + 1))}


def pobierz(baza, sciezka):
    zad = urllib.request.Request(baza.rstrip("/") + sciezka, headers={"User-Agent": "e-kancelaria-pomiar/1.0"})
    with urllib.request.urlopen(zad, timeout=60) as o:
        return o.read().decode("utf-8", "replace")


def nazwa_pliku(sciezka):
    return sciezka.strip("/").replace("/", "__") + ".html"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("baza")
    ap.add_argument("plik")
    ap.add_argument("--json", default="")
    ap.add_argument("--zapisz", default="")
    ap.add_argument("--z-katalogu", default="")
    a = ap.parse_args()
    sciezki = [l.strip() for l in open(a.plik, encoding="utf-8") if l.strip()]
    strony = {}
    for p in sciezki:
        if a.z_katalogu:
            h = (Path(a.z_katalogu) / nazwa_pliku(p)).read_text(encoding="utf-8")
        else:
            h = pobierz(a.baza, p)
            if a.zapisz:
                Path(a.zapisz).mkdir(parents=True, exist_ok=True)
                (Path(a.zapisz) / nazwa_pliku(p)).write_text(h, encoding="utf-8")
        strony[p] = bloki_strony(h)

    # Częstość dosłownie powtórzonych bloków (po jednym głosie na stronę).
    czestosc = Counter()
    for bloki in strony.values():
        for t in {t for t, brz in bloki if not brz}:
            czestosc[t] += 1
    prog = max(2, int(PROG_POWTORZEN * len(strony) + 0.999))

    wynik = {}
    zbiory = {}
    for p, bloki in strony.items():
        razem = sum(len(slowa(t)) for t, _ in bloki)
        brzm = sum(len(slowa(t)) for t, b in bloki if b)
        unik = [t for t, b in bloki if not b and czestosc[t] < prog]
        s_unik = sum(len(slowa(t)) for t in unik)
        wynik[p] = {"main": razem, "brzmienie": brzm, "unikalne": s_unik, "bloki_unikalne": len(unik)}
        zbiory[p] = ciagi(slowa(" ".join(unik)))
    wszystkie = Counter()
    for z in zbiory.values():
        wszystkie.update(z)
    for p, z in zbiory.items():
        nowe = sum(1 for c in z if wszystkie[c] == 1)
        wynik[p]["nowe6"] = round(nowe / len(z), 3) if z else 0.0

    def mediana(klucz, grupa=None):
        v = [w[klucz] for p, w in wynik.items() if grupa is None or grupa(p)]
        return statistics.median(v) if v else 0

    art = lambda p: re.search(r"/przepisy/[^/]+/art-", p) is not None
    kod = lambda p: re.fullmatch(r"/przepisy/[^/]+", p) is not None
    for p in sorted(wynik, key=lambda x: (wynik[x]["unikalne"], x)):
        w = wynik[p]
        print(f"{w['main']:5d} {w['unikalne']:5d} {w['nowe6']:.2f}  {p}")
    podsum = {}
    for nazwa, g in (("artykuly", art), ("kodeksy", kod)):
        podsum[nazwa] = {
            "stron": sum(1 for p in wynik if g(p)),
            "mediana_main": mediana("main", g), "mediana_unikalne": mediana("unikalne", g),
            "min_unikalne": min((w["unikalne"] for p, w in wynik.items() if g(p)), default=0),
            "mediana_nowe6": mediana("nowe6", g),
            "ponizej_450": sum(1 for p, w in wynik.items() if g(p) and w["unikalne"] <= 450),
        }
    print(json.dumps({"prog_powtorzen_stron": prog, **podsum}, ensure_ascii=False, indent=1))
    if a.json:
        Path(a.json).write_text(json.dumps({"podsumowanie": podsum, "strony": wynik}, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main())
