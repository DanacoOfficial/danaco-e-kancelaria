import pytest
from danaco_index.index import DanacoIndex
from danaco_draft import draft as D

T = ("Sąd I instancji naruszył art. 233 § 1 KPC, dokonując dowolnej zamiast "
     "swobodnej oceny dowodu z dokumentu; por. wyrok SN I CSK 234/22 akcentujący "
     "ten standard oceny dowodów w postępowaniu cywilnym.")


def _sprawa(tmp):
    syg = "I C 1/26"
    idx = DanacoIndex(str(tmp), syg)
    idx.save("naglowek_sprawy", {"sad": "SO", "sygnatura": syg, "powod": "A", "pozwany": "B"})
    idx.save("material_do_pisma", {"fakty": ["x"], "dowody": ["y"]})
    idx.save("strategia_zatwierdzona", {"wariant": "A"})
    return syg


def _komp(syg):
    return {"oznaczenie_sadu": "SA Katowice", "sygnatura": syg,
            "strony": "A / B", "oznaczenie_pisma": "APELACJA"}


def _uzas():
    return [{"tytul": "Stan faktyczny", "tresc": T},
            {"tytul": "Zarzuty", "tresc": T},
            {"tytul": "Wnioski", "tresc": T}]


def test_draft_poprawny(tmp_path):
    syg = _sprawa(tmp_path)
    res = D.uruchom_draft(str(tmp_path), syg, "apelacja", _komp(syg),
                          [{"tresc": "wnoszę o zmianę wyroku w całości"}], _uzas())
    assert res["ok"] is True
    assert res["profil_pisma"] == "apelacja"
    sek = DanacoIndex(str(tmp_path), syg).load_all()
    assert "draft_pisma" in sek and "bramka4_wstepna" in sek


def test_draft_profil_niepoprawny(tmp_path):
    syg = _sprawa(tmp_path)
    with pytest.raises(D.DraftError):
        D.uruchom_draft(str(tmp_path), syg, "marsjanskie", _komp(syg),
                        [{"tresc": "wnoszę o cokolwiek istotnego"}], _uzas())


def test_draft_uzasadnienie_za_krotkie(tmp_path):
    syg = _sprawa(tmp_path)
    uz = [{"tytul": "A", "tresc": "za krótko"},
          {"tytul": "B", "tresc": "za krótko"},
          {"tytul": "C", "tresc": "za krótko"}]
    with pytest.raises(D.DraftError):
        D.uruchom_draft(str(tmp_path), syg, "apelacja", _komp(syg),
                        [{"tresc": "wnoszę o zmianę wyroku w całości"}], uz)


def test_draft_petitum_puste(tmp_path):
    syg = _sprawa(tmp_path)
    with pytest.raises(D.DraftError):
        D.uruchom_draft(str(tmp_path), syg, "apelacja", _komp(syg), [], _uzas())


def test_dozwolone_profile_komplet():
    assert "apelacja" in D.DOZWOLONE_PROFILE and "pozew" in D.DOZWOLONE_PROFILE
    assert len(D.DOZWOLONE_PROFILE) == 11
