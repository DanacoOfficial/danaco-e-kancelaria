# -*- coding: utf-8 -*-
"""
Testy F5 — asystent rozprawy: memorandum „na salę" (DanacoMowa).
Kompozycja istniejących generatorów: mowa końcowa + plan przesłuchań + bank ripost
+ mapa dowodów + przepisy pod ręką. Nie wprowadza nowej wiedzy prawnej.
"""
import sys
from pathlib import Path

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))

from danaco_mowa import mowa as M       # noqa: E402


# ── bank ripost ──────────────────────────────────────────────────────────────
def test_bank_ripost_gotowa_i_do_uzupelnienia():
    bank = M.bank_ripost([
        {"argument": "Brak wymagalności roszczenia", "riposta": "Wezwanie z 1.03 — wymagalne",
         "oparcie": "art. 455 KC"},
        "Zarzut przedawnienia",   # sam argument → do uzupełnienia
    ])
    assert bank[0]["status"] == "gotowa" and bank[0]["oparcie"] == "art. 455 KC"
    assert bank[1]["status"] == "do_uzupelnienia"
    assert "UZUPEŁNIENIA" in bank[1]["riposta"]


def test_bank_ripost_pusty():
    assert M.bank_ripost(None) == []
    assert M.bank_ripost([]) == []


# ── memorandum „na salę" ─────────────────────────────────────────────────────
def _memo():
    return M.memorandum_na_sale(
        rezim="cywilny", rola_strony="powod",
        teza_glowna="Pozwany nie wykonał zobowiązania.",
        zarzuty_glowne=[
            {"norma_prawna": "art. 471 KC", "argumentacja": "nienależyte wykonanie"},
            {"norma_prawna": "art. 471 KC", "argumentacja": "duplikat normy"},  # dedup
            {"norma_prawna": "art. 477 KC", "argumentacja": "zwłoka"},
        ],
        dowody_kluczowe=[{"doc_id": "D-1", "fakt": "zawarcie umowy", "teza": "T1"}],
        petitum=["zasądzenie 100 000 zł"],
        swiadkowie=[{"imie_nazwisko": "Jan Test", "powolany_przez": "powod",
                     "cel": "POTWIERDZENIE_FAKTU", "fakty_kluczowe": ["zawarcie umowy"]}],
        linia_przeciwnika=[{"argument": "Roszczenie przedawnione", "riposta": "Bieg przerwany 2.02"}],
    )


def test_memorandum_scala_wszystkie_sekcje():
    memo = _memo()
    assert memo["tryb"] == "na salę"
    for klucz in ("mowa_koncowa", "plan_przesluchan", "bank_ripost",
                  "mapa_dowodow", "przepisy_pod_reka"):
        assert klucz in memo
    # mowa końcowa ma 5 sekcji
    assert len(memo["mowa_koncowa"]["sekcje"]) == 5
    # plan przesłuchań dla 1 świadka
    assert len(memo["plan_przesluchan"]) == 1


def test_memorandum_przepisy_dedup_i_kolejnosc():
    memo = _memo()
    assert memo["przepisy_pod_reka"] == ["art. 471 KC", "art. 477 KC"]


def test_memorandum_mapa_dowodow():
    memo = _memo()
    assert memo["mapa_dowodow"][0]["doc_id"] == "D-1"
    assert memo["mapa_dowodow"][0]["fakt"] == "zawarcie umowy"


def test_memorandum_statystyki():
    memo = _memo()
    st = memo["statystyki"]
    assert st["ripost"] == 1 and st["ripost_gotowych"] == 1
    assert st["swiadkow"] == 1 and st["dowodow"] == 1 and st["przepisow"] == 2


def test_memorandum_bez_swiadkow_i_linii():
    memo = M.memorandum_na_sale("karny", "oskarzony", "Brak winy.", [], [], ["uniewinnienie"])
    assert memo["plan_przesluchan"] == [] and memo["bank_ripost"] == []
    assert memo["statystyki"]["swiadkow"] == 0
