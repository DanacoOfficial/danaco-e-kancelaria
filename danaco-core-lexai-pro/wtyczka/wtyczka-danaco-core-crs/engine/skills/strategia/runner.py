#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Danaco Strategia — runner modułu zbiorczego „widocznych drzwi" (statyczny PLAN, Wzorzec 1).

GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE — nie edytuj ręcznie.
`plan()` zwraca STATYCZNY PLAN komponentów `danaco-*` (kontrakt C-1: pole
`komponenty`) — BEZ merytoryki, BEZ importu serwera (czyta tylko lekki
`danaco_kontrakty`). Orchestrator deleguje wprost do tych komponentów."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "danaco-lexai-pro"))

MODUL = "strategia"

def plan():
    from danaco_kontrakty import kontrakty as K
    d = K.MODULY_ZBIORCZE[MODUL]
    return {"modul": MODUL, "nazwa": d["nazwa"], "tytul": d["tytul"],
            "tryb": "pelny",
            "komponenty": ["danaco-contra", "danaco-armata", "danaco-trigger", "danaco-prognoza", "danaco-ugoda"],
            "sekcje_vault": ["ryzyko", "briefing", "prognoza_scenariusze", "ugoda"],
            "wchlania": ["etap-kontra", "etap-strategia"]}

if __name__ == "__main__":
    import sys as _sys; _sys.stdout.reconfigure(encoding='utf-8'); import json as _j; print(_j.dumps(plan(), ensure_ascii=False, indent=1))
