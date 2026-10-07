#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
danaco_index.index — warstwa zgodności (shim) dla przeniesionego modułu danaco_draft.

Stary DanacoDraft operował na DanacoIndex (load/save/load_all/checkpoint).
Nowy model trzyma stan w DanacoRejestr (.danaco-index/.danaco-log). Shim mapuje
stare API na DanacoRejestr, bez zmiany sprawdzonej logiki generatora pism.
"""
from __future__ import annotations

import sys as _sys
from pathlib import Path as _Path

_TU = _Path(__file__).resolve().parent.parent
for _p in (str(_TU), str(_TU / "danaco_rejestr")):
    if _p not in _sys.path:
        _sys.path.insert(0, _p)

from rejestr import DanacoRejestr  # noqa: E402


class DanacoIndex:
    """Fasada zgodności nad DanacoRejestr (API oczekiwane przez danaco_draft)."""

    def __init__(self, root: str, sygnatura: str):
        self._rej = DanacoRejestr(root, sygnatura)
        if not self._rej.istnieje():
            # DanacoDraft zakłada istniejącą sprawę; inicjalizuj minimalnie gdy brak.
            self._rej.init(metryka={})
        self.sygnatura = sygnatura
        self.danaco_path = str(getattr(self._rej, "_baza", root))

    # ── cykl życia sprawy (zgodność ze starym API DanacoIndex) ──
    def init(self) -> None:
        """Inicjalizacja sprawy — konstruktor robi to automatycznie, więc
        metoda jest idempotentna (stare moduły wołają init() jawnie)."""
        if not self._rej.istnieje():
            self._rej.init(metryka={})

    def start_session(self) -> dict:
        """Rejestruje początek sesji roboczej w logu sprawy.

        Stary DanacoIndex zwracał dict z polem `id` — zachowujemy kontrakt.
        """
        from datetime import datetime, timezone
        sesja_id = datetime.now(timezone.utc).strftime("S%Y%m%dT%H%M%S")
        self._rej.dopisz_log(f"sesja:{sesja_id}", etap="DRAFT")
        return {"id": sesja_id}

    # ── odczyt/zapis sekcji ──
    def load(self, nazwa: str):
        try:
            return self._rej.odczytaj_sekcje(nazwa)
        except Exception:
            return None

    def save(self, nazwa: str, dane, *, etap: str = "DRAFT") -> None:
        self._rej.zapisz_sekcje(nazwa, dane, etap=etap)

    def load_all(self) -> dict:
        idx = self._rej._wczytaj_index()
        return {k: v.get("dane") for k, v in idx.get("sekcje", {}).items()}

    # ── znacznik kontrolny ──
    def checkpoint(self, etykieta: str) -> None:
        self._rej.dopisz_log(f"checkpoint:{etykieta}", etap="DRAFT")

    # ── eksporty (D-01): cienka przelotka do DanacoRejestr, by gotowe pismo z
    #    DanacoDraft trafiło do `.danaco-index['eksporty']` → delta['artefakty']
    #    → sync → HUB (tak jak robi to DanacoStudio). Brak własnej logiki —
    #    delegacja 1:1 do rejestru (jedno źródło prawdy o wersjach/hashach). ──
    def zarejestruj_eksport(self, *a, **k):
        return self._rej.zarejestruj_eksport(*a, **k)

    def nastepna_wersja(self, dokument: str) -> int:
        return self._rej.nastepna_wersja(dokument)

    # ── LEX_TRACE (audyt v2 #3): brakująca przelotka. DanacoSubsumpcja woła
    #    idx.append_lex_trace(...) na kanale HTTP; bez tej metody leciał
    #    AttributeError cicho łykany w ratio.py → ślad LEX nigdy nie
    #    persystował → Gate 3 tracił materiał. Delegacja 1:1 do rejestru
    #    (deduplikacja po stronie DanacoRejestr). Dwie nazwy-aliasy, bo
    #    historyczne moduły wołają oba warianty. ──
    def append_lex_trace(self, wpisy) -> None:
        self._rej.dopisz_lex_trace(wpisy or [])

    def dopisz_lex_trace(self, wpisy) -> None:
        self._rej.dopisz_lex_trace(wpisy or [])

    # ── katalog eksportów (audyt v2 #17) ──
    @property
    def kat_canvas(self):
        """Katalog `danaco-canvas/` (serwowany przez HUB canvas-file). Pisma i
        artefakty MUSZĄ tu lądować — wcześniej DanacoDraft pisał do
        `.danaco-rejestr/pisma/`, którego endpoint canvas-file nie serwuje (404)."""
        kc = self._rej.kat_canvas
        kc.mkdir(parents=True, exist_ok=True)
        return kc
