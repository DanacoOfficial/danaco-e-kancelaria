# -*- coding: utf-8 -*-
"""
Test routera per-ETAP (CUTOVER F4) — orchestrator.petla_pipeline_etapy + pipeline.

Sprawdza umowę po CUTOVERZE F4 ze spec wiążącego (danaco-core-crs_PRZEBUDOWA_SPEC.md
§F4/§1.2):
  • Orchestrator przechodzi 7 ETAPÓW w kolejności Start→Renewal, dla KAŻDEGO woła
    `deleguj_etap`; po etapie 'strategia' uruchamia PRÓBNY SĄD (bramka 9) — przed redakcją,
  • DOMYŚLNIE (bez flagi) `pipeline(...)` idzie ŚCIEŻKĄ ETAPOWĄ ('tryb':'etapy');
    awaryjny rollback do starej `petla_scenariusza` włącza env DANACO_PIPELINE=komponenty,
  • ADAPTER KSZTAŁTU: wynik etapowy jest zgodny wstecz ('kroki' + 'decyzja_koncowa'/
    'stan') ZACHOWUJĄC 'tryb':'etapy' (stary konsument nie widzi pustki),
  • narzędzie MCP `orchestrator_petla` idzie ścieżką etapową domyślnie (przez pipeline).

Test izoluje routing od merytoryki etapu: podmienia `deleguj_etap` (monkeypatch) na
atrapę DALEJ i sprawdza KOLEJNOŚĆ delegacji + wpięcie próbnego sądu. Logika
`deleguj_etap` per se jest pokryta osobno (test_orchestrator*/walidatory) — tu
chodzi o ROUTER, nie o ocenę modułów.
"""
import pytest

from danaco_orchestrator import orchestrator as O
from danaco_kontrakty import etapy_runtime as ER


# ── Atrapa delegacji etapu: zawsze DALEJ, rejestruje kolejność wołań ──────────
def _atrapa_deleguj_dalej(rejestr_wolan):
    def _f(katalog_sprawy, sygnatura, etap, rygor="STANDARD"):
        rejestr_wolan.append((etap, rygor))
        return {"etap": etap, "agent": ER.agent_etapu(etap), "moduly": [],
                "ocena": {"status": "PASS", "decyzja": "DALEJ", "per_modul": {},
                          "moduly_fail": [], "bramki": []},
                "decyzja": "DALEJ"}
    return _f


def _seed_armata(r):
    """Wiodąca linia wybrana (sekcja `armata`) — by Orchestrator mógł SAM
    przepuścić checkpoint WIODĄCA_LINIA przed 'strategia' (bramka sterująca, nie
    pytanie do operatora). Bez tego pętla staje na CZEKA_NA_DECYZJE — co też jest
    poprawne, ale tu testujemy pełny przelot przez próbny sąd."""
    r.zapisz_sekcje("armata", {"armata_glowna": {"sciezka": ["F", "N", "S"], "sila": 9}},
                    etap="DanacoTrigger")


def test_etapy_pipeline_kolejnosc_i_komplet(monkeypatch, sprawa):
    """Z flagą etapy: 7 etapów Start→Renewal w kolejności, deleguj_etap na każdym,
    próbny sąd wpięty PO 'strategia' a PRZED 'redakcja'; pipeline ukończony."""
    kat, syg, r = sprawa
    _seed_armata(r)
    wolania = []
    monkeypatch.setattr(O, "deleguj_etap", _atrapa_deleguj_dalej(wolania))
    # Bramka 9 (próbny sąd) — odetnij realny gate, by router szedł bez pełnej sprawy.
    monkeypatch.setattr(O, "_G_uruchom", lambda k, s, ktore: {"werdykt": "DOPUSZCZONE",
                                                              "zakres": ktore})

    wynik = O.petla_pipeline_etapy(str(kat), syg, rygor="STANDARD")

    assert wynik["tryb"] == "etapy"
    assert wynik["decyzja_koncowa"] == "DALEJ"
    assert wynik["stan_pipeline"] == O.PIPELINE_UKONCZONY
    # Kolejność delegacji = dokładnie ETAPY_PIPELINE (Start→Renewal), bez braków.
    delegowane = [e for e, _r in wolania]
    assert delegowane == list(ER.ETAPY_PIPELINE)
    assert delegowane == ["case", "akta", "ratio", "strategia",
                          "sad", "redakcja", "delta"]
    # Każda delegacja niosła zadany rygor (kontrakt złożony = STANDARD).
    assert all(rg == "STANDARD" for _e, rg in wolania)


