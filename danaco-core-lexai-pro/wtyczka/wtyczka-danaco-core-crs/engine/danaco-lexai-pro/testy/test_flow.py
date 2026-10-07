import shutil, pytest
import studio
from rejestr import DanacoRejestr
from danaco_audit import gate
from danaco_orchestrator import orchestrator

@pytest.mark.skipif(not (shutil.which("libreoffice") or shutil.which("soffice")),
                    reason="brak LibreOffice")
def test_pelny_przeplyw(tmp_path, nav):
    kat = str(tmp_path); syg = "II K 9/26"
    (tmp_path / "akt.pdf").write_bytes(b"%PDF demo")
    assert orchestrator.router_wejscia(kat, syg)["wariant"] == "1b"
    r = DanacoRejestr(kat, syg); r.init(metryka={"rezim": "karny"})
    r.dodaj_wezel("D1", "dowod", pewnosc="wysoka"); r.dodaj_wezel("TP", "teza")
    r.dodaj_krawedz("D1", "TP", "udowadnia")
    nav.pakiet("KK", "286"); r.dopisz_lex_trace(nav.lex_trace_raport())
    r.zapisz_sekcje("cytaty", [{"sygnatura": "II AKa 220/21",
        "teza_pisma": "Wprowadzenie w błąd dla korzyści majątkowej to oszustwo"}], etap="DanacoLex")
    art = studio.analiza_prawna(kat, syg, {"streszczenie": "x", "wnioski": "y"})
    rap = gate.uruchom(kat, syg, wiernosc_fn=lambda t, s: nav.wiernosc_cytatu(t, s))
    assert art["wersja"] == 1
    assert rap["werdykt"] == "DOPUSZCZONE"
    pr = DanacoRejestr(kat, syg).projekcja()
    assert pr["lex_trace"] >= 1 and len(pr["eksporty"]) == 1
