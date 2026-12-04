#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Pełny audyt Google Search Console dla e-kancelaria.app (API konta usługi, tylko odczyt).

Zbiera: dostęp i mapy witryny, inspekcję URL wszystkich adresów z map (z grupowaniem powodów), skuteczność z 90 dni
(zapytania, strony, urządzenia, kraje, szereg dobowy, para zapytanie+strona), frazy marki i usług, kanibalizację.
Zapisuje gsc-audyt.json oraz zwięzłe podsumowanie liczbowe gsc-audyt.md w katalogu wyjściowym.
API nie udostępnia raportów Core Web Vitals, użyteczności mobilnej, ręcznych działań ani bezpieczeństwa —
skrypt zapisuje to jawnie w polu „niedostepne_w_api” (sprawdza się je w interfejsie WWW).

Użycie: gsc-audyt.py [--katalog KATALOG] [--bez-inspekcji] [--dni 90]
"""
import argparse
import json
import os
import re
import subprocess
import sys
import urllib.parse
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import gsc_klient as g

DODATKOWE = ["/zgloszenie", "/konsultacja", "/wkrotce", "/mapa-strony", "/instytucje/jednostka/2811", "/rozmowa"]


def crux(origin):
    """Dane terenowe CrUX dla źródła (jeśli klucz API Google jest włączony dla CrUX); inaczej kod błędu."""
    try:
        # Klucz API w jednym magazynie sekretów na nexusie (/etc/danaco/secrets), odczyt przez SSH.
        sciezka = "/etc/danaco/secrets/api/google-api.key"
        klucz = subprocess.check_output(["ssh", "-o", "BatchMode=yes", "danaco-nexus", f"cat {sciezka}"]).decode().strip()
    except Exception as e:  # noqa: BLE001
        return {"blad": "brak klucza: " + str(e)[:80]}
    import urllib.request, urllib.error
    wyniki = {}
    for ff in ("PHONE", "DESKTOP"):
        zad = urllib.request.Request("https://chromeuxreport.googleapis.com/v1/records:queryRecord?key=" + klucz,
                                     data=json.dumps({"origin": origin, "formFactor": ff}).encode(),
                                     headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(zad, timeout=30) as r:
                wyniki[ff] = json.load(r)
        except urllib.error.HTTPError as e:
            wyniki[ff] = {"kod": e.code, "komunikat": e.read().decode()[:200].replace(klucz, "***")}
        except Exception as e:  # noqa: BLE001
            wyniki[ff] = {"blad": str(e)[:150].replace(klucz, "***")}
    return wyniki


def skrot_wierszy(wiersze, n_wym):
    """Przekształca wiersze Search Analytics w listy słowników z pozycjami i CTR."""
    out = []
    for w in wiersze:
        out.append({"klucze": w["keys"], "klik": w["clicks"], "wysw": w["impressions"],
                    "ctr": round(w["ctr"] * 100, 2), "poz": round(w["position"], 1)})
    return out


def czy_marka(zapytanie):
    z = zapytanie.lower()
    return any(m in z for m in g.MARKA)


def policz_sumy(wiersze):
    kl = sum(w["clicks"] for w in wiersze)
    ws = sum(w["impressions"] for w in wiersze)
    poz = sum(w["position"] * w["impressions"] for w in wiersze) / ws if ws else 0
    return {"klik": int(kl), "wysw": int(ws), "ctr": round(100 * kl / ws, 2) if ws else 0, "poz": round(poz, 2)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--katalog", default="/danaco-server/danaco-projects/danaco-e-kancelaria/materials/marketing/seo-gsc-20261008")
    ap.add_argument("--bez-inspekcji", action="store_true")
    ap.add_argument("--dni", type=int, default=90)
    a = ap.parse_args()
    kat = Path(a.katalog)
    kat.mkdir(parents=True, exist_ok=True)
    teraz = datetime.now(timezone.utc)
    wynik = {"wykonano": teraz.strftime("%Y-%m-%dT%H:%M:%SZ"), "witryna": g.WITRYNA}

    T = g.token()
    kod, sites = g.wolaj(T, "GET", g.API_WM + "/sites")
    wynik["dostep"] = sites.get("siteEntry") if kod == 200 else {"blad": kod}

    # Mapy witryny: stan według Google i zawartość według produkcji
    kod, sm = g.mapy_witryny(T)
    mapy_gsc = sm.get("sitemap", []) if kod == 200 else []
    wynik["mapy_gsc"] = mapy_gsc
    mapy_prod, adresy = g.adresy_z_map()
    wynik["mapy_production"] = {"segmenty": mapy_prod, "liczba_adresow": len(adresy),
                               "adresy_na_mape": dict(Counter(v["mapa"] for v in adresy.values())),
                               "lastmod_rozklad": dict(Counter((v["lastmod"] or "brak")[:10] for v in adresy.values()))}

    # Inspekcja URL
    if not a.bez_inspekcji:
        lista = sorted(adresy) + [g.BAZA + s for s in DODATKOWE if g.BAZA + s not in adresy]
        wyniki = g.inspekcje(T, lista)
        for w in wyniki:
            w["mapa"] = adresy.get(w["u"], {}).get("mapa")
            w["lastmod"] = adresy.get(w["u"], {}).get("lastmod")
        wynik["inspekcja"] = wyniki
        kat_licz = Counter(w.get("kategoria") or f"blad_{w.get('blad')}" for w in wyniki if w["u"] in adresy)
        wynik["inspekcja_podsumowanie"] = {
            "adresow_w_mapach": len(adresy),
            "kategorie": dict(kat_licz.most_common()),
            "wg_stanu_google": dict(Counter(w.get("stan") or f"blad {w.get('blad')}" for w in wyniki if w["u"] in adresy).most_common()),
            "wg_grupy": {},
        }
        grupy = defaultdict(Counter)
        for w in wyniki:
            if w["u"] not in adresy:
                continue
            s = urllib.parse.urlparse(w["u"]).path
            gr = "/" if s == "/" else "/" + s.strip("/").split("/")[0]
            if gr == "/przepisy" and s.count("/") >= 3:
                gr = "/przepisy/artykuly"
            grupy[gr][w.get("kategoria") or "blad"] += 1
        wynik["inspekcja_podsumowanie"]["wg_grupy"] = {k: dict(v) for k, v in sorted(grupy.items())}
        # kanoniczne niezgodne z deklarowanymi
        wynik["inspekcja_podsumowanie"]["kanoniczny_inny_niz_witryny"] = [
            {"u": w["u"], "google": w.get("kanoniczny_google"), "witryna": w.get("kanoniczny_witryny")}
            for w in wyniki if w.get("kanoniczny_google") and w.get("kanoniczny_witryny")
            and w["kanoniczny_google"] != w["kanoniczny_witryny"]]
        wynik["inspekcja_podsumowanie"]["problemy_danych_strukturalnych"] = [
            {"u": w["u"], "dane": w["dane_strukturalne"]} for w in wyniki
            if w.get("dane_strukturalne") and w["dane_strukturalne"].get("verdict") not in ("PASS", None, "VERDICT_UNSPECIFIED")]
        skan = [w["skan"] for w in wyniki if w.get("skan") and w["u"] in adresy]
        wynik["inspekcja_podsumowanie"]["skan_ostatni_rozklad"] = dict(sorted(Counter(s[:10] for s in skan).items()))

    # Skuteczność
    do = (teraz - timedelta(days=1)).date()
    od = do - timedelta(days=a.dni - 1)
    sk = {"od": od.isoformat(), "do": do.isoformat()}
    for nazwa, wym, lim in (("dobowo", ["date"], 200), ("zapytania", ["query"], 25000), ("strony", ["page"], 25000),
                            ("urzadzenia", ["device"], 10), ("kraje", ["country"], 30),
                            ("zapytanie_strona", ["query", "page"], 25000)):
        wiersze, blad = g.zapytanie_skutecznosci(T, od.isoformat(), do.isoformat(), wym, lim)
        sk[nazwa] = {"blad": blad} if blad else {"wiersze": len(wiersze), "dane": skrot_wierszy(wiersze, len(wym))}
        if nazwa == "dobowo" and not blad:
            sk["razem"] = policz_sumy(wiersze)
        if nazwa == "zapytania" and not blad:
            sk["zapytania"]["sumy"] = policz_sumy(wiersze)
            marka = [w for w in wiersze if czy_marka(w["keys"][0])]
            sk["marka"] = {"zapytan": len(marka), **policz_sumy(marka),
                           "najczestsze": skrot_wierszy(sorted(marka, key=lambda w: -w["impressions"])[:40], 1)}
            sk["wg_pozycji"] = {
                "1-3": sum(w["impressions"] for w in wiersze if w["position"] <= 3),
                "4-10": sum(w["impressions"] for w in wiersze if 3 < w["position"] <= 10),
                "11-20": sum(w["impressions"] for w in wiersze if 10 < w["position"] <= 20),
                "21-50": sum(w["impressions"] for w in wiersze if 20 < w["position"] <= 50),
                ">50": sum(w["impressions"] for w in wiersze if w["position"] > 50)}
            sk["szanse_poz_8_20"] = skrot_wierszy(
                sorted([w for w in wiersze if 8 <= w["position"] <= 20 and w["impressions"] >= 15],
                       key=lambda w: -w["impressions"])[:60], 1)
            sk["z_klikniami_poz_1_10"] = skrot_wierszy(
                sorted([w for w in wiersze if w["clicks"] > 0], key=lambda w: -w["clicks"])[:40], 1)
        if nazwa == "zapytanie_strona" and not blad:
            po = defaultdict(list)
            for w in wiersze:
                po[w["keys"][0]].append(w)
            kan = []
            for zap, lst in po.items():
                if len(lst) >= 2 and sum(x["impressions"] for x in lst) >= 40:
                    kan.append({"zapytanie": zap, "wysw": int(sum(x["impressions"] for x in lst)),
                                "strony": [{"strona": x["keys"][1].replace(g.BAZA, ""), "wysw": int(x["impressions"]),
                                            "poz": round(x["position"], 1), "klik": int(x["clicks"])}
                                           for x in sorted(lst, key=lambda x: -x["impressions"])[:5]]})
            sk["kanibalizacja"] = sorted(kan, key=lambda k: -k["wysw"])[:50]
            sk["zapytanie_strona"]["dane"] = sk["zapytanie_strona"]["dane"][:3000]
    # tygodnie
    if "dobowo" in sk and "dane" in sk["dobowo"]:
        tyg = defaultdict(lambda: [0, 0])
        for w in sk["dobowo"]["dane"]:
            d = date.fromisoformat(w["klucze"][0])
            pon = d - timedelta(days=d.weekday())
            tyg[pon.isoformat()][0] += w["klik"]
            tyg[pon.isoformat()][1] += w["wysw"]
        sk["tygodnie"] = {k: {"klik": int(v[0]), "wysw": int(v[1])} for k, v in sorted(tyg.items())}
    wynik["skutecznosc"] = sk

    # Raporty niedostępne w API oraz dane terenowe
    wynik["niedostepne_w_api"] = ["Core Web Vitals (raport terenowy)", "Użyteczność mobilna (raport)",
                                  "Działania ręczne", "Problemy z bezpieczeństwem", "Linki", "Statystyki indeksowania (crawl stats)"]
    wynik["crux_origin"] = crux(g.BAZA)

    (kat / "gsc-audyt.json").write_text(json.dumps(wynik, ensure_ascii=False, indent=1))
    (kat / "gsc-audyt.md").write_text(podsumowanie(wynik))
    print(f"zapisano {kat}/gsc-audyt.json i gsc-audyt.md")


def podsumowanie(w):
    L = []
    L.append(f"# Audyt Google Search Console — e-kancelaria.app ({w['wykonano'][:16].replace('T', ' ')} UTC)\n")
    L.append("Źródło: API konta usługi (inspekcja URL, mapy, skuteczność). Dane liczbowe z `gsc-audyt.json`.\n")
    ins = w.get("inspekcja_podsumowanie")
    if ins:
        L.append("## Pokrycie indeksu (adresy z map witryny)\n")
        n = ins["adresow_w_mapach"]
        L.append(f"Adresów w mapach: **{n}**. Kategorie powodów:\n")
        L.append("| Kategoria | Adresów | Udział |\n|---|---|---|")
        for k, v in ins["kategorie"].items():
            L.append(f"| {k.replace('_', ' ')} | {v} | {100 * v / n:.0f}% |")
        L.append("\nWg stanu podanego przez Google:\n")
        for k, v in ins["wg_stanu_google"].items():
            L.append(f"- {v} × {k}")
        L.append("\nWg grupy adresów (kategorie):\n")
        L.append("| Grupa | Rozkład |\n|---|---|")
        for k, v in ins["wg_grupy"].items():
            L.append(f"| `{k}` | " + ", ".join(f"{kk.replace('_', ' ')}: {vv}" for kk, vv in v.items()) + " |")
        if ins["kanoniczny_inny_niz_witryny"]:
            L.append(f"\nAdresy, dla których Google wybrał inny adres kanoniczny niż witryna ({len(ins['kanoniczny_inny_niz_witryny'])}):")
            for x in ins["kanoniczny_inny_niz_witryny"][:15]:
                L.append(f"- {x['u']} → Google: {x['google']}")
        L.append("\nOstatnie skany Google (dzień → liczba adresów): " + ", ".join(f"{k}: {v}" for k, v in list(ins["skan_ostatni_rozklad"].items())[-14:]))
    L.append("\n## Mapy witryny\n")
    L.append("| Mapa | Zgłoszona | Pobrana | Adresów (zgł.) | Błędy | Ostrzeżenia | Oczekuje |\n|---|---|---|---|---|---|---|")
    for m in sorted(w["mapy_gsc"], key=lambda m: m["path"]):
        zg = sum(int(c.get("submitted", 0)) for c in m.get("contents", []))
        L.append(f"| {m['path'].replace(g.BAZA, '')} | {(m.get('lastSubmitted') or '')[:16]} | {(m.get('lastDownloaded') or '')[:16]} "
                 f"| {zg} | {m.get('errors')} | {m.get('warnings')} | {m.get('isPending')} |")
    L.append(f"\nNa produkcji: {w['mapy_production']['liczba_adresow']} adresów w {len(w['mapy_production']['segmenty'])} segmentach "
             f"({', '.join(f'{k.replace(g.BAZA, '')}: {v}' for k, v in w['mapy_production']['adresy_na_mape'].items())}). "
             "Pole „indexed” w raporcie map API jest wycofane i zawsze 0.")
    s = w["skutecznosc"]
    if "razem" in s:
        r = s["razem"]
        L.append(f"\n## Skuteczność w wyszukiwarce ({s['od']} – {s['do']})\n")
        L.append(f"Kliknięcia: **{r['klik']}**, wyświetlenia: **{r['wysw']}**, CTR: **{r['ctr']}%**, średnia pozycja: **{r['poz']}**.\n")
        if "wg_pozycji" in s:
            L.append("Wyświetlenia wg pozycji: " + ", ".join(f"{k}: {v}" for k, v in s["wg_pozycji"].items()) + ".")
        if "tygodnie" in s:
            L.append("\nTygodnie (poniedziałek: kliknięcia/wyświetlenia): " + "; ".join(f"{k[5:]}: {v['klik']}/{v['wysw']}" for k, v in s["tygodnie"].items()))
        if "urzadzenia" in s and "dane" in s["urzadzenia"]:
            L.append("\nUrządzenia: " + "; ".join(f"{x['klucze'][0]}: {x['klik']} kl., {x['wysw']} wyśw., poz. {x['poz']}" for x in s["urzadzenia"]["dane"]))
        if "marka" in s:
            m = s["marka"]
            L.append(f"\n### Marka\n{m['zapytan']} zapytań markowych: {m['klik']} kliknięć, {m['wysw']} wyświetleń, poz. {m['poz']}.\n")
            L.append("| Zapytanie | Wyśw. | Klik. | Poz. |\n|---|---|---|---|")
            for x in m["najczestsze"][:15]:
                L.append(f"| {x['klucze'][0]} | {x['wysw']} | {x['klik']} | {x['poz']} |")
        if "z_klikniami_poz_1_10" in s:
            L.append("\n### Zapytania z kliknięciami\n| Zapytanie | Klik. | Wyśw. | CTR % | Poz. |\n|---|---|---|---|---|")
            for x in s["z_klikniami_poz_1_10"][:20]:
                L.append(f"| {x['klucze'][0]} | {x['klik']} | {x['wysw']} | {x['ctr']} | {x['poz']} |")
        if "szanse_poz_8_20" in s:
            L.append("\n### Frazy na pozycjach 8–20 (największe wyświetlenia)\n| Zapytanie | Wyśw. | Poz. |\n|---|---|---|")
            for x in s["szanse_poz_8_20"][:20]:
                L.append(f"| {x['klucze'][0]} | {x['wysw']} | {x['poz']} |")
        if "kanibalizacja" in s:
            L.append("\n### Kanibalizacja (to samo zapytanie, kilka stron)\n")
            for k in s["kanibalizacja"][:12]:
                L.append(f"- „{k['zapytanie']}” ({k['wysw']} wyśw.): " + "; ".join(f"{x['strona']} poz. {x['poz']}" for x in k["strony"][:4]))
        if "strony" in s and "dane" in s["strony"]:
            L.append(f"\nStron z wyświetleniami: {s['strony']['wiersze']}; ze stronami z kliknięciami: {sum(1 for x in s['strony']['dane'] if x['klik'] > 0)}.")
    L.append("\n## Raporty niedostępne w API\n")
    L.append("Core Web Vitals, użyteczność mobilna, działania ręczne, bezpieczeństwo, linki i statystyki indeksowania są tylko w interfejsie WWW GSC; "
             "konto usługi nie ma do nich API. Dane terenowe CrUX: " + json.dumps({k: (v.get('kod') or v.get('blad') or 'dane') for k, v in (w.get('crux_origin') or {}).items()}, ensure_ascii=False) + ".")
    return "\n".join(L) + "\n"


if __name__ == "__main__":
    sys.exit(main())
