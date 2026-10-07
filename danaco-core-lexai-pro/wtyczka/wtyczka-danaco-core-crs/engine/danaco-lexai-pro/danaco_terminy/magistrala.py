#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoMagistralaTerminow — autonomiczne pilnowanie czasu (Danaco Core CRS Pro / F3)
==================================================================================

Program autonomiczny nie czeka, az ktos zapyta o termin — pilnuje go sam. Magistrala
zamienia kazdy obliczony termin (procesowy, materialny, przedawnienie) w WEZEL CZASU
z data bezwzgledna i liczba dni pozostalych wzgledem daty biezacej, a nastepnie skanuje
sprawe lub caly portfel spraw i podnosi alerty progowe (30/14/7/3/1 dzien).

Zasada autonomii rozstrzygania: dni liczone sa realnie (danaco_audit.terminy), nie
deklaratywnie. Wynik to konkretna data i liczba dni — nigdy „nalezy zweryfikowac termin".

API:
    zarejestruj_termin(katalog, sygnatura, termin)   # wpis terminu do .danaco-index
    skanuj_sprawe(katalog, sygnatura[, dzis])         # wezly czasu + alerty jednej sprawy
    skanuj_portfel(katalog_portfela[, dzis])          # agregacja alertow calego portfela
"""
from __future__ import annotations

import json
import sys
from datetime import date, timedelta
from pathlib import Path
from typing import Optional, Union

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

from danaco_audit.terminy import (upewnij_dzien_roboczy, _parsuj_date, _dodaj_okres,  # noqa: E402
                                  termin_dla_profilu)
from rejestr import DanacoRejestr, KAT_REJESTR, PLIK_INDEX  # noqa: E402

# Progi alertu (dni pozostalych). Kolejnosc malejaca — pierwszy spelniony wyznacza poziom.
PROGI_ALERTU = (1, 3, 7, 14, 30)
SEKCJA_TERMINY = "terminy"


def poziom_alertu(dni: int) -> str:
    """Poziom alertu wg liczby dni pozostalych do upływu terminu."""
    if dni < 0:
        return "PO_TERMINIE"
    if dni == 0:
        return "DZIS"
    if dni <= 1:
        return "KRYTYCZNY"
    if dni <= 3:
        return "PILNY"
    if dni <= 7:
        return "WYSOKI"
    if dni <= 14:
        return "SREDNI"
    if dni <= 30:
        return "INFORMACYJNY"
    return "ODLEGLY"


def czy_alert(dni: int) -> bool:
    """Czy termin wymaga uwagi (mniej niz/rowno 30 dni albo po terminie)."""
    return dni <= 30


def _data_uplywu(termin: dict, dzis: date) -> tuple[Optional[date], Optional[int]]:
    """
    Wyznacza date upływu i dni pozostale. Obsluguje trzy zapisy terminu:
      (a) data_zdarzenia + termin_dni  -> liczenie wg art. 165 § 1 KPC,
      (b) data_zdarzenia + miesiace    -> termin miesieczny liczony kalendarzowo
          (np. ETPCz 4 mies., wznowienie art. 407 KPC 3 mies., skarga konstytucyjna),
      (c) data_uplywu  -> termin podany wprost (np. przedawnienie).
    """
    if termin.get("data_zdarzenia") and termin.get("termin_dni"):
        du = _parsuj_date(termin["data_zdarzenia"]) + timedelta(days=int(termin["termin_dni"]))
    elif termin.get("data_zdarzenia") and termin.get("miesiace"):
        du = _dodaj_okres(_parsuj_date(termin["data_zdarzenia"]), miesiace=int(termin["miesiace"]))
    elif termin.get("data_uplywu"):
        du = _parsuj_date(termin["data_uplywu"])
    else:
        return None, None
    # Przesunięcie na następny dzień roboczy (art. 115 KC, art. 165 § 1 KPC) —
    # spójnie z głównym silnikiem (terminy.sprawdz_termin). Bez tego szyna alertów
    # zaniżała dni pozostałe, gdy ostatni dzień wypadał w sobotę/niedzielę/święto,
    # a oba silniki dawały różny upływ dla tego samego terminu (H11).
    du_rob, _ = upewnij_dzien_roboczy(du)
    return du_rob, (du_rob - dzis).days


def wezel_czasu(termin: dict, dzis: Optional[Union[str, date]] = None) -> dict:
    """
    Buduje wezel czasu z wpisu terminu: data bezwzgledna upływu, dni pozostale,
    poziom alertu. Wpis nierozpoznany (brak dat) -> poziom NIEUSTALONY.
    """
    d = _parsuj_date(dzis) if dzis else date.today()
    du, dni = _data_uplywu(termin, d)
    if du is None or dni is None:
        return {**_baza_wezla(termin), "data_uplywu": None, "dni_pozostalo": None,
                "poziom": "NIEUSTALONY", "alert": False}
    return {**_baza_wezla(termin), "data_uplywu": du.isoformat(), "dni_pozostalo": dni,
            "poziom": poziom_alertu(dni), "alert": czy_alert(dni)}


def _baza_wezla(termin: dict) -> dict:
    return {
        "nazwa": termin.get("nazwa") or termin.get("profil") or "termin",
        "profil": termin.get("profil"),
        "rezim": termin.get("rezim"),
        "podstawa": termin.get("podstawa"),
        "opis": termin.get("opis"),
    }


def zarejestruj_termin(katalog_sprawy: str, sygnatura: str, termin: dict,
                       *, watek: Optional[str] = None) -> dict:
    """
    Dopisuje termin do sekcji `terminy` w .danaco-index (nie nadpisuje istniejacych)
    i znaczy slad w .danaco-log. Zwraca wezel czasu wyliczony na dzis.
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura, watek=watek)
    if not rej.istnieje():
        rej.init()
    # audyt v2 #42: gdy wpis nie niesie własnej długości terminu, dociągnij
    # specyfikację ustawową po (profil, rezim) — inaczej termin miesięczny
    # skopiowany z tabeli (dni=None, bez 'miesiace') traci datę (NIEUSTALONY).
    if (not termin.get("termin_dni") and not termin.get("miesiace")
            and not termin.get("data_uplywu")):
        spec = termin_dla_profilu(termin.get("profil", ""), termin.get("rezim", ""))
        if spec:
            termin = dict(termin)
            if spec.get("dni") is not None:
                termin["termin_dni"] = spec["dni"]
            if spec.get("miesiace"):
                termin["miesiace"] = spec["miesiace"]
            termin.setdefault("podstawa", spec.get("podstawa"))
    w = wezel_czasu(termin)
    # audyt v2 #14: utrwal WYLICZONĄ datę upływu w samym wpisie — konsumenci
    # nieprzeliczający terminu (most → terminarz HUB) czytają pole daty, nie
    # pola źródłowe data_zdarzenia/termin_dni; bez tego termin znikał z kalendarza.
    if w.get("data_uplywu") and not termin.get("data_uplywu"):
        termin = {**termin, "data_uplywu": w["data_uplywu"]}
    istniejace = rej.odczytaj_sekcje(SEKCJA_TERMINY) or []
    istniejace.append(termin)
    rej.zapisz_sekcje(SEKCJA_TERMINY, istniejace, etap="DanacoTerminy")
    rej.dopisz_log("TERMIN_ZAREJESTROWANY", etap="DanacoTerminy",
                   szczegoly={"nazwa": w["nazwa"], "data_uplywu": w["data_uplywu"],
                              "dni_pozostalo": w["dni_pozostalo"], "poziom": w["poziom"]})
    return w


