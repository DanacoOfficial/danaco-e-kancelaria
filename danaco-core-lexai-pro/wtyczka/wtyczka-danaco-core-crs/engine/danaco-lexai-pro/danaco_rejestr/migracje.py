#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
danaco_rejestr/migracje.py — rejestr migracji schematu `.danaco-index`
======================================================================

Zasada: kod poza tym modułem czyta TYLKO bieżący schemat
(`SCHEMAT_INDEX` w rejestr.py) — cała zgodność wstecz mieszka w migracjach,
nie w warunkach rozsianych po modułach.

Protokół otwarcia starszego indexu (realizuje DanacoRejestr._migruj_pod_blokada):
  1. kopia bezpieczeństwa `.danaco-index.v<N>.bak` (stan sprzed migracji),
  2. migracje uruchamiane ŁAŃCUCHOWO (v1→v2, v2→v3, …) aż do wersji bieżącej,
  3. zapis zmigrowanego indexu + wpis `SCHEMAT_ZMIGROWANY` do `.danaco-log`.

Każda migracja to czysta funkcja dict→dict podnosząca schemat o JEDEN krok;
musi być idempotentna (setdefault, nie nadpisywanie) — powtórka po awarii
w połowie protokołu nie może niszczyć danych.
"""
from __future__ import annotations

SCHEMAT_PREFIKS = "danaco-index/"
WERSJA_BIEZACA = 2


def wersja_schematu(schemat) -> int:
    """Numer wersji ze znacznika 'danaco-index/N'. Brak/nieczytelny znacznik → 1
    (indexy v1 powstawały zanim wersjonowanie stało się egzekwowane)."""
    s = str(schemat or "")
    if s.startswith(SCHEMAT_PREFIKS):
        try:
            return int(s[len(SCHEMAT_PREFIKS):])
        except ValueError:
            pass
    return 1


def _v1_do_v2(idx: dict) -> dict:
    """v1 → v2:
    - `orkiestracja` — sekcja najwyższego poziomu na punkty kontrolne pętli
      orkiestratora (§6.3: pozycja pętli, stan WYMAGA_WZNOWIENIA);
    - `wersja_sekcji` — monotoniczny licznik per sekcja (inkrementowany
      w `zapisz_sekcje`) — tania detekcja konfliktu/utraty zapisu."""
    idx.setdefault("orkiestracja", {})
    idx.setdefault("wersja_sekcji", {})
    return idx


# Rejestr migracji: wersja źródłowa → funkcja podnosząca schemat o jeden krok.
MIGRACJE = {
    1: _v1_do_v2,
}


def migruj(idx: dict) -> tuple[dict, list[str]]:
    """Uruchamia migracje łańcuchowo od wersji indexu do WERSJA_BIEZACA.

    Zwraca (index po migracji, lista wykonanych kroków 'vN->vM').
    Index nowszy niż obsługiwany = jawny błąd (downgrade silnika nie może
    po cichu czytać struktur, których nie rozumie)."""
    wersja = wersja_schematu(idx.get("schemat"))
    if wersja > WERSJA_BIEZACA:
        raise ValueError(
            f"index ze schematu nowszego niż obsługiwany przez ten silnik: "
            f"{idx.get('schemat')!r} (obsługiwany: {SCHEMAT_PREFIKS}{WERSJA_BIEZACA})")
    kroki: list[str] = []
    while wersja < WERSJA_BIEZACA:
        krok = MIGRACJE.get(wersja)
        if krok is None:
            raise ValueError(f"brak migracji v{wersja}->v{wersja + 1} w rejestrze MIGRACJE")
        idx = krok(idx)
        kroki.append(f"v{wersja}->v{wersja + 1}")
        wersja += 1
    idx["schemat"] = f"{SCHEMAT_PREFIKS}{WERSJA_BIEZACA}"
    return idx, kroki
