#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Danaco Akta — runner modułu zbiorczego „widocznych drzwi" (statyczny PLAN, Wzorzec 1).

GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE — nie edytuj ręcznie.
`plan()` zwraca STATYCZNY PLAN komponentów `danaco-*` (kontrakt C-1: pole
`komponenty`) — BEZ merytoryki, BEZ importu serwera (czyta tylko lekki
`danaco_kontrakty`). Orchestrator deleguje wprost do tych komponentów."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "danaco-lexai-pro"))

MODUL = "akta"

def plan():
    from danaco_kontrakty import kontrakty as K
    d = K.MODULY_ZBIORCZE[MODUL]
    return {"modul": MODUL, "nazwa": d["nazwa"], "tytul": d["tytul"],
            "tryb": "pelny",
            "komponenty": ["danaco-tools", "danaco-compas", "danaco-diagnostic", "danaco-proof", "danaco-streszczenia"],
            "sekcje_vault": ["dowody"],
            "wchlania": ["etap-diagnostyka"]}

if __name__ == "__main__":
    import sys as _sys; _sys.stdout.reconfigure(encoding='utf-8'); import json as _j; print(_j.dumps(plan(), ensure_ascii=False, indent=1))
