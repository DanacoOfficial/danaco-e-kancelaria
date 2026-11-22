#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — test_argument_register.py  [v8.2.1 PROFESSIONAL]
Testy MASTER_ARGUMENT_REGISTER — centralny rejestr argumentów całej sesji.
"""
import json, sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))
from rejestr_argumentow import Argument, ArgumentRegister


def _arg(**kwargs) -> Argument:
    base = dict(
        ar_id="AR-001",
        tresc="Pozwany nie dokonał zapłaty faktury FV/2024/001 w terminie 30 dni.",
        zrodlo="akta",
        doc_id="D001",
        sila="hard",
        funkcja="główny",
        status="aktywny",
        do_pisma="TAK",
        reconstruction="niepotrzebna",
        weryfikacja="ZWERYFIKOWANY",
    )
    base.update(kwargs)
    return Argument(**base)


class TestArgumentDefinicja:
    """Argument musi mieć prawidłowe pola."""

    def test_prawidlowy_argument_przechodzi(self):
        arg = _arg()
        assert arg.validate() == []

    def test_ar_id_musi_zaczynac_sie_od_AR(self):
        arg = _arg(ar_id="001")
        errors = arg.validate()
        assert any("AR-" in e for e in errors)

    def test_puste_tresc_blokuje(self):
        arg = _arg(tresc="")
        errors = arg.validate()
        assert any("tresc" in e for e in errors)

    def test_bledne_zrodlo_blokuje(self):
        arg = _arg(zrodlo="nieznane_zrodlo")
        errors = arg.validate()
        assert any("zrodlo" in e for e in errors)

    def test_bledna_sila_blokuje(self):
        arg = _arg(sila="supermocny")
        errors = arg.validate()
        assert any("sila" in e for e in errors)

    def test_bledna_funkcja_blokuje(self):
        arg = _arg(funkcja="losowa")
        errors = arg.validate()
        assert any("funkcja" in e for e in errors)

    def test_do_pisma_tak_z_reconstruction_wymagana_blokuje(self):
        arg = _arg(do_pisma="TAK", reconstruction="wymagana")
        errors = arg.validate()
        assert any("reconstruction" in e for e in errors)

    def test_do_pisma_tak_z_weryfikacja_robocza_blokuje(self):
        arg = _arg(do_pisma="TAK", weryfikacja="ROBOCZY")
        errors = arg.validate()
        assert any("weryfikacja" in e for e in errors)

    def test_killer_argument_prawidlowy(self):
        arg = _arg(funkcja="killer", sila="counterattack")
        assert arg.validate() == []

    def test_argument_bez_doc_id_dopuszczalny(self):
        arg = _arg(doc_id="BRAK", zrodlo="operator")
        assert arg.validate() == []


class TestArgumentRegisterOperacje:
    """Rejestr musi prawidłowo zarządzać argumentami."""

    def test_init_pusty_rejestr(self):
        reg = ArgumentRegister(sprawa_sygnatura="I C 1234/2024")
        assert reg.sprawa_sygnatura == "I C 1234/2024"
        assert reg.argumenty == []

    def test_pierwszy_ar_id(self):
        reg = ArgumentRegister()
        assert reg.next_id() == "AR-001"

    def test_kolejny_ar_id(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001"))
        assert reg.next_id() == "AR-002"

    def test_dodaj_argument(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001"))
        assert len(reg.argumenty) == 1
        assert reg.argumenty[0]["ar_id"] == "AR-001"

    def test_filtr_do_pisma(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001", do_pisma="TAK"))
        reg.add(_arg(ar_id="AR-002", do_pisma="NIE"))
        reg.add(_arg(ar_id="AR-003", do_pisma="TAK"))
        result = reg.filter(do_pisma="TAK")
        assert len(result) == 2

    def test_filtr_funkcja_killer(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001", funkcja="główny"))
        reg.add(_arg(ar_id="AR-002", funkcja="killer"))
        result = reg.filter(funkcja="killer")
        assert len(result) == 1
        assert result[0]["ar_id"] == "AR-002"

    def test_get_po_ar_id(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001"))
        result = reg.get("AR-001")
        assert result is not None
        assert result["ar_id"] == "AR-001"

    def test_get_nieistniejacy_zwraca_none(self):
        reg = ArgumentRegister()
        assert reg.get("AR-999") is None


class TestArgumentRegisterStatystyki:
    """Statystyki muszą być prawidłowo wyliczane."""

    def _pelny_rejestr(self) -> ArgumentRegister:
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001", sila="hard", funkcja="główny", do_pisma="TAK", reconstruction="niepotrzebna"))
        reg.add(_arg(ar_id="AR-002", sila="hard", funkcja="killer", do_pisma="TAK", reconstruction="wykonana", weryfikacja="ZWERYFIKOWANY"))
        reg.add(_arg(ar_id="AR-003", sila="mixed", funkcja="wspierający", do_pisma="TAK", reconstruction="wymagana", weryfikacja="ROBOCZY"))
        reg.add(_arg(ar_id="AR-004", sila="weak", funkcja="pomocniczy", do_pisma="NIE", status="odrzucony"))
        return reg

    def test_stats_total(self):
        reg = self._pelny_rejestr()
        s = reg.stats()
        assert s["total"] == 4

    def test_stats_do_pisma_tak(self):
        reg = self._pelny_rejestr()
        s = reg.stats()
        assert s["do_pisma_tak"] == 3

    def test_stats_wymagaja_reconstruction(self):
        reg = self._pelny_rejestr()
        s = reg.stats()
        assert s["wymagaja_reconstruction"] == 1

    def test_stats_killers(self):
        reg = self._pelny_rejestr()
        s = reg.stats()
        assert s["killers"] == 1


class TestArgumentRegisterWalidacja:
    """Walidacja kompletności rejestru."""

    def test_brak_killera_daje_ostrzezenie(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001", funkcja="główny"))
        _, warnings = reg.validate()
        assert any("killer" in w.lower() for w in warnings)

    def test_brak_argumentow_do_pisma_daje_ostrzezenie(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001", do_pisma="NIE"))
        _, warnings = reg.validate()
        assert any("do_pisma" in w.lower() or "pisma" in w.lower() for w in warnings)

    def test_duplikat_ar_id_to_blad(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001"))
        reg.argumenty.append({"ar_id": "AR-001", "tresc": "duplikat",
                               "zrodlo": "akta", "doc_id": "D002",
                               "sila": "hard", "funkcja": "główny",
                               "status": "aktywny", "do_pisma": "NIE",
                               "reconstruction": "niepotrzebna", "weryfikacja": "ROBOCZY"})
        errors, _ = reg.validate()
        assert any("duplikat" in e.lower() or "AR-001" in e for e in errors)

    def test_brak_hard_do_pisma_daje_ostrzezenie(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001", sila="narrative", funkcja="killer", do_pisma="TAK", reconstruction="niepotrzebna"))
        _, warnings = reg.validate()
        assert any("hard" in w.lower() or "counterattack" in w.lower() for w in warnings)

    def test_pelny_rejestr_przechodzi(self):
        reg = ArgumentRegister()
        reg.add(_arg(ar_id="AR-001", funkcja="główny", sila="hard"))
        reg.add(_arg(ar_id="AR-002", funkcja="killer", sila="counterattack"))
        errors, warnings = reg.validate()
        assert not errors


class TestArgumentRegisterSerializacja:
    """Serializacja i deserializacja rejestru."""

    def test_to_dict_from_dict(self):
        reg = ArgumentRegister(sprawa_sygnatura="I C 1234/2024")
        reg.add(_arg(ar_id="AR-001"))
        d = reg.to_dict()
        reg2 = ArgumentRegister.from_dict(d)
        assert reg2.sprawa_sygnatura == "I C 1234/2024"
        assert len(reg2.argumenty) == 1
        assert reg2.argumenty[0]["ar_id"] == "AR-001"

    def test_json_round_trip(self):
        reg = ArgumentRegister(sprawa_sygnatura="TEST")
        reg.add(_arg(ar_id="AR-001", tresc="Test argument"))
        j = json.dumps(reg.to_dict(), ensure_ascii=False)
        reg2 = ArgumentRegister.from_dict(json.loads(j))
        assert reg2.argumenty[0]["tresc"] == "Test argument"
