#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Danaco LEX — pipeline aktualności i prowenancji bazy (blueprint §3.6)
====================================================================

Baza `lex.db` jest mocna, ale statyczna. Program prowadzący sprawy „na każdym etapie"
potrzebuje KONTROLOWANEGO nadzoru nad aktualnością źródeł — bez naruszania zasady
antyhalucynacyjnej (zero materiału bez śladu prowenancji). Ten moduł NIE modyfikuje
bazy — wyłącznie odczytuje i raportuje:

  • raport_aktualnosci   — znacznik aktualności per akt (wersja_od) i wiek względem dziś,
  • manifest_bazy        — odcisk stanu bazy (sync-marker do zapisania przez hosta),
  • diff_manifestow      — „co się zmieniło od ostatniej synchronizacji",
  • waliduj_prowenancje_orzeczenia — bramka ingestu: nic nie wchodzi bez prowenancji.

Faktyczne dociąganie nowych orzeczeń SN/NSA jest świadomie poza zakresem (offline,
w granicach licencji). Moduł dostarcza KONTRAKT ingestu (bramkę prowenancji), który
każda przyszła ścieżka zasilania musi przejść — sygnatura, sąd, data i ślad źródła.

API:
    raport_aktualnosci(db_path[, dzis, prog_przeglad_dni, prog_przestarzaly_dni])
    manifest_bazy(db_path[, znacznik])
    diff_manifestow(manifest_poprzedni, manifest_biezacy)
    waliduj_prowenancje_orzeczenia(orzeczenie)
