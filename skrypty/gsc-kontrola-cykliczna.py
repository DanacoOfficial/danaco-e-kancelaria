#!/usr/bin/env python3
"""Cykliczna kontrola indeksacji i widoczności e-kancelaria.app w Google Search Console (konto usługi, tylko odczyt).

Każdy bieg zapisuje kontrola-RRRR-MM-DD.json w katalogu wyjściowym i dopisuje wiersz do historia.tsv, żeby po 7, 14 i 28 dniach
od wdrożenia porównać: liczbę zaindeksowanych adresów (lista priorytetowa codziennie, wszystkie adresy z map w poniedziałki), stan map,
pozycje fraz marki i usług, kliknięcia i wyświetlenia oraz kody odpowiedzi dla zweryfikowanych robotów Google.

Użycie:
  gsc-kontrola-cykliczna.py [--tryb auto|probka|pelna] [--wyjscie KATALOG]
  gsc-kontrola-cykliczna.py --porownaj [--wyjscie KATALOG]      zestawienie z historii (dzień 0, 7, 14, 28)
Tryb auto: pełna inspekcja w poniedziałek, w pozostałe dni lista priorytetowa i 40 adresów z obrotu.
"""
import argparse
import json
import sys
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import gsc_klient as g

WYJSCIE = "/danaco-services/logs/e-kancelaria-app/production/gsc"
LICZNIK_BOTOW = "/danaco-services/logs/e-kancelaria-app/production/googlebot/boty-google-dobowo.tsv"
POLA_HISTORII = ["data", "tryb", "inspekcja_adresow", "zaindeksowane", "nieznane", "wykryte", "zeskanowane", "inne",
                 "priorytet_zaindeksowane", "priorytet_razem", "mapy_z_bledami", "mapy_oczekujace",
                 "klik_7d", "wysw_7d", "poz_7d", "marka_wysw_28d", "marka_poz_28d", "marka_klik_28d",
                 "boty_google_blokady_7d", "boty_google_zadan_7d"]


def okno(T, dni, koniec):
    od = koniec - timedelta(days=dni - 1)
    wiersze, blad = g.zapytanie_skutecznosci(T, od.isoformat(), koniec.isoformat(), ["query"], 25000)
    return wiersze if not blad else [], blad


def suma(wiersze):
    kl = sum(w["clicks"] for w in wiersze)
    ws = sum(w["impressions"] for w in wiersze)
    return {"klik": int(kl), "wysw": int(ws), "poz": round(sum(w["position"] * w["impressions"] for w in wiersze) / ws, 2) if ws else None}


def pozycje_fraz(wiersze):
    mapa = {w["keys"][0].lower(): w for w in wiersze}
    wynik = {}
    for fraza in g.MARKA + g.FRAZY_USLUG:
        w = mapa.get(fraza)
        wynik[fraza] = {"wysw": int(w["impressions"]), "klik": int(w["clicks"]), "poz": round(w["position"], 1)} if w else None
    return wynik


def zlicz_boty(dni=7):
    """Kody odpowiedzi zweryfikowanych robotów Google z dobowego licznika (jeśli plik istnieje)."""
    plik = Path(LICZNIK_BOTOW)
    if not plik.exists():
        return {"dostepne": False}
    granica = (date.today() - timedelta(days=dni)).isoformat()
    razem, blokady, wg_robota = 0, 0, {}
    for linia in plik.read_text().splitlines()[1:]:
        k = linia.split("\t")
        if len(k) < 9 or k[0] < granica:
            continue
        zadan = sum(int(x) for x in k[2:5]) + int(k[7])
        bl = int(k[5]) + int(k[6]) + int(k[7])
        razem += zadan
        blokady += bl
        w = wg_robota.setdefault(k[1], {"zadan": 0, "403_429_5xx": 0})
        w["zadan"] += zadan
        w["403_429_5xx"] += bl
    return {"dostepne": True, "dni": dni, "zadan": razem, "blokady_403_429_5xx": blokady, "wg_robota": wg_robota}


