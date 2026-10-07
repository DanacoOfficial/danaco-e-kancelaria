#!/usr/bin/env python3
"""
DanacoStyl — fasada JSON-safe (Danaco Core CRS).

Cienka warstwa nad `styl` i `diagnostyka_jezykowa_rozszerzona`, zwracajaca
wylacznie struktury serializowalne do JSON (bez re.Match / Enum / dataclass).
Uzywana przez Gate 6, narzedzia MCP styl_* oraz skill danaco-styl.
Wiedza ekspercka: styl_ekspercki_danaco.md + zwroty_i_wzorce.json.
"""
from __future__ import annotations

import dataclasses
from typing import Optional

from . import styl as _styl
from .diagnostyka_jezykowa_rozszerzona import (
    DiagnostykaJezykowaRozszerzona,
    RygorPisma,
)

# Realne wartosci enuma: LIBERALNY / RYGOR / SCIEZKA_SN.
_RYGOR_MAP = {
    "rygor": RygorPisma.RYGOR,
    "rygor_sn": RygorPisma.SCIEZKA_SN,
    "sciezka_sn": RygorPisma.SCIEZKA_SN,
    "sn": RygorPisma.SCIEZKA_SN,
    "standard": RygorPisma.RYGOR,
    "standardowy": RygorPisma.RYGOR,
    "liberalny": RygorPisma.LIBERALNY,
    "lekki": RygorPisma.LIBERALNY,
    "light": RygorPisma.LIBERALNY,
}


def _rygor_enum(rygor) -> RygorPisma:
    if isinstance(rygor, RygorPisma):
        return rygor
    if rygor is None:
        return RygorPisma.RYGOR
    return _RYGOR_MAP.get(str(rygor).strip().lower(), RygorPisma.RYGOR)


def _czysc(v):
    if v is None or isinstance(v, (str, int, float, bool)):
        return v
    if isinstance(v, RygorPisma):
        return v.value
    if isinstance(v, dict):
        return {str(k): _czysc(x) for k, x in v.items()}
    if isinstance(v, (list, tuple, set)):
        return [_czysc(x) for x in v]
    if dataclasses.is_dataclass(v):
        return {f.name: _czysc(getattr(v, f.name)) for f in dataclasses.fields(v)}
    if hasattr(v, "value"):
        try:
            return _czysc(v.value)
        except Exception:
            pass
    return str(v)


def _czysc_naruszenie(n: dict) -> dict:
    out = {
        "severity": n.get("severity"),
        "kategoria": n.get("kategoria"),
        "fraza": n.get("fraza"),
        "zamiennik": n.get("zamiennik"),
        "kod": n.get("kod"),
    }
    poz = n.get("pozycja")
    out["pozycja"] = poz if isinstance(poz, (int, float)) else None
    return out


def waliduj(tekst: str, severity_filter: Optional[list] = None) -> dict:
    surowe = _styl.waliduj_styl_sn(tekst or "", severity_filter=severity_filter)
    naruszenia = [_czysc_naruszenie(n) for n in surowe]
    blok = sum(1 for n in naruszenia if n["severity"] == "BLOK")
    ostrz = sum(1 for n in naruszenia if n["severity"] == "OSTRZ")
    styl_ = sum(1 for n in naruszenia if n["severity"] == "STYL")
    return {
        "liczba": len(naruszenia),
        "blok": blok,
        "ostrz": ostrz,
        "styl": styl_,
        "naruszenia": naruszenia,
    }


def most(akapit: str) -> dict:
    return _czysc(_styl.waliduj_most_argumentacyjny(akapit or ""))


def sila_zarzutu(zarzut: str) -> dict:
    return _czysc(_styl.oblicz_sile_zarzutu(zarzut or ""))


def diagnozuj(tekst: str, rygor="rygor", metadata: Optional[dict] = None) -> dict:
    diag = DiagnostykaJezykowaRozszerzona(_rygor_enum(rygor))
    try:
        wynik = diag.diagnozuj(tekst or "", metadata or {})
    except TypeError:
        wynik = diag.diagnozuj(tekst or "")
    return _czysc(wynik)
