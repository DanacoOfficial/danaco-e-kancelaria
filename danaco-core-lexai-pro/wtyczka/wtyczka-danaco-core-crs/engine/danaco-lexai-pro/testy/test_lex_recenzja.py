# -*- coding: utf-8 -*-
"""
Testy regresyjne recenzji pełnego pluginu (2026-06-10) — dwa krytyki LEX + utwardzenia:

  1. LEX_TRACE przeciekał między sprawami: nawigator jest singletonem procesu serwera,
     a `_wepnij_trace` zrzucał CAŁĄ jego listę do każdej sprawy (+ duplikacja przy
     kolejnych zapisach). Teraz: zapis DELTY od pozycji startowej narzędzia, adnotacja
     `sygnatura_sprawy`, deduplikacja w `dopisz_lex_trace`.
  2. `lex_szukaj` wysypywał się błędem składni FTS5 na naturalnych frazach prawniczych
     («art. 286 § 1 k.k.», «IV CSK 402/09») — kropka/ukośnik to składnia FTS5.
  3. Nawigator otwiera bazę READ-ONLY i nie tworzy pustego pliku; po rozpakowaniu
     lex.db.xz serwer liczy SHA-256 vs MANIFEST.json + PRAGMA quick_check.
  4. bootstrap.py — one-click start bez ręcznego pip install.
"""
import importlib.util
import json
import lzma
import sqlite3
import sys
from pathlib import Path

import pytest

_SRV = Path(__file__).resolve().parents[1]
_KORZEN = _SRV.parent
sys.path.insert(0, str(_SRV))
sys.path.insert(0, str(_SRV / "danaco_rejestr"))
sys.path.insert(0, str(_KORZEN / "danaco-lex"))

from rejestr import DanacoRejestr  # noqa: E402

LEX_DB = _KORZEN / "danaco-lex" / "lex.db"

_SERVER_MOD = None


def _server():
    """Moduł server.py załadowany raz na plik testowy (import jest kosztowny)."""
    global _SERVER_MOD
    if _SERVER_MOD is None:
        spec = importlib.util.spec_from_file_location(
            "danaco_server_recenzja", _SRV / "server.py")
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        _SERVER_MOD = m
    return _SERVER_MOD


# ── 1a. deduplikacja dopisz_lex_trace (bez bazy) ─────────────────────────────

def _wpis(metoda, argument, ms=1):
    return {"metoda": metoda, "argument": argument, "warstwa": "dokladna",
            "liczba": 1, "zrodla": [argument], "ms": ms}


def _trace_z(katalog, sygnatura) -> list:
    """lex_trace to klucz TOP-LEVEL .danaco-index (nie sekcja)."""
    return DanacoRejestr(str(katalog), sygnatura)._wczytaj_index()["lex_trace"]


def test_dopisz_lex_trace_deduplikuje(tmp_path):
    r = DanacoRejestr(str(tmp_path), "I C 1/26")
    r.init(metryka={"rezim": "cywilny"})
    r.dopisz_lex_trace([_wpis("pokaz_artykul", "KPC:126"), _wpis("wzmocnij", "KC:415")])
    # ponowny zrzut tych samych wpisów (inne ms — pole czasu nie różnicuje wpisu)
    r.dopisz_lex_trace([_wpis("pokaz_artykul", "KPC:126", ms=99)])
    trace = _trace_z(tmp_path, "I C 1/26")
    assert len(trace) == 2, f"duplikacja śladu: {trace}"
    # nowy, faktycznie inny wpis nadal wchodzi
    r.dopisz_lex_trace([_wpis("pokaz_artykul", "KK:286")])
    assert len(_trace_z(tmp_path, "I C 1/26")) == 3


# ── 1b. izolacja śladu per sprawa — scenariusz przecieku A→B z recenzji ──────
# DOSTOSOWANO (faza 1 to-be §5.3): test zakładał wprost globalny lex_trace
# nawigatora (delta po indeksie `od`). Mechanizm zastąpiony buforem LexTrace
# per sprawa (server._trace_sprawy) — nawigator nie nosi już śladu; scenariusz
# recenzji (brak przecieku A→B, brak duplikacji) sprawdzany na nowym API.

def _wpis_trace(metoda, argument):
    from lex_query import WpisTrace
    return WpisTrace(metoda, argument, "dokladna", 1, [argument], 1)


