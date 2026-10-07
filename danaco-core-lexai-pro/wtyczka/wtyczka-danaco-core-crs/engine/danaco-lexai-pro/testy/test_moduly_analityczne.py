"""Regresja: 10 przeniesionych modułów analitycznych — import + kluczowe API."""
import importlib
import pytest

MODULY = {
    "danaco_zarzuty.zarzuty": ["uruchom_zarzuty", "waliduj_zarzut"],
    "danaco_koszty.koszty": ["oblicz_oplate_cywilna", "oblicz_oplate_karna", "oblicz_dla_sprawy"],
    "danaco_egzekucja.egzekucja": ["oblicz_oplate_komornicza", "generuj_wniosek_egzekucyjny"],
    "danaco_strategia.strategia": ["generuj_strategie_pelna", "oblicz_kosztorys", "generuj_plan_pism"],
    "danaco_intake.intake": ["wykryj_rodzaj", "przygotuj_dokument"],
    "danaco_proc.proc": ["ustal_wlasciwosc_rzeczowa", "ustal_wlasciwosc_miejscowa"],
    "danaco_ratio.ratio": ["waliduj_subsumpcje", "waliduj_pvp", "waliduj_macierz_ryzyka"],
    "danaco_contra.contra": ["uruchom_contra", "szkielet_kontrargumentow"],
}


@pytest.mark.parametrize("mod,funkcje", list(MODULY.items()), ids=list(MODULY))
def test_modul_importuje_i_ma_api(mod, funkcje):
    m = importlib.import_module(mod)
    for fn in funkcje:
        assert hasattr(m, fn), f"{mod}: brak funkcji {fn}"
        assert callable(getattr(m, fn))


def test_koszty_oplata_stosunkowa():
    from danaco_koszty import koszty
    assert koszty.oblicz_oplate_cywilna(100000, "pozew")["oplata_pln"] == 5000.0


def test_proc_wlasciwosc_szczebel():
    from danaco_proc import proc
    assert proc.ustal_wlasciwosc_rzeczowa("cywilny", "pozew", 100000)["szczebel"] == "SR"


def test_contra_szkielet_ile():
    from danaco_contra import contra
    szk = contra.szkielet_kontrargumentow({"norma_prawna": "art. 286 KK", "przedmiot": "x"}, 3)
    assert len(szk) == 3


def test_strategia_kosztorys_pozycje():
    from danaco_strategia import strategia
    k = strategia.oblicz_kosztorys("cywilny", "pozew", 100000)
    assert "pozycje" in k and "suma_min" in k
