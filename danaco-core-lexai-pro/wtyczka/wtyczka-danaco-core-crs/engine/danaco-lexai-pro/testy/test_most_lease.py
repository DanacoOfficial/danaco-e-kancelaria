# -*- coding: utf-8 -*-
"""Testy fazy 5 (to-be §8.2): lease zleceń + finalizacja outbox→inbox→vault.

Lease: podjęcie zapisuje {status: W_TOKU, lease_do, pid} do pliku zlecenia;
żywy lease blokuje podwójne podjęcie, wygasły jest przejmowany. Finalizacja
(`zakoncz_zlecenie`) wymusza kolejność outbox → status inbox → sync vault —
awaria w dowolnym punkcie nie gubi wyniku (wymóg idempotencji presetów)."""
import json

from danaco_most import skrzynka as S
from rejestr import DanacoRejestr


def _vault(tmp_path, case_folder, sygnatura):
    v = {"_meta": {"wersja_indeksu": "2.0"},
         "cases": [{"folder": case_folder, "sygnatura": sygnatura, "klient": "X"}]}
    p = tmp_path / "vault.json"
    p.write_text(json.dumps(v, ensure_ascii=False), encoding="utf-8")
    return p


def _przedawnij_lease(inbox, job_id):
    """Symulacja wygaśnięcia lease (proces padł po podjęciu)."""
    p = inbox / f"{job_id}.json"
    z = json.loads(p.read_text(encoding="utf-8"))
    z["lease_do"] = "2000-01-01T00:00:00+00:00"
    p.write_text(json.dumps(z, ensure_ascii=False), encoding="utf-8")


# ── lease: podwójne podjęcie i przejęcie ──
def test_lease_blokuje_podwojne_podjecie(tmp_path):
    inbox = tmp_path / "_mcp_inbox"
    z = S.zapisz_zlecenie(inbox, "Sprawa L", "I C 1/26", "audyt")
    jid = z["job_id"]
    p1 = S.podejmij_zlecenie(inbox, jid)
    assert p1["ok"] and p1["status"] == "W_TOKU" and p1["lease_do"] and p1["pid"]
    assert p1["przejete"] is False
    # zapis trafił do PLIKU zlecenia (widoczny dla drugiego procesu):
    rek = json.loads((inbox / f"{jid}.json").read_text(encoding="utf-8"))
    assert rek["status"] == "W_TOKU" and rek["lease_do"] == p1["lease_do"]
    # drugi przebieg pętli: nie podejmuje zlecenia z żywym lease
    p2 = S.podejmij_zlecenie(inbox, jid)
    assert p2["ok"] is False and p2["powod"] == "LEASE_AKTYWNY"
    # ...ani nie widzi go na liście do drenażu
    assert S.inbox_lista(inbox) == []


def test_lease_wygasly_jest_przejmowany(tmp_path):
    inbox = tmp_path / "_mcp_inbox"
    z = S.zapisz_zlecenie(inbox, "Sprawa W", "I C 2/26", "audyt")
    jid = z["job_id"]
    assert S.podejmij_zlecenie(inbox, jid)["ok"]
    _przedawnij_lease(inbox, jid)
    # zlecenie z wygasłym lease WRACA na listę drenażu...
    lista = S.inbox_lista(inbox)
    assert [w["id"] for w in lista] == [jid]
    # ...i daje się przejąć (analogia do osieroconych blokad)
    p = S.podejmij_zlecenie(inbox, jid)
    assert p["ok"] and p["przejete"] is True and p["status"] == "W_TOKU"


def test_zakonczone_zlecenie_nie_wraca_do_obiegu(tmp_path):
    inbox = tmp_path / "_mcp_inbox"
    z = S.zapisz_zlecenie(inbox, "Sprawa Z", "I C 3/26", "audyt")
    jid = z["job_id"]
    assert S.podejmij_zlecenie(inbox, jid)["ok"]
    assert S.inbox_potwierdz(inbox, jid, "GOTOWE")["ok"]
    r = S.podejmij_zlecenie(inbox, jid)
    assert r["ok"] is False and r["powod"] == "ZLECENIE_ZAKONCZONE"
    assert S.inbox_lista(inbox) == []


