#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Cykliczna kontrola indeksacji i widoczności e-kancelaria.app w Google Search Console (konto usługi, tylko odczyt).

Każdy bieg zapisuje kontrola-RRRR-MM-DD.json w katalogu wyjściowym i dopisuje wiersz do historia.tsv, żeby po 7, 14 i 28 dniach
od wdrożenia porównać: liczbę zaindeksowanych adresów (lista kontrolna codziennie, wszystkie adresy z map w poniedziałki), stan map,
pozycje fraz marki i usług (ze stroną, którą Google pokazuje), kliknięcia i wyświetlenia oraz kody odpowiedzi dla zweryfikowanych
robotów Google. Adresy z gsc-lista-kontrolna.tsv są sprawdzane w każdym biegu; dla każdej zmiany skrypt zapamiętuje datę wdrożenia
(wdrozenia-zmian.json) i dopisuje jej stan do historia-listy.tsv.

Metodyka (od 27.10.2026, SEO-26-2, SEO-26-20):
  * kliknięcia, wyświetlenia, CTR i pozycja 7 d i 28 d z zapytania Search Analytics BEZ wymiarów (zapasowo: wymiar `date`
    zsumowany). Wiersze wymiaru `query` pomijają zapytania anonimizowane i zaniżały sumy kilkanaście razy;
  * marka = zapytania pasujące do MARKA_WZOR (granica słowa), „pozostałe” = suma bez wymiarów minus marka;
  * „priorytet” = adresy z gsc-lista-kontrolna.tsv (nie segment mapy);
  * próbka stała (te same adresy każdego dnia, wybór po skrócie SHA-1 ścieżki), więc dni są porównywalne;
  * widoczność wg typu strony (instytucje, miasto×temat, porady, przepisy, pozostałe) z wymiaru `page`;
  * luka w dobowym liczniku robotów (brakujące doby) jest zapisywana w JSON i historii.

Użycie:
  gsc-kontrola-cykliczna.py [--tryb auto|probka|pelna] [--wyjscie KATALOG]
  gsc-kontrola-cykliczna.py --porownaj [--wyjscie KATALOG]      zestawienie z historii (dzień 0, 7, 14, 28), także dla zmian z listy