def test_adapter_ksztaltu_etapy_wstecz_zgodny(monkeypatch, sprawa):
    """ADAPTER KSZTAŁTU (F4 §3): wynik ścieżki etapowej niesie ADDYTYWNIE klucze
    starego kontraktu konsumentów ('kroki' + 'decyzja_koncowa'/'stan') ZACHOWUJĄC
    'tryb':'etapy' i natywne klucze etapowe ('etapy'/'stan_pipeline'). 'kroki'
    odwzorowuje przejście etapów, a każdy krok aliasuje 'komponent' do 'etap'
    (stary odczyt po 'komponent' nie wraca pusty)."""
    kat, syg, r = sprawa
    _seed_armata(r)
    wolania = []
    monkeypatch.setattr(O, "deleguj_etap", _atrapa_deleguj_dalej(wolania))
    monkeypatch.setattr(O, "_G_uruchom", lambda k, s, ktore: {"werdykt": "DOPUSZCZONE",
                                                              "zakres": ktore})

    wynik = O.petla_pipeline_etapy(str(kat), syg, rygor="STANDARD")

    # Natywne klucze etapowe zachowane (adapter NIE nadpisuje).
    assert wynik["tryb"] == "etapy"
    assert wynik["stan_pipeline"] == O.PIPELINE_UKONCZONY
    assert "etapy" in wynik
    # ADAPTER: klucze wstecz zgodne ze starą petla_scenariusza.
    assert "kroki" in wynik and isinstance(wynik["kroki"], list) and wynik["kroki"]
    assert wynik["decyzja_koncowa"] == "DALEJ"
    assert wynik["stan"] == wynik["stan_pipeline"]  # alias 'stan' = 'stan_pipeline'
    # Każdy krok ma 'komponent' (alias do 'etap') i 'decyzja' — kontrakt starego konsumenta.
    for krok in wynik["kroki"]:
        assert "komponent" in krok and "decyzja" in krok
        assert krok["komponent"] == krok["etap"]
    # 'kroki' obejmuje wszystkie 7 etapów + krok próbnego sądu (Orchestrator).
    etapy_w_krokach = [k["etap"] for k in wynik["kroki"]]
    assert etapy_w_krokach[:4] == ["case", "akta", "ratio", "strategia"]
    assert "probny_sad" in etapy_w_krokach


def test_adapter_ksztaltu_na_stopie_czeka_na_decyzje(monkeypatch, sprawa):
    """ADAPTER działa też na gałęzi STOP: bez armaty Orchestrator nie rozstrzygnie
    bramki WIODĄCA_LINIA przed 'strategia' i staje — wynik (CZEKA_NA_DECYZJE) nadal
    niesie 'kroki' + 'decyzja_koncowa' + 'stan', a 'tryb':'etapy' jest zachowany."""
    kat, syg, r = sprawa
    # CELOWO bez _seed_armata → brak armaty → bramka WIODĄCA_LINIA nierozstrzygalna SAM.
    wolania = []
    monkeypatch.setattr(O, "deleguj_etap", _atrapa_deleguj_dalej(wolania))
    monkeypatch.setattr(O, "_G_uruchom", lambda k, s, ktore: {"zakres": ktore})

    wynik = O.petla_pipeline_etapy(str(kat), syg, rygor="STANDARD")

    assert wynik["tryb"] == "etapy"
    assert wynik["stan_pipeline"] == O.PIPELINE_CZEKA_NA_DECYZJE
    assert wynik["czeka_na_decyzje"] == "WIODACA_LINIA"
    # ADAPTER obecny również na stopie.
    assert "kroki" in wynik and isinstance(wynik["kroki"], list)
    assert wynik["decyzja_koncowa"] == O.PIPELINE_CZEKA_NA_DECYZJE
    assert wynik["stan"] == wynik["stan_pipeline"]


def test_probny_sad_po_strategii_przed_redakcja(monkeypatch, sprawa):
    """PRÓBNY SĄD (Iudex probationis) wchodzi do śladu etapów POMIĘDZY 'strategia'
    a 'redakcja' — kotwica spec §1.2 (bramka 9 należy do Orchestratora)."""
    kat, syg, r = sprawa
    _seed_armata(r)
    wolania = []
    monkeypatch.setattr(O, "deleguj_etap", _atrapa_deleguj_dalej(wolania))
    gate9_wolania = []

    def _gate(k, s, ktore):
        gate9_wolania.append(ktore)
        return {"werdykt": "DOPUSZCZONE", "zakres": ktore}
    monkeypatch.setattr(O, "_G_uruchom", _gate)

    wynik = O.petla_pipeline_etapy(str(kat), syg)
    slad = [e.get("etap") for e in wynik["etapy"]]

    assert "probny_sad" in slad
    i_strategia = slad.index("strategia")
    i_probny = slad.index("probny_sad")
    i_redakcja = slad.index("redakcja")
    assert i_strategia < i_probny < i_redakcja
    # Próbny sąd wołał bramkę 9 (synteza) — instrument Orchestratora.
    assert [9] in gate9_wolania