def skanuj_sprawe(katalog_sprawy: str, sygnatura: str,
                  dzis: Optional[Union[str, date]] = None,
                  *, watek: Optional[str] = None) -> dict:
    """
    Skanuje terminy jednej sprawy wzgledem daty biezacej. Zwraca posortowane wezly
    czasu (rosnaco wg dni) oraz wyodrebniona liste alertow (<= 30 dni / po terminie).
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura, watek=watek)
    terminy = (rej.odczytaj_sekcje(SEKCJA_TERMINY) if rej.istnieje() else None) or []
    wezly = [wezel_czasu(t, dzis) for t in terminy]
    wymierne = [w for w in wezly if w["dni_pozostalo"] is not None]
    wymierne.sort(key=lambda w: w["dni_pozostalo"])
    alerty = [w for w in wymierne if w["alert"]]
    najblizszy = wymierne[0] if wymierne else None
    return {"sygnatura": sygnatura, "watek": watek, "terminy": wezly,
            "posortowane": wymierne, "alerty": alerty, "najblizszy": najblizszy,
            "liczba_terminow": len(wezly), "liczba_alertow": len(alerty)}


def _indeksy_portfela(katalog_portfela: str) -> list[Path]:
    """Sciezki .danaco-index wszystkich spraw w portfelu (glowne rejestry, bez watkow)."""
    root = Path(katalog_portfela)
    if not root.exists():
        return []
    out = []
    for idx in root.rglob(PLIK_INDEX):
        # tylko glowny rejestr sprawy: .../<sprawa>/.danaco-rejestr/.danaco-index
        if idx.parent.name == KAT_REJESTR:
            out.append(idx)
    return sorted(out)


def skanuj_portfel(katalog_portfela: str,
                   dzis: Optional[Union[str, date]] = None) -> dict:
    """
    Skanuje wszystkie sprawy portfela i agreguje alerty terminowe. Zwraca liste spraw
    z najblizszym terminem oraz globalna liste alertow posortowana wg pilnosci.
    """
    sprawy, alerty_glob = [], []
    for idx_path in _indeksy_portfela(katalog_portfela):
        try:
            idx = json.loads(idx_path.read_text(encoding="utf-8"))
        except Exception:
            continue
        sygn = idx.get("sygnatura", idx_path.parent.parent.name)
        katalog = str(idx_path.parent.parent)
        wynik = skanuj_sprawe(katalog, sygn, dzis)
        sprawy.append({"sygnatura": sygn, "katalog": katalog,
                       "rezim": (idx.get("metryka") or {}).get("rezim"),
                       "najblizszy": wynik["najblizszy"],
                       "liczba_alertow": wynik["liczba_alertow"]})
        for a in wynik["alerty"]:
            alerty_glob.append({**a, "sygnatura": sygn, "katalog": katalog})
    alerty_glob.sort(key=lambda a: a["dni_pozostalo"])
    sprawy.sort(key=lambda s: (s["najblizszy"]["dni_pozostalo"]
                               if s["najblizszy"] else 10**9))
    return {"liczba_spraw": len(sprawy), "sprawy": sprawy,
            "alerty": alerty_glob, "liczba_alertow": len(alerty_glob)}


if __name__ == "__main__":
    import tempfile
    tmp = tempfile.mkdtemp(prefix="magistrala_")
    kat = str(Path(tmp) / "II_K_1")
    zarejestruj_termin(kat, "II K 1/26",
                       {"nazwa": "apelacja", "profil": "apelacja", "rezim": "karny",
                        "data_zdarzenia": "2026-06-01", "termin_dni": 14,
                        "podstawa": "art. 445 KPK"})
    print("skan sprawy:", json.dumps(skanuj_sprawe(kat, "II K 1/26", "2026-06-05")["najblizszy"],
                                      ensure_ascii=False))
    print("poziomy:", [(d, poziom_alertu(d)) for d in (-1, 0, 1, 3, 7, 14, 30, 60)])
