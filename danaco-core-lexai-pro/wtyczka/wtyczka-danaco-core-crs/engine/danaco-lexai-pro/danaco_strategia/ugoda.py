#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoUgoda — Negocjator: widełki ugodowe i analiza spór vs ugoda (F5)
=====================================================================

Domyka lukę między analizą procesową a realną decyzją biznesową klienta: „spór czy
ugoda" to jedna decyzja o wartości oczekiwanej. Moduł NIE wymyśla wiedzy prawnej —
konsumuje prognozę ilościową (F4: wartość oczekiwana sporu = BATNA, prawdopodobieństwo
wygranej) i WPS, i wyprowadza z nich jawny, deterministyczny rachunek ugodowy:

  • widełki ugodowe   — dolna (próg odejścia), rekomendowana (punkt równowagi = EV),
                        górna (kotwica otwarcia ~ roszczenie ważone szansą),
  • spór vs ugoda     — porównanie konkretnej oferty z wartością oczekiwaną sporu
                        (z dyskontem czasu/pewności), z rekomendacją PRZYJMIJ/NEGOCJUJ/ODRZUĆ.

BATNA = wartość oczekiwana sporu. Ugoda jest racjonalna dla powoda powyżej progu
odejścia (EV pomniejszone o premię za pewność i czas), dla pozwanego — poniżej jego
ekspozycji. Wynik jest projektem do decyzji prowadzącego, nie poradą inwestycyjną.

Kompetencja agenta Negocjator (DanacoUgoda, klaster DanacoStrategia). Brak bramki.

API:
    widelki_ugodowe(ev, wps[, p_wygranej, dyskonto_czasu])
    analiza_spor_vs_ugoda(ev, oferta[, perspektywa, horyzont_miesiace, stopa_roczna])
    analiza_ugodowa(prognoza, wps[, oferta, perspektywa, ...])
    analiza_ugodowa_sprawy(katalog, sygnatura[, katalog_portfela, wps, oferta, ...])
