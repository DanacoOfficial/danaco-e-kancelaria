#!/usr/bin/env python3
"""
Persystencja `.danaco-index` — czyste I/O pliku indexu (Danaco Core CRS Pro)
============================================================================

Faza 3 (dług techniczny): warstwa dyskowa wydzielona z klasy domenowej
DanacoRejestr. Moduł zna WYŁĄCZNIE ścieżki i bajty — semantyka (blokady,
odzysk z `.bak`, migracje schematu, sekcje) pozostaje w danaco_rejestr/rejestr.py.

Wąski interfejs:
- `wczytaj_index(sciezka)`  — odczyt i parsowanie JSON (bez odzysku),
- `zapisz_index(sciezka, idx, ...)` — zapis ATOMOWY: tmp + fsync → kopia `.bak`
  z dotychczasowego pliku → os.replace (retry na PermissionError — klient
  synchronizacji, np. OneDrive, potrafi chwilowo trzymać uchwyt) → fsync katalogu.

Format pliku (JSON, indent=2, ensure_ascii=False) jest NIEZMIENIONY względem
zapisu sprzed wydzielenia.
"""
from __future__ import annotations

import json
import os
import shutil
import tempfile
import time
from pathlib import Path

from danaco_wspolne.log import get_logger

_log = get_logger(__name__)

# Retry os.replace na PermissionError — klient synchronizacji (OneDrive) potrafi
# chwilowo trzymać uchwyt do pliku docelowego; trzy ponowienia z krótkim odstępem
# usuwają to migotanie bez maskowania trwałych błędów.
_REPLACE_PROBY = 3
_REPLACE_ODSTEP_S = 0.2


def _fsync_katalog(kat: Path) -> None:
    """fsync katalogu po os.replace — utrwala wpis katalogowy (POSIX).
    Na Windows katalogu nie da się otworzyć przez os.open — pomijamy bez błędu."""
    try:
        fd = os.open(str(kat), os.O_RDONLY)
    except OSError:
        return
    try:
        os.fsync(fd)
    except OSError:
        pass
    finally:
        os.close(fd)


def wczytaj_index(sciezka: str | Path) -> dict:
    """Surowy odczyt indexu z dysku (JSON). Wyjątki parsowania
    (json.JSONDecodeError / UnicodeDecodeError) przechodzą do wołającego —
    odzysk z kopii `.bak` jest decyzją warstwy domenowej."""
    return json.loads(Path(sciezka).read_text(encoding="utf-8"))


def zapisz_index(sciezka: str | Path, idx: dict, *,
                 sciezka_bak: str | Path | None = None,
                 aktualizuj_bak: bool = True) -> None:
    """Atomowy zapis indexu: tmp (fsync) → kopia `.bak` z dotychczasowego pliku
    → os.replace z retry na PermissionError → fsync katalogu. Wołający odpowiada
    za blokadę międzyprocesową i zawartość `idx` (w tym pole `zaktualizowano`)."""
    sciezka = Path(sciezka)
    katalog = sciezka.parent
    katalog.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(katalog), suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(idx, f, ensure_ascii=False, indent=2)
            f.flush()
            os.fsync(f.fileno())
        if aktualizuj_bak and sciezka_bak is not None and sciezka.exists():
            try:
                shutil.copy2(sciezka, sciezka_bak)
            except OSError as e:
                _log.warning("aktualizacja %s nieudana: %s", Path(sciezka_bak).name, e)
        for proba in range(_REPLACE_PROBY + 1):
            try:
                os.replace(tmp, sciezka)
                break
            except PermissionError:
                if proba == _REPLACE_PROBY:
                    raise
                time.sleep(_REPLACE_ODSTEP_S * (proba + 1))
        _fsync_katalog(katalog)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