def wybierz_adresy(adresy, tryb, dzien):
    kolejnosc = [u for u in sorted(adresy)]
    priorytet = [u for u, v in adresy.items() if v["mapa"].endswith("/6.xml")]
    if tryb == "pelna":
        return kolejnosc, priorytet
    reszta = [u for u in kolejnosc if u not in set(priorytet)]
    if not reszta:
        return priorytet, priorytet
    start = (dzien.toordinal() * 40) % len(reszta)
    obrot = (reszta + reszta)[start:start + 40]
    return sorted(set(priorytet) | set(obrot)), priorytet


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
        print(f"dzień +{cel:>2} (plik z {najblizszy['data']}, +{d}): priorytet {najblizszy['priorytet_zaindeksowane']}/{najblizszy['priorytet_razem']}, "
              f"zaindeksowane {najblizszy['zaindeksowane']}/{najblizszy['inspekcja_adresow']} ({najblizszy['tryb']}), marka poz. {najblizszy['marka_poz_28d']}, "
              f"klik {najblizszy['klik_7d']}, blokady {najblizszy['boty_google_blokady_7d']}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tryb", default="auto", choices=["auto", "probka", "pelna"])
    ap.add_argument("--wyjscie", default=WYJSCIE)
    ap.add_argument("--porownaj", action="store_true")
    a = ap.parse_args()
    if a.porownaj:
        return porownaj(a.wyjscie)
    teraz = datetime.now(timezone.utc)
    dzien = teraz.date()
    tryb = a.tryb if a.tryb != "auto" else ("pelna" if dzien.weekday() == 0 else "probka")
    kat = Path(a.wyjscie)
    kat.mkdir(parents=True, exist_ok=True)

    T = g.token()
    mapy, adresy = g.adresy_z_map()
    lista, priorytet = wybierz_adresy(adresy, tryb, dzien)
    wyniki = g.inspekcje(T, lista)
    kat_licz = Counter(w.get("kategoria") or "blad" for w in wyniki)
    pr = set(priorytet)
    pr_ind = sum(1 for w in wyniki if w["u"] in pr and w.get("kategoria") == "zaindeksowana")

    kod, sm = g.mapy_witryny(T)
    mapy_gsc = sm.get("sitemap", []) if kod == 200 else []
    z_bledami = sum(1 for m in mapy_gsc if int(m.get("errors", 0) or 0) > 0)
    oczekujace = sum(1 for m in mapy_gsc if m.get("isPending"))

    koniec = dzien - timedelta(days=1)
    w28, blad28 = okno(T, 28, koniec)
    w7, blad7 = okno(T, 7, koniec)
    marka28 = suma([w for w in w28 if any(m in w["keys"][0].lower() for m in g.MARKA)])
    razem7 = suma(w7)
    boty = zlicz_boty(7)

    wynik = {
        "wykonano": teraz.strftime("%Y-%m-%dT%H:%M:%SZ"), "tryb": tryb, "adresow_w_mapach": len(adresy),
        "inspekcja": {"adresow": len(wyniki), "kategorie": dict(kat_licz), "priorytet_razem": len(pr), "priorytet_zaindeksowane": pr_ind,
                      "niezaindeksowane_priorytetowe": [w["u"].replace(g.BAZA, "") for w in wyniki if w["u"] in pr and w.get("kategoria") != "zaindeksowana"],
                      "szczegoly": [{k: w.get(k) for k in ("u", "kategoria", "stan", "skan", "kanoniczny_google")} for w in wyniki]},
        "mapy": [{"mapa": m["path"].replace(g.BAZA, ""), "pobrana": m.get("lastDownloaded"), "bledy": m.get("errors"), "ostrzezenia": m.get("warnings"),
                  "oczekuje": m.get("isPending"), "adresow": sum(int(c.get("submitted", 0)) for c in m.get("contents", []))} for m in mapy_gsc],
        "skutecznosc": {"koniec": koniec.isoformat(), "razem_7d": razem7, "marka_28d": marka28, "frazy_28d": pozycje_fraz(w28), "frazy_7d": pozycje_fraz(w7),
                        "blad": blad7 or blad28},
        "boty_google": boty,
    }
    (kat / f"kontrola-{dzien.isoformat()}.json").write_text(json.dumps(wynik, ensure_ascii=False, indent=1))

    historia = kat / "historia.tsv"
    nowy = not historia.exists()
    with historia.open("a") as f:
        if nowy:
            f.write("\t".join(POLA_HISTORII) + "\n")
        wiersz = [dzien.isoformat(), tryb, len(wyniki), kat_licz["zaindeksowana"], kat_licz["nieznany_google"], kat_licz["wykryta_niezindeksowana"],
                  kat_licz["zeskanowana_niezindeksowana"], sum(v for k, v in kat_licz.items() if k not in ("zaindeksowana", "nieznany_google", "wykryta_niezindeksowana", "zeskanowana_niezindeksowana")),
                  pr_ind, len(pr), z_bledami, oczekujace, razem7["klik"], razem7["wysw"], razem7["poz"], marka28["wysw"], marka28["poz"], marka28["klik"],
                  boty.get("blokady_403_429_5xx", ""), boty.get("zadan", "")]
        f.write("\t".join("" if x is None else str(x) for x in wiersz) + "\n")
    print(f"{dzien} tryb={tryb}: zaindeksowane {kat_licz['zaindeksowana']}/{len(wyniki)}, priorytet {pr_ind}/{len(pr)}, "
          f"klik 7 d {razem7['klik']}, marka poz. 28 d {marka28['poz']}, blokady robotów Google 7 d {boty.get('blokady_403_429_5xx', 'brak danych')}")


if __name__ == "__main__":
    sys.exit(main())
