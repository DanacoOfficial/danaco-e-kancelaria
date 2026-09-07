# -*- coding: utf-8 -*-
"""Transport streamable HTTP serwera danaco-core (danaco_server/transport_http.py).

Testy bez otwierania portów: Starlette TestClient (httpx) na prawdziwej
aplikacji `streamable_http_app()` — kontekst `with` uruchamia lifespan
(session manager), więc poprawny token można zweryfikować aż do warstwy MCP
(odpowiedź initialize), nie tylko jako „nie-401".
"""
import pytest

mcp_sdk = pytest.importorskip("mcp", reason="SDK MCP niedostępny")
from starlette.testclient import TestClient  # noqa: E402

from danaco_server import transport_http as th  # noqa: E402

TOKEN = "sekret-testowy-123"


@pytest.fixture(scope="module")
def klient():
    """Jedna aplikacja HTTP na moduł (budowa serwera = pełna rejestracja
    narzędzi); TestClient jako kontekst uruchamia lifespan session managera.
    base_url zgodny z settings — ochrona DNS-rebinding SDK sprawdza Host."""
    app = th.zbuduj_aplikacje_http(TOKEN)
    with TestClient(app, base_url="http://127.0.0.1:8765") as c:
        yield c


def _initialize(klient, naglowki):
    return klient.post("/mcp", headers=naglowki, json={
        "jsonrpc": "2.0", "id": 1, "method": "initialize",
        "params": {"protocolVersion": "2025-06-18", "capabilities": {},
                   "clientInfo": {"name": "test", "version": "0"}}})


class TestAutoryzacja:
    def test_brak_tokenu_401_z_kontraktowa_koperta(self, klient):
        r = klient.post("/mcp", json={})
        assert r.status_code == 401
        assert r.json() == {"ok": False, "powod": "BRAK_AUTORYZACJI"}

    def test_zly_token_401(self, klient):
        r = _initialize(klient, {"Authorization": "Bearer zupelnie-inny"})
        assert r.status_code == 401
        assert r.json()["powod"] == "BRAK_AUTORYZACJI"

    def test_zly_schemat_401(self, klient):
        r = klient.post("/mcp", json={}, headers={"Authorization": f"Basic {TOKEN}"})
        assert r.status_code == 401

    def test_get_bez_tokenu_tez_401(self, klient):
        # GET /mcp (strumień SSE) podlega tej samej autoryzacji co POST.
        assert klient.get("/mcp").status_code == 401

    def test_poprawny_token_dociera_do_warstwy_mcp(self, klient):
        r = _initialize(klient, {"Authorization": f"Bearer {TOKEN}",
                                 "Accept": "application/json, text/event-stream"})
        assert r.status_code != 401
        # pełny dowód: serwer MCP odpowiada na initialize (SSE z result)
        assert r.status_code == 200
        assert '"protocolVersion"' in r.text

    def test_zdrowie_bez_tokenu_200(self, klient):
        r = klient.get("/zdrowie")
        assert r.status_code == 200
        assert r.json() == {"ok": True}


class TestKonfiguracja:
    def test_pusty_token_odmowa_budowy(self):
        for pusty in ("", "   "):
            with pytest.raises(ValueError, match="DANACO_MCP_TOKEN"):
                th.zbuduj_aplikacje_http(pusty)

    def test_host_domyslny_petla_zwrotna(self, monkeypatch):
        # bezpieczeństwo: NIGDY nie bindujemy domyślnie na 0.0.0.0
        for zm in ("DANACO_MCP_TOKEN", "DANACO_MCP_HOST", "DANACO_MCP_PORT"):
            monkeypatch.delenv(zm, raising=False)
        cfg = th.konfiguracja_z_env()
        assert cfg["host"] == "127.0.0.1"
        assert cfg["port"] == 8765
        assert cfg["sciezka"] == "/mcp"
        assert th.DOMYSLNY_HOST == "127.0.0.1"

    def test_env_nadpisuje_domyslne(self, monkeypatch):
        monkeypatch.setenv("DANACO_MCP_HOST", "10.0.0.5")
        monkeypatch.setenv("DANACO_MCP_PORT", "9001")
        cfg = th.konfiguracja_z_env()
        assert (cfg["host"], cfg["port"]) == ("10.0.0.5", 9001)

    def test_port_nieliczbowy_czytelny_blad(self, monkeypatch):
        monkeypatch.setenv("DANACO_MCP_PORT", "osiem")
        with pytest.raises(ValueError, match="DANACO_MCP_PORT"):
            th.konfiguracja_z_env()

    def test_uruchom_http_bez_tokenu_kod_3(self, monkeypatch, capsys):
        monkeypatch.delenv("DANACO_MCP_TOKEN", raising=False)
        assert th.uruchom_http() == 3
        assert "DANACO_MCP_TOKEN" in capsys.readouterr().err

    def test_ustawienia_serwera_po_budowie(self):
        app = th.zbuduj_aplikacje_http(TOKEN, host="127.0.0.1", port=8123,
                                       sciezka="/mcp")
        # middleware opakowuje aplikację Starlette transportu
        assert isinstance(app, th.AutoryzacjaBearer)
