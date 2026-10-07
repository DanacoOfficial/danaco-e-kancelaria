# -*- coding: utf-8 -*-
"""
Testy runnerów warstwy skillowej — po CUTOVERZE 34→7 (F5).

Powierzchnię skillową stanowi 7 modułów zbiorczych Start–Renewal (start/akta/lexratio/
strategia/redakcja/flex/renewal). Każdy ma `runner.py` (Wzorzec 1: statyczny PLAN
komponentów `danaco-*`), generowany przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE.
Komponentowe runnery `danaco-*` zostały wycięte z powierzchni (są wewnętrznymi
bibliotekami etapu) — runner modułu zwraca ich listę jako PLAN delegacji.
"""
import importlib.util
from pathlib import Path
import pytest

from danaco_kontrakty import kontrakty as K
from danaco_kontrakty import etapy_runtime as ER

SKILLS = Path(__file__).resolve().parents[2] / "skills"
MODULY = list(ER.ETAPY_PIPELINE)


def _plan(key):
    p = SKILLS / key / "runner.py"
    spec = importlib.util.spec_from_file_location(f"r_{key.replace('-', '_')}", p)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m.plan()


@pytest.mark.parametrize("key", MODULY)
def test_modul_runner_zwraca_plan_komponentow(key):
    """Runner modułu zbiorczego zwraca statyczny PLAN: slug modułu, nazwę, tytuł oraz
    listę komponentów `danaco-*` w kolejności delegacji (kontrakt C-1, pole `komponenty`)."""
    p = _plan(key)
    d = K.MODULY_ZBIORCZE[key]
    assert p["modul"] == key
    assert p["nazwa"] == d["nazwa"]
    assert p["tytul"] == d["tytul"]
    assert p["komponenty"] == d["komponenty"]
    assert p["komponenty"], f"{key}: pusty PLAN komponentów"


@pytest.mark.parametrize("key", MODULY)
def test_modul_runner_komponenty_maja_agentow(key):
    """Każdy komponent PLAN-u ma realną tożsamość w rejestrze agentów (spójność warstwy
    delegacji — komponent to wewnętrzna biblioteka etapu, nie luźny string)."""
    from danaco_agenci import rejestr_agentow as RA
    slugi = {a["skill"] for a in RA.wszyscy()}
    for slug in _plan(key)["komponenty"]:
        assert slug in slugi, f"{key}: komponent {slug} bez agenta w rejestrze"


@pytest.mark.parametrize("key", MODULY)
def test_modul_runner_sekcje_vault_zgodne(key):
    """PLAN niesie sekcje vault 2.2 zasilane przez moduł — zgodne z MODULY_ZBIORCZE."""
    p = _plan(key)
    assert p["sekcje_vault"] == (K.MODULY_ZBIORCZE[key].get("sekcje_vault") or [])
