# -*- coding: utf-8 -*-
"""DanacoKorelacje — silnik korelacji krzyżowej faktów (P1).

Rdzeń hipotezy obalającej WIARYGODNOŚĆ przeciwnika: z własnych, wzajemnie
sprzecznych oświadczeń i dokumentów strony przeciwnej buduje falsyfikowalne
hipotezy niewiarygodności (cross-fact correlation). Realizacja luki #1 audytu
repo-tree (2) oraz spec TBD-07 / dokumentu tools/specjalistyczne/danaco-tool-korelacje.md.
"""
from . import korelacje  # noqa: F401  — re-eksport dla `from danaco_korelacje import korelacje`

__all__ = ["korelacje"]
