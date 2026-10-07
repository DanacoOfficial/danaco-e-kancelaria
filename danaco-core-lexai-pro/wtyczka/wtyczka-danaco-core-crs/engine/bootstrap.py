#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Danaco Core CRS — bootstrap one-click serwera MCP
=================================================

Punkt wejscia z .mcp.json. Gwarantuje, ze `server.py` wstaje w CZYSTYM srodowisku
bez recznego `pip install` (recenzja 2026-06-10 — paczka nie byla one-click):

  1. jezeli biezacy Python ma juz SDK `mcp` -> uruchamia server.py wprost (zero kosztu;
     zachowuje dotychczasowe instalacje deweloperskie);
  2. w przeciwnym razie tworzy venv `.danaco-venv` obok tego pliku (jednorazowo),
  3. instaluje `requirements.txt` (ponawia TYLKO gdy plik wymagan sie zmienil —
     marker SHA-256 w venv),
  4. odpala server.py interpreterem z venv, przekazujac argumenty (np. --selftest),
  5. kazdy problem zglasza czytelnym komunikatem PL na stderr.

KontraktMCP: stdout nalezy DO PROTOKOLU (transport stdio serwera) — bootstrap nie
wypisuje na stdout ani bajta; cala diagnostyka (w tym wyjscie pip) idzie na stderr.

Uzycie reczne:  python bootstrap.py [--selftest]
Tryb zdalny:    DANACO_MCP_TRANSPORT=http (streamable HTTP + token Bearer;
                szczegoly: WDROZENIE_VPS.md §6 oraz danaco_server/transport_http.py).

Zmienne srodowiskowe (parametryzacja sciezek):
  DANACO_SERVER_PATH  — absolutna sciezka do server.py (nadpisuje domyslny podkatalog)
  DANACO_SERVER_DIR   — nazwa podkatalogu z server.py wzgledem bootstrap.py
                        (domyslnie: danaco-lexai-pro)
  DANACO_VENV_DIR     — sciezka do katalogu venv (domyslnie: .danaco-venv obok bootstrap)
  DANACO_REQUIREMENTS — sciezka do requirements.txt (domyslnie: obok bootstrap)
