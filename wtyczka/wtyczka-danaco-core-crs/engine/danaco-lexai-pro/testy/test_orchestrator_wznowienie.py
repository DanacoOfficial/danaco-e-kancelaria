# -*- coding: utf-8 -*-
"""Orkiestracja odporna na błąd (F4 to-be §6.3): checkpoint pętli w sekcji
`orkiestracja` + .danaco-log, stan WYMAGA_WZNOWIENIA po przerwaniu, plan
wznowienia od ostatniego spójnego punktu (wznow / orchestrator_wznow)."""
import pytest
from rejestr import DanacoRejestr
from danaco_orchestrator import orchestrator as O


def _sprawa(tmp_path, syg="II K 1/26"):
    r = DanacoRejestr(str(tmp_path), syg)
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    return syg, r


def test_checkpoint_zapisuje_pozycje_petli(tmp_path):
    """Przed każdą delegacją pętla stawia checkpoint: pozycja w sekcji
    `orkiestracja` indexu + wpis CHECKPOINT w logu."""
    syg, r = _sprawa(tmp_path)
    w = O.petla_scenariusza(str(tmp_path), syg)
    assert w["stan_petli"] == O.PETLA_ZATRZYMANA  # stop na diagnostyce (brak akt)
    petla = r.odczytaj_orkiestracje("petla")
    assert petla["status"] == O.PETLA_ZATRZYMANA
    assert petla["komponent"] == w["zatrzymano_na"]
    assert petla["sekwencja"] and isinstance(petla["pozycja"], int)
    assert "DanacoWszczecie" in petla["ukonczone"]
    zdarzenia = [z for z in r.odczytaj_log() if z["zdarzenie"] == "CHECKPOINT"]
    assert zdarzenia, "brak wpisów CHECKPOINT w .danaco-log"
    assert zdarzenia[0]["szczegoly"]["etykieta"].startswith("przed:")


def test_blad_w_srodku_petli_to_wymaga_wznowienia(tmp_path):
    """Symulowany wyjątek w środku pętli → stan WYMAGA_WZNOWIENIA z pozycją."""
    syg, r = _sprawa(tmp_path)
    oryginal = O.deleguj

    def _wybuchowy(katalog, sygn, komponent, rygor="rygor"):
        if komponent == "DanacoDiagnostic":
            raise RuntimeError("symulowane przerwanie agenta")
        return oryginal(katalog, sygn, komponent, rygor)

    O.deleguj = _wybuchowy
    try:
        with pytest.raises(RuntimeError):
            O.petla_scenariusza(str(tmp_path), syg,
                                sekwencja=["DanacoWszczecie", "DanacoDiagnostic",
                                           "DanacoLex"])
    finally:
        O.deleguj = oryginal
    petla = r.odczytaj_orkiestracje("petla")
    assert petla["status"] == O.PETLA_WYMAGA_WZNOWIENIA
    assert petla["komponent"] == "DanacoDiagnostic" and petla["pozycja"] == 1
    assert petla["ukonczone"] == ["DanacoWszczecie"]
    assert any(z["zdarzenie"] == "PETLA_PRZERWANA" for z in r.odczytaj_log())


def test_blad_wywolania_tez_znakuje_wznowienie(tmp_path):
    """Nieznany komponent (BLAD) również zostawia stan WYMAGA_WZNOWIENIA."""
    syg, r = _sprawa(tmp_path)
    w = O.petla_scenariusza(str(tmp_path), syg,
                            sekwencja=["DanacoWszczecie", "DanacoLiterowka"])
    assert w["decyzja_koncowa"] == "BLAD"
    assert w["stan_petli"] == O.PETLA_WYMAGA_WZNOWIENIA
    assert r.odczytaj_orkiestracje("petla")["status"] == O.PETLA_WYMAGA_WZNOWIENIA


def test_wznow_zwraca_plan_od_wlasciwego_punktu(tmp_path):
    """Po przerwaniu wznow() pomija komponenty ukończone i spójne — plan
    zaczyna się dokładnie od komponentu, na którym pętla padła."""
    syg, r = _sprawa(tmp_path)
    oryginal = O.deleguj

    def _wybuchowy(katalog, sygn, komponent, rygor="rygor"):
        if komponent == "DanacoDiagnostic":
            raise RuntimeError("symulowane przerwanie")
        return oryginal(katalog, sygn, komponent, rygor)

    O.deleguj = _wybuchowy
    try:
        with pytest.raises(RuntimeError):
            O.petla_scenariusza(str(tmp_path), syg,
                                sekwencja=["DanacoWszczecie", "DanacoDiagnostic",
                                           "DanacoLex"])
    finally:
        O.deleguj = oryginal
    plan = O.wznow(str(tmp_path), syg)
    assert plan["wznowienie"] is True
    assert plan["od_komponentu"] == "DanacoDiagnostic"
    assert plan["sekwencja_pozostala"] == ["DanacoDiagnostic", "DanacoLex"]
    assert plan["ukonczone_spojne"] == ["DanacoWszczecie"]
    assert plan["stan_petli"] == O.PETLA_WYMAGA_WZNOWIENIA
    assert any(z["zdarzenie"] == "PETLA_WZNOWIENIE_PLAN" for z in r.odczytaj_log())


def test_wznow_po_ukonczeniu_nic_do_wznowienia(tmp_path):
    """Pętla ukończona w całości → czytelna odpowiedź 'nic do wznowienia'."""
    syg, r = _sprawa(tmp_path)
    # klaster sterowania: komponenty BEZ_PROGOW przechodzą w całości
    w = O.petla_klastra(str(tmp_path), syg, "DanacoControl")
    assert w["decyzja_koncowa"] == "DALEJ"
    plan = O.wznow(str(tmp_path), syg)
    assert plan["wznowienie"] is False and plan["powod"] == "UKONCZONA"
    assert "nic do wznowienia" in plan["opis"]


def test_wznow_bez_checkpointu_i_bez_sprawy(tmp_path):
    syg, r = _sprawa(tmp_path)
    plan = O.wznow(str(tmp_path), syg)
    assert plan["wznowienie"] is False and plan["powod"] == "BRAK_CHECKPOINTU"
    plan2 = O.wznow(str(tmp_path / "nie_ma"), "S/0")
    assert plan2["wznowienie"] is False and plan2["powod"] == "BRAK_SPRAWY"
