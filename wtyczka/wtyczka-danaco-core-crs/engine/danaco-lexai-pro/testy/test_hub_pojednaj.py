# -*- coding: utf-8 -*-
"""Testy fazy 5 (to-be §8.3): pojednanie stanu (reconciliation) most↔vault.

`pojednaj_stan` porównuje odcisk {zaktualizowano, wersja_sekcji} każdej sprawy
z odciskiem `sync_zrodlo` utrwalonym w vault przy ostatnim syncu i dosyła
brakujące delty — pojedynczy nieudany sync to opóźnienie, nie utrata stanu."""
import json

from danaco_most import skrzynka as S
from rejestr import DanacoRejestr


def _vault(tmp_path, *foldery_syg):
    v = {"_meta": {"wersja_indeksu": "2.0"},
         "cases": [{"folder": f, "sygnatura": s, "klient": "X"}
                   for f, s in foldery_syg]}
    p = tmp_path / "vault.json"
    p.write_text(json.dumps(v, ensure_ascii=False), encoding="utf-8")
    return p


def _sprawa(case_dir, syg, terminy=True):
    r = DanacoRejestr(case_dir, syg)
    r.init(metryka={"rezim": "cywilny"})
    if terminy:
        r.zapisz_sekcje("terminy", [{"nazwa": "apelacja",
                                     "uplywa_dnia_roboczego": "2026-08-01"}],
                        etap="DanacoTerminy")
    return r


def test_pojednaj_dosyla_sprawe_zmieniona_poza_synciem(tmp_path):
    """Sprawa ma stan (sekcja 'terminy'), a vault nigdy nie widział syncu —
    pojednanie dosyła deltę i utrwala odcisk `sync_zrodlo`."""
    case_folder, syg = "Sprawa P", "I C 100/26"
    _sprawa(tmp_path / case_folder, syg)
    vault = _vault(tmp_path, (case_folder, syg))
    rap = S.pojednaj_stan(vault, tmp_path)
    assert rap["ok"] and rap["sprawdzono"] == 1
    assert [d["folder"] for d in rap["doslano"]] == [case_folder]
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    assert case["terminy"][0]["nazwa"] == "apelacja"
    assert case["sync_zrodlo"]["wersja_sekcji"]["terminy"] == 1


def test_pojednaj_vault_aktualny_pomija(tmp_path):
    """Po udanym syncu odciski się zgadzają — pojednanie NIC nie dosyła
    (i nie podbija jałowo `zaktualizowano` w vault)."""
    case_folder, syg = "Sprawa A", "I C 101/26"
    _sprawa(tmp_path / case_folder, syg)
    vault = _vault(tmp_path, (case_folder, syg))
    assert S.sync_vault(vault, tmp_path, case_folder, syg)["ok"]
    przed = vault.read_text(encoding="utf-8")
    rap = S.pojednaj_stan(vault, tmp_path)
    assert rap["ok"] and rap["doslano"] == []
    assert [p["powod"] for p in rap["pominieto"]] == ["AKTUALNY"]
    assert vault.read_text(encoding="utf-8") == przed


def test_pojednaj_wykrywa_zmiane_po_syncu(tmp_path):
    """Zmiana sprawy PO ostatnim syncu (np. sync padł na VAULT_ZABLOKOWANY albo
    sekcję zapisał inny proces) — odcisk się rozjeżdża, delta zostaje dosłana."""
    case_folder, syg = "Sprawa D", "I C 102/26"
    r = _sprawa(tmp_path / case_folder, syg)
    vault = _vault(tmp_path, (case_folder, syg))
    assert S.sync_vault(vault, tmp_path, case_folder, syg)["ok"]
    r.zapisz_sekcje("terminy", [{"nazwa": "zazalenie",
                                 "uplywa_dnia_roboczego": "2026-07-01"}],
                    etap="DanacoTerminy")          # zmiana poza synciem
    rap = S.pojednaj_stan(vault, tmp_path)
    assert [d["folder"] for d in rap["doslano"]] == [case_folder]
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    assert case["terminy"][0]["nazwa"] == "zazalenie"
    assert case["sync_zrodlo"]["wersja_sekcji"]["terminy"] == 2


def test_pojednaj_brak_indexu_pomija(tmp_path):
    vault = _vault(tmp_path, ("Folder Bez Sprawy", "I C 103/26"))
    rap = S.pojednaj_stan(vault, tmp_path)
    assert rap["ok"] and rap["doslano"] == [] and rap["bledy"] == []
    assert [p["powod"] for p in rap["pominieto"]] == ["BRAK_INDEXU"]


def test_pojednaj_portfel_mieszany(tmp_path):
    """Trzy sprawy: zmieniona (dosłana), aktualna (pominięta), bez indexu (pominięta)."""
    _sprawa(tmp_path / "S1", "I C 1/26")
    _sprawa(tmp_path / "S2", "I C 2/26")
    vault = _vault(tmp_path, ("S1", "I C 1/26"), ("S2", "I C 2/26"),
                   ("S3", "I C 3/26"))
    assert S.sync_vault(vault, tmp_path, "S2", "I C 2/26")["ok"]   # S2 aktualna
    rap = S.pojednaj_stan(vault, tmp_path)
    assert rap["sprawdzono"] == 3
    assert [d["folder"] for d in rap["doslano"]] == ["S1"]
    assert {p["folder"]: p["powod"] for p in rap["pominieto"]} == \
        {"S2": "AKTUALNY", "S3": "BRAK_INDEXU"}


def test_pojednaj_braki_konfiguracji(tmp_path):
    assert S.pojednaj_stan(tmp_path / "nie_ma.json", tmp_path)["powod"] == "BRAK_VAULT"
