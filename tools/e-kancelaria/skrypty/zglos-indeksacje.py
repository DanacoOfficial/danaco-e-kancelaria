#!/usr/bin/env python3
"""Zgłoszenie adresów do Google Indexing API (URL_UPDATED) kontem usługi właściciela usługi sc-domain:e-kancelaria.app.

Tryby:
  ADRES ...      wskazane adresy;
  (domyślnie)    niezaindeksowane adresy mapy priorytetowej (sitemap/6.xml) według inspekcji URL;
  --wszystkie    adresy ze wszystkich map w kolejności: niezaindeksowane według dzisiejszej kontroli, potem nigdy niezgłaszane,
                 potem zgłoszone najdawniej; adresy zgłoszone w ciągu 7 dni i zaindeksowane są pomijane.
Limit API: 200 zgłoszeń dziennie. Stan zgłoszeń: zgloszenia-indeksacji.json, wynik biegu: zglos-indeksacje-RRRR-MM-DD.json.

Użycie: zglos-indeksacje.py [--wyjscie KATALOG] [--limit 200] [--wszystkie] [ADRES ...]
"""
import argparse
import json
import re
from datetime import date, timedelta
from pathlib import Path

import gsc_klient as g

API = "https://indexing.googleapis.com/v3/urlNotifications:publish"
ZAKRES = "https://www.googleapis.com/auth/indexing"
MAP = 7


def adresy_mapy(numer):
    _, tresc = g.pobierz(f"/sitemap/{numer}.xml")
    return re.findall(r"<loc>([^<]+)</loc>", tresc)


def niezaindeksowane_priorytetowe():
    wyniki = g.inspekcje(g.token(), adresy_mapy(6))
    return [w["u"] for w in wyniki if w.get("kategoria") != "zaindeksowana"]


def kolejka_wszystkich(wyjscie, stan):
    kontrola = Path(wyjscie) / f"kontrola-{date.today().isoformat()}.json"
    kategorie = {}
    if kontrola.exists():
        kategorie = {x["u"]: x["kategoria"] for x in json.loads(kontrola.read_text())["inspekcja"]["szczegoly"]}
    granica = (date.today() - timedelta(days=7)).isoformat()
    adresy = list(dict.fromkeys(u for n in range(MAP) for u in adresy_mapy(n)))
    pomin = [u for u in adresy if kategorie.get(u) == "zaindeksowana" and stan.get(u, "") >= granica]
    reszta = [u for u in adresy if u not in pomin]
    return sorted(reszta, key=lambda u: (u not in kategorie or kategorie[u] == "zaindeksowana", stan.get(u, "")))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--wyjscie", default=".")
    p.add_argument("--limit", type=int, default=200)
    p.add_argument("--wszystkie", action="store_true")
    p.add_argument("adresy", nargs="*")
    a = p.parse_args()

    plik_stanu = Path(a.wyjscie) / "zgloszenia-indeksacji.json"
    stan = json.loads(plik_stanu.read_text()) if plik_stanu.exists() else {}
    if a.adresy:
        adresy = a.adresy
    elif a.wszystkie:
        adresy = kolejka_wszystkich(a.wyjscie, stan)
    else:
        adresy = niezaindeksowane_priorytetowe()
    T = g.token(ZAKRES)
    wynik = []
    for u in adresy[: a.limit]:
        kod, odp = g.wolaj(T, "POST", API, {"url": u, "type": "URL_UPDATED"})
        wynik.append({"adres": u, "kod": kod, "odpowiedz": odp if kod != 200 else None})
        if kod == 200:
            stan[u] = date.today().isoformat()
        if kod == 429:
            break
    plik_stanu.write_text(json.dumps(stan, ensure_ascii=False, indent=1, sort_keys=True))
    plik = Path(a.wyjscie) / f"zglos-indeksacje-{date.today().isoformat()}.json"
    plik.write_text(json.dumps(wynik, ensure_ascii=False, indent=1))
    ok = sum(1 for w in wynik if w["kod"] == 200)
    print(f"{date.today().isoformat()} zgłoszenia do Indexing API: {ok}/{len(wynik)}; zapis {plik}")


if __name__ == "__main__":
    main()
