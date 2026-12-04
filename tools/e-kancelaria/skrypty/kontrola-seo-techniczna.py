#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Kontrola techniczna SEO e-kancelaria.app: robots.txt, mapy, przekierowania, 404, nagłówki, metadane, dane strukturalne.

Pobiera wszystkie adresy z map witryny wskazanej bazy i sprawdza kody, canonical, meta robots, X-Robots-Tag, title i description
(długość, unikalność), nagłówki H1–H3, obrazy bez alt, dane strukturalne JSON-LD (poprawność JSON, typy, BreadcrumbList), hreflang,
liczbę linków wewnętrznych (przychodzących i wychodzących) oraz zachowanie parametrów w adresie. Tylko odczyt.

Użycie: kontrola-seo-techniczna.py [--baza https://e-kancelaria.app] [--wynik plik.json] [--bez-przekierowan]
"""
import argparse
import html
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser

UA = "Mozilla/5.0 (compatible; e-kancelaria-kontrola-seo/1.0)"
UA_GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"


class BezPrzekierowan(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def pobierz(url, ua=UA, przekierowania=True, limit=60):
    otwieracz = urllib.request.build_opener() if przekierowania else urllib.request.build_opener(BezPrzekierowan())
    zad = urllib.request.Request(url, headers={"User-Agent": ua, "Accept-Encoding": "identity", "Accept": "text/html,*/*"})
    try:
        with otwieracz.open(zad, timeout=limit) as r:
            return r.status, dict(r.headers), r.read().decode("utf-8", "replace"), r.geturl()
    except urllib.error.HTTPError as e:
        try:
            tresc = e.read().decode("utf-8", "replace")
        except Exception:  # noqa: BLE001
            tresc = ""
        return e.code, dict(e.headers), tresc, url
    except Exception as e:  # noqa: BLE001
        return 0, {}, str(e), url


class Analiza(HTMLParser):
    def __init__(self, baza):
        super().__init__(convert_charrefs=True)
        self.baza = baza
        self.title = ""
        self._w_title = False
        self.meta = {}
        self.canonical = None
        self.hreflang = []
        self.naglowki = []
        self._naglowek = None
        self.jsonld = []
        self._w_jsonld = False
        self._bufor = ""
        self.obrazy = 0
        self.obrazy_bez_alt = 0
        self.obrazy_bez_wymiarow = 0
        self.linki = []
        self._w_main = 0
        self.tekst_main = []
        self.skip_link = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._w_title = True
        elif tag == "meta":
            n = (a.get("name") or a.get("property") or "").lower()
            if n:
                self.meta[n] = a.get("content", "")
        elif tag == "link":
            rel = (a.get("rel") or "").lower()
            if rel == "canonical":
                self.canonical = a.get("href")
            elif rel == "alternate" and a.get("hreflang"):
                self.hreflang.append(a.get("hreflang"))
        elif tag in ("h1", "h2", "h3"):
            self._naglowek = tag
            self._bufor = ""
        elif tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self._w_jsonld = True
            self._bufor = ""
        elif tag == "img":
            self.obrazy += 1
            if "alt" not in a:
                self.obrazy_bez_alt += 1
            if not (a.get("width") and a.get("height")) and "fill" not in (a.get("class") or ""):
                self.obrazy_bez_wymiarow += 1
        elif tag == "a" and a.get("href"):
            self.linki.append((a["href"], self._w_main > 0))
            if a["href"] == "#main-content":
                self.skip_link = True
        elif tag == "main":
            self._w_main += 1

    def handle_endtag(self, tag):
        if tag == "title":
            self._w_title = False
        elif tag in ("h1", "h2", "h3") and self._naglowek == tag:
            self.naglowki.append((tag, re.sub(r"\s+", " ", self._bufor).strip()))
            self._naglowek = None
        elif tag == "script" and self._w_jsonld:
            self._w_jsonld = False
            self.jsonld.append(self._bufor)
        elif tag == "main" and self._w_main:
            self._w_main -= 1

    def handle_data(self, d):
        if self._w_title:
            self.title += d
        if self._naglowek or self._w_jsonld:
            self._bufor += d
        if self._w_main:
            self.tekst_main.append(d)


def typy_jsonld(blok):
    typy = []

    def idz(o):
        if isinstance(o, dict):
            t = o.get("@type")
            if t:
                typy.extend(t if isinstance(t, list) else [t])
            for v in o.values():
                idz(v)
        elif isinstance(o, list):
            for v in o:
                idz(v)

    idz(blok)
    return typy


def wewnetrzny(href, baza, strona):
    if href.startswith(("mailto:", "tel:", "javascript:", "#")):
        return None
    u = urllib.parse.urljoin(strona + "/", href)
    p = urllib.parse.urlparse(u)
    if p.netloc and p.netloc != urllib.parse.urlparse(baza).netloc:
        return None
    return urllib.parse.urlunparse((p.scheme, p.netloc, p.path.rstrip("/") or "/", "", "", ""))


def adresy_z_map(baza):
    _, _, indeks, _ = pobierz(baza + "/sitemap-index.xml")
    mapy = re.findall(r"<loc>([^<]+)</loc>", indeks)
    adresy = {}
    for m in mapy:
        m_lokalna = baza + urllib.parse.urlparse(m).path
        kod, _, xml, _ = pobierz(m_lokalna)
        for blok in re.findall(r"<url>(.*?)</url>", xml, re.S):
            loc = re.search(r"<loc>([^<]+)</loc>", blok)
            lm = re.search(r"<lastmod>([^<]+)</lastmod>", blok)
            if loc:
                adresy[baza + urllib.parse.urlparse(loc.group(1)).path] = {"mapa": urllib.parse.urlparse(m).path, "kod_mapy": kod, "lastmod": lm.group(1) if lm else None}
    return mapy, adresy


def sprawdz_strone(baza, url):
    kod, naglowki, tresc, koncowy = pobierz(url, przekierowania=False)
    w = {"u": url, "kod": kod, "x_robots": naglowki.get("X-Robots-Tag"), "cache": naglowki.get("Cache-Control")}
    if kod != 200:
        w["przekierowanie"] = naglowki.get("Location")
        return w
    a = Analiza(baza)
    try:
        a.feed(tresc)
    except Exception as e:  # noqa: BLE001
        w["blad_html"] = str(e)[:100]
    title = html.unescape(a.title).strip()
    opis = a.meta.get("description", "").strip()
    w.update({
        "title": title, "title_dl": len(title), "opis": opis, "opis_dl": len(opis),
        "canonical": a.canonical, "robots": a.meta.get("robots"), "hreflang": a.hreflang,
        "h1": [t for n, t in a.naglowki if n == "h1"], "h2": [t for n, t in a.naglowki if n == "h2"][:12],
        "h3_liczba": sum(1 for n, _ in a.naglowki if n == "h3"),
        "obrazy": a.obrazy, "obrazy_bez_alt": a.obrazy_bez_alt, "obrazy_bez_wymiarow": a.obrazy_bez_wymiarow,
        "slow_main": len(re.findall(r"\w+", " ".join(a.tekst_main))), "skip_link": a.skip_link, "og_title": a.meta.get("og:title"),
        "og_image": a.meta.get("og:image"), "twitter_card": a.meta.get("twitter:card"), "bajty_html": len(tresc.encode()),
    })
    typy, bledy_json = [], 0
    for blok in a.jsonld:
        try:
            typy += typy_jsonld(json.loads(blok))
        except ValueError:
            bledy_json += 1
    w["jsonld_typy"], w["jsonld_bledne"] = typy, bledy_json
    wychodzace = set()
    for href, w_main in a.linki:
        u = wewnetrzny(href, baza, url)
        if u:
            wychodzace.add((u, w_main))
    w["linki_wychodzace"] = sorted({u for u, _ in wychodzace})
    w["linki_w_main"] = len({u for u, m in wychodzace if m})
    return w


def sprawdz_robots(baza):
    kod, _, tresc, _ = pobierz(baza + "/robots.txt")
    wynik = {"kod": kod, "tresc": tresc[:1500]}
    wynik["sitemap_wskazana"] = re.findall(r"(?im)^sitemap:\s*(\S+)", tresc)
    wynik["disallow"] = re.findall(r"(?im)^disallow:\s*(\S*)", tresc)
    wynik["blokuje_wszystko"] = bool(re.search(r"(?im)^disallow:\s*/\s*$", tresc))
    wynik["agents"] = re.findall(r"(?im)^user-agent:\s*(\S+)", tresc)
    return wynik


def sprawdz_przekierowania(baza):
    wlasciwa = urllib.parse.urlparse(baza)
    if wlasciwa.hostname not in ("e-kancelaria.app",):
        return {"pominiete": "tylko dla produkcji"}
    przypadki = [
        ("http://e-kancelaria.app/", "https://e-kancelaria.app/"),
        ("https://www.e-kancelaria.app/porady?x=1", "https://e-kancelaria.app/porady?x=1"),
        ("https://e-kancelaria.online/cennik?a=b", "https://e-kancelaria.app/cennik?a=b"),
        ("https://www.e-kancelaria.online/", "https://e-kancelaria.app/"),
        ("https://e-kancelaria.app/porady/", "https://e-kancelaria.app/porady"),
        ("https://e-kancelaria.app/sitemap.xml", "https://e-kancelaria.app/sitemap-index.xml"),
    ]
    wynik = []
    for z, oczekiwany in przypadki:
        cel, kody, biezacy = None, [], z
        for _ in range(6):
            kod, nagl, _, _ = pobierz(biezacy, przekierowania=False)
            kody.append(kod)
            loc = nagl.get("Location")
            if kod in (301, 302, 303, 307, 308) and loc:
                biezacy = urllib.parse.urljoin(biezacy, loc)
                continue
            break
        wynik.append({"z": z, "kody": kody, "koniec": biezacy, "zgodne": biezacy == oczekiwany and all(k in (301, 308) for k in kody[:-1]) and kody[-1] == 200})
    return wynik


def sprawdz_404(baza):
    wynik = []
    for s in ["/nie-ma-takiej-strony-xyz", "/rozwod/nieistniejace-miasto", "/przepisy/kodeks-cywilny/art-99999", "/porady/nie-ma-takiego-poradnika", "/_next/static/chunks/nie-ma.js"]:
        kod, nagl, tresc, _ = pobierz(baza + s, przekierowania=False)
        wynik.append({"sciezka": s, "kod": kod, "noindex": "noindex" in (nagl.get("X-Robots-Tag", "") + tresc[:20000].lower())})
    return wynik


def sprawdz_parametry(baza):
    wynik = []
    for s in ["/?utm_source=test&gclid=TEST", "/cennik?gclid=TEST&utm_campaign=x", "/rozwod/katowice?gad_source=1"]:
        kod, _, tresc, _ = pobierz(baza + s, przekierowania=False)
        m = re.search(r'<link[^>]+rel="canonical"[^>]+href="([^"]+)"', tresc) or re.search(r'<link[^>]+href="([^"]+)"[^>]+rel="canonical"', tresc)
        wynik.append({"adres": s, "kod": kod, "canonical": m.group(1) if m else None})
    return wynik


def sprawdz_googlebota(baza, probka):
    roznice = []
    for s in probka:
        k1, _, t1, _ = pobierz(baza + s, ua=UA)
        k2, _, t2, _ = pobierz(baza + s, ua=UA_GOOGLEBOT)
        tyt = lambda t: (re.search(r"<title>(.*?)</title>", t, re.S) or [None, ""])[1]
        if k1 != k2 or tyt(t1) != tyt(t2):
            roznice.append({"u": s, "kod_zwykly": k1, "kod_googlebot": k2})
    return roznice


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--baza", default="https://e-kancelaria.app")
    ap.add_argument("--wynik", default="kontrola-seo-techniczna.json")
    ap.add_argument("--bez-przekierowan", action="store_true")
    a = ap.parse_args()
    baza = a.baza.rstrip("/")
    mapy, adresy = adresy_z_map(baza)
    with ThreadPoolExecutor(6) as ex:
        strony = list(ex.map(lambda u: sprawdz_strone(baza, u), sorted(adresy)))
    wynik = {"baza": baza, "mapy": mapy, "adresow_w_mapach": len(adresy), "robots": sprawdz_robots(baza)}
    for s in strony:
        s["mapa"] = adresy[s["u"]]["mapa"]
        s["lastmod"] = adresy[s["u"]]["lastmod"]
    wynik["strony"] = strony
    ok = [s for s in strony if s["kod"] == 200]
    prob = {}
    prob["kody_inne_niz_200"] = [{"u": s["u"], "kod": s["kod"], "do": s.get("przekierowanie")} for s in strony if s["kod"] != 200]
    prob["canonical_inny_niz_adres"] = [s["u"] for s in ok if (s["canonical"] or "").rstrip("/") != s["u"].rstrip("/") and not (s["u"].rstrip("/") == baza and s["canonical"] in (baza, baza + "/"))]
    prob["noindex_w_mapie"] = [s["u"] for s in ok if "noindex" in (s["robots"] or "") or "noindex" in (s["x_robots"] or "")]
    prob["bez_title"] = [s["u"] for s in ok if not s["title"]]
    prob["title_powyzej_60"] = [{"u": s["u"], "dl": s["title_dl"]} for s in ok if s["title_dl"] > 60]
    prob["title_ponizej_20"] = [{"u": s["u"], "dl": s["title_dl"]} for s in ok if s["title_dl"] < 20]
    prob["bez_opisu"] = [s["u"] for s in ok if not s["opis"]]
    prob["opis_powyzej_165"] = [{"u": s["u"], "dl": s["opis_dl"]} for s in ok if s["opis_dl"] > 165]
    prob["opis_ponizej_70"] = [{"u": s["u"], "dl": s["opis_dl"]} for s in ok if 0 < s["opis_dl"] < 70]
    for pole, nazwa in (("title", "title"), ("opis", "opis")):
        g = defaultdict(list)
        for s in ok:
            if s[pole]:
                g[s[pole]].append(s["u"])
        prob[f"{nazwa}_zduplikowany"] = [{"tekst": k, "adresy": v} for k, v in g.items() if len(v) > 1]
    prob["h1_brak_lub_wiele"] = [{"u": s["u"], "h1": s["h1"]} for s in ok if len(s["h1"]) != 1]
    prob["hreflang_obecny"] = [s["u"] for s in ok if s["hreflang"]]
    prob["jsonld_bledny_json"] = [s["u"] for s in ok if s["jsonld_bledne"]]
    prob["obrazy_bez_alt"] = [{"u": s["u"], "n": s["obrazy_bez_alt"]} for s in ok if s["obrazy_bez_alt"]]
    prob["obrazy_bez_wymiarow"] = [{"u": s["u"], "n": s["obrazy_bez_wymiarow"]} for s in ok if s["obrazy_bez_wymiarow"]]
    prob["bez_og_image"] = [s["u"] for s in ok if not s["og_image"]]
    prob["bez_breadcrumblist_poza_glowna"] = [s["u"] for s in ok if s["u"].rstrip("/") != baza and "BreadcrumbList" not in s["jsonld_typy"]]
    prob["slow_main_ponizej_250"] = [{"u": s["u"], "slow": s["slow_main"]} for s in ok if s["slow_main"] < 250]
    przych = Counter()
    for s in ok:
        for l in s["linki_wychodzace"]:
            if l != s["u"].rstrip("/"):
                przych[l] += 1
    norm = {u.rstrip("/") or "/": u for u in adresy}
    wynik["linki_przychodzace"] = {u: przych.get(u.rstrip("/"), 0) for u in sorted(adresy)}
    prob["jeden_link_przychodzacy_lub_mniej"] = [{"u": u, "n": n} for u, n in wynik["linki_przychodzace"].items() if n <= 1]
    wynik["problemy"] = prob
    wynik["podsumowanie"] = {k: len(v) for k, v in prob.items()}
    wynik["typy_jsonld"] = dict(Counter(t for s in ok for t in set(s["jsonld_typy"])))
    if not a.bez_przekierowan:
        wynik["przekierowania"] = sprawdz_przekierowania(baza)
    wynik["strony_404"] = sprawdz_404(baza)
    wynik["parametry"] = sprawdz_parametry(baza)
    wynik["googlebot_a_zwykly"] = sprawdz_googlebota(baza, ["/", "/porady", "/rozwod/katowice", "/przepisy/kodeks-cywilny/art-118"])
    json.dump(wynik, open(a.wynik, "w"), ensure_ascii=False, indent=1)
    print(json.dumps(wynik["podsumowanie"], ensure_ascii=False, indent=1))
    print("typy JSON-LD:", wynik["typy_jsonld"])
    print("zapisano", a.wynik)


if __name__ == "__main__":
    sys.exit(main())
