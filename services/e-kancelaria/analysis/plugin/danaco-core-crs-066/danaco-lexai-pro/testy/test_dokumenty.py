#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — test_document_ledger.py  [v8.2.1 PROFESSIONAL]
Testy MASTER_DOCUMENT_LEDGER — centralny rejestr dokumentów i załączników sesji.
"""
import json, sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))
from rejestr_dokumentow import Document, DocumentLedger


def _doc(**kwargs) -> Document:
    base = dict(
        dl_id="DL-001",
        nazwa="Umowa sprzedaży z dnia 15.01.2024",
        typ="główny",
        doc_id="D001",
        status="wgrany",
        rola_w_pismie="uzasadnienie",
        argumenty=["AR-001", "AR-002"],
    )
    base.update(kwargs)
    return Document(**base)


class TestDocumentDefinicja:

    def test_prawidlowy_dokument_przechodzi(self):
        assert _doc().validate() == []

    def test_dl_id_musi_zaczynac_sie_od_DL(self):
        errors = _doc(dl_id="001").validate()
        assert any("DL-" in e for e in errors)

    def test_pusta_nazwa_blokuje(self):
        errors = _doc(nazwa="").validate()
        assert errors

    def test_bledny_typ_blokuje(self):
        errors = _doc(typ="tajny_typ").validate()
        assert any("typ" in e for e in errors)

    def test_wgrany_bez_doc_id_blokuje(self):
        errors = _doc(status="wgrany", doc_id="BRAK").validate()
        assert any("doc_id" in e for e in errors)

    def test_zalacznik_brakujacy_blokuje(self):
        errors = _doc(rola_w_pismie="załącznik", status="brakujący").validate()
        assert any("brakujący" in e for e in errors)

    def test_referowany_bez_doc_id_ok(self):
        assert _doc(status="referowany", doc_id="BRAK").validate() == []

    def test_wszystkie_typy_dokumentow(self):
        for typ in ["główny", "wspierający", "dowód", "załącznik_planowany",
                    "załącznik_do_pisma", "znany_z_przywołania",
                    "niewgrany_referowany", "pomocniczy"]:
            assert _doc(typ=typ).validate() == [], f"typ '{typ}' powinien przejść"


class TestDocumentLedgerOperacje:

    def test_init_pusty(self):
        ledger = DocumentLedger(sprawa_sygnatura="I C 1234/2024")
        assert ledger.dokumenty == []

    def test_pierwszy_dl_id(self):
        assert DocumentLedger().next_id() == "DL-001"

    def test_kolejny_dl_id(self):
        ledger = DocumentLedger()
        ledger.add(_doc(dl_id="DL-001"))
        assert ledger.next_id() == "DL-002"

    def test_dodaj_dokument(self):
        ledger = DocumentLedger()
        ledger.add(_doc(dl_id="DL-001"))
        assert len(ledger.dokumenty) == 1

    def test_filtr_brakujace(self):
        ledger = DocumentLedger()
        ledger.add(_doc(dl_id="DL-001", status="wgrany"))
        ledger.add(_doc(dl_id="DL-002", status="brakujący", doc_id="BRAK",
                         rola_w_pismie="uzasadnienie"))
        assert len(ledger.missing()) == 1

    def test_filtr_zalaczniki(self):
        ledger = DocumentLedger()
        ledger.add(_doc(dl_id="DL-001", rola_w_pismie="uzasadnienie"))
        ledger.add(_doc(dl_id="DL-002", rola_w_pismie="załącznik"))
        assert len(ledger.attachments()) == 1


class TestDocumentLedgerWalidacja:

    def test_brak_glownego_daje_ostrzezenie(self):
        ledger = DocumentLedger()
        ledger.add(_doc(dl_id="DL-001", typ="pomocniczy"))
        _, warnings = ledger.validate()
        assert any("główny" in w for w in warnings)

    def test_zalacznik_brakujacy_to_blad(self):
        ledger = DocumentLedger()
        doc = _doc(dl_id="DL-001", rola_w_pismie="załącznik",
                   status="brakujący", doc_id="BRAK")
        # Dodajemy ręcznie bo validate() w Document już to blokuje
        ledger.dokumenty.append({
            "dl_id": "DL-001", "nazwa": "Umowa",
            "typ": "główny", "doc_id": "BRAK",
            "status": "brakujący", "rola_w_pismie": "załącznik",
            "argumenty": [], "etap_dodania": "", "notatka": "",
            "timestamp": "2026-01-01"
        })
        errors, _ = ledger.validate()
        assert any("brakujący" in e for e in errors)

    def test_serializacja(self):
        ledger = DocumentLedger(sprawa_sygnatura="TEST")
        ledger.add(_doc(dl_id="DL-001", nazwa="Umowa testowa"))
        d = ledger.to_dict()
        ledger2 = DocumentLedger.from_dict(d)
        assert ledger2.dokumenty[0]["nazwa"] == "Umowa testowa"
