# -*- coding: utf-8 -*-
"""
E2E — scenariusze uzupełniające złotą ścieżkę (STRATEGIA_TESTOW.md §3.4).

Złota ścieżka (test_e2e_zlota_sciezka) dowodzi, że system działa, gdy wszystko
gra. Te cztery scenariusze dowodzą, że system działa, gdy NIE gra:

  1. ścieżka odmowy   — cytat bez prowenancji ⇒ audyt ZABLOKOWANE, blokada
                        krytyczna otwarta, werdykt utrwalony w rejestrze;
  2. wątek wpadkowy   — podsprawa dziedziczy metrykę i graf (migawka read-only),
                        pisze własnym strumieniem, izolacja od sprawy głównej;
  3. delta w toku     — drugi dopływ materiału liczony WYŁĄCZNIE od znacznika,
                        nie od zera (kontrakt inicjatora „Danaco Aktualizacja");
  4. degradacja LEX   — brak/pusta baza ⇒ jawna odmowa (wyjątek), nigdy cicho
                        utworzona pusta baza ani zmyślona treść przepisu
                        (rdzeń antyhalucynacyjny).
"""
import sys
from pathlib import Path

import pytest

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "danaco_rejestr"))

from rejestr import DanacoRejestr             # noqa: E402
from danaco_audit import gate                  # noqa: E402

SYG = "I C 200/26"
METRYKA = {"rezim": "cywilny", "profil": "pozew", "rola": "powod",
           "wartosc_przedmiotu_sporu": 50000}


def _sprawa(katalog) -> DanacoRejestr:
    r = DanacoRejestr(str(katalog), SYG)
    r.init(metryka=dict(METRYKA))
    return r


# ── 1. ścieżka odmowy — audyt blokuje pismo, system tego nie maskuje ─────────
def test_cytat_bez_prowenancji_blokuje(tmp_path):
    """Cytat orzeczenia BEZ śladu LEX_TRACE = bramka 3 (prowenancja) otwiera
    blokadę. Werdykt nie może brzmieć DOPUSZCZONE — system fail-closed."""
    kat = tmp_path / "sprawa"
    r = _sprawa(kat)
    r.zapisz_sekcje("cytaty", [{
        "sygnatura": "II CSK 999/99",          # sygnatura bez pokrycia w LEX_TRACE
        "teza_pisma": "Rzekoma teza bez źródła w bazie",
    }], etap="DanacoLex")

    rap = gate.uruchom(str(kat), SYG, ktore=[0, 2, 3])
    bramki = {b["gate"]: b for b in rap["bramki"]}
    assert bramki[3]["status"] == "FAIL", "bramka prowenancji przepuściła cytat bez śladu"
    assert rap["werdykt"] != "DOPUSZCZONE"
    assert rap["blokady_krytyczne"] >= 1 or rap["werdykt"] == "ZABLOKOWANE", (
        f"cytat bez prowenancji nie otworzył blokady: werdykt={rap['werdykt']}, "
        f"blokady={rap['blokady_krytyczne']}")

    # werdykt utrwalony — rejestr jest jedynym źródłem prawdy także o odmowie
    audyt = DanacoRejestr(str(kat), SYG).odczytaj_sekcje("audyt")
    assert isinstance(audyt, dict) and audyt.get("werdykt") == rap["werdykt"]


