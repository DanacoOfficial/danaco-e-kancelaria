# -*- coding: utf-8 -*-
"""Izolacja śladu LEX per sprawa (faza 1 to-be §5.3).

Nawigator pozostaje współdzielony, ale ślad mieszka w LexTrace kluczowanym
katalogiem sprawy (server._trace_sprawy). Tu: dwie sprawy w jednym procesie
nie mieszają śladów oraz wywołanie lex_* bez katalog_sprawy zwraca dane
z jawnym ostrzeżeniem TRACE_NIEZAPISANY (zamiast cichej utraty prowenancji)."""
import importlib.util
import sys
from contextlib import contextmanager
from pathlib import Path

_SRV = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_SRV))
sys.path.insert(0, str(_SRV / "danaco_rejestr"))
sys.path.insert(0, str(_SRV.parent / "danaco-lex"))

from lex_query import LexTrace, WpisTrace  # noqa: E402
from rejestr import DanacoRejestr           # noqa: E402

_SERVER_MOD = None


def _server():
    global _SERVER_MOD
    if _SERVER_MOD is None:
        spec = importlib.util.spec_from_file_location(
            "danaco_server_trace_izolacja", _SRV / "server.py")
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        _SERVER_MOD = m
    return _SERVER_MOD


class _FakeNav:
    """Atrapa nawigatora: kontrakt slad()/metody jak LexNavigator, bez bazy.

    Poprawka B4: aktywny ślad przez ContextVar modułu lex_query (jak w
    produkcyjnym LexNavigator) — pole instancji mieszało ślady przy
    współbieżnych wywołaniach na współdzielonym nawigatorze."""

    def __init__(self):
        self._slad_domyslny = LexTrace()

    @property
    def _slad_aktywny(self):
        import lex_query as LQ
        aktywny = LQ._SLAD_AKTYWNY.get()
        return aktywny if aktywny is not None else self._slad_domyslny

    def slad(self, trace):
        import lex_query as LQ

        @contextmanager
        def _ctx():
            token = LQ._SLAD_AKTYWNY.set(trace)
            try:
                yield trace
            finally:
                LQ._SLAD_AKTYWNY.reset(token)
        return _ctx()

    def pokaz_artykul(self, akt, numer):
        self._slad_aktywny.dopisz(
            WpisTrace("pokaz_artykul", f"{akt}:{numer}", "dokladna",
                      1, [f"{akt}:{numer}"], 1))
        return {"oznaczenie": f"art. {numer} {akt}", "tekst": "…"}

    def wzmocnij(self, akt, numer, limit):
        self._slad_aktywny.dopisz(
            WpisTrace("wzmocnij", f"{akt}:{numer}", "cross-ref", 0, [], 1))
        return [{"sygnatura": "I X 1/26"}]


def _trace_z(katalog, sygnatura):
    return DanacoRejestr(str(katalog), sygnatura)._wczytaj_index()["lex_trace"]


def test_dwie_sprawy_w_jednym_procesie_nie_mieszaja_sladow(tmp_path, monkeypatch):
    m = _server()
    monkeypatch.setattr(m.CTX, "_nav", _FakeNav())  # koperta faza 3: nawigator mieszka w ServerContext
    a_dir, b_dir = tmp_path / "A", tmp_path / "B"
    a_dir.mkdir(); b_dir.mkdir()
    DanacoRejestr(str(a_dir), "A/1").init(metryka={"rezim": "cywilny"})
    DanacoRejestr(str(b_dir), "B/2").init(metryka={"rezim": "cywilny"})

    # przeplot wywołań A i B w jednym procesie serwera
    m._lex_ze_sladem(str(a_dir), "A/1", lambda nav: nav.pokaz_artykul("KPC", "126"))
    m._lex_ze_sladem(str(b_dir), "B/2", lambda nav: nav.pokaz_artykul("KC", "415"))
    m._lex_ze_sladem(str(a_dir), "A/1", lambda nav: nav.pokaz_artykul("KPC", "187"))

    arg_a = [w["argument"] for w in _trace_z(a_dir, "A/1")]
    arg_b = [w["argument"] for w in _trace_z(b_dir, "B/2")]
    assert arg_a == ["KPC:126", "KPC:187"], f"ślad sprawy A zanieczyszczony: {arg_a}"
    assert arg_b == ["KC:415"], f"ślad sprawy B zanieczyszczony: {arg_b}"
    assert all(w["sygnatura_sprawy"] == "A/1" for w in _trace_z(a_dir, "A/1"))

    # bufor per sprawa: kolejne wywołanie nie duplikuje już zapisanych wpisów
    m._lex_ze_sladem(str(a_dir), "A/1", lambda nav: nav.pokaz_artykul("KPC", "126"))
    arg_a2 = [w["argument"] for w in _trace_z(a_dir, "A/1")]
    assert arg_a2.count("KPC:126") == 1