# ── finalizacja: kolejność outbox → inbox → vault ──
def _sprawa_i_zlecenie(tmp_path):
    inbox, outbox = tmp_path / "_mcp_inbox", tmp_path / "_mcp_outbox"
    case_folder, syg = "Sprawa F", "I C 9/26"
    r = DanacoRejestr(tmp_path / case_folder, syg)
    r.init(metryka={"rezim": "cywilny"})
    r.zapisz_sekcje("terminy", [{"nazwa": "apelacja",
                                 "uplywa_dnia_roboczego": "2026-08-01"}],
                    etap="DanacoTerminy")
    vault = _vault(tmp_path, case_folder, syg)
    z = S.zapisz_zlecenie(inbox, case_folder, syg, "terminy")
    return inbox, outbox, vault, case_folder, syg, z["job_id"]


def test_zakoncz_pelna_finalizacja(tmp_path):
    inbox, outbox, vault, case_folder, syg, jid = _sprawa_i_zlecenie(tmp_path)
    assert S.podejmij_zlecenie(inbox, jid)["ok"]
    w = S.zakoncz_zlecenie(jid, {"status": "OK", "etap": "DanacoTerminy"},
                           case_folder, syg, katalog_outbox=outbox,
                           katalog_inbox=inbox, vault_path=vault,
                           sprawy_dir=tmp_path)
    assert w["ok"], w
    assert w["kroki"]["outbox"]["ok"] and w["kroki"]["inbox"]["ok"] and w["kroki"]["sync"]["ok"]
    assert S.inbox_odczytaj(inbox, jid)["status"] == "GOTOWE"
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    assert case["terminy"][0]["nazwa"] == "apelacja"
    assert "sync_zrodlo" in case      # odcisk dla pojednania (§8.3)


def test_zakoncz_awaria_syncu_nie_gubi_wyniku(tmp_path, monkeypatch):
    """Awaria w OSTATNIM kroku (sync vault): wynik w outboxie i status GOTOWE są
    już utrwalone — sync dośle pojednaj_stan; finalizacja pozostaje skuteczna."""
    inbox, outbox, vault, case_folder, syg, jid = _sprawa_i_zlecenie(tmp_path)
    assert S.podejmij_zlecenie(inbox, jid)["ok"]
    monkeypatch.setattr(S, "sync_vault",
                        lambda *a, **k: {"ok": False, "powod": "VAULT_ZABLOKOWANY"})
    w = S.zakoncz_zlecenie(jid, {"status": "OK"}, case_folder, syg,
                           katalog_outbox=outbox, katalog_inbox=inbox,
                           vault_path=vault, sprawy_dir=tmp_path)
    assert w["ok"] and w["kroki"]["sync"]["ok"] is False
    assert "pojednaj" in w["wskazowka"]
    # wynik NIE zginął: outbox zapisany PRZED statusem, status domknięty
    rek = json.loads((outbox / f"{jid}.json").read_text(encoding="utf-8"))
    assert rek["id"] == jid and rek["status"] == "OK"
    assert S.inbox_odczytaj(inbox, jid)["status"] == "GOTOWE"
    monkeypatch.undo()
    # zaległą deltę dosyła pojednanie (§8.3):
    rap = S.pojednaj_stan(vault, tmp_path)
    assert rap["ok"] and [d["folder"] for d in rap["doslano"]] == [case_folder]


def test_zakoncz_awaria_miedzy_outbox_a_inbox_powtorka_bezpieczna(tmp_path, monkeypatch):
    """Awaria między zapisem outboxa a statusem inbox: wynik już utrwalony,
    zlecenie zostaje W_TOKU → po wygaśnięciu lease powtórka finalizacji jest
    bezpieczna (idempotentne nadpisanie outboxa) i domyka obieg."""
    inbox, outbox, vault, case_folder, syg, jid = _sprawa_i_zlecenie(tmp_path)
    assert S.podejmij_zlecenie(inbox, jid)["ok"]
    monkeypatch.setattr(S, "inbox_potwierdz",
                        lambda *a, **k: {"ok": False, "powod": "AWARIA_SYMULOWANA"})
    w = S.zakoncz_zlecenie(jid, {"status": "OK"}, case_folder, syg,
                           katalog_outbox=outbox, katalog_inbox=inbox,
                           vault_path=vault, sprawy_dir=tmp_path)
    assert w["ok"] is False and w["powod"] == "INBOX_NIEPOTWIERDZONY"
    assert (outbox / f"{jid}.json").exists()                  # wynik NIE zginął
    assert S.inbox_odczytaj(inbox, jid)["status"] == "W_TOKU"  # obieg niedomknięty
    monkeypatch.undo()
    _przedawnij_lease(inbox, jid)
    assert S.podejmij_zlecenie(inbox, jid)["przejete"] is True  # przejęcie po awarii
    w2 = S.zakoncz_zlecenie(jid, {"status": "OK"}, case_folder, syg,
                            katalog_outbox=outbox, katalog_inbox=inbox,
                            vault_path=vault, sprawy_dir=tmp_path)
    assert w2["ok"] and S.inbox_odczytaj(inbox, jid)["status"] == "GOTOWE"


