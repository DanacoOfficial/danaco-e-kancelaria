"""Test CI: kanon vault 2.2 spojny w 3 plikach (straznik K10).

Cienka oslona pytest na skrypty/sprawdz_kanon_2_2.py — uruchamia go jako podproces
i wymaga exit 0. Rozjazd albo brak kopii kanonu (skrzynka/sync_back/index_sprawy)
zwraca exit 1, co tu wywala test z pelnym komunikatem strazika na stderr.

Logika wykrywania (rozjazd vs brak kopii) jest pokryta przez sam skrypt; ten test
pilnuje, by drzewo repo bylo spojne na biezaco (i odpala sie w CI obok reszty).
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

SKRYPT = Path(__file__).resolve().parents[1] / "skrypty" / "sprawdz_kanon_2_2.py"


def test_kanon_2_2_spojny():
    assert SKRYPT.is_file(), f"brak skryptu straznika: {SKRYPT}"
    wynik = subprocess.run([sys.executable, str(SKRYPT)], capture_output=True, text=True)
    assert wynik.returncode == 0, (
        "DRYF KANONU vault 2.2 (K10) — stale rozjechaly sie miedzy "
        "skrzynka.py / sync_back.py / index_sprawy.py:\n"
        f"{wynik.stdout}\n{wynik.stderr}"
    )


if __name__ == "__main__":
    test_kanon_2_2_spojny()
    print("OK")
