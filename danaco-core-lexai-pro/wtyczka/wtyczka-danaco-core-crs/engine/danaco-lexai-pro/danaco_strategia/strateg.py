#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoStrateg — agent syntezy strategicznej (Danaco Core CRS Pro / F1)
=====================================================================

Decyzja strategiczna NIE należy do orkiestratora. Orkiestrator jest inżynierem
głównym — koordynuje i ocenia jakość; wyboru wiodącej linii argumentacyjnej
(„armaty głównej") dokonuje wyspecjalizowany agent Strateg, na podstawie grafu
sprawy. Komponent: DanacoTrigger (Synteza strategiczna).

Funkcja `selekcja_armaty` została przeniesiona tu z `danaco_orchestrator`
(refaktoryzacja F1). Orkiestrator i narzędzie MCP `orchestrator_armata` delegują
do tej funkcji.

Kryterium siły ścieżki zmienione (likwidacja skrzywienia ku przeciętności):
NIE średnia pewność węzłów (premiowała wariant ostrożny A, karała ofensywny C),
lecz minimum (najsłabsze ogniwo) + wartość oczekiwana (pułap × prawdopodobieństwo)
— `danaco_graf.graf.sciezka_armaty` / `progi.ARMATA_SELEKCJA`. Wynik niesie jawne
składowe siły (min_ogniwa, pulap, prawdopodobienstwo, wartosc_oczekiwana), aby
wybór wiodącej linii dał się audytować na twardym checkpoincie operatora.

API:
    from danaco_strategia.strateg import selekcja_armaty
"""
from __future__ import annotations

import sys
from pathlib import Path

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

from danaco_graf import graf as G          # noqa: E402
from rejestr import DanacoRejestr          # noqa: E402


def selekcja_armaty(katalog_sprawy: str, sygnatura: str) -> dict:
    """
    Wybiera armatę główną = najsilniejsza ścieżka grafu sprawy; zapis do sekcji.

    Siła ścieżki wg `danaco_graf.graf.sciezka_armaty` (minimum + wartość
    oczekiwana, NIE średnia). Każdy kandydat niesie składowe siły, więc operator
    widzi, dlaczego dana linia wygrała — i może ją zatwierdzić lub odrzucić na
    twardym checkpoincie (zatwierdzenie wiodącej linii).

    Naprawa W-sekwencja-3 (DRUGA_FALA): selekcja realnie czyta kandydatów Ratio.
    Gdy nie ma jawnej sekcji `kandydaci_armaty` (Ratio jej nie produkuje — pisze
    warianty PVP `sciezki_wygrywajace` + `rekomendacja_strategiczna`), kandydaci
    są BUDOWANI z PVP (`danaco_graf.graf.kandydaci_z_pvp`) i scalani z grafem.
    Dzięki temu oś wskazana przez agenta (i wariant rekomendowany) trafia do
    selekcji armaty głównej (Trigger), zamiast ginąć jak w martwej gałęzi.

    Zwraca {armata_glowna, armata_zapasowa, kandydaci, model_selekcji} albo
    {armata: None, powod} gdy graf nie zawiera łańcuchów argumentacyjnych.
    Kontrakt DanacoTrigger.
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    idx = rej._wczytaj_index()
    sciezki = G.sciezka_armaty(idx.get("graf", {}), limit=3)

    # Naprawa W-formularze-4 / W-glebia-6: selekcja czytała tylko topologię grafu
    # i ignorowała `kandydaci_armaty` z DanacoSubsumpcja. Scalamy oba źródła, aby oś
    # wskazana przez agenta Ratio (PVP / kwalifikacja alternatywna) nie zniknęła
    # z selekcji tylko dlatego, że nie ma odpowiednika w grafie.
    sekcje = idx.get("sekcje", {})

    def _dane_sekcji(*nazwy):
        """Surowe `dane` pierwszej obecnej sekcji (kształt rejestru: {dane,...})."""
        for nazwa in nazwy:
            s = sekcje.get(nazwa)
            if isinstance(s, dict) and "dane" in s:
                return s["dane"]
            if s:  # toleruj kształt płaski (testy / starsze indexy)
                return s
        return None

    kandydaci_ratio = _dane_sekcji("kandydaci_armaty", "kandydaci")
    if isinstance(kandydaci_ratio, dict):
        kandydaci_ratio = (kandydaci_ratio.get("lista")
                           or kandydaci_ratio.get("decydujace") or [])
    if not isinstance(kandydaci_ratio, list):
        kandydaci_ratio = []

    # Naprawa W-sekwencja-3 (DRUGA_FALA): DanacoSubsumpcja NIE produkuje dziś sekcji
    # `kandydaci_armaty` — zapisuje warianty PVP (`sciezki_wygrywajace`) i
    # `rekomendacja_strategiczna`. Selekcja potrafiła już scalać kandydatów Ratio,
    # ale w praktyce nigdy ich nie dostawała (martwa gałąź). Gdy brak jawnej
    # sekcji kandydatów, BUDUJEMY ich z PVP — oś wskazana przez agenta (i wariant
    # rekomendowany) realnie wchodzi do selekcji armaty głównej (Trigger).
    if not kandydaci_ratio:
        pvp = _dane_sekcji("sciezki_wygrywajace", "pvp")
        rekomendacja = _dane_sekcji("rekomendacja_strategiczna", "rekomendacja")
        if isinstance(pvp, dict):
            kandydaci_ratio = G.kandydaci_z_pvp(pvp, rekomendacja)

    if not sciezki and not kandydaci_ratio:
        return {"armata": None, "powod": "graf nie zawiera lancuchow argumentacyjnych"}

    sciezki = G.scal_kandydatow_armaty(sciezki, kandydaci_ratio, limit=3)
    if not sciezki:
        return {"armata": None, "powod": "graf nie zawiera lancuchow argumentacyjnych"}
    glowna = sciezki[0]
    zapasowa = sciezki[1] if len(sciezki) > 1 else None
    wynik = {"armata_glowna": glowna, "armata_zapasowa": zapasowa,
             "kandydaci": sciezki,
             "zrodla_kandydatow": {"graf": sum(1 for s in sciezki if s.get("zrodlo") != "ratio"),
                                   "ratio": sum(1 for s in sciezki if s.get("zrodlo") == "ratio")},
             "model_selekcji": "min_ogniwa + wartosc_oczekiwana (pulap x sr. geometryczna), "
                               "scalone z kandydaci_armaty Ratio (z PVP gdy brak jawnej "
                               "sekcji kandydatow); wagi: progi.ARMATA_SELEKCJA"}
    rej.zapisz_sekcje("armata", wynik, etap="DanacoTrigger")
    rej.dopisz_log("ARMATA_WYBRANA", etap="DanacoTrigger",
                   szczegoly={"sila": glowna["sila"],
                              "min_ogniwa": glowna.get("min_ogniwa"),
                              "pulap": glowna.get("pulap"),
                              "wartosc_oczekiwana": glowna.get("wartosc_oczekiwana"),
                              "ogniw": glowna["ogniw"]})
    return wynik
