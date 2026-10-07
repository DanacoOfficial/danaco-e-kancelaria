# -*- coding: utf-8 -*-
"""
Testy treści skilli na powierzchni pluginu — po CUTOVERZE 34→7 (F5).

Powierzchnię skillową stanowi 7 modułów zbiorczych Start–Renewal (start/akta/lexratio/
strategia/redakcja/flex/renewal). Komponentowe skille `danaco-*` zostały wycięte z
powierzchni (przeniesione do _USUNIETE_CUTOVER/); ich treść metodyczna żyje w skillach
składowych dostępnych przez odsyłacze `/danaco-*` w SKILL.md modułu oraz w kontraktach
YAML (wewnętrzne źródło). Tu sprawdzamy treść 7 „widocznych drzwi".
"""
from pathlib import Path
import pytest

from danaco_kontrakty import etapy_runtime as ER
from danaco_kontrakty import kontrakty as K

SKILLS = Path(__file__).resolve().parents[2] / "skills"
MODULY = list(ER.ETAPY_PIPELINE)
WSZYSTKIE = sorted([d.name for d in SKILLS.iterdir() if d.is_dir()])


def _txt(key):
    return (SKILLS / key / "SKILL.md").read_text(encoding="utf-8")


@pytest.mark.parametrize("key", WSZYSTKIE)
def test_skill_ma_frontmatter_i_dlugosc(key):
    t = _txt(key)
    assert t.startswith("---") and "name:" in t and "description:" in t
    assert len(t) > 300, f"{key} za krótki (szkic)"


def test_powierzchnia_to_tylko_7_modulow():
    """Strażnik cutoveru: na powierzchni skillowej jest dokładnie 7 modułów zbiorczych
    Start–Renewal — zero komponentowych `danaco-*`, zero `etap-*`."""
    assert WSZYSTKIE == sorted(MODULY)
    assert len(WSZYSTKIE) == 7


@pytest.mark.parametrize("key", MODULY)
def test_modul_ma_granice_pipeline_i_delegacje(key):
    """Moduł zbiorczy („widoczne drzwi"): blok granic narzędziowych, kolejność wykonania
    komponentów i wywołanie delegacji do orkiestratora."""
    t = _txt(key)
    assert "Granice" in t
    assert "Kolejność wykonania" in t
    assert "orchestrator_deleguj" in t or "orchestrator_etap" in t


@pytest.mark.parametrize("key", MODULY)
def test_modul_wymienia_komponenty_i_lextrace(key):
    """Moduł wymienia każdy swój komponent przez odsyłacz `/danaco-*` i pilnuje prowenancji
    (LEX_TRACE) — uczy CAŁEGO etapu z jednego miejsca."""
    t = _txt(key)
    assert "LEX_TRACE" in t or "lex_" in t
    for slug in K.MODULY_ZBIORCZE[key]["komponenty"]:
        assert f"/{slug}" in t, f"{key}: brak odsyłacza do /{slug}"


@pytest.mark.parametrize("key", MODULY)
def test_modul_niesie_artefakt_lub_tytul_etapu(key):
    """Moduł zawiera tytuł etapu (artefakt etapu z MODULY_ZBIORCZE)."""
    t = _txt(key)
    assert K.MODULY_ZBIORCZE[key]["tytul"] in t


@pytest.mark.parametrize("key", WSZYSTKIE)
def test_skill_wspomina_narzedzia_mcp(key):
    t = _txt(key)
    assert "`" in t  # zawiera nazwę narzędzia w backtickach


# ── Strażnik czystości binarnej (lekcja audytu 2026-06-12) ────────────────────
# Synchronizacja OneDrive dopisywała trailing-NUL do SKILL.md — pliki stawały się
# „binarne" dla grep/diff i części parserów. Żaden plik tekstowy pakietu nie może
# zawierać bajtu 0x00.

_KORZEN = Path(__file__).resolve().parents[2]
_TEKSTOWE = (".md", ".py", ".json", ".yml", ".yaml", ".toml", ".txt", ".ini")


def test_brak_bajtow_nul_w_plikach_tekstowych():
    skazone = []
    for p in _KORZEN.rglob("*"):
        if p.is_file() and p.suffix.lower() in _TEKSTOWE and ".danaco-venv" not in p.parts:
            if b"\x00" in p.read_bytes():
                skazone.append(str(p.relative_to(_KORZEN)))
    assert not skazone, f"Pliki z bajtem NUL (uszkodzenie zapisu/synchronizacji): {skazone}"
