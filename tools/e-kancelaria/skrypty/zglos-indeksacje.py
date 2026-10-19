#!/usr/bin/env python3
"""Lista adresów do indeksacji i zgłoszenie map witryny w Search Console (konto usługi właściciela sc-domain:e-kancelaria.app).

Google Indexing API przyjmuje wyłącznie strony z ofertami pracy (JobPosting) i transmisje na żywo (BroadcastEvent);
dla zwykłych stron zgłoszenia URL_UPDATED nie przyspieszają indeksacji, więc skrypt ich nie wysyła. Zamiast tego:
  1. buduje listę adresów wymagających uwagi i zapisuje ją w raporcie (zglos-indeksacje-RRRR-MM-DD.json);
  2. zgłasza do Search Console wszystkie segmenty z /sitemap-index.xml (sitemaps.submit; wymaga zakresu `auth/webmasters`).

Tryby listy:
  ADRES ...      wskazane adresy;
  (domyślnie)    niezaindeksowane adresy mapy priorytetowej (segment sitemap/6.xml) według inspekcji URL;
  --wszystkie    adresy ze wszystkich map w kolejności: niezaindeksowane według dzisiejszej kontroli, potem nigdy niezgłaszane,
                 potem zgłoszone najdawniej; adresy zaindeksowane i zgłoszone w ciągu 7 dni są pomijane.
Liczbę i adresy segmentów skrypt czyta z /sitemap-index.xml. Stan listy: zgloszenia-indeksacji.json.

Użycie: zglos-indeksacje.py [--wyjscie KATALOG] [--limit 200] [--wszystkie] [--bez-map] [ADRES ...]
"""
import argparse
import json
import re
import urllib.parse
from datetime import date, timedelta
from pathlib import Path

import gsc_klient as g

ZAKRES_ZGLOSZENIA_MAP = "https://www.googleapis.com/auth/webmasters"
SEGMENT_PRIORYTETOWY = "/sitemap/6.xml"


def segmenty_z_indeksu(xml):
    """Adresy segmentów z treści /sitemap-index.xml (kolejność z pliku, bez powtórzeń)."""
    return list(dict.fromkeys(m.strip() for m in re.findall(r"<loc>([^<]+)</loc>", xml or "")))


def segmenty_witryny():
    st, xml = g.pobierz("/sitemap-index.xml")
    return segmenty_z_indeksu(xml) if st == 200 else []


def adresy_mapy(segment):
    _, tresc = g.pobierz(segment)
    return re.findall(r"<loc>([^<]+)</loc>", tresc)


def segment_priorytetowy(segmenty):
    return next((s for s in segmenty if s.endswith(SEGMENT_PRIORYTETOWY)), None)


def niezaindeksowane_priorytetowe(segmenty):
    segment = segment_priorytetowy(segmenty)
    adresy = adresy_mapy(segment) if segment else [u for s in segmenty for u in adresy_mapy(s)]
    wyniki = g.inspekcje(g.token(), adresy)
    return [w["u"] for w in wyniki if w.get("kategoria") != "zaindeksowana"]


def kolejka_wszystkich(wyjscie, stan, segmenty):
    kontrola = Path(wyjscie) / f"kontrola-{date.today().isoformat()}.json"
    kategorie = {}
    if kontrola.exists():
        kategorie = {x["u"]: x["kategoria"] for x in json.loads(kontrola.read_text())["inspekcja"]["szczegoly"]}
    granica = (date.today() - timedelta(days=7)).isoformat()
    adresy = list(dict.fromkeys(u for s in segmenty for u in adresy_mapy(s)))
    pomin = [u for u in adresy if kategorie.get(u) == "zaindeksowana" and stan.get(u, "") >= granica]
    reszta = [u for u in adresy if u not in pomin]
    return sorted(reszta, key=lambda u: (u not in kategorie or kategorie[u] == "zaindeksowana", stan.get(u, "")))


def zglos_mapy(segmenty):
    """Zgłasza segmenty map do Search Console (PUT sitemaps); zwraca [{mapa, kod}]."""
    T = g.token(ZAKRES_ZGLOSZENIA_MAP)
    witryna = urllib.parse.quote(g.WITRYNA, safe="")
    wynik = []
    for mapa in segmenty:
        kod, _ = g.wolaj(T, "PUT", f"{g.API_WM}/sites/{witryna}/sitemaps/{urllib.parse.quote(mapa, safe='')}")
        wynik.append({"mapa": mapa, "kod": kod})
    return wynik


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--wyjscie", default=".")
    p.add_argument("--limit", type=int, default=200)
    p.add_argument("--wszystkie", action="store_true")
    p.add_argument("--bez-map", action="store_true", help="tylko lista adresów, bez zgłaszania map")
    p.add_argument("adresy", nargs="*")
    a = p.parse_args()

    plik_stanu = Path(a.wyjscie) / "zgloszenia-indeksacji.json"
    stan = json.loads(plik_stanu.read_text()) if plik_stanu.exists() else {}
    segmenty = segmenty_witryny()
    if a.adresy:
        adresy = a.adresy
    elif a.wszystkie:
        adresy = kolejka_wszystkich(a.wyjscie, stan, segmenty)
    else:
        adresy = niezaindeksowane_priorytetowe(segmenty)
    adresy = adresy[: a.limit]
    mapy = [] if a.bez_map else zglos_mapy(segmenty)
    for u in adresy:
        stan[u] = date.today().isoformat()
    plik_stanu.write_text(json.dumps(stan, ensure_ascii=False, indent=1, sort_keys=True))
    plik = Path(a.wyjscie) / f"zglos-indeksacje-{date.today().isoformat()}.json"
    plik.write_text(json.dumps({"adresy": adresy, "segmenty": segmenty, "zgloszone_mapy": mapy}, ensure_ascii=False, indent=1))
    ok = sum(1 for m in mapy if m["kod"] in (200, 204))
    print(f"{date.today().isoformat()} adresów na liście: {len(adresy)}; mapy zgłoszone: {ok}/{len(mapy)}; zapis {plik}")


if __name__ == "__main__":
    main()
