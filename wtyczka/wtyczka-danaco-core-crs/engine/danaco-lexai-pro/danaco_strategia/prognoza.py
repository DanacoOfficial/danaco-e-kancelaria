#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoPrognozaIlosciowa — wartość oczekiwana sporu (Danaco Core CRS Pro / F4)
============================================================================

Prognoza wyrażona LICZBĄ, nie przeczuciem. Moduł NIE wymyśla nowej wiedzy prawnej —
składa trzy sygnały, które system już posiada, w jawny, deterministyczny rachunek:

  1. siła grafu      — średnia pewność najsilniejszego łańcucha (armata główna),
  2. kalibracja      — historyczny win-rate z zamkniętych spraw Danaco (pętla wyników),
  3. kosztorys + WPS — wartość przedmiotu sporu i koszty (własne, ryzyko kosztów przeciwnika).

Wynik: rozkład prawdopodobieństwa {wygrana pełna / częściowa / oddalenie}, **wartość
oczekiwana sporu** oraz BATNA wyrażone kwotą — gotowy materiał do rozmowy o ugodzie (F5).

Metoda łączenia jest przejrzysta i parametryczna (stałe poniżej). Waga historii rośnie
z liczbą zamkniętych spraw (wygładzanie typu Bayes-shrinkage): mało danych → ufamy grafowi,
dużo danych → ufamy własnej historii. Każdy wynik podaje swoją prowenancję (p_graf,
p_historyczny, waga, podstawa) — to analiza heurystyczna systemu, nie cytat prawny.

Kompetencja agenta Prognosta (DanacoPrognoza). Brak bramki — pomiar, nie kontrola pisma.

API:
    prognoza_ilosciowa(p_graf, rozstrzygniecia, wps, *, koszt_wlasny, koszt_przeciwnika)
