"""
danaco_wspolne/log.py — fasada logowania (Danaco Core CRS Pro)
=============================================================

W produkcie prawniczym ślad decyzji (które bramki, jakie progi, jakie blokady)
ma wartość audytową, nie tylko diagnostyczną. Ta fasada daje jeden punkt
konfiguracji poziomu logów dla całego silnika, bez rozsypywania print().

ADAPTACJA (Pro): identyczny kontrakt jak w silniku v9, ale logi NIE idą na
stdout — serwer MCP komunikuje się z klientem po stdio, więc każdy bajt na
stdout psułby protokół. Logujemy na stderr.

Użycie:
    from danaco_wspolne.log import get_logger
    log = get_logger(__name__)
    log.info("Gate 3 PASS — pokrycie LEX %d/%d", faktyczna, prog)

Poziom: zmienna środowiskowa DANACO_LOG_LEVEL (domyślnie WARNING).
"""
from __future__ import annotations
import logging
import os
import sys

_SKONFIGUROWANO = False


def _konfiguruj() -> None:
    global _SKONFIGUROWANO
    if _SKONFIGUROWANO:
        return
    poziom = os.environ.get('DANACO_LOG_LEVEL', 'WARNING').upper()
    handler = logging.StreamHandler(sys.stderr)  # NIGDY stdout (kanał MCP)
    handler.setFormatter(logging.Formatter(
        '%(asctime)s [%(levelname)s] %(name)s: %(message)s',
        datefmt='%Y-%m-%dT%H:%M:%S',
    ))
    root = logging.getLogger('danaco')
    root.setLevel(getattr(logging, poziom, logging.WARNING))
    if not root.handlers:
        root.addHandler(handler)
    root.propagate = False
    _SKONFIGUROWANO = True


def get_logger(nazwa: str) -> logging.Logger:
    """Zwraca logger w przestrzeni 'danaco.*' z jednolitą konfiguracją."""
    _konfiguruj()
    krotka = nazwa.split('.')[-1] if nazwa else 'silnik'
    return logging.getLogger(f'danaco.{krotka}')
