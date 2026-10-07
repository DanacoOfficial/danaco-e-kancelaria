# -*- coding: utf-8 -*-
"""
Testy pakietu danaco-lex — kompletność artefaktów i integralność (SHA-256 vs MANIFEST).
Baza prawna jest warstwą kontrolowaną: pakiet musi być spójny i samosprawdzalny.
"""
import subprocess
import sys
from pathlib import Path

import pytest

LEX = Path(__file__).resolve().parents[2] / "danaco-lex"

# Baza lex.db (~177 MB) jest dostarczana OSOBNO (poza gitem — limit GitHub 100 MB/plik).
# Na czystym checkoucie / w CI testy wymagające bazy są pomijane z jawnym powodem;
# z bazą na miejscu bramkują integralność jak dotychczas.
_BEZ_BAZY = pytest.mark.skipif(
    not (LEX / "lex.db").exists(),
    reason="lex.db dostarczana osobno — brak bazy w tym checkoucie (zob. INSTALACJA.md §2.1)")

ARTEFAKTY = ("README.md", "INSTRUKCJA.md", "CHANGELOG.md", "LEX.md", "SCHEMAT.md",
             "GAPY_LEX.md", "MANIFEST.json", "verify_lex.py",
             "lex_query.py", "lex_semantyka.py", "lex_morfologia.py", "zbuduj_lex_db.py")


def test_komplet_artefaktow_pakietu():
    for f in ARTEFAKTY:
        assert (LEX / f).exists(), f"brak artefaktu pakietu danaco-lex: {f}"


@_BEZ_BAZY
def test_baza_obecna():
    assert (LEX / "lex.db").exists(), "lex.db nie jest rozpakowana"


@_BEZ_BAZY
def test_integralnosc_manifestu():
    """Bramka integralności: zero driftu SHA-256/rozmiar dla KODU i DANYCH (lex.db, *.py).

    Zakres `kod_dane` świadomie POMIJA dokumentację (*.md): edycja prozy nie jest
    naruszeniem integralności produktu i nie może czerwienić suite (stabilność inicjacji).
    Drift dokumentacji raportuje osobny, niegating test poniżej / `verify_lex.py --zakres doki`.
    """
    r = subprocess.run([sys.executable, "verify_lex.py", "--zakres", "kod_dane"],
                       cwd=str(LEX), capture_output=True, text=True)
    assert r.returncode == 0, f"drift integralnosci (kod/dane):\n{r.stdout}\n{r.stderr}"


def test_raport_integralnosci_dokumentow_dziala():
    """`--zakres doki`: kontrola dokumentacji jest URUCHAMIALNA i nie wywraca się błędem.

    Świadomie NIE wymusza returncode==0 — drift prozy bywa zamierzony (wysoka częstość
    edycji); to raport informacyjny, nie bramka. Wymaga jedynie, by mechanizm działał."""
    r = subprocess.run([sys.executable, "verify_lex.py", "--zakres", "doki"],
                       cwd=str(LEX), capture_output=True, text=True, encoding="utf-8")
    # Asercja ASCII-bezpieczna (unikamy pułapki cp1250/utf-8 na stdout Windows).
    assert r.returncode in (0, 1) and "[doki]" in r.stdout


@_BEZ_BAZY
def test_stan_bazy_dziala():
    """verify_lex.py --stan: odczyt liczb rekordow z SQLite konczy sie sukcesem."""
    r = subprocess.run([sys.executable, "verify_lex.py", "--stan"], cwd=str(LEX),
                       capture_output=True, text=True)
    assert r.returncode == 0
    assert "akty" in r.stdout and "orzeczenia" in r.stdout
