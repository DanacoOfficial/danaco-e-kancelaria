#!/usr/bin/env python3
"""
Walidacja wejścia narzędzi serwera MCP (Danaco Core CRS Pro)
============================================================

Faza 3 (dług techniczny): wspólne pomocniki walidacji argumentów narzędzi
`tools_*` / `sprawa_*` — zamiast surowego wyjątku z głębi pdfplumber/OCR
narzędzie odpowiada czytelnie PRZED wykonaniem pracy.

Kontrakt błędu (przybity testami test_server_negatywne.py / test_negatywne.py):
- narzędzia zwracające `dict` odpowiadają strukturalnym słownikiem
  `blad_wejscia(...)` — ten sam kształt {"ok": False, "powod": ...}, którego
  serwer używa już w danaco_most.skrzynka (NIEZNANY_STATUS);
- narzędzia zwracające `str`/`list` (schemat wyjścia FastMCP nie dopuszcza
  słownika) podnoszą ValueError z TYM SAMYM opisem — FastMCP zamienia go na
  czytelny błąd narzędzia, nigdy surowy traceback w treści odpowiedzi.
"""
from __future__ import annotations

from pathlib import Path

# Powody błędów wejścia (stałe, by klient mógł je rozpoznawać programowo)
BRAK_PLIKU = "BRAK_PLIKU"
ZLE_ROZSZERZENIE = "ZLE_ROZSZERZENIE"
BRAK_KATALOGU_SPRAWY = "BRAK_KATALOGU_SPRAWY"


def blad_wejscia(powod: str, opis: str, **pola) -> dict:
    """Jednolity konstruktor strukturalnej odpowiedzi błędu wejścia.

    Kształt zgodny z kontraktem błędów serwera ({"ok": False, "powod": ...} —
    jak NIEZNANY_STATUS w danaco_most.skrzynka). NIE zmieniać kształtu:
    kodują go testy negatywne warstwy MCP."""
    return {"ok": False, "powod": powod, "opis": opis, **pola}


def waliduj_plik(sciezka: str,
                 rozszerzenia: tuple[str, ...] = ()) -> tuple[str, str]:
    """Sprawdza, czy `sciezka` wskazuje ISTNIEJĄCY PLIK o dopuszczalnym
    rozszerzeniu. Zwraca parę (powód, opis): powód ∈ {BRAK_PLIKU,
    ZLE_ROZSZERZENIE} albo ("", "") gdy wejście poprawne."""
    p = Path(sciezka or "")
    if not str(sciezka or "").strip():
        return BRAK_PLIKU, "Pusta ścieżka pliku."
    if not p.exists():
        return BRAK_PLIKU, f"Brak pliku: {p}"
    if not p.is_file():
        return BRAK_PLIKU, f"Ścieżka nie jest plikiem: {p}"
    if rozszerzenia and p.suffix.lower() not in rozszerzenia:
        return ZLE_ROZSZERZENIE, (
            f"Nieobsługiwane rozszerzenie '{p.suffix}' pliku {p.name} "
            f"(dozwolone: {', '.join(rozszerzenia)}).")
    return "", ""


def waliduj_katalog_sprawy(katalog_sprawy: str) -> str:
    """Sprawdza, czy katalog sprawy istnieje i jest katalogiem.
    Zwraca opis problemu albo '' (wejście poprawne). Nie wymaga
    zainicjowanego rejestru — to robi DanacoRejestr (RejestrError)."""
    if not str(katalog_sprawy or "").strip():
        return "Pusty katalog sprawy."
    p = Path(katalog_sprawy)
    if not p.exists():
        return f"Brak katalogu sprawy: {p}"
    if not p.is_dir():
        return f"Ścieżka katalogu sprawy nie jest katalogiem: {p}"
    return ""
