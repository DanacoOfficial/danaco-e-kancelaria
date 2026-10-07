"""
Dane stałe operatora — wstawiane automatycznie w komparycji i podpisie.
Do edycji przez operatora przez UI aplikacji lub ręcznie.

UWAGA (higiena danych / RODO): preferowanym źródłem danych operatora jest
`operator.json` obok tego modułu — trzymaj go POZA repozytorium (wpis w
.gitignore). DEFAULT_OPERATOR zawiera dane osobowe (m.in. PESEL) i nie powinien
trafiać do kontroli wersji; służy wyłącznie jako fallback, gdy brak operator.json.
"""
import json
from pathlib import Path

# Plik JSON z danymi operatora (edytowalny)
_CONFIG_FILE = Path(__file__).parent / "operator.json"

# Wydanie e-kancelaria.app: BRAK danych wpisanych na stale. Strona pisma to
# klient platformy, nie Operator — wpisanie czyichkolwiek danych na stale
# oznaczaloby, ze kazde wygenerowane pismo nosi cudza komparycje i cudzy PESEL.
# Dane strony przychodza ze zgloszenia; brak PESEL (KPC art. 126 par. 2) ma byc
# zglaszany jako brak formalny do uzupelnienia, a nie uzupelniany domyslka.
DEFAULT_OPERATOR = {
    "imie_nazwisko": "",
    "imie_nazwisko_podpis": "",
    "adres_zamieszkania": "",
    "adres_korespondencji": "",
    "pesel": "",
    "adres_eDoreczen": "",
    "adres_ePUAP": "",
    "telefon": "",
    "email": "",
    "miejscowosc_pism": "",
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
