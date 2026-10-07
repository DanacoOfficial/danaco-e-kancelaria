# -*- coding: utf-8 -*-
"""Minimalny serwer OAuth 2.0 dla konektora Claude Desktop (MCP 2025-03-26).

Implementuje wyłącznie to, czego wymaga Claude Desktop do nawiązania połączenia
z HTTP MCP serverem:
  GET  /.well-known/oauth-protected-resource   -> metadane zasobu
  GET  /.well-known/oauth-authorization-server -> metadane serwera autoryzacji
  POST /oauth/register                          -> dynamiczna rejestracja klienta (RFC 7591)
  POST /oauth/token                             -> grant client_credentials (RFC 6749)

Baza: SQLite (`DANACO_OAUTH_DB`). Schemat tworzony automatycznie przy starcie.
Grant: wyłącznie client_credentials (machine-to-machine, bez logowania użytkownika).
Scopes: danaco.read (RO) | danaco.write (RW).

Integracja z transport_http.py: OAuthASGI montowane obok AutoryzacjaBearer
w zbuduj_aplikacje_http() — obsługuje /.well-known/* i /oauth/* zanim middleware
zweryfikuje Bearer; token OAuth trafia do istniejącej logiki _zakres_oauth().
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
import urllib.parse
from typing import Any

ISSUER_ENV = "DANACO_OAUTH_ISSUER"   # np. https://vps-9cc5cfa6.vps.ovh.net
OAUTH_DB_ENV = "DANACO_OAUTH_DB"     # np. /srv/danaco/oauth.db

_SCIEZKI_DISCOVERY = ("/.well-known/oauth-protected-resource",
                       "/.well-known/oauth-authorization-server")
_SCIEZKI_REGISTER = ("/oauth/register", "/register")
_SCIEZKI_TOKEN = ("/oauth/token", "/token")
_SCIEZKI_AUTHORIZE = ("/oauth/authorize", "/authorize")

_TOKEN_TTL = 3600          # sekundy ważności access_token
_CLIENT_SECRET_BYTES = 32  # entropia client_secret


# ---------------------------------------------------------------------------
# Baza danych
# ---------------------------------------------------------------------------

_DDL = """
CREATE TABLE IF NOT EXISTS oauth_clients (
    client_id     TEXT PRIMARY KEY,
    client_secret TEXT NOT NULL,
    scopes        TEXT NOT NULL DEFAULT 'danaco.read danaco.write',
    created_at    REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS tokens (
    token      TEXT PRIMARY KEY,
    kind       TEXT NOT NULL DEFAULT 'access',
    client_id  TEXT NOT NULL,
    scopes     TEXT NOT NULL,
    expires_at REAL NOT NULL
);
"""


def _conn(db_path: str) -> sqlite3.Connection:
    con = sqlite3.connect(db_path, timeout=5, check_same_thread=False)
    con.execute("PRAGMA journal_mode=WAL")
    return con


def _init_db(db_path: str) -> None:
    with _conn(db_path) as con:
        con.executescript(_DDL)


# ---------------------------------------------------------------------------
# Pomocnicze ASGI
# ---------------------------------------------------------------------------

async def _json(send, status: int, body: Any) -> None:
    data = json.dumps(body, ensure_ascii=False).encode()
    await send({"type": "http.response.start", "status": status,
                "headers": [(b"content-type", b"application/json"),
                             (b"content-length", str(len(data)).encode()),
                             (b"cache-control", b"no-store")]})
    await send({"type": "http.response.body", "body": data})


async def _read_body(receive) -> bytes:
    body = b""
    while True:
        msg = await receive()
        body += msg.get("body", b"")
        if not msg.get("more_body"):
            break
    return body


def _parse_form(raw: bytes) -> dict:
    return dict(urllib.parse.parse_qsl(raw.decode("utf-8", errors="replace")))


def _basic_auth(scope) -> "tuple[str,str] | None":
    for name, val in (scope.get("headers") or []):
        if name == b"authorization":
            scheme, _, creds = val.decode("latin-1").partition(" ")
            if scheme.lower() != "basic":
                return None
            try:
                import base64
                decoded = base64.b64decode(creds + "==").decode("utf-8")
                cid, _, csec = decoded.partition(":")
                return (cid, csec)
            except Exception:
                return None
    return None


# ---------------------------------------------------------------------------
# Handlery
# ---------------------------------------------------------------------------

def _handle_protected_resource(issuer: str, mcp_url: str) -> dict:
    return {
        "resource": mcp_url,
        "authorization_servers": [issuer],
        "bearer_methods_supported": ["header"],
        "resource_documentation": f"{issuer}/docs",
    }


def _handle_auth_server(issuer: str) -> dict:
    return {
        "issuer": issuer,
        "authorization_endpoint": f"{issuer}/oauth/authorize",
        "token_endpoint": f"{issuer}/oauth/token",
        "registration_endpoint": f"{issuer}/oauth/register",
        "grant_types_supported": ["authorization_code", "client_credentials"],
        "response_types_supported": ["code", "token"],
        "code_challenge_methods_supported": ["S256", "plain"],
        "token_endpoint_auth_methods_supported": [
            "client_secret_basic", "client_secret_post", "none"],
        "scopes_supported": ["danaco.read", "danaco.write"],
        "service_documentation": f"{issuer}/docs",
    }


_LOG_PATH = "/srv/danaco/oauth_debug.log"


def _log(msg: str) -> None:
    try:
        import datetime
        with open(_LOG_PATH, "a") as f:
            f.write("[" + str(datetime.datetime.utcnow()) + "] " + msg + "\n")
    except Exception:
        pass


async def _handle_register(receive, db_path: str) -> tuple[int, dict]:
    body = await _read_body(receive)
    _log("REGISTER body: " + repr(body))
    try:
        req = json.loads(body) if body else {}
    except json.JSONDecodeError:
        req = {}
    _log("REGISTER parsed: redirect_uris=" + repr(req.get("redirect_uris"))
         + " grant_types=" + repr(req.get("grant_types")))
    scopes = req.get("scope", "danaco.read danaco.write")
    client_id = "dc-" + secrets.token_hex(16)
    client_secret = secrets.token_hex(_CLIENT_SECRET_BYTES)
    with _conn(db_path) as con:
        con.execute(
            "INSERT INTO oauth_clients(client_id,client_secret,scopes,created_at)"
            " VALUES(?,?,?,?)",
            (client_id, _hash(client_secret), scopes, time.time()))
    resp = {
        "client_id": client_id,
        "client_secret": client_secret,
        "client_secret_expires_at": 0,
        "grant_types": ["authorization_code", "client_credentials"],
        "token_endpoint_auth_method": "client_secret_basic",
        "scope": scopes,
        "redirect_uris": req.get("redirect_uris", []),
    }
    _log("REGISTER response: " + repr(resp))
    return 201, resp


async def _handle_authorize(scope, db_path: str) -> tuple[int, dict, str]:
    """GET /oauth/authorize — auto-approve, redirect z code."""
    qs = dict(urllib.parse.parse_qsl(scope.get("query_string", b"").decode()))
    client_id = qs.get("client_id", "")
    redirect_uri = qs.get("redirect_uri", "")
    state = qs.get("state", "")
    code_challenge = qs.get("code_challenge", "")
    # weryfikacja client_id
    with _conn(db_path) as con:
        row = con.execute(
            "SELECT scopes FROM oauth_clients WHERE client_id=?",
            (client_id,)).fetchone()
    if not row:
        return 400, {"error": "invalid_client"}, ""
    scopes = row[0]
    code = secrets.token_hex(24)
    expires = time.time() + 300  # code ważny 5 min
    with _conn(db_path) as con:
        con.execute(
            "INSERT INTO tokens(token,kind,client_id,scopes,expires_at)"
            " VALUES(?,?,?,?,?)",
            (code, "code", client_id, scopes, expires))
        if code_challenge:
            con.execute(
                "UPDATE tokens SET scopes=? WHERE token=?",
                (scopes + "|cc=" + code_challenge, code))
    params = {"code": code}
    if state:
        params["state"] = state
    location = redirect_uri + ("&" if "?" in redirect_uri else "?") + urllib.parse.urlencode(params)
    return 302, {}, location


async def _handle_token(scope, receive, db_path: str) -> tuple[int, dict]:
    body = await _read_body(receive)
    params = _parse_form(body)
    grant = params.get("grant_type", "")

    if grant == "authorization_code":
        code = params.get("code", "")
        if not code:
            return 400, {"error": "invalid_grant"}
        with _conn(db_path) as con:
            row = con.execute(
                "SELECT client_id, scopes, expires_at FROM tokens"
                " WHERE token=? AND kind='code'", (code,)).fetchone()
        if not row:
            return 400, {"error": "invalid_grant"}
        client_id, scopes_raw, exp = row
        try:
            if float(exp) < time.time():
                return 400, {"error": "invalid_grant"}
        except (TypeError, ValueError):
            return 400, {"error": "invalid_grant"}
        # usuń code (jednorazowy)
        with _conn(db_path) as con:
            con.execute("DELETE FROM tokens WHERE token=?", (code,))
        scopes = scopes_raw.split("|")[0].strip()  # odetnij |cc=...
        token = secrets.token_hex(32)
        expires = time.time() + _TOKEN_TTL
        with _conn(db_path) as con:
            con.execute(
                "INSERT INTO tokens(token,kind,client_id,scopes,expires_at)"
                " VALUES(?,?,?,?,?)",
                (token, "access", client_id, scopes, expires))
        return 200, {
            "access_token": token,
            "token_type": "bearer",
            "expires_in": _TOKEN_TTL,
            "scope": scopes,
        }

    if grant != "client_credentials":
        return 400, {"error": "unsupported_grant_type"}

    # client auth: Basic header lub post params
    creds = _basic_auth(scope)
    if creds:
        client_id, client_secret = creds
    else:
        client_id = params.get("client_id", "")
        client_secret = params.get("client_secret", "")

    if not client_id or not client_secret:
        return 401, {"error": "invalid_client"}

    with _conn(db_path) as con:
        row = con.execute(
            "SELECT client_secret, scopes FROM oauth_clients WHERE client_id=?",
            (client_id,)).fetchone()
    if not row or not hmac.compare_digest(row[0], _hash(client_secret)):
        return 401, {"error": "invalid_client"}

    allowed = set((row[1] or "").split())
    requested = set(params.get("scope", row[1] or "").split())
    granted = allowed & requested if requested else allowed
    if not granted:
        return 400, {"error": "invalid_scope"}

    token = secrets.token_hex(32)
    expires = time.time() + _TOKEN_TTL
    with _conn(db_path) as con:
        con.execute(
            "INSERT INTO tokens(token,kind,client_id,scopes,expires_at)"
            " VALUES(?,?,?,?,?)",
            (token, "access", client_id, " ".join(granted), expires))

    return 200, {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": _TOKEN_TTL,
        "scope": " ".join(sorted(granted)),
    }


def _hash(secret: str) -> str:
    return hashlib.sha256(secret.encode()).hexdigest()


# ---------------------------------------------------------------------------
# ASGI app
# ---------------------------------------------------------------------------

class OAuthASGI:
    """ASGI app obsługująca endpointy OAuth discovery + register + token.
    Montowana PRZED AutoryzacjaBearer w routerze — obsługuje swoje ścieżki,
    resztę przepuszcza do app_mcp."""

    def __init__(self, app_mcp, issuer: str, db_path: str,
                 mcp_url: str = ""):
        self._app = app_mcp
        self._issuer = issuer.rstrip("/")
        self._db = db_path
        self._mcp_url = mcp_url or f"{self._issuer}/mcp"
        _init_db(db_path)

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self._app(scope, receive, send)
            return

        path = scope.get("path", "")
        method = scope.get("method", "GET").upper()

        if method == "GET" and path == "/.well-known/oauth-protected-resource":
            await _json(send, 200,
                        _handle_protected_resource(self._issuer, self._mcp_url))
        elif method == "GET" and path == "/.well-known/oauth-authorization-server":
            await _json(send, 200, _handle_auth_server(self._issuer))
        elif method == "POST" and path in _SCIEZKI_REGISTER:
            status, body = await _handle_register(receive, self._db)
            await _json(send, status, body)
        elif method == "POST" and path in _SCIEZKI_TOKEN:
            status, body = await _handle_token(scope, receive, self._db)
            await _json(send, status, body)
        elif method == "GET" and path in _SCIEZKI_AUTHORIZE:
            status, body, location = await _handle_authorize(scope, self._db)
            if status == 302:
                await send({"type": "http.response.start", "status": 302,
                            "headers": [(b"location", location.encode()),
                                        (b"cache-control", b"no-store")]})
                await send({"type": "http.response.body", "body": b""})
            else:
                await _json(send, status, body)
        elif method == "GET" and path == "/.well-known/openid-configuration":
            # Claude Desktop / 160.x pyta o OIDC — zwracamy minimalny podzbiór
            issuer = self._issuer
            await _json(send, 200, {
                "issuer": issuer,
                "authorization_endpoint": f"{issuer}/oauth/authorize",
                "token_endpoint": f"{issuer}/oauth/token",
                "registration_endpoint": f"{issuer}/oauth/register",
                "response_types_supported": ["code"],
                "grant_types_supported": ["authorization_code", "client_credentials"],
                "code_challenge_methods_supported": ["S256", "plain"],
                "token_endpoint_auth_methods_supported": [
                    "client_secret_basic", "client_secret_post", "none"],
                "scopes_supported": ["danaco.read", "danaco.write"],
            })
        else:
            await self._app(scope, receive, send)


def zbuduj_oauth_asgi(app_mcp) -> "OAuthASGI | None":
    """Zwraca OAuthASGI opakowany wokół app_mcp jeśli DANACO_OAUTH_DB i
    DANACO_OAUTH_ISSUER są ustawione; None = OAuth wyłączony (stary tryb Bearer)."""
    db = os.environ.get(OAUTH_DB_ENV, "").strip()
    issuer = os.environ.get(ISSUER_ENV, "").strip()
    if not db or not issuer:
        return None
    mcp_url = f"{issuer.rstrip('/')}/mcp"
    return OAuthASGI(app_mcp, issuer=issuer, db_path=db, mcp_url=mcp_url)