def test_bez_katalogu_sprawy_dane_wracaja_z_ostrzezeniem(monkeypatch):
    m = _server()
    monkeypatch.setattr(m.CTX, "_nav", _FakeNav())  # koperta faza 3: nawigator mieszka w ServerContext

    wynik = m._lex_ze_sladem("", "", lambda nav: nav.pokaz_artykul("KK", "286"))
    assert wynik["oznaczenie"] == "art. 286 KK", "dane mają wracać normalnie"
    assert wynik["_ostrzezenie"] == m.OSTRZEZENIE_TRACE == "TRACE_NIEZAPISANY"

    # zwrot listowy: ostrzeżenie jako ostatni element (listy nie da się oznaczyć kluczem)
    lista = m._lex_ze_sladem("", "", lambda nav: nav.wzmocnij("KC", "415", 5))
    assert lista[0] == {"sygnatura": "I X 1/26"}
    assert lista[-1] == {"_ostrzezenie": "TRACE_NIEZAPISANY"}


def test_ze_sprawa_brak_ostrzezenia(tmp_path, monkeypatch):
    m = _server()
    monkeypatch.setattr(m.CTX, "_nav", _FakeNav())  # koperta faza 3: nawigator mieszka w ServerContext
    DanacoRejestr(str(tmp_path), "C/3").init(metryka={"rezim": "cywilny"})
    wynik = m._lex_ze_sladem(str(tmp_path), "C/3",
                             lambda nav: nav.pokaz_artykul("KK", "286"))
    assert "_ostrzezenie" not in wynik
    assert [w["argument"] for w in _trace_z(tmp_path, "C/3")] == ["KK:286"]


# ── poprawka B4: współbieżne lex_* dwóch spraw (ThreadPool) ──────────────────
def test_wspolbiezne_lex_dwoch_spraw_nie_miesza_sladow(tmp_path, monkeypatch):
    """Poprawka B4: aktywny ślad w ContextVar (per wątek/zadanie) — równoległe
    narzędzia lex_* dwóch spraw na WSPÓLNYM nawigatorze nie mieszają śladów
    (pole instancji było nadpisywane przez drugi wątek w trakcie pierwszego)."""
    from concurrent.futures import ThreadPoolExecutor
    m = _server()
    monkeypatch.setattr(m.CTX, "_nav", _FakeNav())
    a_dir, b_dir = tmp_path / "A", tmp_path / "B"
    a_dir.mkdir(); b_dir.mkdir()
    DanacoRejestr(str(a_dir), "A/1").init(metryka={"rezim": "cywilny"})
    DanacoRejestr(str(b_dir), "B/2").init(metryka={"rezim": "cywilny"})

    def _seria(katalog, syg, akt, ile):
        for i in range(ile):
            m._lex_ze_sladem(str(katalog), syg,
                             lambda nav, n=i: nav.pokaz_artykul(akt, str(100 + n)))

    with ThreadPoolExecutor(max_workers=2) as pula:
        fa = pula.submit(_seria, a_dir, "A/1", "KPC", 20)
        fb = pula.submit(_seria, b_dir, "B/2", "KC", 20)
        fa.result(timeout=60); fb.result(timeout=60)

    arg_a = [w["argument"] for w in _trace_z(a_dir, "A/1")]
    arg_b = [w["argument"] for w in _trace_z(b_dir, "B/2")]
    assert sorted(arg_a) == sorted(f"KPC:{100 + i}" for i in range(20)), \
        f"ślad sprawy A zanieczyszczony/niepełny: {arg_a}"
    assert sorted(arg_b) == sorted(f"KC:{100 + i}" for i in range(20)), \
        f"ślad sprawy B zanieczyszczony/niepełny: {arg_b}"
    assert all(w["sygnatura_sprawy"] == "A/1" for w in _trace_z(a_dir, "A/1"))
    assert all(w["sygnatura_sprawy"] == "B/2" for w in _trace_z(b_dir, "B/2"))
