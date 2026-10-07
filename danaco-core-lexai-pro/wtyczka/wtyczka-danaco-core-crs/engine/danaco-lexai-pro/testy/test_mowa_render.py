from danaco_mowa import mowa
from danaco_render import render


def test_mowa_koncowa_struktura():
    m = mowa.generuj_mowe_koncowa("cywilny", "powod", "Powód ma rację",
                                  [{"tytul": "Naruszenie art. 233 KPC"}],
                                  [{"nazwa": "Faktura 1/2026"}],
                                  [{"tresc": "wnoszę o zasądzenie kwoty"}])
    assert "sekcje" in m and m["rola_strony"] == "powod"
    assert isinstance(m["czas_calkowity_minuty"], str) and m["czas_calkowity_minuty"]


def test_plan_przesluchan():
    p = mowa.generuj_plan_przesluchan(
        [{"imie_nazwisko": "Jan K", "powolany_przez": "powod",
          "cel": "potwierdzenie", "fakty_kluczowe": ["zapłata"]}], "powod")
    assert isinstance(p, list) and len(p) == 1


def test_anti_cross():
    a = mowa.generuj_anti_cross("Anna N", ["była świadkiem zdarzenia"],
                                ["nie zna treści umowy"])
    assert isinstance(a, dict)


def test_render_audytoria_filtruja():
    raport = {"ocena": "zielony", "pewnosc": 0.82, "pvp": "wariant A",
              "argumenty": ["a1"], "hedging": ["być może"]}
    kanc = render.render_dla_kancelarii(raport)
    klient = render.render_dla_klienta(raport)
    sad = render.render_dla_sadu(raport)
    assert kanc["_audience"] == "kancelaria" and "pewnosc" in kanc
    assert klient["_audience"] == "klient" and "pewnosc" not in klient
    assert sad["_audience"] == "sad"


def test_render_klient_bez_zargonu():
    klient = render.render_dla_klienta({"pewnosc": 0.4, "pvp": "X", "strategia": "Y"})
    assert "pvp" not in klient and "strategia" not in klient
