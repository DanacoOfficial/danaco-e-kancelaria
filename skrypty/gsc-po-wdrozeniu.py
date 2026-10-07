#!/usr/bin/env python3
"""Zgłoszenia do Google Search Console po wdrożeniu etapu 4 (uruchamia koordynator PO wdrożeniu).

Kolejno:
  1. sprawdza na produkcji, że mapy i nowe strony odpowiadają 200 (bez tego nic nie zgłasza);
  2. zgłasza ponownie sitemap-index.xml i segmenty 0–5 (nowy segment 5.xml = artykuły przepisów);
  3. robi inspekcję URL strony głównej, /przepisy, 6 kodeksów i wszystkich artykułów z 5.xml
     i zapisuje wynik (punkt odniesienia do porównań po 7, 14 i 28 dniach).

Klucz konta usługi czytany z danaco-nexus przez ssh, wartości nie są wypisywane.
Użycie:  python3 gsc-po-wdrozeniu.py [--bez-zgloszen] [--wynik plik.json]
API nie ma „Poproś o zindeksowanie” — to robi się ręcznie w interfejsie GSC.
"""
import argparse, json, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

import jwt  # PyJWT

WITRYNA = "sc-domain:e-kancelaria.app"
BAZA = "https://e-kancelaria.app"
KLUCZ = "/danaco/uzytkownik/admin/.sekrety/danaco-nexus-b3032ef55523.json"


def token():
    d = json.loads(subprocess.check_output(["ssh", "danaco-nexus", f"cat {KLUCZ}"]))
    teraz = int(time.time())
    a = jwt.encode({"iss": d["client_email"], "scope": "https://www.googleapis.com/auth/webmasters",
                    "aud": d["token_uri"], "iat": teraz, "exp": teraz + 3600}, d["private_key"], algorithm="RS256")
    b = urllib.parse.urlencode({"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": a}).encode()
    return json.load(urllib.request.urlopen(d["token_uri"], b))["access_token"]


def wolaj(T, metoda, url, cialo=None):
    zad = urllib.request.Request(url, method=metoda, data=json.dumps(cialo).encode() if cialo is not None else None,
                                 headers={"Authorization": "Bearer " + T, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(zad, timeout=60) as r:
            s = r.read().decode()
            return r.status, (json.loads(s) if s else {})
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def pobierz(sciezka):
    with urllib.request.urlopen(urllib.request.Request(BAZA + sciezka, headers={"User-Agent": "e-kancelaria-kontrola"}), timeout=30) as r:
        return r.status, r.read().decode()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--bez-zgloszen", action="store_true", help="tylko inspekcja, bez ponownego zgłaszania map")
    ap.add_argument("--wynik", default="gsc-po-wdrozeniu.json")
    a = ap.parse_args()

    # 1. Kontrola produkcji
    _, indeks = pobierz("/sitemap-index.xml")
    mapy = re.findall(r"<loc>([^<]+)</loc>", indeks)
    if f"{BAZA}/sitemap/5.xml" not in mapy:
        sys.exit("BŁĄD: w sitemap-index.xml nie ma sitemap/5.xml — wydanie etapu 4 nie jest wdrożone.")
    adresy = []
    for m in mapy:
        st, xml = pobierz(m.replace(BAZA, ""))
        if st != 200:
            sys.exit(f"BŁĄD: {m} → {st}")
        if m.endswith(("/4.xml", "/5.xml")):
            adresy += re.findall(r"<loc>([^<]+)</loc>", xml)
    adresy = [BAZA + "/"] + adresy
    for u in adresy:
        st, _ = pobierz(u.replace(BAZA, "") or "/")
        if st != 200:
            sys.exit(f"BŁĄD: {u} → {st}")
    print(f"Produkcja: {len(mapy)} map, {len(adresy)} adresów do inspekcji, wszystkie 200.")

    T = token()
    q = urllib.parse.quote(WITRYNA, safe="")

    # 2. Ponowne zgłoszenie map
    if not a.bez_zgloszen:
        for m in [f"{BAZA}/sitemap-index.xml"] + mapy:
            st, _ = wolaj(T, "PUT", f"https://www.googleapis.com/webmasters/v3/sites/{q}/sitemaps/{urllib.parse.quote(m, safe='')}")
            print(f"zgłoszenie {m}: {st}")

    # 3. Inspekcja URL (limit API 2000/dzień, 600/min)
    def jeden(u):
        st, d = wolaj(T, "POST", "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
                      {"inspectionUrl": u, "siteUrl": WITRYNA, "languageCode": "pl"})
        if st != 200:
            return {"u": u, "blad": st}
        i = d["inspectionResult"]["indexStatusResult"]
        return {"u": u, "stan": i.get("coverageState"), "skan": i.get("lastCrawlTime"), "mapy": i.get("sitemap")}

    with ThreadPoolExecutor(5) as ex:
        wyniki = list(ex.map(jeden, adresy))
    json.dump(wyniki, open(a.wynik, "w"), ensure_ascii=False, indent=1)
    licz = {}
    for w in wyniki:
        k = w.get("stan") or f"błąd {w.get('blad')}"
        licz[k] = licz.get(k, 0) + 1
    for k, v in sorted(licz.items(), key=lambda x: -x[1]):
        print(v, k)
    print(f"Wynik: {a.wynik}")


if __name__ == "__main__":
    main()
