# -*- coding: utf-8 -*-
"""Transport streamable HTTP serwera danaco-core (WDROZENIE_VPS.md §6).

Ten sam serwer FastMCP co w trybie stdio, wystawiony jako aplikacja ASGI
(`streamable_http_app()`) za middleware uwierzytelniającym tokenem Bearer.
Tryb stdio (bootstrap.py / server.py bez env) pozostaje domyślny i nietknięty.

Konfiguracja przez zmienne środowiskowe:
  DANACO_MCP_TRANSPORT  "http" włącza ten transport (brak/"stdio" = stdio),
  DANACO_MCP_TOKEN      wymagany token Bearer (pusty = odmowa startu),
  DANACO_MCP_HOST       domyślnie 127.0.0.1 (świadomie NIE 0.0.0.0 — ekspozycję
                        na świat robi wyłącznie nginx, WDROZENIE_VPS.md §5),
  DANACO_MCP_PORT       domyślnie 8765,
  DANACO_OAUTH_DB       opcjonalna ścieżka bazy tokenów OAuth konektora
                        (sqlite, tabela `tokens`) — gdy ustawiona, middleware
                        akceptuje TAKŻE ważne tokeny dostępowe OAuth (aplikacje
                        Claude przechodzą flow OAuth konektora na tej samej
                        domenie i przedstawiają jego token, nie token statyczny).

ROZDZIAŁ UPRAWNIEŃ (scope) — odczyt vs zapis:
  • token statyczny operatora (DANACO_MCP_TOKEN) = pełny dostęp RO+RW;
  • token OAuth ze scope `danaco.read`  = WYŁĄCZNIE narzędzia RO;
  • token OAuth ze scope `danaco.write` = także narzędzia RW (modyfikujące stan).
  Token bez `danaco.write` dostaje na narzędziu RW kopertę BRAK_UPRAWNIEN_ZAPISU
  (egzekucja przez kontekst envelope._DOSTEP_RW; middleware ustawia go per żądanie
  na podstawie scope). To realny rozdział odczyt/zapis, nie płaski zakres.

Kontrakt błędu autoryzacji: 401 {"ok": false, "powod": "BRAK_AUTORYZACJI"}
(spójnie z kopertami odmów w danaco_most/skrzynka.py). Wyjątek od tokenu:
GET /zdrowie -> 200 {"ok": true} (healthcheck dla nginx/dockera).
"""
from __future__ import annotations

import hmac
import json
import os
import sqlite3
import sys
import time

from .core.envelope import ustaw_dostep_rw, zresetuj_dostep_rw

DOMYSLNY_HOST = "127.0.0.1"
DOMYSLNY_PORT = 8765
DOMYSLNA_SCIEZKA = "/mcp"
SCIEZKA_ZDROWIA = "/zdrowie"

_BLAD_PUSTY_TOKEN = (
    "DANACO_MCP_TOKEN jest pusty — tryb http wymaga tokenu Bearer. "
    "Ustaw zmienną środowiskową DANACO_MCP_TOKEN (np. wynik "
    "`openssl rand -hex 32`) i uruchom ponownie.")


