# -*- coding: utf-8 -*-
"""Konfiguracja testów regresyjnych Danaco Core CRS Pro."""
import sys
# Głęboka rekurencja przy przejściach grafu sprawy w testach rozszerzonych
# (długie łańcuchy węzłów); limit 8000 dobrany empirycznie z zapasem.
sys.setrecursionlimit(8000)
from pathlib import Path
import pytest

_SRV = Path(__file__).resolve().parent.parent
for p in [".", "danaco_rejestr", "danaco_studio"]:
    sys.path.insert(0, str(_SRV / p))
sys.path.insert(0, str(_SRV.parent / "danaco-lex"))
sys.path.insert(0, str(_SRV.parent / "danaco-tools"))

LEX_DB = _SRV.parent / "danaco-lex" / "lex.db"


@pytest.fixture
def sprawa(tmp_path):
    """Świeży katalog sprawy + zainicjowany DanacoRejestr."""
    from rejestr import DanacoRejestr
    r = DanacoRejestr(str(tmp_path), "II K 1/26")
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    return tmp_path, "II K 1/26", r


@pytest.fixture(scope="session")
def nav():
    if not LEX_DB.exists():
        pytest.skip("lex.db niedostępny")
    from lex_query import LexNavigator
    return LexNavigator(str(LEX_DB))