def test_wepnij_trace_delta_nie_przecieka_miedzy_sprawami(tmp_path):
    m = _server()
    a_dir, b_dir = tmp_path / "A", tmp_path / "B"
    a_dir.mkdir(); b_dir.mkdir()
    DanacoRejestr(str(a_dir), "A/1").init(metryka={"rezim": "cywilny"})
    DanacoRejestr(str(b_dir), "B/2").init(metryka={"rezim": "cywilny"})

    # sprawa A: narzędzie dokłada KPC:126 do śladu SPRAWY A
    tr_a = m._trace_sprawy(str(a_dir))
    tr_a.dopisz(_wpis_trace("pokaz_artykul", "KPC:126"))
    m._wepnij_trace(str(a_dir), "A/1", tr_a)

    # sprawa B: ten sam proces/nawigator, własny bufor — tylko KC:415
    tr_b = m._trace_sprawy(str(b_dir))
    tr_b.dopisz(_wpis_trace("pokaz_artykul", "KC:415"))
    m._wepnij_trace(str(b_dir), "B/2", tr_b)

    zapis_a = _trace_z(a_dir, "A/1")
    zapis_b = _trace_z(b_dir, "B/2")
    assert [w["argument"] for w in zapis_a] == ["KPC:126"]
    assert [w["argument"] for w in zapis_b] == ["KC:415"], \
        f"sprawa B dostała ślad sprawy A: {zapis_b}"
    assert zapis_b[0]["sygnatura_sprawy"] == "B/2"

    # ponowny zapis w sprawie B (np. drugie narzędzie bez nowych wywołań) — bez duplikacji
    m._wepnij_trace(str(b_dir), "B/2", tr_b)
    argumenty = [w["argument"] for w in _trace_z(b_dir, "B/2")]
    assert argumenty.count("KC:415") == 1


# ── 2. sanityzacja FTS5 ──────────────────────────────────────────────────────

def test_bezpieczne_fts_tokenizuje_interpunkcje():
    import lex_query as LQ
    assert LQ._bezpieczne_fts("art. 286 § 1 k.k.") == '"art" AND "286" AND "1" AND "k" AND "k"'
    assert LQ._bezpieczne_fts("IV CSK 402/09") == '"iv" AND "csk" AND "402" AND "09"'
    assert LQ._bezpieczne_fts("...") == '""'


_FRAZY_PRAWNICZE = ["art. 126 kpc", "art. 286 § 1 kk", "IV CSK 402/09",
                    "II AKa 16/13", "k.p.c.", "k.c."]


@pytest.mark.skipif(not LEX_DB.exists(), reason="lex.db niedostępny")
@pytest.mark.parametrize("fraza", _FRAZY_PRAWNICZE)
def test_szukaj_tekst_nie_wysypuje_sie_na_frazach_prawniczych(nav, fraza):
    wynik = nav.szukaj_tekst(fraza, "orzeczenie", 3)
    assert isinstance(wynik, list)


@pytest.mark.skipif(not LEX_DB.exists(), reason="lex.db niedostępny")
def test_szukaj_hybrydowy_i_linie_z_interpunkcja(nav):
    w = nav.szukaj("art. 415 k.c.", "orzeczenie", 3)
    assert "tekstowo" in w and "_blad" not in w
    assert isinstance(nav.znajdz_linie("IV CSK 402/09", 3), list)


# ── 3a. nawigator read-only, bez tworzenia pustej bazy ───────────────────────

def test_navigator_brak_pliku_to_jawny_blad(tmp_path):
    from lex_query import LexNavigator
    brak = tmp_path / "nie_ma.db"
    with pytest.raises(FileNotFoundError):
        LexNavigator(str(brak))
    assert not brak.exists(), "konstruktor utworzył pusty plik bazy"


def test_navigator_otwiera_baze_tylko_do_odczytu(tmp_path):
    from lex_query import LexNavigator
    db = tmp_path / "mini.db"
    con = sqlite3.connect(str(db))
    con.execute("CREATE TABLE proba(a)")
    con.commit(); con.close()
    nav = LexNavigator(str(db))
    with pytest.raises(sqlite3.OperationalError):
        nav.con.execute("INSERT INTO proba VALUES (1)")
    nav.close()


