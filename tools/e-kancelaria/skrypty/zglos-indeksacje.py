#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Lista adresów do indeksacji i zgłoszenie map witryny w Search Console (konto usługi właściciela sc-domain:e-kancelaria.app).

Google Indexing API przyjmuje wyłącznie strony z ofertami pracy (JobPosting) i transmisje na żywo (BroadcastEvent);
dla zwykłych stron zgłoszenia URL_UPDATED nie przyspieszają indeksacji, więc skrypt ich nie wysyła. Zamiast tego:
  1. buduje listę adresów wymagających uwagi (do ręcznego „Poproś o zindeksowanie” w panelu GSC) i zapisuje ją w raporcie
     (zglos-indeksacje-RRRR-MM-DD.json). Adresów NIE zapisuje jako „zgłoszone”, bo nic nie jest wysyłane;
  2. zgłasza do Search Console (sitemaps.submit; zakres `auth/webmasters`) tylko te mapy (indeks i segmenty), których
     treść zmieniła się od ostatniego zgłoszenia (skrót SHA-256 pliku), których Search Console nie zna albo które
     w Search Console mają errors>0 lub isPending. Mapy bez zmian nie są zgłaszane codziennie (SEO-26-7, SEO-26-20).

Tryby listy:
  ADRES ...      wskazane adresy;
  (domyślnie)    niezaindeksowane adresy listy kontrolnej (gsc-lista-kontrolna.tsv) według inspekcji URL;
  --wszystkie    adresy ze wszystkich map: najpierw niezaindeksowane według dzisiejszej kontroli, potem pozostałe.
Tryb --po-wydaniu: tylko mapy (bez inspekcji) — po wdrożeniu nowego wydania zgłasza zmienione mapy; z --na-sucho
wypisuje, co zostałoby zgłoszone, bez wysyłki. Stan map: mapy-zgloszone.json (mapa -> skrót, data zgłoszenia).

