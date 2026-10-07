# -*- coding: utf-8 -*-
"""Implementacja OAuthAuthorizationServerProvider dla MCP SDK (mcp>=1.28).

Przechowuje klientów i tokeny w SQLite (DANACO_OAUTH_DB).
Auto-approve w /authorize — brak interakcji użytkownika (single-operator).
"""
from __future__ import annotations

import hashlib
import hmac
import secrets
import sqlite3
import time
from typing import Any

from mcp.server.auth.provider import (
    AccessToken,
    AuthorizationCode,
    AuthorizationParams,
    AuthorizeError,
    OAuthAuthorizationServerProvider,
    RefreshToken,
    RegistrationError,
    construct_redirect_uri,
)
from mcp.shared.auth import OAuthClientInformationFull, OAuthToken

_TOKEN_TTL = 3600
_CODE_TTL = 300

_DDL = """
CREATE TABLE IF NOT EXISTS oauth_clients (
    client_id     TEXT PRIMARY KEY,
    client_secret TEXT,
    scopes        TEXT NOT NULL DEFAULT 'danaco.read danaco.write',
    redirect_uris TEXT NOT NULL DEFAULT '',
    created_at    REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS tokens (
    token      TEXT PRIMARY KEY,
    kind       TEXT NOT NULL DEFAULT 'access',
    client_id  TEXT NOT NULL,
    scopes     TEXT NOT NULL,
    expires_at REAL,
    code_challenge TEXT
);
"""


def _conn(db_path: str) -> sqlite3.Connection:
    con = sqlite3.connect(db_path, timeout=5, check_same_thread=False)
    con.execute("PRAGMA journal_mode=WAL")
    return con


def _init_db(db_path: str) -> None:
    with _conn(db_path) as con:
        con.executescript(_DDL)


def _hash(secret: str) -> str:
    return hashlib.sha256(secret.encode()).hexdigest()


def _client_from_row(row: tuple) -> OAuthClientInformationFull:
    client_id, client_secret, scopes, redirect_uris_raw, _ = row
    from pydantic import AnyUrl
    uris = [uri for uri in redirect_uris_raw.split(" ") if uri]
    return OAuthClientInformationFull(
        client_id=client_id,
        client_secret=client_secret or None,
        redirect_uris=[AnyUrl(u) for u in uris] if uris else [],
        grant_types=["authorization_code", "client_credentials"],
        response_types=["code"],
        scope=" ".join(scopes.split()),
        token_endpoint_auth_method="client_secret_basic",
    )


class DanacoOAuthProvider(
    OAuthAuthorizationServerProvider[AuthorizationCode, RefreshToken, AccessToken]
):
    def __init__(self, db_path: str) -> None:
        self._db = db_path
        _init_db(db_path)

    # ------------------------------------------------------------------
    # Client registry
    # ------------------------------------------------------------------

    async def get_client(self, client_id: str) -> OAuthClientInformationFull | None:
        with _conn(self._db) as con:
            row = con.execute(
                "SELECT client_id, client_secret, scopes, redirect_uris, created_at"
                " FROM oauth_clients WHERE client_id=?", (client_id,)).fetchone()
        return _client_from_row(row) if row else None

    async def register_client(self, client_info: OAuthClientInformationFull) -> None:
        scopes = client_info.scope or "danaco.read danaco.write"
        redirect_uris = " ".join(str(u) for u in (client_info.redirect_uris or []))
        secret = client_info.client_secret or ""
        with _conn(self._db) as con:
            con.execute(
                "INSERT OR REPLACE INTO oauth_clients"
                "(client_id,client_secret,scopes,redirect_uris,created_at)"
                " VALUES(?,?,?,?,?)",
                (client_info.client_id, secret, scopes, redirect_uris, time.time()))

    # ------------------------------------------------------------------
    # Authorization code flow
    # ------------------------------------------------------------------

    async def authorize(
        self, client: OAuthClientInformationFull, params: AuthorizationParams
    ) -> str:
        code = secrets.token_hex(24)
        expires = time.time() + _CODE_TTL
        scopes = " ".join(params.scopes or ["danaco.read", "danaco.write"])
        with _conn(self._db) as con:
            con.execute(
                "INSERT INTO tokens(token,kind,client_id,scopes,expires_at,code_challenge)"
                " VALUES(?,?,?,?,?,?)",
                (code, "code", client.client_id, scopes, expires,
                 params.code_challenge))
        return construct_redirect_uri(
            str(params.redirect_uri),
            code=code,
            state=params.state,
        )

    async def load_authorization_code(
        self, client: OAuthClientInformationFull, authorization_code: str
    ) -> AuthorizationCode | None:
        from pydantic import AnyUrl
        with _conn(self._db) as con:
            row = con.execute(
                "SELECT client_id, scopes, expires_at, code_challenge"
                " FROM tokens WHERE token=? AND kind='code'",
                (authorization_code,)).fetchone()
        if not row:
            return None
        client_id, scopes, exp, challenge = row
        try:
            if float(exp) < time.time():
                return None
        except (TypeError, ValueError):
            return None
        return AuthorizationCode(
            code=authorization_code,
            client_id=client_id,
            scopes=scopes.split(),
            expires_at=float(exp),
            code_challenge=challenge or "",
            redirect_uri=AnyUrl("https://placeholder.invalid/"),
            redirect_uri_provided_explicitly=False,
        )

    async def exchange_authorization_code(
        self, client: OAuthClientInformationFull, authorization_code: AuthorizationCode
    ) -> OAuthToken:
        with _conn(self._db) as con:
            con.execute("DELETE FROM tokens WHERE token=?", (authorization_code.code,))
        access = secrets.token_hex(32)
        scopes = " ".join(authorization_code.scopes)
        with _conn(self._db) as con:
            con.execute(
                "INSERT INTO tokens(token,kind,client_id,scopes,expires_at)"
                " VALUES(?,?,?,?,?)",
                (access, "access", client.client_id, scopes,
                 time.time() + _TOKEN_TTL))
        return OAuthToken(
            access_token=access,
            token_type="bearer",
            expires_in=_TOKEN_TTL,
            scope=scopes,
        )

    # ------------------------------------------------------------------
    # Access token verification
    # ------------------------------------------------------------------

    async def load_access_token(self, token: str) -> AccessToken | None:
        with _conn(self._db) as con:
            row = con.execute(
                "SELECT client_id, scopes, expires_at FROM tokens"
                " WHERE token=? AND kind='access'", (token,)).fetchone()
        if not row:
            return None
        client_id, scopes, exp = row
        try:
            if exp is not None and float(exp) < time.time():
                return None
        except (TypeError, ValueError):
            return None
        return AccessToken(
            token=token,
            client_id=client_id,
            scopes=scopes.split(),
            expires_at=int(float(exp)) if exp is not None else None,
        )

    # ------------------------------------------------------------------
    # Refresh tokens (not used — stubs required by protocol)
    # ------------------------------------------------------------------

    async def load_refresh_token(
        self, client: OAuthClientInformationFull, refresh_token: str
    ) -> RefreshToken | None:
        return None

    async def exchange_refresh_token(
        self,
        client: OAuthClientInformationFull,
        refresh_token: RefreshToken,
        scopes: list[str],
    ) -> OAuthToken:
        from mcp.server.auth.provider import TokenError
        raise TokenError(error="unsupported_grant_type")

    async def revoke_token(
        self, token: AccessToken | RefreshToken
    ) -> None:
        with _conn(self._db) as con:
            con.execute("DELETE FROM tokens WHERE token=?", (token.token,))
