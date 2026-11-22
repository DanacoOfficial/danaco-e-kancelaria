#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Wspólny klient Google Search Console dla skryptów e-kancelaria.app (konto usługi, tylko odczyt oraz zgłoszenie map).

Klucz konta usługi leży na danaco-nexus. Skrypty uruchamia się na nexusie (klucz czytany lokalnie, JWT podpisywany przez
openssl z deskryptora potoku); poza nexusem klucz jest czytany przez ssh w pamięci. Nigdy nie jest zapisywany ani wypisywany.
Moduł używają: gsc-audyt.py (pełny audyt), gsc-kontrola-cykliczna.py (pomiar po wdrożeniu) i kolejka-indeksacji.py.
"""
import base64
import json
import os
import re
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date


WITRYNA = "sc-domain:e-kancelaria.app"
BAZA = "https://e-kancelaria.app"
# Klucz konta usługi w jednym magazynie sekretów na nexusie (/etc/danaco/secrets), odczyt przez SSH.
KLUCZ = "/etc/danaco/secrets/api/google-search-console.json"
API_WM = "https://www.googleapis.com/webmasters/v3"

# Frazy marki (zapytania zawierające): pozycja strony głównej dla własnej nazwy to miernik SEO-N1.
MARKA = ["e-kancelaria", "e kancelaria", "ekancelaria", "kancelaria.app", "elektroniczna kancelaria",
         "kancelaria elektroniczna"]
# Frazy usług kontrolowane co tydzień (dokładne zapytania z Search Console, stan 07.10.2026).
FRAZY_USLUG = ["pisma procesowe wrocław", "pisma procesowe łódź", "sprzeciw od nakazu zapłaty łódź",
               "sprzeciw od nakazu zapłaty białystok", "odwołanie do sądu pracy gdańsk", "sprawy spadkowe szczecin",
               "pozew o rozwód kraków", "alimenty kraków", "city parking group wezwanie do zapłaty",
               "apcoa wezwanie do zapłaty czy płacić", "polski prawnik symulator"]
API_INSPEKCJA = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"


def _b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def _podpis_rs256(dane, klucz_pem):
    """Podpis RS256 przez openssl; klucz trafia do openssl potokiem (/dev/fd), bez pliku na dysku."""
    r, w = os.pipe()
    try:
        p = subprocess.Popen(["openssl", "dgst", "-sha256", "-sign", f"/dev/fd/{r}"], stdin=subprocess.PIPE,
                             stdout=subprocess.PIPE, stderr=subprocess.PIPE, pass_fds=(r,))
        os.close(r)
        os.write(w, klucz_pem.encode())
        os.close(w)
        w = None
        wyj, _ = p.communicate(dane)
        if p.returncode != 0:
            raise RuntimeError("openssl: podpis JWT nieudany")
        return wyj
    finally:
        if w is not None:
            os.close(w)


def klucz_konta():
    # Magazyn sekretów /etc/danaco/secrets/api jest identyczny na obu serwerach: gdy plik jest czytelny lokalnie (konto usługi
    # danaco-e-kancelaria ma ACL do odczytu, F5.1), nie potrzeba ssh do danaco-nexus; inaczej odczyt przez ssh jak dotąd.
    try:
        with open(KLUCZ, encoding="utf-8") as plik:
            return json.load(plik)
    except OSError:
        return json.loads(subprocess.check_output(["ssh", "-o", "BatchMode=yes", "danaco-nexus", f"cat {KLUCZ}"]))


def token(zakres="https://www.googleapis.com/auth/webmasters.readonly"):
    """Token dostępu z klucza konta usługi. Zakres tylko do odczytu; zgłoszenie map wymaga `auth/webmasters`."""
    d = klucz_konta()
    teraz = int(time.time())
    naglowek = _b64(json.dumps({"alg": "RS256", "typ": "JWT"}).encode())
    tresc = _b64(json.dumps({"iss": d["client_email"], "scope": zakres, "aud": d["token_uri"],
                              "iat": teraz, "exp": teraz + 3600}).encode())
    a = f"{naglowek}.{tresc}." + _b64(_podpis_rs256(f"{naglowek}.{tresc}".encode(), d["private_key"]))
    b = urllib.parse.urlencode({"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": a}).encode()
    return json.load(urllib.request.urlopen(d["token_uri"], b, timeout=60))["access_token"]


def wolaj(T, metoda, url, cialo=None, powtorz=3):
    """Zwraca (kod, treść JSON albo początek tekstu błędu). Powtarza przy 429 i 5xx."""
    dane = json.dumps(cialo).encode() if cialo is not None else None
    for proba in range(powtorz):
        zad = urllib.request.Request(url, method=metoda, data=dane,
                                     headers={"Authorization": "Bearer " + T, "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(zad, timeout=90) as r:
                s = r.read().decode()
                return r.status, (json.loads(s) if s else {})
        except urllib.error.HTTPError as e:
            tresc = e.read().decode()[:400]
            if e.code in (429, 500, 502, 503) and proba < powtorz - 1:
                time.sleep(4 * (proba + 1))
                continue
            return e.code, tresc
        except (urllib.error.URLError, TimeoutError) as e:
            if proba < powtorz - 1:
                time.sleep(4 * (proba + 1))
                continue
            return 0, str(e)[:300]
    return 0, "nieznany błąd"


def pobierz(sciezka, naglowki=None):
    """Pobranie strony produkcji (kod, treść)."""
    zad = urllib.request.Request(BAZA + sciezka if sciezka.startswith("/") else sciezka,
                                 headers=naglowki or {"User-Agent": "e-kancelaria-kontrola"})
    try:
        with urllib.request.urlopen(zad, timeout=30) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""


def adresy_z_map():
    """Adresy ze wszystkich map witryny na produkcji: (lista map, słownik adres -> {mapa, lastmod})."""
    _, indeks = pobierz("/sitemap-index.xml")
    mapy = re.findall(r"<loc>([^<]+)</loc>", indeks)
    adresy = {}
    for m in mapy:
        st, xml = pobierz(m)
        if st != 200:
            continue
        for blok in re.findall(r"<url>(.*?)</url>", xml, re.S):
            loc = re.search(r"<loc>([^<]+)</loc>", blok)
            lm = re.search(r"<lastmod>([^<]+)</lastmod>", blok)
            if loc:
                adresy[loc.group(1)] = {"mapa": m, "lastmod": lm.group(1) if lm else None}
    return mapy, adresy


def kategoria(r):
    """Normalizuje wynik inspekcji (pola jak w słowniku z inspekcja()) do kategorii powodu, odporne na język komunikatów."""
    stan = (r.get("stan") or "").lower()
    if r.get("verdict") == "PASS":
        return "zaindeksowana"
    if "nieznany" in stan or "unknown to google" in stan:
        return "nieznany_google"
    if "wykryta" in stan or "discovered" in stan:
        return "wykryta_niezindeksowana"
    if "zeskanowana" in stan or "crawled" in stan:
        return "zeskanowana_niezindeksowana"
    if r.get("robots") == "DISALLOWED" or "robots" in stan:
        return "zablokowana_robots"
    if "noindex" in stan or r.get("indeksowanie") in ("BLOCKED_BY_META_TAG", "BLOCKED_BY_HTTP_HEADER"):
        return "noindex"
    if "przekierowanie" in stan or "redirect" in stan:
        return "przekierowanie"
    if "kanoniczn" in stan or "canonical" in stan or "duplikat" in stan or "duplicate" in stan:
        return "duplikat_lub_inny_kanoniczny"
    if "404" in stan or "not found" in stan:
        return "404"
    return "inne"


def inspekcja(T, url, jezyk="pl"):
    """Inspekcja jednego adresu; zwraca słownik z polami istotnymi dla indeksacji."""
    kod, d = wolaj(T, "POST", API_INSPEKCJA, {"inspectionUrl": url, "siteUrl": WITRYNA, "languageCode": jezyk})
    if kod != 200 or not isinstance(d, dict):
        return {"u": url, "blad": kod, "komunikat": d if isinstance(d, str) else None}
    w = d.get("inspectionResult", {})
    i = w.get("indexStatusResult", {})
    r = {
        "u": url,
        "verdict": i.get("verdict"),
        "stan": i.get("coverageState"),
        "robots": i.get("robotsTxtState"),
        "indeksowanie": i.get("indexingState"),
        "pobranie": i.get("pageFetchState"),
        "skan": i.get("lastCrawlTime"),
        "skaner": i.get("crawledAs"),
        "kanoniczny_google": i.get("googleCanonical"),
        "kanoniczny_witryny": i.get("userCanonical"),
        "mapy": i.get("sitemap"),
        "linkujace": (i.get("referringUrls") or [])[:5],
    }
    r["kategoria"] = kategoria(r)
    ru = w.get("richResultsResult")
    if ru:
        r["dane_strukturalne"] = {
            "verdict": ru.get("verdict"),
            "elementy": [{"typ": e.get("richResultType"),
                          "problemy": [p.get("issueMessage") for e in [e] for p in e.get("items", [{}])[0].get("issues", [])]}
                         for e in ru.get("detectedItems", [])],
        }
    mu = w.get("mobileUsabilityResult")
    if mu:
        r["mobilnosc"] = {"verdict": mu.get("verdict"), "problemy": [p.get("issueType") for p in mu.get("issues", [])]}
    return r


def inspekcje(T, adresy, watki=5):
    with ThreadPoolExecutor(watki) as ex:
        return list(ex.map(lambda u: inspekcja(T, u), adresy))


def zapytanie_skutecznosci(T, od, do, wymiary, limit=25000, typ="web", filtr=None):
    """Search Analytics: wszystkie wiersze dla danych wymiarów (stronicowanie po 25 000)."""
    q = urllib.parse.quote(WITRYNA, safe="")
    wiersze, start = [], 0
    while True:
        cialo = {"startDate": od, "endDate": do, "dimensions": wymiary, "rowLimit": min(limit, 25000),
                 "startRow": start, "type": typ, "dataState": "all"}
        if filtr:
            cialo["dimensionFilterGroups"] = [{"filters": filtr}]
        kod, d = wolaj(T, "POST", f"{API_WM}/sites/{q}/searchAnalytics/query", cialo)
        if kod != 200:
            return wiersze, f"{kod} {d}"
        czesc = d.get("rows", [])
        wiersze += czesc
        if len(czesc) < min(limit, 25000) or len(wiersze) >= limit:
            return wiersze, None
        start += len(czesc)


def mapy_witryny(T):
    q = urllib.parse.quote(WITRYNA, safe="")
    return wolaj(T, "GET", f"{API_WM}/sites/{q}/sitemaps")


# ── Lista kontrolna zmian SEO: adresy zmienione w danej pracy i data jej wdrożenia ─────────────────────────────
LISTA_KONTROLNA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gsc-lista-kontrolna.tsv")
RELEASE_BIEZACE = "/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/website/current"


def lista_kontrolna(plik=LISTA_KONTROLNA):
    """Wiersze listy kontrolnej: [{zmiana, znacznik, adres, opis}] (pomija komentarze i nagłówek)."""
    try:
        linie = open(plik, encoding="utf-8").read().splitlines()
    except FileNotFoundError:
        return []
    wiersze = [l.split("\t") for l in linie if l.strip() and not l.startswith("#")]
    if not wiersze:
        return []
    naglowek, dane = wiersze[0], wiersze[1:]
    return [dict(zip(naglowek, w)) for w in dane if len(w) >= len(naglowek)]


def daty_wdrozen(lista, stan, release=RELEASE_BIEZACE):
    """Uzupełnia `stan` (zmiana -> data RRRR-MM-DD) datą wydania, w którym pierwszy raz pojawił się znacznik zmiany.

    Data pochodzi z pola `data` pliku WYDANIE bieżącego wydania; zmiana jeszcze niewdrożona nie dostaje daty."""
    for zmiana, znacznik in {(w["zmiana"], w["znacznik"]) for w in lista}:
        if zmiana in stan or not os.path.exists(os.path.join(release, znacznik)):
            continue
        data = None
        try:
            for linia in open(os.path.join(release, "WYDANIE"), encoding="utf-8"):
                if linia.startswith("data="):
                    data = linia[5:15]
        except OSError:
            pass
        stan[zmiana] = data or time.strftime("%Y-%m-%d", time.gmtime())
    return stan


def podsumuj_liste(lista, wyniki, stan, dzien):
    """Stan indeksacji adresów listy kontrolnej względem daty wdrożenia każdej zmiany."""
    po_adresie = {w["u"].replace(BAZA, "") or "/": w for w in wyniki}
    zmiany = {}
    for w in lista:
        z = zmiany.setdefault(w["zmiana"], {"wdrozono": stan.get(w["zmiana"]), "adresy": []})
        r = po_adresie.get(w["adres"], {})
        skan = (r.get("skan") or "")[:10]
        z["adresy"].append({"adres": w["adres"], "kategoria": r.get("kategoria") or "blad", "skan": skan or None,
                            "skan_po_wdrozeniu": bool(z["wdrozono"] and skan and skan >= z["wdrozono"]), "opis": w["opis"]})
    for z in zmiany.values():
        a = z["adresy"]
        z["dni_od_wdrozenia"] = (dzien - date.fromisoformat(z["wdrozono"])).days if z["wdrozono"] else None
        z["razem"] = len(a)
        z["zaindeksowane"] = sum(1 for x in a if x["kategoria"] == "zaindeksowana")
        z["zeskanowane_po_wdrozeniu"] = sum(1 for x in a if x["skan_po_wdrozeniu"])
        z["kategorie"] = {k: sum(1 for x in a if x["kategoria"] == k) for k in sorted({x["kategoria"] for x in a})}
    return zmiany