def test_probny_sad_werdykt_upada_zawraca_do_strategii(monkeypatch, sprawa):
    """Werdykt obalający (UPADA) ZAWRACA tok do strategii w pętli STRATEG↔SĘDZIA —
    licznik prób rośnie, redakcja NIE jest delegowana (jak stara petla_scenariusza)."""
    kat, syg, r = sprawa
    # Wybrana wiodąca linia (armata) + werdykt UPADA w sekcjach sprawy.
    r.zapisz_sekcje("armata", {"armata_glowna": {"sciezka": ["F", "N", "S"], "sila": 9}},
                    etap="DanacoTrigger")
    r.zapisz_sekcje("werdykt_sedziego", {"werdykt": "UPADA", "etykieta": "UPADA"},
                    etap="DanacoSedzia")
    wolania = []
    monkeypatch.setattr(O, "deleguj_etap", _atrapa_deleguj_dalej(wolania))
    monkeypatch.setattr(O, "_G_uruchom", lambda k, s, ktore: {"werdykt": "DO_POPRAWY"})

    wynik = O.petla_pipeline_etapy(str(kat), syg)

    assert wynik["decyzja_koncowa"] == "ZAWROC"
    assert wynik["stan_pipeline"] == O.PIPELINE_ZAWRACA_DO_STRATEGII
    assert wynik["werdykt"] == "UPADA"
    assert wynik["zatrzymano_na"] == "strategia"
    # Tok zawrócił PRZED redakcją — 'redakcja' nie została delegowana.
    delegowane = [e for e, _r in wolania]
    assert "strategia" in delegowane and "redakcja" not in delegowane
    # Licznik prób przebudowy osi został podbity (trwały w `orkiestracja`).
    assert wynik["proby_przebudowy"] == 1


def test_pipeline_bez_flagi_domyslnie_etapy(monkeypatch, sprawa):
    """CUTOVER F4: BEZ flagi `pipeline(...)` idzie DOMYŚLNIE ścieżką ETAPOWĄ
    (router per-etap) — zwraca 'tryb':'etapy'; stara `petla_scenariusza` NIE jest
    domyślna. To odwrócenie sprzed cutoveru, gdzie brak flagi = stara pętla."""
    kat, syg, r = sprawa
    monkeypatch.delenv("DANACO_PIPELINE", raising=False)

    # Strażnik: bez flagi pipeline MUSI wejść w etapy (a NIE w starą petla_scenariusza).
    def _nie_wolaj_starej(*a, **k):
        raise AssertionError("petla_scenariusza NIE powinna być domyślną ścieżką po cutover")
    monkeypatch.setattr(O, "petla_scenariusza", _nie_wolaj_starej)
    znacznik = {"tryb": "etapy", "_stub": True}
    monkeypatch.setattr(O, "petla_pipeline_etapy",
                        lambda k, s, rygor="STANDARD": dict(znacznik, rygor=rygor))

    wynik = O.pipeline(str(kat), syg, checkpointy=False)
    assert wynik.get("tryb") == "etapy" and wynik.get("_stub") is True


def test_pipeline_env_komponenty_rollback_do_petla_scenariusza(monkeypatch, sprawa):
    """CUTOVER F4 — AWARYJNY ROLLBACK: env DANACO_PIPELINE=komponenty wraca do starej
    `petla_scenariusza` (kształt klasyczny: 'kroki' + 'stan_petli', brak 'tryb');
    router etapowy NIE jest wołany. To jedyny wentyl powrotu do per-komponent."""
    kat, syg, r = sprawa
    monkeypatch.setenv("DANACO_PIPELINE", "komponenty")

    # Strażnik: przy rollbacku etapy NIE mogą być wołane.
    def _nie_wolaj_etapow(*a, **k):
        raise AssertionError("petla_pipeline_etapy NIE powinna być wołana przy rollbacku")
    monkeypatch.setattr(O, "petla_pipeline_etapy", _nie_wolaj_etapow)

    wynik = O.pipeline(str(kat), syg, checkpointy=False)
    assert wynik.get("tryb") != "etapy"
    assert "kroki" in wynik
    assert "stan_petli" in wynik  # sygnatura klasycznej petla_scenariusza


def test_pipeline_wymus_etapy_nadrzedny_wobec_env(monkeypatch, sprawa):
    """Parametr `wymus_etapy=False` wymusza starą ścieżkę nawet BEZ flagi rollbacku;
    `wymus_etapy=True` wymusza etapy nawet przy env=komponenty — jawne wywołania
    (testy/orchestrator) są NADRZĘDNE wobec env w obie strony."""
    kat, syg, r = sprawa
    monkeypatch.setattr(O, "petla_pipeline_etapy",
                        lambda k, s, rygor="STANDARD": {"tryb": "etapy", "_stub": True})

    # wymus_etapy=False → stara ścieżka, choć env NIE ustawia rollbacku (domyślnie etapy)
    monkeypatch.delenv("DANACO_PIPELINE", raising=False)
    stara = O.pipeline(str(kat), syg, checkpointy=False, wymus_etapy=False)
    assert stara.get("tryb") != "etapy" and "kroki" in stara

    # wymus_etapy=True → etapy, choć env=komponenty żąda rollbacku (parametr nadrzędny)
    monkeypatch.setenv("DANACO_PIPELINE", "komponenty")
    etapy = O.pipeline(str(kat), syg, wymus_etapy=True)
    assert etapy["tryb"] == "etapy"


