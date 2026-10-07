"""
Dane stałe operatora — wstawiane automatycznie w komparycji i podpisie.
Do edycji przez operatora przez UI aplikacji lub ręcznie.
"""
import json
import os
from pathlib import Path

# Plik JSON z danymi operatora (edytowalny)
_CONFIG_FILE = Path(__file__).parent / "operator.json"

# Domyślne dane operatora: puste pola do wypełnienia przez składającego pismo
DEFAULT_OPERATOR = {
    "imie_nazwisko": "[IMIĘ I NAZWISKO]",
    "imie_nazwisko_podpis": "[imię i nazwisko]",
    "adres_zamieszkania": "[adres zamieszkania]",
    "adres_korespondencji": "[adres do korespondencji]",
    "adres_eDoreczen": "[adres e-Doręczeń]",
    "adres_ePUAP": "[adres ePUAP]",
    "telefon": "[telefon]",
    "email": "[e-mail]",
    "miejscowosc_pism": "[miejscowość]",
}


def load_operator() -> dict:
    """Wczytuje dane operatora — z pliku lub domyślne."""
    if _CONFIG_FILE.exists():
        try:
            return json.loads(_CONFIG_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return DEFAULT_OPERATOR.copy()


def save_operator(data: dict):
    """Zapisuje dane operatora do pliku."""
    _CONFIG_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
