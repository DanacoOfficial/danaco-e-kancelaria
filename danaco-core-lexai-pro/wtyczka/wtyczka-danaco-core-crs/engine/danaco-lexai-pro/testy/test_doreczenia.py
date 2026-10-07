# -*- coding: utf-8 -*-
"""
Testy F6 — interfejs doręczeń i e-składania (Doręczyciel / DanacoDoreczenia).
Warstwa wyjściowa: pakiet do kanału elektronicznego + rejestr doręczeń wiązany z
magistralą terminów. Zakres ograniczony do przygotowania — podpis/wysyłka to człowiek.
"""
import sys
from pathlib import Path

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "danaco_rejestr"))

from danaco_egzekucja import doreczenia as D      # noqa: E402
from danaco_agenci import rejestr_agentow as RA    # noqa: E402
from rejestr import DanacoRejestr                  # noqa: E402


# ── rejestracja agenta (struktura agentowa) ──────────────────────────────────
def test_agent_doreczyciel_w_rejestrze():
    a = RA.agent("DanacoDoreczenia")
    assert not a.get("_brak")
    assert a["lacina"] == "Apparitor" and a["skill"] == "danaco-doreczenia"
    assert "DanacoDoreczenia" in RA.wszystkie_komponenty()


# ── pakiet doręczeniowy ──────────────────────────────────────────────────────
def test_pakiet_kanaly_maja_checkliste():
    for kanal in ("e-doreczenia", "portal_informacyjny", "epu"):
        p = D.przygotuj_pakiet("apelacja", kanal, "SO Warszawa")
        assert p["kanal"] == kanal
        assert len(p["checklista"]) >= 3
        assert p["gotowe_do_zlozenia"] is False   # potwierdza człowiek


def test_pakiet_nieznany_kanal():
    p = D.przygotuj_pakiet("pozew", "faks", "X")
    assert p.get("_brak") is True and "epu" in p["dostepne"]


def test_pakiet_nie_sklada_pisma():
    p = D.przygotuj_pakiet("pozew", "epu", "e-Sąd")
    assert "człowiek" in p["uwaga"].lower()


# ── rejestr doręczeń ─────────────────────────────────────────────────────────
def test_zarejestruj_doreczenie_bez_terminu(tmp_path):
    kat = str(tmp_path / "S")
    out = D.zarejestruj_doreczenie(kat, "I C 1/25",
        {"pismo": "pozew", "kanal": "epu", "kierunek": "wychodzace",
         "adresat": "e-Sąd", "data_doreczenia": "2026-06-01"})
    assert out["termin"] is None and out["liczba_w_sprawie"] == 1
    rej = DanacoRejestr(kat, "I C 1/25")
    assert len(rej.odczytaj_sekcje("doreczenia")) == 1
    assert any(w["zdarzenie"] == "DORECZENIE_ZAREJESTROWANE" for w in rej.odczytaj_log())


def test_doreczenie_uruchamia_termin(tmp_path):
    kat = str(tmp_path / "S")
    out = D.zarejestruj_doreczenie(kat, "I C 2/25",
        {"pismo": "wyrok z uzasadnieniem", "kanal": "portal_informacyjny",
         "kierunek": "przychodzace", "adresat": "pełnomocnik", "data_doreczenia": "2026-06-01"},
        termin={"nazwa": "apelacja", "profil": "apelacja", "rezim": "cywilny",
                "termin_dni": 14, "podstawa": "art. 369 KPC"})
    assert out["termin"] is not None
    assert out["termin"]["data_uplywu"] == "2026-06-15"   # 1.06 + 14 dni
    # termin zapisany w magistrali (sekcja 'terminy')
    rej = DanacoRejestr(kat, "I C 2/25")
    assert rej.odczytaj_sekcje("terminy")


def test_doreczenie_normalizuje_kierunek_i_kanal(tmp_path):
    kat = str(tmp_path / "S")
    out = D.zarejestruj_doreczenie(kat, "I C 3/25",
        {"pismo": "apelacja", "kanal": "Portal_Informacyjny", "adresat": "SA"})
    assert out["doreczenie"]["kanal"] == "portal_informacyjny"
    assert out["doreczenie"]["kierunek"] == "wychodzace"   # domyślnie
