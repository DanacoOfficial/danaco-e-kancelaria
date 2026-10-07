import datetime as dt
import pytest
from danaco_audit import terminy as T

def test_swieta_zawieraja_nowy_rok():
    s = T._swieta_polska(2026)
    assert dt.date(2026, 1, 1) in s

def test_swieta_zawieraja_boze_narodzenie():
    s = T._swieta_polska(2026)
    assert dt.date(2026, 12, 25) in s

def test_swieta_zawieraja_3_maja():
    s = T._swieta_polska(2026)
    assert dt.date(2026, 5, 3) in s

@pytest.mark.parametrize("data", [dt.date(2026, 12, 25), dt.date(2026, 1, 1), dt.date(2026, 5, 1)])
def test_swieto_przesuwa_na_roboczy(data):
    d, przesun = T.upewnij_dzien_roboczy(data)
    assert d.weekday() < 5 and d not in T._swieta_polska(2026)

@pytest.mark.parametrize("data", [dt.date(2026, 6, 6), dt.date(2026, 6, 7)])  # sob, niedz
def test_weekend_przesuwa(data):
    d, przesun = T.upewnij_dzien_roboczy(data)
    assert d.weekday() < 5 and przesun is True

def test_dzien_roboczy_stabilny():
    d, przesun = T.upewnij_dzien_roboczy(dt.date(2026, 6, 9))  # wtorek
    assert przesun is False and d == dt.date(2026, 6, 9)

def test_przedawnienie_przyszle_nie_przedawnione():
    r = T.oblicz_przedawnienie("2025-01-01", lata=10, dzis="2026-06-05")
    assert isinstance(r, dict)
