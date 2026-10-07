import shutil
import pytest
from rejestr import DanacoRejestr
from danaco_orchestrator import orchestrator
from danaco_audit import gate, walidatory_etapow as W

LO = shutil.which("libreoffice") or shutil.which("soffice")

def test_router_1c_po_inicjalizacji(tmp_path):
    DanacoRejestr(str(tmp_path), "S/1").init(metryka={"rezim": "karny"})
    assert orchestrator.router_wejscia(str(tmp_path), "S/1")["wariant"] == "1c"

def test_watek_event_pelny(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init(metryka={"rezim": "karny"})
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    w = r.utworz_watek("zazalenie")
    w.zapisz_sekcje("zarzuty", [{"fragment_wyroku": "pkt 1", "przepis": "art. 7 KPK", "wplyw": "x"*120}], etap="DanacoZarzuty")
    rap = gate.uruchom(str(tmp_path), "S/1", ktore=[5])  # główny: brak zarzutów → POMINIETY
    assert rap["bramki"][0]["status"] == "POMINIETY"

def test_diagnostic_walidacja_w_pipeline(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init(metryka={"rezim": "karny"})
    r.zapisz_sekcje("fakty", [{"id": i} for i in range(30)], etap="DanacoDiagnostic")
    r.zapisz_sekcje("dowody", [{"id": i} for i in range(15)], etap="DanacoDiagnostic")
    r.zapisz_sekcje("korelacje", [1]*5, etap="DanacoDiagnostic")
    # audyt v2 #8: pełna dekonstrukcja = 6 wymiarów × ≥3 znaleziska (nie 1×18).
    r.zapisz_sekcje("dekonstrukcja",
                    [{"wymiar": f"W{i}", "znaleziska": [1, 2, 3]} for i in range(6)],
                    etap="DanacoDiagnostic")
    idx = r._wczytaj_index()
    assert W.waliduj_etap(idx, "DanacoDiagnostic")["status"] == "PASS"

@pytest.mark.skipif(not LO, reason="brak LibreOffice")
def test_pelny_audyt_dopuszczone(tmp_path, nav):
    kat = str(tmp_path); syg = "S/1"
    r = DanacoRejestr(kat, syg); r.init(metryka={"rezim": "karny"})
    r.dodaj_wezel("D1", "dowod", pewnosc="wysoka"); r.dodaj_wezel("TP", "teza")
    r.dodaj_krawedz("D1", "TP", "udowadnia")
    nav.pakiet("KK", "286"); r.dopisz_lex_trace(nav.lex_trace_raport())
    r.zapisz_sekcje("cytaty", [{"sygnatura": "II AKa 220/21",
        "teza_pisma": "Wprowadzenie w błąd dla korzyści majątkowej to oszustwo"}], etap="DanacoLex")
    rap = gate.uruchom(kat, syg, wiernosc_fn=lambda t, s: nav.wiernosc_cytatu(t, s))
    assert rap["werdykt"] == "DOPUSZCZONE"

def test_samoocena_dalej(tmp_path):
    assert orchestrator.samoocena({"min": 5}, {"min": 7})["decyzja"] == "DALEJ"