def test_zakoncz_status_blad_mapuje_inbox_na_blad(tmp_path):
    inbox, outbox, vault, case_folder, syg, jid = _sprawa_i_zlecenie(tmp_path)
    assert S.podejmij_zlecenie(inbox, jid)["ok"]
    w = S.zakoncz_zlecenie(jid, {"status": "BLAD", "log": ["błąd presetu"]},
                           case_folder, syg, katalog_outbox=outbox,
                           katalog_inbox=inbox, vault_path=vault,
                           sprawy_dir=tmp_path)
    assert w["ok"]
    assert S.inbox_odczytaj(inbox, jid)["status"] == "BLAD"


# ── poprawka B2: podjęcie pod blokadą pliku zlecenia ──
def test_rownolegle_podjecie_wygrywa_dokladnie_jedno(tmp_path):
    """Poprawka B2: read-check-write podjęcia pod blokadą `<job>.json.lock` —
    dwa równoległe drenaże nie podejmują tego samego zlecenia (oba widziały
    status NOWE, zanim którykolwiek zapisał W_TOKU)."""
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    inbox = tmp_path / "_mcp_inbox"
    z = S.zapisz_zlecenie(inbox, "Sprawa R", "I C 7/26", "audyt")
    jid = z["job_id"]
    bariera = Barrier(2)

    def _podejmij():
        bariera.wait()
        return S.podejmij_zlecenie(inbox, jid)

    with ThreadPoolExecutor(max_workers=2) as pula:
        wyniki = [f.result(timeout=30)
                  for f in [pula.submit(_podejmij) for _ in range(2)]]
    ok = [w for w in wyniki if w.get("ok")]
    assert len(ok) == 1, f"podwójne podjęcie tego samego zlecenia: {wyniki}"
    przegrany = next(w for w in wyniki if not w.get("ok"))
    assert przegrany["powod"] in ("LEASE_AKTYWNY", "ZLECENIE_ZABLOKOWANE")


# ── W3: własność lease przy finalizacji ──
def test_finalizacja_po_przejeciu_lease_jest_odmawiana(tmp_path):
    """W3: zlecenie przejęte przez inny przebieg (żywy lease, cudzy pid) nie
    może być finalizowane spóźnionym wynikiem — LEASE_PRZEJETY na zakończeniu
    i na potwierdzeniu statusu."""
    inbox, outbox, vault, case_folder, syg, jid = _sprawa_i_zlecenie(tmp_path)
    assert S.podejmij_zlecenie(inbox, jid)["ok"]
    # symulacja przejęcia: cudzy pid przy żywym lease w pliku zlecenia
    p = inbox / f"{jid}.json"
    z = json.loads(p.read_text(encoding="utf-8"))
    z["pid"] = 999999
    p.write_text(json.dumps(z, ensure_ascii=False), encoding="utf-8")
    w = S.zakoncz_zlecenie(jid, {"status": "OK"}, case_folder, syg,
                           katalog_outbox=outbox, katalog_inbox=inbox,
                           vault_path=vault, sprawy_dir=tmp_path)
    assert w["ok"] is False and w["powod"] == "LEASE_PRZEJETY"
    assert not (outbox / f"{jid}.json").exists(), \
        "spóźniony wynik nie może nadpisać obiegu nowego właściciela"
    pw = S.inbox_potwierdz(inbox, jid, "GOTOWE")
    assert pw["ok"] is False and pw["powod"] == "LEASE_PRZEJETY"