Tryb auto: pełna inspekcja w poniedziałek, w pozostałe dni lista kontrolna i stała próbka 40 adresów z map.
"""
import argparse
import hashlib
import json
import re
import sys
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import gsc_klient as g

WYJSCIE = "/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/gsc"
LICZNIK_BOTOW = "/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/googlebot/boty-google-dobowo.tsv"
POLA_HISTORII = ["data", "tryb", "inspekcja_adresow", "zaindeksowane", "nieznane", "wykryte", "zeskanowane", "inne",
                 "priorytet_zaindeksowane", "priorytet_razem", "mapy_z_bledami", "mapy_oczekujace",
                 "klik_7d", "wysw_7d", "poz_7d", "marka_wysw_28d", "marka_poz_28d", "marka_klik_28d",
                 "boty_google_blokady_7d", "boty_google_zadan_7d",
                 # od 27.10.2026 (metoda v2): wiersze z pustą metodą liczone dawną metodą (suma wierszy `query`)
                 "metoda", "ctr_7d", "klik_28d", "wysw_28d", "ctr_28d", "poz_28d", "marka_klik_7d", "marka_wysw_7d",
                 "pozostale_klik_7d", "pozostale_wysw_7d", "instytucje_klik_7d", "instytucje_wysw_7d", "boty_google_brakujace_doby"]
POLA_HISTORII_LISTY = ["data", "zmiana", "wdrozono", "dni_od_wdrozenia", "adresow", "zaindeksowane", "zeskanowane_po_wdrozeniu",
                       "nieznane", "wykryte", "zeskanowane_niezindeksowane", "inne"]
METODA = "v2-bez-wymiarow"
# Marka: e-kancelaria, ekancelaria, e kancelaria, kancelaria.app — na granicy słowa (nie „prawa autorskie kancelaria”).
MARKA_WZOR = re.compile(r"(?<![\w-])(e[- ]?kancelaria|kancelaria\.app)(?![\w-])", re.I)
TYPY_STRON = [
    ("instytucje", re.compile(r"^/instytucje(/|$)")),
    ("miasto_temat", re.compile(r"^/(rozwod|alimenty|nakaz-zaplaty|windykacja|prawo-pracy|spadki|pisma-procesowe)/[^/]+$")),
    ("porady", re.compile(r"^/porady(/|$)")),
    ("przepisy", re.compile(r"^/przepisy(/|$)")),
]
PROBKA = 40


def okno(T, dni, koniec, wymiary=("query",)):
    od = koniec - timedelta(days=dni - 1)
    wiersze, blad = g.zapytanie_skutecznosci(T, od.isoformat(), koniec.isoformat(), list(wymiary), 25000)
    return wiersze if not blad else [], blad


def suma(wiersze):
    """Suma wierszy (pozycja ważona wyświetleniami). Dla wymiaru `query` zaniża wynik: tylko do podzbiorów (marka)."""
    kl = sum(w["clicks"] for w in wiersze)
    ws = sum(w["impressions"] for w in wiersze)
    return {"klik": int(kl), "wysw": int(ws), "ctr": round(100 * kl / ws, 2) if ws else None,
            "poz": round(sum(w["position"] * w["impressions"] for w in wiersze) / ws, 2) if ws else None}


def okno_sumy(T, dni, koniec):
    """Kliknięcia, wyświetlenia, CTR i pozycja z zapytania bez wymiarów; przy błędzie zapasowo z wymiarem `date` (suma dni)."""
    od = koniec - timedelta(days=dni - 1)
    wiersze, blad = g.zapytanie_skutecznosci(T, od.isoformat(), koniec.isoformat(), [], 10)
    if blad:
        wiersze, blad = g.zapytanie_skutecznosci(T, od.isoformat(), koniec.isoformat(), ["date"], 1000)
    w = suma(wiersze if not blad else [])
    w.update({"od": od.isoformat(), "do": koniec.isoformat()})
    return w, blad


def czy_marka(zapytanie):
    return bool(MARKA_WZOR.search(zapytanie or ""))


def marka_i_pozostale(razem, wiersze_query):
    """Marka (zapytania pasujące do MARKA_WZOR) i pozostałe (suma bez wymiarów minus marka)."""
    marka = suma([w for w in wiersze_query if czy_marka(w["keys"][0])])
    kl, ws = razem["klik"] - marka["klik"], razem["wysw"] - marka["wysw"]
    return marka, {"klik": kl, "wysw": ws, "ctr": round(100 * kl / ws, 2) if ws else None}


def typ_strony(adres):
    sciezka = re.sub(r"^https?://[^/]+", "", adres).split("?")[0].split("#")[0].rstrip("/") or "/"
    for nazwa, wz in TYPY_STRON:
        if wz.match(sciezka):
            return nazwa
    return "pozostale"


def wg_typu_strony(wiersze_page):
    """Kliknięcia, wyświetlenia, CTR i pozycja wg typu strony (wymiar `page`; Google liczy tu strony, nie zapytania)."""
    typy = {}
    for w in wiersze_page:
        t = typy.setdefault(typ_strony(w["keys"][0]), {"klik": 0, "wysw": 0, "_poz": 0.0, "stron": 0})
        t["klik"] += int(w["clicks"])
        t["wysw"] += int(w["impressions"])
        t["_poz"] += w["position"] * w["impressions"]
        t["stron"] += 1
    wynik = {}
    for k in [n for n, _ in TYPY_STRON] + ["pozostale"]:
        t = typy.get(k, {"klik": 0, "wysw": 0, "_poz": 0.0, "stron": 0})
        wynik[k] = {"klik": t["klik"], "wysw": t["wysw"], "stron": t["stron"],
                    "ctr": round(100 * t["klik"] / t["wysw"], 2) if t["wysw"] else None,
                    "poz": round(t["_poz"] / t["wysw"], 2) if t["wysw"] else None}
    return wynik


def pozycje_fraz(wiersze):
    mapa = {w["keys"][0].lower(): w for w in wiersze}
    wynik = {}
    for fraza in g.MARKA + g.FRAZY_USLUG:
        w = mapa.get(fraza)
        wynik[fraza] = {"wysw": int(w["impressions"]), "klik": int(w["clicks"]), "poz": round(w["position"], 1)} if w else None
    return wynik


def strony_fraz(T, dni, koniec):
    """Strona, którą Google pokazuje dla każdej kontrolowanej frazy (najwięcej wyświetleń w oknie), z pozycją."""
    od = koniec - timedelta(days=dni - 1)
    wiersze, blad = g.zapytanie_skutecznosci(T, od.isoformat(), koniec.isoformat(), ["query", "page"], 25000)
    if blad:
        return {"blad": blad}
    wynik = {}
    for fraza in g.MARKA + g.FRAZY_USLUG:
        trafienia = [w for w in wiersze if w["keys"][0].lower() == fraza]
        if trafienia:
            w = max(trafienia, key=lambda x: x["impressions"])
            wynik[fraza] = {"strona": w["keys"][1].replace(g.BAZA, "") or "/", "wysw": int(w["impressions"]), "poz": round(w["position"], 1)}
    return wynik


def zlicz_boty(dni=7, plik=LICZNIK_BOTOW, dzis=None):
    """Kody odpowiedzi zweryfikowanych robotów Google z dobowego licznika i lista dób, których licznik nie policzył."""
    plik = Path(plik)
    if not plik.exists():
        return {"dostepne": False}
    dzis = dzis or date.today()
    granica = (dzis - timedelta(days=dni)).isoformat()
    razem, blokady, wg_robota, doby = 0, 0, {}, set()
    for linia in plik.read_text().splitlines()[1:]:
        k = linia.split("\t")
        if len(k) < 9 or k[0] < granica or k[0] >= dzis.isoformat():
            continue
        doby.add(k[0])
        zadan = sum(int(x) for x in k[2:5]) + int(k[7])
        bl = int(k[5]) + int(k[6]) + int(k[7])
        razem += zadan
        blokady += bl
        w = wg_robota.setdefault(k[1], {"zadan": 0, "403_429_5xx": 0})
        w["zadan"] += zadan
        w["403_429_5xx"] += bl
    oczekiwane = {(dzis - timedelta(days=i)).isoformat() for i in range(1, dni + 1)}
    # Doba bez żądań robotów nie ma wiersza w boty-google-dobowo.tsv; policzone doby wyznacza kontrole-dobowo.tsv (wiersz na każdą dobę).
    kontrole = plik.with_name("kontrole-dobowo.tsv")
    if kontrole.exists():
        doby |= {l.split("\t")[0] for l in kontrole.read_text().splitlines()[1:] if l.strip()}
    return {"dostepne": True, "dni": dni, "zadan": razem, "blokady_403_429_5xx": blokady, "wg_robota": wg_robota,
            "brakujace_doby": sorted(oczekiwane - doby)}


def probka_stala(adresy, n=PROBKA):
    """Stała próbka: n adresów o najmniejszym skrócie SHA-1 ścieżki — ten sam zestaw każdego dnia, dopóki adres jest w mapach."""
    return sorted(sorted(adresy, key=lambda u: hashlib.sha1(u.replace(g.BAZA, "").encode()).hexdigest())[:n])


def adres_pelny(sciezka):
    return g.BAZA + ("" if sciezka == "/" else sciezka) if sciezka.startswith("/") else sciezka


def wybierz_adresy(adresy, tryb, priorytet):
    """(adresy do inspekcji, priorytet). Priorytet = lista kontrolna (pełne adresy), niezależnie od segmentów map."""
    priorytet = sorted(set(priorytet))
    if tryb == "pelna":
        return sorted(set(adresy) | set(priorytet)), priorytet
    reszta = sorted(u for u in adresy if u not in set(priorytet))
    return sorted(set(priorytet) | set(probka_stala(reszta))), priorytet


def uzupelnij_naglowek(plik, pola):
    """Dopisuje nowe kolumny do nagłówka istniejącej historii (stare wiersze są krótsze; pusta metoda = dawne sumy z `query`)."""
    if not plik.exists():
        return
    linie = plik.read_text().splitlines()
    stary = linie[0].split("\t") if linie else []
    if stary and stary != pola and pola[:len(stary)] == stary:
        linie[0] = "\t".join(pola)
        plik.write_text("\n".join(linie) + "\n")


def porownaj(katalog):
    plik = Path(katalog) / "historia.tsv"
    if not plik.exists():
        sys.exit(f"brak {plik}")
    wiersze = [dict(zip(POLA_HISTORII, l.split("\t"))) for l in plik.read_text().splitlines()[1:]]
    if not wiersze:
        sys.exit("historia jest pusta")
    pierwszy = date.fromisoformat(wiersze[0]["data"])
    print(f"Punkt odniesienia: {pierwszy}. Kolumny: priorytet zaindeksowany/razem, zaindeksowane (pełna inspekcja), poz. marki 28 d, klik 7 d, blokady robotów Google 7 d")
    for cel in (0, 7, 14, 28):
        najblizszy = min(wiersze, key=lambda w: abs((date.fromisoformat(w["data"]) - pierwszy).days - cel))
        d = (date.fromisoformat(najblizszy["data"]) - pierwszy).days
        metoda = najblizszy.get("metoda") or "dawna (suma wierszy query, zaniżona)"
        print(f"dzień +{cel:>2} (plik z {najblizszy['data']}, +{d}): priorytet {najblizszy['priorytet_zaindeksowane']}/{najblizszy['priorytet_razem']}, "
              f"zaindeksowane {najblizszy['zaindeksowane']}/{najblizszy['inspekcja_adresow']} ({najblizszy['tryb']}), marka poz. {najblizszy['marka_poz_28d']}, "
              f"klik {najblizszy['klik_7d']} [{metoda}], blokady {najblizszy['boty_google_blokady_7d']}")
    porownaj_liste(katalog)


def porownaj_liste(katalog):
    plik = Path(katalog) / "historia-listy.tsv"
    if not plik.exists():
        return
    wiersze = [dict(zip(POLA_HISTORII_LISTY, l.split("\t"))) for l in plik.read_text().splitlines()[1:]]
    for zmiana in sorted({w["zmiana"] for w in wiersze}):
        dane = [w for w in wiersze if w["zmiana"] == zmiana and w["dni_od_wdrozenia"] != ""]
        if not dane:
            print(f"Zmiana {zmiana}: jeszcze niewdrożona.")
            continue
        print(f"Zmiana {zmiana} (wdrożona {dane[0]['wdrozono']}): zaindeksowane / zeskanowane po wdrożeniu / adresów")
        for cel in (0, 7, 14, 28):
            n = min(dane, key=lambda w: abs(int(w["dni_od_wdrozenia"]) - cel))
            print(f"  dzień +{cel:>2} (bieg {n['data']}, +{n['dni_od_wdrozenia']}): {n['zaindeksowane']} / {n['zeskanowane_po_wdrozeniu']} / {n['adresow']}, "
                  f"nieznane {n['nieznane']}, wykryte {n['wykryte']}, zeskanowane niezind. {n['zeskanowane_niezindeksowane']}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tryb", default="auto", choices=["auto", "probka", "pelna"])
    ap.add_argument("--wyjscie", default=WYJSCIE)
    ap.add_argument("--porownaj", action="store_true")
    a = ap.parse_args()
    if a.porownaj:
        return porownaj(a.wyjscie)
    teraz = datetime.now(timezone.utc)
    kat = Path(a.wyjscie)
    kat.mkdir(parents=True, exist_ok=True)
    b = zbierz(a.tryb, kat, teraz)
    (kat / "wdrozenia-zmian.json").write_text(json.dumps(b["stan_wdrozen"], ensure_ascii=False, indent=1))
    (kat / f"kontrola-{b['dzien']}.json").write_text(json.dumps(b["wynik"], ensure_ascii=False, indent=1))
    historia = kat / "historia.tsv"
    uzupelnij_naglowek(historia, POLA_HISTORII)
    nowy = not historia.exists()
    with historia.open("a") as f:
        if nowy:
            f.write("\t".join(POLA_HISTORII) + "\n")
        f.write(b["wiersz_historii"] + "\n")
    historia_listy = kat / "historia-listy.tsv"
    nowa = not historia_listy.exists()
    with historia_listy.open("a") as f:
        if nowa:
            f.write("\t".join(POLA_HISTORII_LISTY) + "\n")
        for w in b["wiersze_listy"]:
            f.write(w + "\n")
    print(b["podsumowanie"])


def zbierz(tryb, kat, teraz):
    """Cały pomiar bez zapisu na dysk: wynik JSON, wiersz historii, wiersze historii listy, stan wdrożeń i podsumowanie."""
    dzien = teraz.date()
    tryb = tryb if tryb != "auto" else ("pelna" if dzien.weekday() == 0 else "probka")
    T = g.token()
    mapy, adresy = g.adresy_z_map()
    kontrolna = g.lista_kontrolna()
    lista, priorytet = wybierz_adresy(adresy, tryb, [adres_pelny(w["adres"]) for w in kontrolna])
    plik_stanu = Path(kat) / "wdrozenia-zmian.json"
    stan = json.loads(plik_stanu.read_text()) if plik_stanu.exists() else {}
    g.daty_wdrozen(kontrolna, stan)
    wyniki = g.inspekcje(T, lista)
    kat_licz = Counter(w.get("kategoria") or "blad" for w in wyniki)
    pr = set(priorytet)
    pr_ind = sum(1 for w in wyniki if w["u"] in pr and w.get("kategoria") == "zaindeksowana")

    kod, sm = g.mapy_witryny(T)
    mapy_gsc = sm.get("sitemap", []) if kod == 200 else []
    z_bledami = sum(1 for m in mapy_gsc if int(m.get("errors", 0) or 0) > 0)
    oczekujace = sum(1 for m in mapy_gsc if m.get("isPending"))

    koniec = dzien - timedelta(days=1)
    razem7, bs7 = okno_sumy(T, 7, koniec)
    razem28, bs28 = okno_sumy(T, 28, koniec)
    w28, blad28 = okno(T, 28, koniec)
    w7, blad7 = okno(T, 7, koniec)
    marka7, pozostale7 = marka_i_pozostale(razem7, w7)
    marka28, pozostale28 = marka_i_pozostale(razem28, w28)
    s7, bp7 = okno(T, 7, koniec, ("page",))
    s28, bp28 = okno(T, 28, koniec, ("page",))
    typy7, typy28 = wg_typu_strony(s7), wg_typu_strony(s28)
    boty = zlicz_boty(7, dzis=dzien)
    zmiany = g.podsumuj_liste(kontrolna, wyniki, stan, dzien)

    wynik = {
        "wykonano": teraz.strftime("%Y-%m-%dT%H:%M:%SZ"), "tryb": tryb, "metoda": METODA, "adresow_w_mapach": len(adresy),
        "inspekcja": {"adresow": len(wyniki), "kategorie": dict(kat_licz), "priorytet": "gsc-lista-kontrolna.tsv",
                      "priorytet_razem": len(pr), "priorytet_zaindeksowane": pr_ind,
                      "niezaindeksowane_priorytetowe": [w["u"].replace(g.BAZA, "") or "/" for w in wyniki if w["u"] in pr and w.get("kategoria") != "zaindeksowana"],
                      "szczegoly": [{k: w.get(k) for k in ("u", "kategoria", "stan", "skan", "kanoniczny_google")} for w in wyniki]},
        "mapy": [{"mapa": m["path"].replace(g.BAZA, ""), "pobrana": m.get("lastDownloaded"), "zgloszona": m.get("lastSubmitted"),
                  "bledy": m.get("errors"), "ostrzezenia": m.get("warnings"), "oczekuje": m.get("isPending"),
                  "adresow": sum(int(c.get("submitted", 0)) for c in m.get("contents", []))} for m in mapy_gsc],
        "skutecznosc": {"metoda": METODA, "koniec": koniec.isoformat(), "razem_7d": razem7, "razem_28d": razem28,
                        "marka_7d": marka7, "pozostale_7d": pozostale7, "marka_28d": marka28, "pozostale_28d": pozostale28,
                        "wg_typu_strony_7d": typy7, "wg_typu_strony_28d": typy28,
                        "frazy_28d": pozycje_fraz(w28), "frazy_7d": pozycje_fraz(w7),
                        "blad": bs7 or bs28 or blad7 or blad28 or bp7 or bp28},
        "boty_google": boty,
        "strony_fraz_28d": strony_fraz(T, 28, koniec),
        "lista_kontrolna": zmiany,
    }
    wiersz = [dzien.isoformat(), tryb, len(wyniki), kat_licz["zaindeksowana"], kat_licz["nieznany_google"], kat_licz["wykryta_niezindeksowana"],
              kat_licz["zeskanowana_niezindeksowana"], sum(v for k, v in kat_licz.items() if k not in ("zaindeksowana", "nieznany_google", "wykryta_niezindeksowana", "zeskanowana_niezindeksowana")),
              pr_ind, len(pr), z_bledami, oczekujace, razem7["klik"], razem7["wysw"], razem7["poz"], marka28["wysw"], marka28["poz"], marka28["klik"],
              boty.get("blokady_403_429_5xx", ""), boty.get("zadan", ""),
              METODA, razem7["ctr"], razem28["klik"], razem28["wysw"], razem28["ctr"], razem28["poz"], marka7["klik"], marka7["wysw"],
              pozostale7["klik"], pozostale7["wysw"], typy7["instytucje"]["klik"], typy7["instytucje"]["wysw"],
              ",".join(boty.get("brakujace_doby", []))]
    wiersze_listy = []
    for nazwa, z in sorted(zmiany.items()):
        k = z["kategorie"]
        inne = z["razem"] - sum(k.get(x, 0) for x in ("zaindeksowana", "nieznany_google", "wykryta_niezindeksowana", "zeskanowana_niezindeksowana"))
        wl = [dzien.isoformat(), nazwa, z["wdrozono"], z["dni_od_wdrozenia"], z["razem"], z["zaindeksowane"], z["zeskanowane_po_wdrozeniu"],
              k.get("nieznany_google", 0), k.get("wykryta_niezindeksowana", 0), k.get("zeskanowana_niezindeksowana", 0), inne]
        wiersze_listy.append("\t".join("" if x is None else str(x) for x in wl))
    podsumowanie = (f"{dzien} tryb={tryb}: zaindeksowane {kat_licz['zaindeksowana']}/{len(wyniki)}, priorytet (lista kontrolna) {pr_ind}/{len(pr)}; "
          f"7 d: klik {razem7['klik']}, wyświetlenia {razem7['wysw']}, CTR {razem7['ctr']}%, poz. {razem7['poz']}; "
          f"28 d: klik {razem28['klik']}, wyświetlenia {razem28['wysw']}; marka 28 d: {marka28['wysw']} wyśw., poz. {marka28['poz']}; "
          f"instytucje 7 d: {typy7['instytucje']['klik']}/{typy7['instytucje']['wysw']}; "
          f"blokady robotów Google 7 d {boty.get('blokady_403_429_5xx', 'brak danych')}"
          + (f"; LUKA licznika robotów: {','.join(boty['brakujace_doby'])}" if boty.get("brakujace_doby") else ""))
    return {"dzien": dzien.isoformat(), "wynik": wynik, "wiersz_historii": "\t".join("" if x is None else str(x) for x in wiersz),
            "wiersze_listy": wiersze_listy, "stan_wdrozen": stan, "podsumowanie": podsumowanie}


if __name__ == "__main__":
    sys.exit(main())
