# -*- coding: utf-8 -*-
"""Jedna liczba brana wprost z pomiaru konstrukcji, żeby rozdział 2.4 jej nie przepisywał.
Kontrola spójności i tak by przepisanie wyłapała, ale lepiej nie mieć czego wyłapywać."""
import json, pathlib

WYM = json.loads((pathlib.Path(__file__).parent.parent / "konstrukcja" / "wymiary.json")
                 .read_text(encoding="utf-8"))
_m = next(m for m in WYM["minima"] if m["zastosowanie"].startswith("Druk offsetowy — minimum"))
MINIMUM_OFFSET = f'{_m["wielkosc"]:g} mm'.replace(".", ",")