"""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Optional

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

# ── parametry metody (jawne, deterministyczne) ───────────────────────────────
DYSKONTO_CZASU_DOMYSLNE = 0.12   # premia za pewność i czas, jaką powód oddaje, by ugodzić się teraz
PROG_NEGOCJACJI = 0.80           # oferta w [0,8·EV; EV) → negocjuj; poniżej → odrzuć


def _clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


def widelki_ugodowe(ev: float, wps: float, *, p_wygranej: Optional[float] = None,
                    dyskonto_czasu: float = DYSKONTO_CZASU_DOMYSLNE) -> dict:
    """
    Widełki ugodowe z perspektywy powoda:
      dolna        = max(0, EV·(1−dyskonto_czasu))   — próg odejścia (poniżej: lepszy spór),
      rekomendowana= max(0, EV)                       — punkt równowagi (wartość oczekiwana),
      górna        = max(rekomendowana, p_wygranej·WPS lub WPS) — kotwica otwarcia.
    """
    wps = float(wps or 0.0)
    d = _clamp(dyskonto_czasu, 0.0, 1.0)
    dolna = round(max(0.0, ev * (1 - d)), 2)
    rekomendowana = round(max(0.0, ev), 2)
    aspiracja = (p_wygranej if p_wygranej is not None else 1.0) * wps
    gorna = round(max(rekomendowana, aspiracja), 2)
    return {"dolna": dolna, "rekomendowana": rekomendowana, "gorna": gorna,
            "dyskonto_czasu": round(d, 4), "baza_ev": round(ev, 2)}


def analiza_spor_vs_ugoda(ev: float, oferta: float, *, perspektywa: str = "powod",
                          ekspozycja: Optional[float] = None,
                          horyzont_miesiace: Optional[int] = None,
                          stopa_roczna: float = 0.0) -> dict:
    """
    Porównuje ofertę z bazą porównawczą zależną od perspektywy (zdyskontowaną o czas):
      • powód  — wartość oczekiwana sporu (EV); ugoda opłacalna, gdy oferta ≥ baza,
      • pozwany — ekspozycja (spodziewana kwota do zapłaty); ugoda opłacalna, gdy oferta ≤ baza.
    Dla pozwanego baza to `ekspozycja` (np. oczekiwana kwota zasądzona), a NIE EV powoda
    netto — domyślnie `max(0, EV)` (ekspozycja nie bywa ujemna: nikt nie płaci za bycie pozwanym).
    Zwraca {ev, baza_porownawcza, ev_zdyskontowane, oferta, roznica, rekomendacja, perspektywa, uzasadnienie}.
    """
    ev = float(ev)
    oferta = float(oferta)
    if perspektywa == "pozwany":
        baza = float(ekspozycja) if ekspozycja is not None else max(0.0, ev)
    else:
        baza = ev
    if horyzont_miesiace and stopa_roczna:
        baza_zdysk = baza / (1 + float(stopa_roczna) * (int(horyzont_miesiace) / 12.0))
    else:
        baza_zdysk = baza
    baza_zdysk = round(baza_zdysk, 2)

    if perspektywa == "pozwany":
        roznica = round(baza_zdysk - oferta, 2)  # dodatnia → ugoda tańsza niż spodziewana przegrana
        if oferta <= baza_zdysk:
            rek = "PRZYJMIJ"
            uz = "Kwota ugody nie przekracza spodziewanej ekspozycji w sporze — ugoda ogranicza ryzyko."
        elif oferta <= baza_zdysk * (2 - PROG_NEGOCJACJI):
            rek = "NEGOCJUJ"
            uz = "Kwota nieco powyżej ekspozycji — negocjuj w dół do spodziewanej kwoty zasądzonej."
        else:
            rek = "ODRZUC"
            uz = "Kwota istotnie powyżej spodziewanej ekspozycji — spór korzystniejszy."
    else:  # powod
        roznica = round(oferta - baza_zdysk, 2)  # dodatnia → oferta bije wartość sporu
        if oferta >= baza_zdysk:
            rek = "PRZYJMIJ"
            uz = "Oferta nie jest gorsza niż wartość oczekiwana sporu — ugoda eliminuje ryzyko i czas."
        elif oferta >= baza_zdysk * PROG_NEGOCJACJI:
            rek = "NEGOCJUJ"
            uz = "Oferta poniżej wartości oczekiwanej, lecz w zasięgu negocjacji — kontruj ku EV."
        else:
            rek = "ODRZUC"
            uz = "Oferta istotnie poniżej wartości oczekiwanej sporu — spór korzystniejszy."

    return {"ev": round(ev, 2), "baza_porownawcza": round(baza, 2),
            "ev_zdyskontowane": baza_zdysk, "oferta": round(oferta, 2),
            "roznica": roznica, "rekomendacja": rek, "perspektywa": perspektywa,
            "uzasadnienie": uz}


def analiza_ugodowa(prognoza: dict, wps: Optional[float], *, oferta: Optional[float] = None,
                    perspektywa: str = "powod", dyskonto_czasu: float = DYSKONTO_CZASU_DOMYSLNE,
                    horyzont_miesiace: Optional[int] = None, stopa_roczna: float = 0.0) -> dict:
    """
    Pełna analiza ugodowa na bazie prognozy ilościowej (F4). Bez wartości oczekiwanej
    (prognoza bez WPS) → {_brak}. Zwraca widełki, opcjonalnie spór-vs-ugoda dla oferty,
    oraz prowenancję wejść.
    """
    ev = prognoza.get("wartosc_oczekiwana") if isinstance(prognoza, dict) else None
    if ev is None:
        return {"_brak": True, "powod": "brak wartości oczekiwanej — prognoza ilościowa bez WPS"}
    p_wyg = prognoza.get("p_wygranej")
    wps_efekt = wps if wps is not None else prognoza.get("wps")

    # JEDNO traktowanie czasu — bez podwójnego dyskonta. Gdy podano horyzont+stopę,
    # próg odejścia w widełkach liczony jest z tego SAMEGO współczynnika wartości bieżącej,
    # którym `analiza_spor_vs_ugoda` dyskontuje bazę porównawczą; inaczej — heurystyka `dyskonto_czasu`.
    if horyzont_miesiace and stopa_roczna:
        pv = 1.0 / (1.0 + float(stopa_roczna) * (int(horyzont_miesiace) / 12.0))
        dyskonto_efekt = 1.0 - pv   # niezaokrąglony — by próg odejścia == zdyskontowana baza komparatora
        traktowanie_czasu = f"wartość bieżąca (stopa {stopa_roczna}, horyzont {horyzont_miesiace} mies.)"
    else:
        dyskonto_efekt = dyskonto_czasu
        traktowanie_czasu = "heurystyczna premia za pewność/czas"

    widelki = widelki_ugodowe(ev, wps_efekt or 0.0, p_wygranej=p_wyg,
                              dyskonto_czasu=dyskonto_efekt)
    wynik = {
        "metoda": "BATNA = wartosc oczekiwana sporu; widelki wokol EV; jedno traktowanie czasu",
        "perspektywa": perspektywa,
        "prowenancja": {"ev": round(float(ev), 2), "p_wygranej": p_wyg,
                        "zrodla_prognozy": prognoza.get("zrodla"), "wps": wps_efekt,
                        "traktowanie_czasu": traktowanie_czasu, "dyskonto_czasu": dyskonto_efekt},
        "widelki_ugodowe": widelki,
        "uwaga": "Analiza heurystyczna systemu (DanacoUgoda) — projekt do decyzji prowadzacego, nie porada inwestycyjna.",
    }
    if oferta is not None:
        # Dla pozwanego baza to EKSPOZYCJA (spodziewana kwota do zapłaty), liczona z rozkładu
        # prognozy jako oczekiwana kwota zasądzona brutto — nie EV powoda netto.
        ekspozycja = None
        if perspektywa == "pozwany":
            rozklad = prognoza.get("rozklad") or {}
            odzysk = (prognoza.get("prowenancja") or {}).get("odzysk_czesciowy")
            if rozklad and wps_efekt and odzysk is not None:
                ekspozycja = round(rozklad.get("pelna", 0.0) * wps_efekt
                                   + rozklad.get("czesciowa", 0.0) * wps_efekt * odzysk, 2)
            elif p_wyg is not None and wps_efekt:
                ekspozycja = round(p_wyg * wps_efekt, 2)
        wynik["spor_vs_ugoda"] = analiza_spor_vs_ugoda(
            ev, oferta, perspektywa=perspektywa, ekspozycja=ekspozycja,
            horyzont_miesiace=horyzont_miesiace, stopa_roczna=stopa_roczna)
    return wynik


def analiza_ugodowa_sprawy(katalog_sprawy: str, sygnatura: str, *, katalog_portfela: str = "",
                           wps: Optional[float] = None, oferta: Optional[float] = None,
                           perspektywa: str = "powod", koszt_wlasny: float = 0.0,
                           koszt_przeciwnika: float = 0.0,
                           horyzont_miesiace: Optional[int] = None,
                           stopa_roczna: float = 0.0) -> dict:
    """
    Wiązanie ze stanem sprawy (wzorzec cienkiego narzędzia serwera): liczy prognozę
    ilościową sprawy (F4), wyprowadza analizę ugodową i — gdy się policzy — zapisuje
    sekcję `ugoda` oraz znaczy ślad w logu.
    """
    from danaco_strategia import prognoza as PR
    from rejestr import DanacoRejestr

    prognoza = PR.prognoza_sprawy(katalog_sprawy, sygnatura, katalog_portfela=katalog_portfela,
                                  wps=wps, koszt_wlasny=koszt_wlasny,
                                  koszt_przeciwnika=koszt_przeciwnika)
    if prognoza.get("_brak"):
        return {"_brak": True, "powod": "prognoza ilościowa niemożliwa (brak grafu i historii)",
                "prognoza": prognoza}
    wynik = analiza_ugodowa(prognoza, wps, oferta=oferta, perspektywa=perspektywa,
                            horyzont_miesiace=horyzont_miesiace, stopa_roczna=stopa_roczna)
    if not wynik.get("_brak"):
        rej = DanacoRejestr(katalog_sprawy, sygnatura)
        rej.zapisz_sekcje("ugoda", wynik, etap="DanacoUgoda")
        rej.dopisz_log("UGODA_ANALIZA", etap="DanacoUgoda",
                       szczegoly={"rekomendowana": wynik["widelki_ugodowe"]["rekomendowana"],
                                  "rekomendacja": (wynik.get("spor_vs_ugoda") or {}).get("rekomendacja")})
    return wynik


if __name__ == "__main__":
    import json
    prog = {"wartosc_oczekiwana": 47062.5, "p_wygranej": 0.6875, "wps": 100000,
            "zrodla": ["graf", "historia"]}
    print(json.dumps(analiza_ugodowa(prog, 100000, oferta=40000), ensure_ascii=False, indent=2))