def test_petla_scenariusza_sygnatura_niezmieniona(monkeypatch, sprawa):
    """Strażnik addytywności: stara petla_scenariusza nadal istnieje i zwraca
    klasyczny kształt (decyzja_koncowa + stan_petli) — cutover jej nie ruszył."""
    kat, syg, r = sprawa
    wynik = O.petla_scenariusza(str(kat), syg, sekwencja=["DanacoWszczecie"], checkpointy=False)
    assert "decyzja_koncowa" in wynik and "stan_petli" in wynik and "kroki" in wynik
    assert wynik.get("tryb") != "etapy"


# ── Narzędzie MCP orchestrator_petla idzie ścieżką ETAPOWĄ domyślnie (CUTOVER F4) ─
class _FakeRejestrNarzedzi:
    def dodaj(self, **kw):  # capabilities — bez znaczenia dla tego testu
        pass


class _FakeCtx:
    rejestr_narzedzi = _FakeRejestrNarzedzi()


class _FakeMcp:
    """Minimalny FastMCP-stub: `mcp.tool(...)` zwraca dekorator, który rejestruje
    funkcję pod jej nazwą w `self.narzedzia` (tak by test mógł ją wywołać)."""
    def __init__(self):
        self.narzedzia = {}

    def tool(self, *a, **k):
        def _dek(fn):
            self.narzedzia[getattr(fn, "__name__", "?")] = fn
            return fn
        return _dek


def test_tool_orchestrator_petla_domyslnie_etapy(monkeypatch, sprawa):
    """Narzędzie MCP `orchestrator_petla` (danaco_server/tools/orchestrator.py) po
    CUTOVERZE woła `orchestrator.pipeline` (NIE bezpośrednio `petla_scenariusza`),
    więc DOMYŚLNIE (bez flagi) idzie ścieżką ETAPOWĄ — 'tryb':'etapy'."""
    from danaco_server.tools import orchestrator as TOOL
    kat, syg, r = sprawa
    monkeypatch.delenv("DANACO_PIPELINE", raising=False)

    # Strażnik: narzędzie NIE może wołać starej petli wprost (musi iść przez pipeline).
    def _nie_wolaj_starej(*a, **k):
        raise AssertionError("orchestrator_petla NIE może wołać petla_scenariusza wprost po cutover")
    monkeypatch.setattr(O, "petla_scenariusza", _nie_wolaj_starej)
    # Atrapa routera etapowego — izoluje test od merytoryki, potwierdza wybór ścieżki.
    monkeypatch.setattr(O, "petla_pipeline_etapy",
                        lambda k, s, rygor="STANDARD": {"tryb": "etapy", "_stub": True})

    mcp = _FakeMcp()
    TOOL.register(mcp, _FakeCtx())
    assert "orchestrator_petla" in mcp.narzedzia, "narzędzie nie zarejestrowane"

    odp = mcp.narzedzia["orchestrator_petla"](str(kat), syg)
    # Koperta narzędzia: {ok, dane, ...}. Dane = wynik pipeline (ścieżka etapowa).
    assert odp["ok"] is True, odp
    assert odp["dane"]["tryb"] == "etapy" and odp["dane"].get("_stub") is True


def test_tool_orchestrator_petla_rollback_env_komponenty(monkeypatch, sprawa):
    """Rollback: env DANACO_PIPELINE=komponenty zawraca narzędzie do starej petli
    per-komponent (kształt klasyczny, brak 'tryb':'etapy') — wentyl bezpieczeństwa."""
    from danaco_server.tools import orchestrator as TOOL
    kat, syg, r = sprawa
    monkeypatch.setenv("DANACO_PIPELINE", "komponenty")

    def _nie_wolaj_etapow(*a, **k):
        raise AssertionError("przy rollbacku narzędzie nie może wejść w etapy")
    monkeypatch.setattr(O, "petla_pipeline_etapy", _nie_wolaj_etapow)

    mcp = _FakeMcp()
    TOOL.register(mcp, _FakeCtx())
    odp = mcp.narzedzia["orchestrator_petla"](str(kat), syg)
    assert odp["ok"] is True, odp
    assert odp["dane"].get("tryb") != "etapy"
    assert "kroki" in odp["dane"]