"""
from __future__ import annotations

import contextlib
import hashlib
import json
import sqlite3
from datetime import date
from pathlib import Path
from typing import Optional, Union

# Progi wieku znacznika aktualności (dni od wersja_od).
PROG_PRZEGLAD_DNI = 180
PROG_PRZESTARZALY_DNI = 365
# Pola wymagane do przyjęcia orzeczenia (zasada antyhalucynacyjna — prowenancja).
POLA_PROWENANCJI = ("sygnatura", "sad", "data_wyroku", "zrodlo", "teza")


def _polacz(db_path: str) -> sqlite3.Connection:
    """Połączenie tylko-do-odczytu z lex.db (URI mode=ro — fizycznie nie zapisze)."""
    p = Path(db_path)
    con = sqlite3.connect(f"file:{p.as_posix()}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    return con


def _parsuj_date(s) -> Optional[date]:
    try:
        return date.fromisoformat(str(s)[:10])
    except (TypeError, ValueError):
        return None


def _status_aktualnosci(wiek_dni: Optional[int], prog_przeglad: int,
                        prog_przestarzaly: int, status_aktu: Optional[str] = None) -> str:
    if wiek_dni is None:
        return "NIEUSTALONY"
    # audyt v2 #44: `wersja_od` to data WEJŚCIA W ŻYCIE (czas obowiązywania),
    # nie wiek snapshotu bazy. Akt OBOWIĄZUJĄCY o stabilnym wejściu w życie
    # (Konstytucja, konwencje, ustawy ustrojowe od 2001 r.) NIE jest
    # „przestarzały" tylko dlatego, że wersja_od jest stara — to dawało fałszywe
    # ~38% PRZESTARZALY. Wiek flagujemy wyłącznie dla aktów NIE-obowiązujących
    # (uchylone/archiwalne → realnie do przeglądu/usunięcia). Wykrycie nieświeżego
    # SNAPSHOTU obowiązującego kodeksu wymaga osobnej daty synchronizacji w
    # schemacie `akty` (gap modelu — tracker v2), nie wieku wersja_od.
    if status_aktu and "obow" in str(status_aktu).lower():
        return "AKTUALNY"
    if wiek_dni > prog_przestarzaly:
        return "PRZESTARZALY"
    if wiek_dni > prog_przeglad:
        return "DO_PRZEGLADU"
    return "AKTUALNY"


def raport_aktualnosci(db_path: str, dzis: Optional[Union[str, date]] = None,
                       prog_przeglad_dni: int = PROG_PRZEGLAD_DNI,
                       prog_przestarzaly_dni: int = PROG_PRZESTARZALY_DNI) -> dict:
    """
    Znacznik aktualności per akt: wiek snapshotu (wersja_od) względem daty bieżącej i
    status AKTUALNY / DO_PRZEGLADU / PRZESTARZALY / NIEUSTALONY. Sortuje od najstarszych.
    """
    d = _parsuj_date(dzis) if dzis else date.today()
    akty, statusy = [], {}
    with contextlib.closing(_polacz(db_path)) as con:
        for r in con.execute("SELECT skrot, nazwa, wersja_od, status FROM akty"):
            wd = _parsuj_date(r["wersja_od"])
            wiek = (d - wd).days if wd else None
            st = _status_aktualnosci(wiek, prog_przeglad_dni, prog_przestarzaly_dni, r["status"])
            statusy[st] = statusy.get(st, 0) + 1
            akty.append({"skrot": r["skrot"], "nazwa": r["nazwa"],
                         "wersja_od": r["wersja_od"], "wiek_dni": wiek,
                         "status_aktualnosci": st, "status_aktu": r["status"]})
    akty.sort(key=lambda a: (a["wiek_dni"] is None, -(a["wiek_dni"] or 0)))
    do_uwagi = [a for a in akty if a["status_aktualnosci"] in ("DO_PRZEGLADU", "PRZESTARZALY", "NIEUSTALONY")]
    return {
        "dzis": d.isoformat(),
        "progi": {"przeglad_dni": prog_przeglad_dni, "przestarzaly_dni": prog_przestarzaly_dni},
        "liczba_aktow": len(akty),
        "wg_statusu": statusy,
        "wymagaja_uwagi": do_uwagi,
        "akty": akty,
        "uwaga": ("Znacznik aktualności bazy (offline). Status liczony z `wersja_od` względem "
                  "daty bieżącej — nie zastępuje weryfikacji stanu prawnego przez prowadzącego."),
    }


def manifest_bazy(db_path: str, znacznik: Optional[str] = None) -> dict:
    """
    Odcisk stanu bazy — sync-marker do zapisania przez hosta (danacoHUB). Zawiera per-akt
    wersja_od + liczbę jednostek, zbiorcze liczby oraz deterministyczny `odcisk` (sha256
    z posortowanych (skrot, wersja_od, n_jednostek) + liczb). `znacznik` — etykieta ISO
    nadawana z zewnątrz (moduł nie stempluje czasu samodzielnie).
    """
    with contextlib.closing(_polacz(db_path)) as con:
        akty = []
        for r in con.execute(
                "SELECT a.skrot, a.wersja_od, a.status, "
                "       (SELECT COUNT(*) FROM artykuly j WHERE j.akt_skrot=a.skrot) AS n "
                "FROM akty a ORDER BY a.skrot"):
            akty.append({"skrot": r["skrot"], "wersja_od": r["wersja_od"],
                         "status": r["status"], "n_jednostek": r["n"]})
        liczby = {
            "akty": con.execute("SELECT COUNT(*) FROM akty").fetchone()[0],
            "artykuly": con.execute("SELECT COUNT(*) FROM artykuly").fetchone()[0],
            "orzeczenia": con.execute("SELECT COUNT(*) FROM orzeczenia").fetchone()[0],
            "komentarze": con.execute("SELECT COUNT(*) FROM komentarze").fetchone()[0],
            "linie": con.execute("SELECT COUNT(*) FROM linie").fetchone()[0],
        }
    baza = json.dumps([(a["skrot"], a["wersja_od"], a["n_jednostek"]) for a in akty],
                      ensure_ascii=False) + json.dumps(liczby, sort_keys=True)
    odcisk = hashlib.sha256(baza.encode("utf-8")).hexdigest()
    return {"znacznik": znacznik, "odcisk": odcisk, "liczby": liczby, "akty": akty}


def diff_manifestow(manifest_poprzedni: dict, manifest_biezacy: dict) -> dict:
    """
    „Co się zmieniło od ostatniej synchronizacji": akty dodane / usunięte / o zmienionym
    `wersja_od`, oraz delty liczb. Gdy odciski równe — `bez_zmian: True`.
    """
    if not manifest_poprzedni:
        return {"bez_zmian": False, "powod": "brak poprzedniego manifestu — pierwsza synchronizacja",
                "biezacy_odcisk": (manifest_biezacy or {}).get("odcisk")}
    if manifest_poprzedni.get("odcisk") == manifest_biezacy.get("odcisk"):
        return {"bez_zmian": True, "odcisk": manifest_biezacy.get("odcisk")}

    stare = {a["skrot"]: a for a in manifest_poprzedni.get("akty", [])}
    nowe = {a["skrot"]: a for a in manifest_biezacy.get("akty", [])}
    dodane = [nowe[s] for s in nowe if s not in stare]
    usuniete = [stare[s] for s in stare if s not in nowe]
    zmienione = [
        {"skrot": s, "wersja_od_stara": stare[s].get("wersja_od"),
         "wersja_od_nowa": nowe[s].get("wersja_od"),
         "delta_jednostek": (nowe[s].get("n_jednostek") or 0) - (stare[s].get("n_jednostek") or 0)}
        for s in nowe if s in stare and stare[s].get("wersja_od") != nowe[s].get("wersja_od")
    ]
    lz, lb = manifest_poprzedni.get("liczby", {}), manifest_biezacy.get("liczby", {})
    delty = {k: (lb.get(k, 0) - lz.get(k, 0)) for k in set(lz) | set(lb)}
    return {"bez_zmian": False, "dodane_akty": dodane, "usuniete_akty": usuniete,
            "zmienione_akty": zmienione, "delty_liczb": delty,
            "podsumowanie": {"dodane": len(dodane), "usuniete": len(usuniete),
                             "zmienione": len(zmienione)}}


def waliduj_prowenancje_orzeczenia(orzeczenie: dict) -> dict:
    """
    Bramka ingestu (zasada antyhalucynacyjna): orzeczenie NIE wchodzi do bazy bez śladu
    prowenancji. Wymaga: sygnatura, sąd, data_wyroku, źródło (lex_nr / ścieżka / URL), teza.
    Zwraca {przyjete, braki, prowenancja}. Nie zapisuje do bazy — to kontrakt, nie zasilanie.
    """
    o = orzeczenie or {}
    zrodlo = o.get("zrodlo") or o.get("lex_nr") or o.get("sciezka") or o.get("url")
    pola = {"sygnatura": o.get("sygnatura"), "sad": o.get("sad"),
            "data_wyroku": o.get("data_wyroku"), "zrodlo": zrodlo, "teza": o.get("teza")}
    braki = [k for k in POLA_PROWENANCJI if not str(pola.get(k) or "").strip()]
    return {
        "przyjete": not braki,
        "braki": braki,
        "wymagane": list(POLA_PROWENANCJI),
        "prowenancja": pola if not braki else None,
        "uwaga": ("Bramka prowenancji — kontrakt ingestu. Materiał bez kompletnego śladu "
                  "źródła nie wchodzi do rozumowania (Gate 3). Moduł nie dociąga ani nie "
                  "zapisuje orzeczeń — faktyczne zasilanie pozostaje czynnością kontrolowaną."),
    }


if __name__ == "__main__":
    db = str(Path(__file__).resolve().parent / "lex.db")
    rap = raport_aktualnosci(db, dzis="2026-06-05")
    print("aktualność wg statusu:", rap["wg_statusu"])
    m = manifest_bazy(db, znacznik="2026-06-05")
    print("odcisk bazy:", m["odcisk"][:16], "| liczby:", m["liczby"])
    print("prowenancja (brak źródła):",
          waliduj_prowenancje_orzeczenia({"sygnatura": "II CSK 1/20", "sad": "SN",
                                          "data_wyroku": "2020-01-01", "teza": "x"})["braki"])
