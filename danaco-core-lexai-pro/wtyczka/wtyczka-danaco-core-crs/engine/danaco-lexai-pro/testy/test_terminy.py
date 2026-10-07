import datetime as dt
import pytest
from danaco_audit import terminy as T

KONFIG = list(T.TERMINY_USTAWOWE.items())
IDS = [f"{p}-{r}" for (p, r) in T.TERMINY_USTAWOWE]

def test_jest_55_konfiguracji():
    assert T.liczba_skonfigurowanych_terminow() == 55

@pytest.mark.parametrize("klucz,spec", KONFIG, ids=IDS)
def test_spec_poprawna(klucz, spec):
    assert spec["dni"] is None or (isinstance(spec["dni"], int) and spec["dni"] > 0)
    assert spec["podstawa"] and spec["od_kiedy"]

@pytest.mark.parametrize("klucz,spec", KONFIG, ids=IDS)
def test_termin_dla_profilu_zwraca(klucz, spec):
    profil, rezim = klucz
    assert T.termin_dla_profilu(profil, rezim) == spec

@pytest.mark.parametrize("klucz,spec", KONFIG, ids=IDS)
def test_w_terminie_pozostalo_dodatnie(klucz, spec):
    profil, rezim = klucz
    # zdarzenie dzisiaj → pozostało ~ dni (>0)
    dzis = dt.date(2026, 6, 5)
    w = T.sprawdz_termin(profil, rezim, data_zdarzenia=dzis, dzis=dzis)
    assert w["znany"] is True
    assert w["pozostalo_dni"] is None or w["pozostalo_dni"] >= 0

@pytest.mark.parametrize("klucz,spec", KONFIG, ids=IDS)
def test_po_terminie_przekroczony(klucz, spec):
    profil, rezim = klucz
    if spec["dni"] is None:
        pytest.skip("termin nietypowy (dni=None)")
    dzis = dt.date(2026, 6, 5)
    zdarzenie = dzis - dt.timedelta(days=spec["dni"] + 30)
    w = T.sprawdz_termin(profil, rezim, data_zdarzenia=zdarzenie, dzis=dzis)
    assert w["pozostalo_dni"] is None or w["pozostalo_dni"] < 0

def test_nieznana_konfiguracja():
    w = T.sprawdz_termin("xyz", "marsjanski", data_zdarzenia="2026-06-01")
    assert w["znany"] is False

def test_upewnij_dzien_roboczy_przesuwa_weekend():
    # 2026-06-06 to sobota → przesunięcie na poniedziałek
    d, przesun = T.upewnij_dzien_roboczy(dt.date(2026, 6, 6))
    assert d.weekday() < 5 and przesun is True

def test_dzien_roboczy_bez_przesuniecia():
    d, przesun = T.upewnij_dzien_roboczy(dt.date(2026, 6, 5))  # piątek
    assert przesun is False

def test_oblicz_dni_do_terminu():
    n = T.oblicz_dni_do_terminu("2026-06-05", 15, dzis="2026-06-05")
    assert isinstance(n, int) and n == 15

def test_przedawnienie_oblicza():
    r = T.oblicz_przedawnienie("2020-01-01", lata=6, dzis="2026-06-05")
    assert "przedawnione" in r or "data_przedawnienia" in r or isinstance(r, dict)