Użycie: zglos-indeksacje.py [--wyjscie KATALOG] [--limit 200] [--wszystkie] [--bez-map] [--po-wydaniu] [--na-sucho] [ADRES ...]
"""
import argparse
import hashlib
import json
import re
import urllib.parse
from datetime import date
from pathlib import Path

import gsc_klient as g

ZAKRES_ZGLOSZENIA_MAP = "https://www.googleapis.com/auth/webmasters"
INDEKS_MAP = "/sitemap-index.xml"


def segmenty_z_indeksu(xml):
    """Adresy segmentów z treści /sitemap-index.xml (kolejność z pliku, bez powtórzeń)."""
    return list(dict.fromkeys(m.strip() for m in re.findall(r"<loc>([^<]+)</loc>", xml or "")))


def skrot(tresc):
    return hashlib.sha256((tresc or "").encode()).hexdigest()


def mapy_witryny_z_trescia():
    """{adres mapy: treść} dla indeksu i wszystkich segmentów (tylko odpowiedzi 200)."""
    st, xml = g.pobierz(INDEKS_MAP)
    if st != 200:
        return {}
    wynik = {g.BAZA + INDEKS_MAP: xml}
    for s in segmenty_z_indeksu(xml):
        st, tresc = g.pobierz(s)
        if st == 200:
            wynik[s] = tresc
    return wynik


def stan_map_gsc(T):
    """{adres mapy: {errors, isPending, lastSubmitted}} z sitemaps.list."""
    kod, d = g.mapy_witryny(T)
    if kod != 200 or not isinstance(d, dict):
        return {}
    return {m["path"]: {"errors": int(m.get("errors", 0) or 0), "isPending": bool(m.get("isPending")),
                        "lastSubmitted": m.get("lastSubmitted")} for m in d.get("sitemap", [])}


def mapy_do_zgloszenia(tresci, stan_lokalny, stan_gsc):
    """[(mapa, powód)] — zmieniony skrót, mapa nieznana Search Console, errors>0 albo isPending. Kolejność: segmenty, indeks na końcu."""
    wynik = []
    for mapa, tresc in tresci.items():
        poprzedni = (stan_lokalny.get(mapa) or {}).get("skrot")
        gsc = stan_gsc.get(mapa)
        if gsc is None:
            wynik.append((mapa, "nieznana w Search Console"))
        elif gsc["errors"] > 0:
            wynik.append((mapa, f"errors={gsc['errors']} w Search Console"))
        elif gsc["isPending"]:
            wynik.append((mapa, "isPending w Search Console"))
        elif poprzedni is not None and poprzedni != skrot(tresc):
            wynik.append((mapa, "zmiana treści"))
        # poprzedni is None przy mapie znanej i bez błędów: pierwszy bieg nowej metody — tylko zapamiętanie skrótu (main)
    return sorted(wynik, key=lambda x: x[0].endswith(INDEKS_MAP))


def adresy_mapy(segment):
    _, tresc = g.pobierz(segment)
    return re.findall(r"<loc>([^<]+)</loc>", tresc)


def niezaindeksowane_z_listy_kontrolnej():
    adresy = sorted({g.BAZA + ("" if w["adres"] == "/" else w["adres"]) for w in g.lista_kontrolna()})
    wyniki = g.inspekcje(g.token(), adresy)
    return [w["u"] for w in wyniki if w.get("kategoria") != "zaindeksowana"]


def kolejka_wszystkich(wyjscie, segmenty):
    kontrola = Path(wyjscie) / f"kontrola-{date.today().isoformat()}.json"
    kategorie = {}
    if kontrola.exists():
        kategorie = {x["u"]: x["kategoria"] for x in json.loads(kontrola.read_text())["inspekcja"]["szczegoly"]}
    adresy = list(dict.fromkeys(u for s in segmenty for u in adresy_mapy(s)))
    return [u for u in adresy if kategorie.get(u) not in (None, "zaindeksowana")]


def zglos_mapy(mapy):
    """Zgłasza mapy do Search Console (PUT sitemaps); zwraca [{mapa, kod}]."""
    if not mapy:
        return []
    T = g.token(ZAKRES_ZGLOSZENIA_MAP)
    witryna = urllib.parse.quote(g.WITRYNA, safe="")
    wynik = []
    for mapa in mapy:
        kod, _ = g.wolaj(T, "PUT", f"{g.API_WM}/sites/{witryna}/sitemaps/{urllib.parse.quote(mapa, safe='')}")
        wynik.append({"mapa": mapa, "kod": kod})
    return wynik


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--wyjscie", default=".")
    p.add_argument("--limit", type=int, default=200)
    p.add_argument("--wszystkie", action="store_true")
    p.add_argument("--bez-map", action="store_true", help="tylko lista adresów, bez zgłaszania map")
    p.add_argument("--po-wydaniu", action="store_true", help="tylko mapy: zgłoś zmienione po wdrożeniu wydania")
    p.add_argument("--na-sucho", action="store_true", help="wypisz mapy do zgłoszenia bez wysyłki")
    p.add_argument("adresy", nargs="*")
    a = p.parse_args()

    plik_map = Path(a.wyjscie) / "mapy-zgloszone.json"
    stan_map = json.loads(plik_map.read_text()) if plik_map.exists() else {}
    tresci = mapy_witryny_z_trescia()
    segmenty = [m for m in tresci if not m.endswith(INDEKS_MAP)]

    adresy = []
    if not a.po_wydaniu:
        if a.adresy:
            adresy = a.adresy
        elif a.wszystkie:
            adresy = kolejka_wszystkich(a.wyjscie, segmenty)
        else:
            adresy = niezaindeksowane_z_listy_kontrolnej()
        adresy = adresy[: a.limit]

    do_zgloszenia = [] if a.bez_map else mapy_do_zgloszenia(tresci, stan_map, stan_map_gsc(g.token()))
    for mapa, powod in do_zgloszenia:
        print(f"{'[na sucho] ' if a.na_sucho else ''}zgłoszenie mapy {mapa}: {powod}")
    mapy = [] if a.na_sucho else zglos_mapy([m for m, _ in do_zgloszenia])
    for m in mapy:
        if m["kod"] in (200, 204):
            stan_map[m["mapa"]] = {"skrot": skrot(tresci[m["mapa"]]), "zgloszono": date.today().isoformat()}
    zgloszone_teraz = {m for m, _ in do_zgloszenia}
    for mapa, tresc in tresci.items():
        if mapa not in stan_map and mapa not in zgloszone_teraz and not a.bez_map:
            stan_map[mapa] = {"skrot": skrot(tresc), "zgloszono": None}
    if not a.na_sucho:
        plik_map.write_text(json.dumps(stan_map, ensure_ascii=False, indent=1, sort_keys=True))
        plik = Path(a.wyjscie) / f"zglos-indeksacje-{date.today().isoformat()}.json"
        plik.write_text(json.dumps({"adresy_do_recznego_zgloszenia": adresy, "segmenty": segmenty,
                                    "mapy_do_zgloszenia": [{"mapa": m, "powod": p} for m, p in do_zgloszenia],
                                    "zgloszone_mapy": mapy}, ensure_ascii=False, indent=1))
    ok = sum(1 for m in mapy if m["kod"] in (200, 204))
    print(f"{date.today().isoformat()} adresów do ręcznego zgłoszenia: {len(adresy)}; map do zgłoszenia: {len(do_zgloszenia)}; "
          f"zgłoszone: {ok}/{len(mapy)}{' (na sucho, bez wysyłki)' if a.na_sucho else ''}")


if __name__ == "__main__":
    main()