def _err(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


async def _odpowiedz_json(send, status: int, tresc: dict,
                          extra_headers: list | None = None) -> None:
    """Minimalna odpowiedź JSON na poziomie ASGI (bez obiektów Starlette —
    middleware nie zależy od wewnętrznego API frameworka)."""
    cialo = json.dumps(tresc, ensure_ascii=False).encode("utf-8")
    headers = [(b"content-type", b"application/json; charset=utf-8"),
               (b"content-length", str(len(cialo)).encode("ascii"))]
    if extra_headers:
        headers.extend(extra_headers)
    await send({"type": "http.response.start", "status": status,
                "headers": headers})
    await send({"type": "http.response.body", "body": cialo})


class AutoryzacjaBearer:
    """Middleware ASGI: każde żądanie HTTP musi nieść `Authorization: Bearer
    <token>`; porównanie stało-czasowe (hmac.compare_digest). Brak lub zły
    token -> 401 z kontraktową kopertą odmowy. Jedyny wyjątek: GET /zdrowie.
    Zakresy nie-HTTP (lifespan, websocket) przechodzą bez zmian — lifespan
    streamable_http_app (session manager) musi dotrzeć do aplikacji."""

    #: scope wymagany od tokenu OAuth konektora (najwęższy wystarczający do odczytu)
    WYMAGANY_SCOPE_OAUTH = "danaco.read"
    #: scope wymagany do operacji modyfikujących (RW); bez niego token OAuth
    #: autoryzuje wyłącznie narzędzia tylko-do-odczytu (H1)
    SCOPE_ZAPIS = "danaco.write"

    # audyt v2 #13: aktywny .mcp.json wskazuje ścieżkę /engine, a serwer/nginx
    # montują streamable HTTP pod /mcp → handshake 404. Akceptujemy OBIE ścieżki
    # przepisując alias na kanoniczną ścieżkę MCP (bez zmian w infrastrukturze).
    _ALIASY_SCIEZKI = ("/engine",)

    def __init__(self, app, token: str, oauth_db: str = "",
                 sciezka_mcp: str = DOMYSLNA_SCIEZKA):
        # F-06: token z samych spacji jest pusty (ujednolicenie z fabryką, która
        # strippuje przed przekazaniem) — odrzuć go i przechowuj postać po stripie.
        if not (token or "").strip():
            raise ValueError(_BLAD_PUSTY_TOKEN)
        self._app = app
        self._token = token.strip()
        self._oauth_db = (oauth_db or "").strip()
        self._sciezka_mcp = (sciezka_mcp or DOMYSLNA_SCIEZKA).rstrip("/") or DOMYSLNA_SCIEZKA

    def _zakres_oauth(self, okaziciel: str) -> "set[str] | None":
        """Zwraca ZBIÓR scope'ów ważnego tokenu dostępowego OAuth z bazy konektora
        (sqlite, tabela `tokens`: token, kind, scopes, expires_at) albo None gdy
        token nieważny. Token musi istnieć, być rodzaju `access`, nie być
        przeterminowany i nieść co najmniej `danaco.read`. Każdy problem (brak
        bazy/tabeli/zły schemat) = None, nigdy wyjątek — autoryzacja nie może
        wywrócić serwera."""
        if not self._oauth_db or not okaziciel:
            return None
        try:
            con = sqlite3.connect(f"file:{self._oauth_db}?mode=ro", uri=True, timeout=2)
            try:
                row = con.execute(
                    "SELECT scopes, expires_at FROM tokens"
                    " WHERE token=? AND kind='access'", (okaziciel,)).fetchone()
            finally:
                con.close()
        except sqlite3.Error:
            return None
        if not row:
            return None
        scopes, wygasa = (row[0] or ""), row[1]
        # E-01: `expires_at` może być nienumeryczny (np. ISO-8601) — parsowanie
        # MUSI być fail-closed (None), nigdy ValueError/TypeError propagowany
        # do __call__ (kontrakt: autoryzacja zwraca 401, nie wywraca serwera 500).
        if wygasa is not None:
            try:
                if float(wygasa) < time.time():
                    return None
            except (TypeError, ValueError):
                return None
        zbior = set(scopes.split())
        return zbior if self.WYMAGANY_SCOPE_OAUTH in zbior else None

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self._app(scope, receive, send)
            return
        # audyt v2 #13: przepisz alias ścieżki (np. /engine) na kanoniczną /mcp,
        # by klient z .mcp.json wskazującym /engine trafił w realny endpoint.
        _sc = scope.get("path", "")
        for _alias in self._ALIASY_SCIEZKI:
            if _sc == _alias or _sc.startswith(_alias + "/"):
                scope = dict(scope)
                scope["path"] = self._sciezka_mcp + _sc[len(_alias):]
                break
        if (scope.get("method") == "GET"
                and scope.get("path", "").rstrip("/") == SCIEZKA_ZDROWIA):
            await _odpowiedz_json(send, 200, {"ok": True})
            return
        # Sondy OAuth discovery konektora (.well-known/*) MUSZĄ przejść bez tokenu —
        # inaczej handshake konektora z telefonu pada na 401, zanim token w ogóle
        # powstanie. Trafiają do aplikacji/issuera (albo 404, gdy discovery kończy nginx).
        if (scope.get("method") == "GET"
                and scope.get("path", "").startswith("/.well-known/")):
            await self._app(scope, receive, send)
            return
        autoryzacja = ""
        for nazwa, wartosc in scope.get("headers") or []:
            if nazwa == b"authorization":
                autoryzacja = wartosc.decode("latin-1")
                break
        schemat, _, okaziciel = autoryzacja.partition(" ")
        okaziciel = okaziciel.strip()
        statyczny_ok = (schemat.lower() == "bearer"
                        and hmac.compare_digest(okaziciel, self._token))
        # Token statyczny (operator) = pełny dostęp RW. Token OAuth autoryzuje RW
        # tylko ze scope `danaco.write`; sam `danaco.read` = wyłącznie odczyt (H1).
        dostep_rw = True
        if not statyczny_ok:
            zakresy = self._zakres_oauth(okaziciel) if schemat.lower() == "bearer" else None
            if zakresy is None:
                issuer = os.environ.get("DANACO_OAUTH_ISSUER", "").strip()
                www_auth = (
                    f'Bearer realm="danaco-core"'
                    + (f', authorization_endpoint="{issuer}/oauth/authorize"'
                       f', token_endpoint="{issuer}/oauth/token"' if issuer else "")
                )
                try:
                    import datetime
                    with open("/srv/danaco/oauth_debug.log", "a") as _f:
                        _f.write("[" + str(datetime.datetime.utcnow())
                                 + "] 401 path=" + scope.get("path","")
                                 + " auth_prefix=" + repr(autoryzacja[:30])
                                 + "\n")
                except Exception:
                    pass
                await _odpowiedz_json(send, 401,
                                      {"ok": False, "powod": "BRAK_AUTORYZACJI"},
                                      [(b"www-authenticate", www_auth.encode())])
                return
            dostep_rw = self.SCOPE_ZAPIS in zakresy
        token_cv = ustaw_dostep_rw(dostep_rw)
        try:
            await self._app(scope, receive, send)
        finally:
            zresetuj_dostep_rw(token_cv)


def zbuduj_aplikacje_http(token: str, host: str = DOMYSLNY_HOST,
                          port: int = DOMYSLNY_PORT,
                          sciezka: str = DOMYSLNA_SCIEZKA, serwer=None,
                          oauth_db: str = ""):
    """Aplikacja ASGI transportu streamable HTTP.

    Gdy DANACO_OAUTH_DB + DANACO_OAUTH_ISSUER ustawione — FastMCP ze wbudowanym
    OAuth SDK (auth_server_provider + AuthSettings). W przeciwnym razie fallback
    do AutoryzacjaBearer (Bearer statyczny).
    """
    if not (token or "").strip():
        raise ValueError(_BLAD_PUSTY_TOKEN)

    issuer = os.environ.get("DANACO_OAUTH_ISSUER", "").strip()
    if oauth_db and issuer:
        # Tryb OAuth SDK — FastMCP zarządza całym flowem OAuth.
        # Zawsze budujemy serwer od nowa z OAuth (pre-built serwer nie ma auth).
        from mcp.server.auth.settings import AuthSettings, ClientRegistrationOptions
        from .oauth_provider import DanacoOAuthProvider
        from .budowa import zbuduj_serwer
        from .core.context import ServerContext

        provider = DanacoOAuthProvider(oauth_db)
        auth_settings = AuthSettings(
            issuer_url=issuer,
            resource_server_url=issuer.rstrip("/") + sciezka,
            client_registration_options=ClientRegistrationOptions(
                enabled=True,
                valid_scopes=["danaco.read", "danaco.write"],
                default_scopes=["danaco.read", "danaco.write"],
            ),
        )
        ctx = ServerContext()
        serwer_oauth = zbuduj_serwer(ctx, auth_server_provider=provider,
                                     auth=auth_settings)
        serwer_oauth.settings.host = host
        serwer_oauth.settings.port = port
        serwer_oauth.settings.streamable_http_path = sciezka
        return serwer_oauth.streamable_http_app()

    # Fallback: Bearer statyczny (brak OAuth)
    if serwer is None:
        from .budowa import zbuduj_serwer
        from .core.context import ServerContext
        serwer = zbuduj_serwer(ServerContext())
    serwer.settings.host = host
    serwer.settings.port = port
    serwer.settings.streamable_http_path = sciezka
    return AutoryzacjaBearer(serwer.streamable_http_app(), token.strip(),
                             sciezka_mcp=sciezka)


def konfiguracja_z_env() -> dict:
    """Konfiguracja transportu HTTP ze zmiennych środowiskowych (z domyślnymi:
    host 127.0.0.1, port 8765, ścieżka /mcp). Walidacja portu z czytelnym
    komunikatem PL; token NIE jest tu walidowany (robi to budowa aplikacji)."""
    surowy_port = os.environ.get("DANACO_MCP_PORT", "").strip() or str(DOMYSLNY_PORT)
    try:
        port = int(surowy_port)
    except ValueError:
        raise ValueError(
            f"DANACO_MCP_PORT={surowy_port!r} nie jest liczbą — podaj numer portu "
            f"(domyślnie {DOMYSLNY_PORT}).") from None
    return {"token": os.environ.get("DANACO_MCP_TOKEN", ""),
            "host": os.environ.get("DANACO_MCP_HOST", "").strip() or DOMYSLNY_HOST,
            "port": port,
            "sciezka": DOMYSLNA_SCIEZKA,
            "oauth_db": os.environ.get("DANACO_OAUTH_DB", "").strip()}


def uruchom_http(serwer=None) -> int:
    """Start transportu streamable HTTP (uvicorn — zależność SDK mcp).
    Konfiguracja z env; każdy problem = czytelny komunikat PL na stderr
    i kod wyjścia 3 (konwencja bootstrap.py). Stdout pozostaje czysty."""
    try:
        cfg = konfiguracja_z_env()
        app = zbuduj_aplikacje_http(cfg["token"], host=cfg["host"],
                                    port=cfg["port"], sciezka=cfg["sciezka"],
                                    serwer=serwer, oauth_db=cfg["oauth_db"])
    except ValueError as e:
        _err(f"BLAD: {e}")
        return 3
    try:
        import uvicorn
    except ModuleNotFoundError:
        _err("BLAD: brak pakietu 'uvicorn' (zależność SDK mcp) — "
             "zainstaluj zależności: python -m pip install -r requirements.txt")
        return 3
    _err(f"Danaco Core CRS: transport streamable HTTP na "
         f"http://{cfg['host']}:{cfg['port']}{cfg['sciezka']} "
         f"(autoryzacja: Bearer; healthcheck: GET {SCIEZKA_ZDROWIA}).")
    # A3: dłuższy keep-alive dla zadań ciężkich (OCR/LibreOffice). Sesje streamable-HTTP
    # są STANOWE — skalowanie poziome wymaga lepkich sesji na nginx (zob.
    # most-hub/oauth/README_OAUTH.md §2), nie samych workerów uvicorna.
    uvicorn.run(app, host=cfg["host"], port=cfg["port"], log_level="info",
                timeout_keep_alive=120)
    return 0
