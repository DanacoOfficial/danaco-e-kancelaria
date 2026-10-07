"""
Dane stałe operatora — wstawiane automatycznie w komparycji i podpisie.
Do edycji przez operatora przez UI aplikacji lub ręcznie.
"""
import json
import os
from pathlib import Path

# Plik JSON z danymi operatora (edytowalny)
_CONFIG_FILE = Path(__file__).parent / "operator.json"

# Domyślne dane operatora (z oryginalnego szablonu Danaco)
DEFAULT_OPERATOR = {
    "imie_nazwisko": "DARIUSZ NAHARNOWICZ",
    "imie_nazwisko_podpis": "Dariusz Naharnowicz",
    "adres_zamieszkania": "ul. gen. J. Hallera 81, 43-400 Cieszyn",
    "adres_korespondencji": "gen. J. Hallera 81, 43-400 Cieszyn",
    "adres_eDoreczen": "AE:PL-70381-43221-RDVWF-16",
    "adres_ePUAP": "DariuszNaharnowicz",
    "telefon": "48511768001",
    "email": "dnaharnowicz@naharnowicz.com.pl",
    "miejscowosc_pism": "Cieszyn",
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
