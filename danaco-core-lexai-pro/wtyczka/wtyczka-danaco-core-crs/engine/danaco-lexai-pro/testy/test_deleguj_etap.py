# -*- coding: utf-8 -*-
"""
Testy delegacji per-ETAP (F2 buduj-OBOK przebudowy 34->7).

Sprawdza orchestrator.deleguj_etap: deleguje CALY etap jednemu agentowi etapu na
kontrakcie ZLOZONYM (etapy_runtime.kontrakt_etapu) z atrybucja per-modul, woła
bramki Orchestratora (gate) i NIE rusza starej sciezki per-komponent (deleguj/
petla_scenariusza/petla_klastra).
"""
import inspect

from danaco_orchestrator import orchestrator
from danaco_kontrakty import etapy_runtime as ER


# Etapy o niepustej liscie modulow w kontrakcie zlozonym — pewne >=3 do pokrycia.
ETAPY_Z_MODULAMI = ["case", "akta", "ratio", "strategia", "redakcja", "delta"]


def test_struktura_dla_co_najmniej_trzech_etapow(sprawa):
    """deleguj_etap zwraca poprawna strukture dla >=3 etapow."""
    kat, syg, _r = sprawa
    pokryte = 0
    for etap in ETAPY_Z_MODULAMI:
        w = orchestrator.deleguj_etap(str(kat), syg, etap)
        assert "_blad" not in w, (etap, w)
        # klucze kontraktowe wymagane przez zadanie SILNIK
        for klucz in ("etap", "agent", "moduly", "kontrakt_zlozony", "ocena", "decyzja"):
            assert klucz in w, (etap, klucz, list(w))
        assert w["etap"] == etap
        # agent etapu = stale id z agent_etapu (niezalezne od skladu modulow)
        assert w["agent"] == ER.agent_etapu(etap) == "agent_etap_" + etap
        # moduly = moduly WLACZONE z kontraktu zlozonego (zgodnosc 1:1)
        assert w["moduly"] == w["kontrakt_zlozony"]["moduly"]
        assert isinstance(w["moduly"], list) and w["moduly"]
        # decyzja z domkkietego zbioru
        assert w["decyzja"] in ("DALEJ", "ZAWROC", "CZEKA")
        assert w["ocena"]["decyzja"] == w["decyzja"]
        pokryte += 1
    assert pokryte >= 3


def test_atrybucja_per_modul(sprawa):
    """Ocena niesie atrybucje per-modul (diagnostyka „ktora kompetencja oblala")."""
    kat, syg, _r = sprawa
    w = orchestrator.deleguj_etap(str(kat), syg, "ratio")
    per = w["ocena"]["per_modul"]
    # kazdy WLACZONY modul ma wlasny wynik (status + decyzja), zachowana atrybucja
    assert set(per.keys()) == set(w["moduly"])
    for klucz, wynik_m in per.items():
        assert wynik_m["status"] in ("PASS", "FAIL", "POMINIETY", None) or wynik_m["status"]
        assert wynik_m["decyzja"] in ("DALEJ", "ZAWROC", "CZEKA")
        assert "twardy_kontrakt" in wynik_m


def test_bramki_orchestratora_wolane(sprawa):
    """Etap z bramkami → woła istniejacy instrument gate (bramki po stronie Orchestratora)."""
    kat, syg, _r = sprawa
    kontrakt = ER.kontrakt_etapu("case")
    assert kontrakt["bramki"], "etap case ma miec bramki (0,1)"
    w = orchestrator.deleguj_etap(str(kat), syg, "case")
    assert "gate" in w
    # zakres audytu = bramki etapu (gate.uruchom zwraca 'zakres')
    assert w["gate"].get("zakres") == sorted(kontrakt["bramki"], key=str)
    # ocena niesie liste bramek etapu
    assert w["ocena"]["bramki"] == kontrakt["bramki"]


def test_sedzia_jest_modulem_etapu_sad(sprawa):
    """Kanon GEN3 (v1.2.0): próbny sąd (Sędzia) jest komponentem WŁASNEGO etapu
    `sad`, a NIE modułem strategii ani bytem pomijanym przez Orchestratora."""
    kat, syg, _r = sprawa
    ws = orchestrator.deleguj_etap(str(kat), syg, "strategia")
    assert "DanacoSedzia" not in ws["moduly"]
    wsad = orchestrator.deleguj_etap(str(kat), syg, "sad")
    assert "DanacoSedzia" in wsad["moduly"]


def test_nieznany_etap_strukturalnie(sprawa):
    """Etap spoza MODULY_ZBIORCZE → czytelny _blad, bez wyjatku."""
    kat, syg, _r = sprawa
    w = orchestrator.deleguj_etap(str(kat), syg, "nie_istnieje")
    assert w["_blad"] == "NIEZNANY_ETAP"
    assert "dozwolone" in w


def test_nie_rusza_starej_sciezki(sprawa):
    """ADDYTYWNOSC: stara sciezka per-komponent istnieje i ma niezmieniony podpis."""
    # Funkcje starej sciezki nadal obecne (nie usuniete/nie przemianowane).
    assert callable(orchestrator.deleguj)
    assert callable(orchestrator.petla_scenariusza)
    assert callable(orchestrator.petla_klastra)
    # deleguj() — sygnatura per-KOMPONENT (parametr `komponent`), nie per-etap.
    sig = inspect.signature(orchestrator.deleguj)
    assert "komponent" in sig.parameters
    assert "etap" not in sig.parameters
    # deleguj() nadal dziala per-komponent (delegacja jednego komponentu).
    kat, syg, _r = sprawa
    d = orchestrator.deleguj(str(kat), syg, "DanacoWszczecie")
    assert d["komponent"] == "DanacoWszczecie"
    assert "decyzja" in d


def test_deleguj_etap_ma_domyslny_rygor_standard():
    """Podpis funkcji zgodny z zadaniem SILNIK: rygor domyslnie 'STANDARD'."""
    sig = inspect.signature(orchestrator.deleguj_etap)
    assert sig.parameters["rygor"].default == "STANDARD"
    assert list(sig.parameters)[:3] == ["katalog_sprawy", "sygnatura", "etap"]