# ── 3b. weryfikacja integralności po rozpakowaniu lex.db.xz ──────────────────

def _mini_sqlite_bytes(tmp_path) -> bytes:
    p = tmp_path / "_src.db"
    con = sqlite3.connect(str(p))
    con.execute("CREATE TABLE akty(a)")
    con.commit(); con.close()
    return p.read_bytes()


def _przygotuj_xz(tmp_path, dane: bytes) -> Path:
    db = tmp_path / "lex.db"
    (tmp_path / "lex.db.xz").write_bytes(lzma.compress(dane))
    return db


def test_zapewnij_lex_db_odrzuca_zly_hash(tmp_path):
    m = _server()
    dane = _mini_sqlite_bytes(tmp_path)
    db = _przygotuj_xz(tmp_path, dane)
    (tmp_path / "MANIFEST.json").write_text(json.dumps(
        {"pliki": {"lex.db": {"sha256": "0" * 64, "bajty": len(dane)}}}),
        encoding="utf-8")
    assert m._zapewnij_lex_db(db) is False
    assert not db.exists(), "baza o złym hashu nie może zostać na dysku"


def test_zapewnij_lex_db_przyjmuje_dobry_hash(tmp_path):
    import hashlib
    m = _server()
    dane = _mini_sqlite_bytes(tmp_path)
    db = _przygotuj_xz(tmp_path, dane)
    (tmp_path / "MANIFEST.json").write_text(json.dumps(
        {"pliki": {"lex.db": {"sha256": hashlib.sha256(dane).hexdigest(),
                              "bajty": len(dane)}}}), encoding="utf-8")
    assert m._zapewnij_lex_db(db) is True
    assert db.exists() and db.stat().st_size == len(dane)


def test_zapewnij_lex_db_bez_manifestu_quick_check(tmp_path):
    """Bez MANIFEST.json zostaje PRAGMA quick_check — poprawna baza przechodzi,
    śmieci (nie-SQLite) są odrzucane i usuwane."""
    m = _server()
    db_ok = _przygotuj_xz(tmp_path, _mini_sqlite_bytes(tmp_path))
    assert m._zapewnij_lex_db(db_ok) is True
    db_ok.unlink()
    (tmp_path / "lex.db.xz").write_bytes(lzma.compress(b"to nie jest sqlite"))
    assert m._zapewnij_lex_db(tmp_path / "lex.db") is False
    assert not (tmp_path / "lex.db").exists()


# ── 4. bootstrap one-click ───────────────────────────────────────────────────

def test_bootstrap_importowalny_i_kompletny():
    spec = importlib.util.spec_from_file_location("danaco_bootstrap", _KORZEN / "bootstrap.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)   # import bez efektów ubocznych
    assert m._SERVER.name == "server.py" and m._WYMAGANIA.name == "requirements.txt"
    assert ".danaco-venv" in str(m._python_venv())


def test_mcp_json_serwer_zdalny_http():
    # Po migracji GEN3 domyslny transport to stdio-lokalny (.mcp.json w KORZENIU
    # pluginu — bootstrap stawia venv + lex.db). Wariant ZDALNY HUB/VPS po HTTP
    # zyje osobno w .mcp.http.json (aktywacja: skopiuj jako .mcp.json). INTENCJA
    # testu bez zmian: wariant HTTP celuje w mcp.danaco-core.pl.
    korzen_pluginu = _KORZEN.parent
    http_cfg_path = korzen_pluginu / ".mcp.http.json"
    assert http_cfg_path.is_file(), f"brak wariantu HTTP: {http_cfg_path}"
    srv = json.loads(http_cfg_path.read_text(encoding="utf-8"))["mcpServers"]["danaco-core"]
    assert srv["type"] == "http", "wariant HTTP danaco-core działa po zdalnym transporcie HTTP"
    assert "mcp.danaco-core.pl" in srv["url"], "wariant HTTP musi celowac w mcp.danaco-core.pl"


def test_server_modul_importowalny_returns_mcp_lub_none():
    """server.py musi być importowalny także bez SDK mcp (czytelny komunikat,
    nie traceback) — tu sprawdzamy kontrakt: atrybut `mcp` istnieje (obiekt albo None)."""
    m = _server()
    assert hasattr(m, "mcp")
    assert hasattr(m, "_serwer_albo_none")