"""
from __future__ import annotations

import hashlib
import os
import subprocess
import sys
from pathlib import Path

_KORZEN = Path(__file__).resolve().parent

# --- Parametryzowane sciezki (env nadpisuje hardcoded defaults) ---
def _resolve_server() -> Path:
    env_path = os.environ.get("DANACO_SERVER_PATH", "").strip()
    if env_path:
        return Path(env_path)
    server_dir = os.environ.get("DANACO_SERVER_DIR", "danaco-lexai-pro").strip()
    return _KORZEN / server_dir / "server.py"

def _resolve_venv() -> Path:
    env_venv = os.environ.get("DANACO_VENV_DIR", "").strip()
    if env_venv:
        return Path(env_venv)
    return _KORZEN / ".danaco-venv"

def _resolve_wymagania() -> Path:
    env_req = os.environ.get("DANACO_REQUIREMENTS", "").strip()
    if env_req:
        return Path(env_req)
    return _KORZEN / "requirements.txt"

_SERVER = _resolve_server()
_VENV = _resolve_venv()
_WYMAGANIA = _resolve_wymagania()
_MARKER = _VENV / ".wymagania.sha256"


def _err(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


def _python_venv() -> Path:
    if os.name == "nt":
        return _VENV / "Scripts" / "python.exe"
    return _VENV / "bin" / "python"


def _ma_mcp(python: str) -> bool:
    """Czy dany interpreter widzi SDK `mcp` (bez importowania calego pakietu tutaj)."""
    try:
        r = subprocess.run(
            [python, "-c", "import importlib.util,sys;"
             "sys.exit(0 if importlib.util.find_spec('mcp') else 1)"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            timeout=15)
        return r.returncode == 0
    except FileNotFoundError:
        _err(f"BLAD: interpreter nie istnieje: {python}")
        return False
    except subprocess.TimeoutExpired:
        _err(f"OSTRZEZENIE: sprawdzenie 'mcp' przekroczylo limit czasu dla {python}")
        return False
    except OSError as exc:
        _err(f"OSTRZEZENIE: nie mozna uruchomic {python}: {exc}")
        return False


def _hash_wymagan() -> str:
    try:
        return hashlib.sha256(_WYMAGANIA.read_bytes()).hexdigest()
    except OSError as exc:
        _err(f"BLAD: nie mozna odczytac {_WYMAGANIA}: {exc}")
        sys.exit(3)


def _zapewnij_venv() -> Path:
    """Venv + zaleznosci. Zwraca sciezke interpretera venv albo konczy proces
    czytelnym bledem (kod 3)."""
    py = _python_venv()
    if not py.exists():
        _err(f"Danaco Core CRS: tworze srodowisko {_VENV.name} (jednorazowo)...")
        try:
            r = subprocess.run(
                [sys.executable, "-m", "venv", str(_VENV)],
                stdout=sys.stderr, stderr=sys.stderr,
                timeout=120)
        except subprocess.TimeoutExpired:
            _err("BLAD: tworzenie venv przekroczylo limit czasu (120 s).")
            sys.exit(3)
        except OSError as exc:
            _err(f"BLAD: nie mozna uruchomic {sys.executable}: {exc}")
            sys.exit(3)
        if r.returncode != 0 or not py.exists():
            _err("BLAD: nie udalo sie utworzyc venv. Sprawdz instalacje Pythona "
                 f"({sys.executable}) i uruchom recznie:\n"
                 f"  python -m venv \"{_VENV}\"")
            sys.exit(3)
    if not _WYMAGANIA.exists():
        _err(f"BLAD: brak {_WYMAGANIA} — paczka niekompletna.")
        sys.exit(3)
    chcemy = _hash_wymagan()
    try:
        mamy = _MARKER.read_text(encoding="utf-8").strip() if _MARKER.exists() else ""
    except OSError as exc:
        _err(f"OSTRZEZENIE: nie mozna odczytac markera SHA: {exc} — reinstalacja.")
        mamy = ""
    if chcemy != mamy:
        _err("Danaco Core CRS: instaluje zaleznosci (requirements.txt) — "
             "pierwszy start moze potrwac kilka minut...")
        try:
            r = subprocess.run(
                [str(py), "-m", "pip", "install",
                 "--disable-pip-version-check", "-r", str(_WYMAGANIA)],
                stdout=sys.stderr, stderr=sys.stderr,
                timeout=600)
        except subprocess.TimeoutExpired:
            _err("BLAD: pip install przekroczylo limit czasu (600 s). "
                 "Sprawdz polaczenie sieciowe i uruchom recznie:\n"
                 f"  \"{py}\" -m pip install -r \"{_WYMAGANIA}\"")
            sys.exit(3)
        except OSError as exc:
            _err(f"BLAD: nie mozna uruchomic pip: {exc}")
            sys.exit(3)
        if r.returncode != 0:
            _err("BLAD: pip install nie powiodl sie (siec/proxy/uprawnienia?). "
                 "Uruchom recznie i przeczytaj komunikat:\n"
                 f"  \"{py}\" -m pip install -r \"{_WYMAGANIA}\"")
            sys.exit(3)
        try:
            _MARKER.write_text(chcemy + "\n", encoding="utf-8")
        except OSError as exc:
            _err(f"OSTRZEZENIE: nie mozna zapisac markera SHA ({exc}) — "
                 "przy kolejnym starcie pip install zostanie powtorzony.")
        _err("Danaco Core CRS: zaleznosci gotowe.")
    return py


def main() -> int:
    try:
        # Odswiezamy sciezki na wypadek zmiany env w trakcie importu modulu
        server = _resolve_server()
        if not server.exists():
            _err(f"BLAD: brak {server} — paczka niekompletna.")
            _err("Wskazowka: ustaw DANACO_SERVER_PATH lub DANACO_SERVER_DIR, "
                 "jezeli server.py znajduje sie w niestandardowym miejscu.")
            return 3
        # przelacznik transportu (WDROZENIE_VPS.md §6): env dziedziczy subprocess,
        # wiec faktyczne rozgalezienie robi server.py; tu tylko diagnostyka.
        transport = os.environ.get("DANACO_MCP_TRANSPORT", "").strip().lower() or "stdio"
        if transport == "http":
            _err("Danaco Core CRS: DANACO_MCP_TRANSPORT=http — start transportu "
                 "streamable HTTP (token: DANACO_MCP_TOKEN).")
        elif transport != "stdio":
            _err(f"BLAD: nieznany DANACO_MCP_TRANSPORT={transport!r} — "
                 "dozwolone: stdio (domyslny) albo http.")
            return 3
        # sciezka szybka: biezacy interpreter juz ma SDK -> zadnego venv
        python = sys.executable if _ma_mcp(sys.executable) else str(_zapewnij_venv())
        if not _ma_mcp(python):
            _err("BLAD: po instalacji zaleznosci nadal brak pakietu 'mcp' — "
                 "srodowisko wymaga recznej diagnozy (python -m pip show mcp).")
            return 3
        # stdio serwera MCP dziedziczone 1:1 (stdout = protokol; nie dotykamy go)
        r = subprocess.run([python, str(server), *sys.argv[1:]])
        return r.returncode
    except KeyboardInterrupt:
        _err("Danaco Core CRS: przerwano przez uzytkownika (Ctrl+C).")
        return 130
    except Exception as exc:  # noqa: BLE001
        _err(f"BLAD KRYTYCZNY bootstrap: {type(exc).__name__}: {exc}")
        return 3


if __name__ == "__main__":
    sys.exit(main())