# ── 2. wątek wpadkowy — dziedziczenie + izolacja ─────────────────────────────
def test_watek_wpadkowy_dziedziczy_i_izoluje(tmp_path):
    kat = tmp_path / "sprawa"
    r = _sprawa(kat)
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    r.dodaj_wezel("D1", "dowod")
    r.dodaj_krawedz("D1", "F1", "udowadnia")

    sub = r.utworz_watek("zazalenie")

    # dziedziczenie: metryka sprawy głównej + migawka grafu
    proj_sub = sub.projekcja()
    assert proj_sub["watek"] == "zazalenie"
    assert proj_sub["metryka"]["rezim"] == "cywilny"
    idx_sub = sub._wczytaj_index()
    assert idx_sub.get("sprawa_glowna") == SYG
    assert len(idx_sub.get("dziedziczony_graf", {}).get("wezly", {})) == 2

    # izolacja zapisu: sekcja w wątku NIE pojawia się w projekcji sprawy głównej
    sub.zapisz_sekcje("zarzuty", [{"id": "Z1", "tresc": "naruszenie art. 394 KPC"}],
                      etap="DanacoZarzuty")
    assert "zarzuty" in sub.projekcja()["sekcje"]
    assert "zarzuty" not in DanacoRejestr(str(kat), SYG).projekcja()["sekcje"]

    # izolacja grafu: węzeł dopisany w wątku nie zmienia grafu sprawy głównej
    sub.dodaj_wezel("N9", "norma", akt="KPC", numer="394")
    assert DanacoRejestr(str(kat), SYG).projekcja()["graf"]["wezly"] == 2

    # kronika obu strumieni odnotowała utworzenie wątku
    assert "WATEK_UTWORZONY" in {w["zdarzenie"] for w in sub.odczytaj_log()}
    assert "WATEK_DODANY" in {w["zdarzenie"] for w in r.odczytaj_log()}


# ── 3. sprawa w toku — analiza na delcie, nie od zera ────────────────────────
def test_delta_liczy_tylko_nowy_material(tmp_path):
    kat = tmp_path / "sprawa"
    r = _sprawa(kat)
    r.zapisz_sekcje("fakty", [{"id": "F1", "tresc": "umowa z 1.02.2026"}],
                    etap="DanacoDiagnostic")

    znacznik = r.odczytaj_log()[-1]["ts"]          # stan po pierwszym przebiegu

    # Znacznik czasu kroniki ma rozdzielczość sekundową, a filtr delty jest
    # ostry (ts > od) — zdarzenia z TEJ SAMEJ sekundy co znacznik nie wchodzą
    # do delty. W realnym użyciu dopływ materiału następuje po dniach; w teście
    # wymuszamy przejście do następnej sekundy.
    import time
    time.sleep(1.05)

    # dopływ nowego materiału (wariant 1c routera: sprawa w toku)
    r.zapisz_sekcje("fakty", [{"id": "F1", "tresc": "umowa z 1.02.2026"},
                              {"id": "F2", "tresc": "wezwanie do zapłaty 1.05.2026"}],
                    etap="DanacoDiagnostic")
    r.dopisz_log("NOWY_DOKUMENT", etap="DanacoUpdate",
                 szczegoly={"plik": "wezwanie.pdf"})

    delta = r.diff(od=znacznik)
    assert delta["od"] == znacznik
    assert delta["liczba_zdarzen"] == len(delta["zdarzenia"]) >= 2
    zdarzenia = {w["zdarzenie"] for w in delta["zdarzenia"]}
    assert "NOWY_DOKUMENT" in zdarzenia
    # nic sprzed znacznika nie przecieka do delty:
    assert all(w["ts"] > znacznik for w in delta["zdarzenia"]), \
        "delta zawiera zdarzenia sprzed znacznika — analiza ruszyłaby od zera"


# ── 4. degradacja — brak bazy LEX = jawna odmowa, nie zmyślona treść ─────────
def test_brak_lex_db_jawna_odmowa(tmp_path):
    """Rdzeń antyhalucynacyjny: nieistniejąca/pusta baza NIE otwiera się cicho
    (sqlite tworzyłby pusty plik = maskowanie braku), tylko odmawia wyjątkiem.
    Stanowisko prawne bez bazy nie ma prawa powstać."""
    sys.path.insert(0, str(_LEXAI.parent / "danaco-lex"))
    from lex_query import LexNavigator

    with pytest.raises(FileNotFoundError):
        LexNavigator(str(tmp_path / "nie_istnieje.db"))

    pusta = tmp_path / "pusta.db"
    pusta.touch()                                   # plik 0 bajtów ≠ baza
    with pytest.raises(FileNotFoundError):
        LexNavigator(str(pusta))

    # odmowa nie zostawia śladu ubocznego: sqlite nie utworzył pliku bazy
    assert not (tmp_path / "nie_istnieje.db").exists()