"""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Optional

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))
from danaco_strategia.wyniki import normalizuj_wynik, wartosc_wygranej  # noqa: E402

# ── parametry metody (jawne, deterministyczne) ───────────────────────────────
K_WYGLADZANIA = 5            # po ilu zamkniętych sprawach historia waży ~50%
UDZIAL_PELNEJ_DOMYSLNY = 0.6  # udział wygranej pełnej w masie wygranej (model grafowy)
ODZYSK_CZESCIOWY_DOMYSLNY = 0.5  # odzysk przy wygranej częściowej, gdy brak danych


def _clamp(x: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, x))


def waga_historii(n: int) -> float:
    """Waga historii w mieszaninie: n/(n+K). 0 spraw → 0; K spraw → 0,5; ∞ → 1."""
    n = max(0, int(n))
    return n / (n + K_WYGLADZANIA) if (n + K_WYGLADZANIA) else 0.0


def rozklad_grafowy(p_graf: float, udzial_pelnej: float = UDZIAL_PELNEJ_DOMYSLNY) -> dict:
    """Rozkład {pelna, czesciowa, oddalenie} z siły grafu (p_graf ∈ 0..1)."""
    p = _clamp(p_graf)
    u = _clamp(udzial_pelnej)
    return {"pelna": round(p * u, 4), "czesciowa": round(p * (1 - u), 4),
            "oddalenie": round(1 - p, 4)}


def rozklad_historyczny(rozstrzygniecia: list[dict]) -> Optional[dict]:
    """
    Rozkład empiryczny z rozstrzygnięć MERYTORYCZNYCH (uwzględnione/częściowo/oddalone).
    Zwraca {rozklad, n, sredni_odzysk_czesciowej} albo None, gdy brak materiału.
    `sredni_odzysk_czesciowej` = średnia wartość wygranej spraw częściowych (do kwoty).
    """
    licznik = {"pelna": 0, "czesciowa": 0, "oddalenie": 0}
    odzyski = []
    for r in rozstrzygniecia or []:
        w = normalizuj_wynik(r.get("wynik"))
        if w == "uwzglednione":
            licznik["pelna"] += 1
        elif w == "czesciowo":
            licznik["czesciowa"] += 1
            ww = wartosc_wygranej(r)
            if ww is not None:
                odzyski.append(ww)
        elif w == "oddalone":
            licznik["oddalenie"] += 1
    n = sum(licznik.values())
    if n == 0:
        return None
    rozklad = {k: round(v / n, 4) for k, v in licznik.items()}
    sredni = round(sum(odzyski) / len(odzyski), 4) if odzyski else None
    return {"rozklad": rozklad, "n": n, "sredni_odzysk_czesciowej": sredni}


def polacz_rozklady(graf: dict, hist: dict, waga: float) -> dict:
    """Mieszanina wypukła: waga·historia + (1−waga)·graf, znormalizowana do sumy 1."""
    w = _clamp(waga)
    mix = {k: w * hist.get(k, 0.0) + (1 - w) * graf.get(k, 0.0)
           for k in ("pelna", "czesciowa", "oddalenie")}
    s = sum(mix.values()) or 1.0
    return {k: round(v / s, 4) for k, v in mix.items()}


def wartosc_oczekiwana(rozklad: dict, wps: float, *, koszt_wlasny: float = 0.0,
                       koszt_przeciwnika: float = 0.0,
                       odzysk_czesciowy: float = ODZYSK_CZESCIOWY_DOMYSLNY) -> dict:
    """
    Wartość oczekiwana sporu względem rozkładu scenariuszy:
      pełna     → +WPS − koszt_własny
      częściowa → +WPS·odzysk − koszt_własny
      oddalenie → −koszt_własny − koszt_przeciwnika   (ryzyko kosztów strony przeciwnej)
    Zwraca {ev, scenariusze[{nazwa, p, kwota_netto, wklad}]}.
    """
    wps = float(wps or 0.0)
    kw, kp = float(koszt_wlasny or 0.0), float(koszt_przeciwnika or 0.0)
    o = _clamp(odzysk_czesciowy)
    kwoty = {"pelna": wps - kw, "czesciowa": wps * o - kw, "oddalenie": -kw - kp}
    scen, ev = [], 0.0
    for nazwa in ("pelna", "czesciowa", "oddalenie"):
        p = rozklad.get(nazwa, 0.0)
        wklad = p * kwoty[nazwa]
        ev += wklad
        scen.append({"nazwa": nazwa, "p": round(p, 4),
                     "kwota_netto": round(kwoty[nazwa], 2), "wklad": round(wklad, 2)})
    return {"ev": round(ev, 2), "scenariusze": scen}


def prognoza_ilosciowa(p_graf: Optional[float], rozstrzygniecia: list[dict],
                       wps: Optional[float], *, koszt_wlasny: float = 0.0,
                       koszt_przeciwnika: float = 0.0,
                       udzial_pelnej: float = UDZIAL_PELNEJ_DOMYSLNY) -> dict:
    """
    Składa prognozę ilościową z trzech sygnałów. Zwraca rozkład, wartość oczekiwaną,
    BATNA i pełną prowenancję wejść. Bez grafu i bez historii → {_brak: True}.
    """
    hist = rozklad_historyczny(rozstrzygniecia)
    n = hist["n"] if hist else 0
    waga = waga_historii(n)
    graf = rozklad_grafowy(p_graf, udzial_pelnej) if p_graf is not None else None

    if graf and hist:
        rozklad = polacz_rozklady(graf, hist["rozklad"], waga)
        zrodla = ["graf", "historia"]
    elif hist:
        rozklad, zrodla = hist["rozklad"], ["historia"]
    elif graf:
        rozklad, zrodla = graf, ["graf"]
    else:
        return {"_brak": True, "powod": "brak sygnału grafu i brak historii — prognoza niemożliwa"}

    odzysk = (hist["sredni_odzysk_czesciowej"] if hist and hist["sredni_odzysk_czesciowej"]
              is not None else ODZYSK_CZESCIOWY_DOMYSLNY)
    p_wygranej = round(rozklad["pelna"] + rozklad["czesciowa"], 4)

    wynik = {
        "metoda": "mieszanina graf-historia (Bayes-shrinkage), wartosc oczekiwana scenariuszy",
        "zrodla": zrodla,
        "prowenancja": {
            "p_graf": None if p_graf is None else round(_clamp(p_graf), 4),
            "rozklad_historyczny": hist["rozklad"] if hist else None,
            "podstawa_historyczna": n,
            "waga_historii": round(waga, 4),
            "udzial_pelnej": round(_clamp(udzial_pelnej), 4),
            "odzysk_czesciowy": round(_clamp(odzysk), 4),
        },
        "rozklad": rozklad,
        "p_wygranej": p_wygranej,
        "wps": None if wps is None else float(wps),
        "koszty": {"wlasny": float(koszt_wlasny or 0.0),
                   "przeciwnika": float(koszt_przeciwnika or 0.0)},
        "uwaga": "Analiza heurystyczna systemu (DanacoPrognoza) — projekt do decyzji prowadzącego, nie gwarancja wyniku.",
    }
    if wps is not None:
        ev = wartosc_oczekiwana(rozklad, wps, koszt_wlasny=koszt_wlasny,
                                koszt_przeciwnika=koszt_przeciwnika, odzysk_czesciowy=odzysk)
        wynik["wartosc_oczekiwana"] = ev["ev"]
        wynik["scenariusze"] = ev["scenariusze"]
        wynik["batna_wartosc_sporu"] = ev["ev"]  # racjonalny próg ugody (komparator dla F5)
    else:
        wynik["wartosc_oczekiwana"] = None
        wynik["uwaga_ev"] = "Brak WPS — podano rozkład prawdopodobieństwa bez wartości oczekiwanej."
    return wynik


def prognoza_sprawy(katalog_sprawy: str, sygnatura: str, *, katalog_portfela: str = "",
                    wps: Optional[float] = None, koszt_wlasny: float = 0.0,
                    koszt_przeciwnika: float = 0.0) -> dict:
    """
    Wiązanie prognozy ilościowej ze stanem sprawy (warstwa I/O — wzorzec cienkiego
    narzędzia serwera). Składa sygnały sprawy i — gdy prognoza się policzy — zapisuje
    sekcję `prognoza_ilosciowa` oraz znaczy ślad w logu.

      p_graf  ← siła najsilniejszego łańcucha grafu (armata główna), bez modyfikacji grafu,
      wps     ← parametr lub metryka.wartosc_przedmiotu_sporu,
      korpus  ← rozstrzygnięcia portfela zawężone do reżimu/profilu tej sprawy.
    """
    from danaco_graf import graf as G
    from danaco_strategia import wyniki as W
    from rejestr import DanacoRejestr

    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    idx = rej._wczytaj_index()
    metryka = idx.get("metryka") or {}
    sciezki = G.sciezka_armaty(idx.get("graf", {}), limit=1)
    p_graf = sciezki[0]["sila"] if sciezki else None
    wps_efekt = wps or metryka.get("wartosc_przedmiotu_sporu") or metryka.get("wps")

    rozstrzygniecia = []
    if katalog_portfela:
        korpus = W.skanuj_rozstrzygniecia(katalog_portfela)["rozstrzygniecia"]
        rez, prof = metryka.get("rezim"), metryka.get("profil")
        rozstrzygniecia = [r for r in korpus
                           if (not rez or (r.get("rezim") or "").lower() == str(rez).lower())
                           and (not prof or (r.get("profil") or "").lower() == str(prof).lower())]

    wynik = prognoza_ilosciowa(p_graf, rozstrzygniecia, wps_efekt,
                               koszt_wlasny=koszt_wlasny, koszt_przeciwnika=koszt_przeciwnika)
    if not wynik.get("_brak"):
        rej.zapisz_sekcje("prognoza_ilosciowa", wynik, etap="DanacoPrognoza")
        rej.dopisz_log("PROGNOZA_ILOSCIOWA", etap="DanacoPrognoza",
                       szczegoly={"p_wygranej": wynik.get("p_wygranej"),
                                  "wartosc_oczekiwana": wynik.get("wartosc_oczekiwana"),
                                  "zrodla": wynik.get("zrodla")})
    return wynik


if __name__ == "__main__":
    import json
    hist = [
        {"wynik": "uwzglednione", "linia_decydujaca": "L"},
        {"wynik": "czesciowo", "zakres_procent": 60, "linia_decydujaca": "L"},
        {"wynik": "oddalone", "linia_decydujaca": "L"},
    ]
    out = prognoza_ilosciowa(0.7, hist, wps=100000, koszt_wlasny=8000, koszt_przeciwnika=5400)
    print(json.dumps(out, ensure_ascii=False, indent=2))
