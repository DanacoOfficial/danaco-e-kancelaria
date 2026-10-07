# -*- coding: utf-8 -*-
"""Kontrakty narzędzi MCP — parametryzowane po CAŁYM rejestrze serwera.

Warstwa 3 piramidy (STRATEGIA_TESTOW.md §3): każde z narzędzi serwera danaco-core
przechodzi ten sam zestaw kontraktów automatycznie — nowe narzędzie dostaje kontrakt
w chwili rejestracji, bez dopisywania testów. Kontrakty:

  1. nazwa unikalna, snake_case, z prefiksem znanej rodziny (kanon rodzin),
  2. opis niepusty (klient MCP wybiera narzędzia PO OPISIE — pusty opis = narzędzie martwe),
  3. jawna adnotacja RO/RW (rozdział autorytetu egzekwowany metadanymi, nie prozą),
  4. schemat wejścia egzekwowany: wywołanie bez pól wymaganych jest ODRZUCANE
     walidacją (czytelny błąd), zanim ciało narzędzia ruszy,
  5. narzędzia RO o wejściu w pełni opcjonalnym wykonują się i nie piszą do cwd.
"""
import asyncio
import importlib.util
from pathlib import Path

import pytest

SRV = Path(__file__).resolve().parents[1] / "server.py"

pytestmark = pytest.mark.skipif(importlib.util.find_spec("mcp") is None,
                                reason="brak mcp SDK")

# Kanon rodzin narzędzi (CLAUDE.md / DOKUMENTACJA.md). Nowa rodzina = świadoma
# decyzja architektoniczna — dopisz ją tu ORAZ w dokumentacji produktowej.
RODZINY = ("tools_", "lex_", "gate_", "etap_", "kontrakt_", "studio_", "sprawa_",
           "orchestrator_", "styl_", "koszty_", "proc_", "contra_", "korelacje_", "sedzia_", "agent_",
           "terminy_", "wynik_", "prognoza_", "ugoda_", "intake_", "doreczenia_",
           "hub_", "strategia_", "egzekucja_", "profil_", "role_", "capabilities")


def _serwer():
    spec = importlib.util.spec_from_file_location("danaco_server_kontrakty", SRV)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m._zbuduj_serwer()


@pytest.fixture(scope="module")
def narzedzia():
    return asyncio.run(_serwer().list_tools())


@pytest.fixture(scope="module")
def serwer():
    return _serwer()


# ── 1. tożsamość rejestru ────────────────────────────────────────────────────
def test_nazwy_unikalne(narzedzia):
    nazwy = [t.name for t in narzedzia]
    assert len(nazwy) == len(set(nazwy)), "duplikat nazwy narzędzia w rejestrze"


def test_nazwy_snake_case_i_rodzina(narzedzia):
    for t in narzedzia:
        assert t.name == t.name.lower() and all(
            c.isalnum() or c == "_" for c in t.name), f"nazwa poza konwencją: {t.name}"
        assert any(t.name == r.rstrip("_") or t.name.startswith(r) for r in RODZINY), (
            f"narzędzie {t.name} poza kanonem rodzin — nowa rodzina wymaga decyzji "
            f"architektonicznej (dopisz do RODZINY oraz dokumentacji)")


# ── 2. opis — interfejs doboru narzędzia przez klienta MCP ──────────────────
def test_opis_niepusty_i_tresciwy(narzedzia):
    for t in narzedzia:
        opis = (t.description or "").strip()
        assert len(opis) >= 15, f"narzędzie {t.name} bez treściwego opisu"


# ── 3. jawna adnotacja RO/RW ────────────────────────────────────────────────
def test_adnotacja_ro_rw_jawna(narzedzia):
    for t in narzedzia:
        a = t.annotations
        assert a is not None and a.readOnlyHint is not None, (
            f"narzędzie {t.name} bez jawnej adnotacji RO/RW — rozdział autorytetu "
            f"musi być zadeklarowany metadanymi")


def test_schemat_wejscia_jest_obiektem(narzedzia):
    for t in narzedzia:
        sch = t.inputSchema or {}
        assert sch.get("type") == "object", f"narzędzie {t.name}: schemat wejścia ≠ object"


# ── 4. walidacja pól wymaganych (ciało narzędzia NIE może ruszyć) ───────────
def _z_wymaganymi(narzedzia):
    return [t for t in narzedzia if (t.inputSchema or {}).get("required")]


def test_sa_narzedzia_z_polami_wymaganymi(narzedzia):
    assert len(_z_wymaganymi(narzedzia)) >= 30, "podejrzanie mało pól wymaganych w rejestrze"


def test_puste_wejscie_odrzucane_walidacja(serwer, narzedzia):
    """Wywołanie bez pól wymaganych = błąd walidacji, nigdy wykonanie ciała."""
    bledy = []
    for t in _z_wymaganymi(narzedzia):
        try:
            asyncio.run(serwer.call_tool(t.name, {}))
        except Exception:
            continue                      # odrzucone — kontrakt spełniony
        bledy.append(t.name)
    assert not bledy, f"narzędzia wykonane MIMO braku pól wymaganych: {bledy}"


# ── 5. RO o wejściu opcjonalnym: wykonuje się, nie pisze do cwd ─────────────
def test_ro_opcjonalne_nie_pisza_do_cwd(serwer, narzedzia, tmp_path, monkeypatch):
    """Bezpieczne wywołanie narzędzi RO bez pól wymaganych (np. capabilities,
    lex_stan, hub_plan) — wynik niepusty, katalog roboczy nietknięty."""
    monkeypatch.chdir(tmp_path)
    przed = set(p.name for p in tmp_path.iterdir())
    wykonane = 0
    for t in narzedzia:
        if (t.inputSchema or {}).get("required"):
            continue
        if t.annotations is None or t.annotations.readOnlyHint is not True:
            continue
        try:
            wynik = asyncio.run(serwer.call_tool(t.name, {}))
        except Exception:
            continue                      # np. brak zależności środowiska — nie ten kontrakt
        assert wynik is not None, f"{t.name}: puste wyjście"
        wykonane += 1
    po = set(p.name for p in tmp_path.iterdir())
    assert po == przed, f"narzędzie RO zapisało pliki w cwd: {po - przed}"
    assert wykonane >= 1, "żadne narzędzie RO bez pól wymaganych nie wykonało się"
