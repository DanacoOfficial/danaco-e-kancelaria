# -*- coding: utf-8 -*-
"""Testy DanacoMost — skrzynka HUB↔Claude + odbicie .danaco-index → vault."""
import json
from danaco_most import skrzynka as S
from danaco_audit import gate
from rejestr import DanacoRejestr


def _vault(tmp_path, case_folder, sygnatura, extra=None):
    v = {"_meta": {"wersja_indeksu": "2.0"},
         "cases": [{"folder": case_folder, "sygnatura": sygnatura,
                    "klient": "X", **(extra or {})}]}
    p = tmp_path / "vault.json"
    p.write_text(json.dumps(v, ensure_ascii=False), encoding="utf-8")
    return p


def _zbuduj_sprawe(case_dir, sygnatura):
    r = DanacoRejestr(case_dir, sygnatura)
    r.init(metryka={"rezim": "cywilny", "rola": "powod"})
    return r


# ── INBOX / OUTBOX ──
def test_inbox_zapis_lista_potwierdz(tmp_path):
    inbox = tmp_path / "_mcp_inbox"
    z = S.zapisz_zlecenie(inbox, "Sprawa A", "I C 1/26", "audyt")
    assert z["ok"]
    jid = z["job_id"]
    lst = S.inbox_lista(inbox)
    assert len(lst) == 1 and lst[0]["id"] == jid and lst[0]["preset"] == "audyt"
    assert S.inbox_potwierdz(inbox, jid, "GOTOWE")["ok"]
    assert S.inbox_lista(inbox) == []                       # zdjęte z listy NOWE
    assert S.inbox_odczytaj(inbox, jid)["status"] == "GOTOWE"  # nadal czytelne po id


def test_zapisz_zlecenie_odrzuca_zly_preset(tmp_path):
    r = S.zapisz_zlecenie(tmp_path / "_mcp_inbox", "S", "I C 1/26", "nieistnieje")
    assert r["ok"] is False and r["powod"] == "NIEZNANY_PRESET"


def test_inbox_lista_pusty_katalog(tmp_path):
    assert S.inbox_lista(tmp_path / "nie_ma") == []


def test_inbox_potwierdz_brak_zlecenia(tmp_path):
    r = S.inbox_potwierdz(tmp_path / "_mcp_inbox", "job_x", "GOTOWE")
    assert r["ok"] is False and r["powod"] == "BRAK_ZLECENIA"


def test_outbox_zapisz(tmp_path):
    out = tmp_path / "_mcp_outbox"
    r = S.outbox_zapisz(out, "job_1", {"status": "OK", "werdykt": "DOPUSZCZONE"})
    assert r["ok"]
    rek = json.loads((out / "job_1.json").read_text(encoding="utf-8"))
    assert rek["status"] == "OK" and rek["id"] == "job_1" and "zakonczono" in rek


# ── SYNC-BACK (.danaco-index → vault) ──
def test_sync_vault_audyt(tmp_path):
    case_folder, syg = "Sprawa Testowa", "I C 100/26"
    case_dir = tmp_path / case_folder
    rej = _zbuduj_sprawe(case_dir, syg)
    # procedualny etap sprawy — _ostatni_etap celowo pomija nazwy komponentów
    # ("Danaco*") i generyczne, zwraca dopiero realny etap proceduralny.
    rej.zapisz_sekcje("briefing", {"wiodaca_linia": "linia A"}, etap="strategia")
    gate.uruchom(str(case_dir), syg, ktore=[0])             # utrwala sekcję 'audyt'
    vault = _vault(tmp_path, case_folder, syg)

    r = S.sync_vault(vault, tmp_path, case_folder)
    assert r["ok"], r
    assert "audyt_gate" in r["zmienione"] and "etap" in r["zmienione"]

    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    assert case["audyt_gate"]["gate_0"] == "PASS"
    assert case["bramy"]["werdykt"] in ("DOPUSZCZONE", "DO_POPRAWY", "ZABLOKOWANE")
    assert case["zaktualizowano"]


def test_sync_vault_brak_sprawy_w_vault(tmp_path):
    case_dir = tmp_path / "Sprawa X"
    _zbuduj_sprawe(case_dir, "I C 1/26")
    vault = _vault(tmp_path, "Inny Folder", "I C 1/26")
    r = S.sync_vault(vault, tmp_path, "Sprawa X")
    assert r["ok"] is False and r["powod"] == "BRAK_SPRAWY_W_VAULT"


def test_sync_vault_brak_folderu(tmp_path):
    vault = _vault(tmp_path, "Sprawa X", "I C 1/26")
    r = S.sync_vault(vault, tmp_path, "Sprawa X")           # case_dir nie istnieje
    assert r["ok"] is False and r["powod"] == "BRAK_FOLDERU_SPRAWY"


def test_sync_vault_nie_tyka_pol_operatora(tmp_path):
    case_folder, syg = "Sprawa Z", "I C 9/26"
    case_dir = tmp_path / case_folder
    _zbuduj_sprawe(case_dir, syg)
    gate.uruchom(str(case_dir), syg, ktore=[0])
    vault = _vault(tmp_path, case_folder, syg, extra={"dokumenty": [{"id": "D-1"}]})
    S.sync_vault(vault, tmp_path, case_folder)
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    assert case["dokumenty"] == [{"id": "D-1"}]             # dane operatora nietknięte
    assert case["sygnatura"] == syg


def test_sync_vault_brak_vault(tmp_path):
    case_dir = tmp_path / "Sprawa V"
    _zbuduj_sprawe(case_dir, "I C 2/26")
    r = S.sync_vault(tmp_path / "nie_ma_vault.json", tmp_path, "Sprawa V")
    assert r["ok"] is False and r["powod"] == "BRAK_VAULT"


# ── metadane z akt (preset 'metadane' → hub_metadane_zapisz) ──
def test_metadane_zapisz_biala_lista_i_niepuste(tmp_path):
    vault = _vault(tmp_path, "Sprawa MD", "I C 700/26", extra={"klient": "Stary Klient"})
    r = S.metadane_zapisz(vault, "Sprawa MD", {
        "sad": "SO Bielsko-Biała", "wps": 5000, "klient": "",      # puste → pomiń
        "haker": "nie wolno", "etap": None})                       # spoza listy / null
    assert r["ok"] and r["zapisane"] == ["sad", "wps", "sprawa_dane.wps"]
    assert "haker" in r["pominiete"] and "klient" in r["pominiete"]
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    assert case["sad"] == "SO Bielsko-Biała" and case["wps"] == 5000
    assert case["sprawa_dane"]["wps"] == 5000      # wps jest też na białej liście SPRAWA_DANE_POLA (mirror)
    assert case["klient"] == "Stary Klient"        # puste NIE nadpisało
    assert "haker" not in case and case["zaktualizowano"]


def test_metadane_zapisz_braki(tmp_path):
    vault = _vault(tmp_path, "Sprawa MD", "I C 700/26")
    r = S.metadane_zapisz(vault, "Inny Folder", {"sad": "SR"})
    assert r["ok"] is False and r["powod"] == "BRAK_SPRAWY_W_VAULT"
    r2 = S.metadane_zapisz(vault, "Sprawa MD", {"haker": "x", "klient": ""})
    assert r2["ok"] is False and r2["powod"] == "BRAK_USTALONYCH_POL"


# ── Ł6: terminy z magistrali zasilają terminarz HUB (vault.cases[].terminy) ──
def test_sync_vault_odbija_terminy(tmp_path):
    case_folder, syg = "Sprawa T6", "I C 800/26"
    case_dir = tmp_path / case_folder
    r = _zbuduj_sprawe(case_dir, syg)
    r.zapisz_sekcje("terminy", [
        {"nazwa": "apelacja", "uplywa_dnia_roboczego": "2026-07-01"},
        {"nazwa": "zazalenie", "uplywa_dnia_roboczego": "2026-06-20"},
    ], etap="DanacoTerminy")
    vault = _vault(tmp_path, case_folder, syg)
    wynik = S.sync_vault(vault, tmp_path, case_folder)
    assert wynik["ok"] and "terminy" in wynik["zmienione"]
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    # posortowane po dacie upływu — najbliższy pierwszy (feed terminarza HUB)
    assert [t["nazwa"] for t in case["terminy"]] == ["zazalenie", "apelacja"]


# ── blokada międzyprocesowa vault.json (lost-update HUB ↔ plugin) ──
def test_sync_vault_szanuje_cudza_blokade(tmp_path, monkeypatch):
    case_folder, syg = "Sprawa L", "I C 600/26"
    case_dir = tmp_path / case_folder
    _zbuduj_sprawe(case_dir, syg)
    gate.uruchom(str(case_dir), syg, ktore=[0])
    vault = _vault(tmp_path, case_folder, syg)
    # faza 5 (§8.1): blokada przez danaco_wspolne.blokada z retry/backoffem —
    # test obniża timeout rundy ORAZ liczbę prób, żeby nie czekać na 5 rund
    monkeypatch.setattr(S, "_LOCK_TIMEOUT_S", 0.2)
    monkeypatch.setattr(S, "_LOCK_PROBY", 1)
    blokada = tmp_path / "vault.json.lock"
    blokada.write_text("99999", encoding="utf-8")            # świeża, cudza
    r = S.sync_vault(vault, tmp_path, case_folder)
    assert r["ok"] is False and r["powod"] == "VAULT_ZABLOKOWANY"
    assert blokada.exists()                                   # cudzej nie ruszamy
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    assert "audyt_gate" not in case                           # nic nie zapisano


def test_sync_vault_przejmuje_osierocona_blokade(tmp_path, monkeypatch):
    import os as _os
    import time as _time
    case_folder, syg = "Sprawa M", "I C 601/26"
    case_dir = tmp_path / case_folder
    _zbuduj_sprawe(case_dir, syg)
    gate.uruchom(str(case_dir), syg, ktore=[0])
    vault = _vault(tmp_path, case_folder, syg)
    blokada = tmp_path / "vault.json.lock"
    blokada.write_text("999", encoding="utf-8")
    stary = _time.time() - 120                                # > _LOCK_STALE_S
    _os.utime(blokada, (stary, stary))
    r = S.sync_vault(vault, tmp_path, case_folder)
    assert r["ok"], r                                         # osierocona przejęta
    assert not blokada.exists()                               # i zwolniona po zapisie


# ── walidacja statusów i schematu wyniku (egzekwowana kodem, nie prozą) ──
def test_inbox_potwierdz_odrzuca_nieznany_status(tmp_path):
    inbox = tmp_path / "_mcp_inbox"
    z = S.zapisz_zlecenie(inbox, "S", "I C 3/26", "audyt")
    r = S.inbox_potwierdz(inbox, z["job_id"], "DONE")
    assert r["ok"] is False and r["powod"] == "NIEZNANY_STATUS"
    # literówka NIE zdjęła zlecenia z obiegu:
    assert len(S.inbox_lista(inbox)) == 1


def test_outbox_odrzuca_zly_status_wyniku(tmp_path):
    out = tmp_path / "_mcp_outbox"
    r = S.outbox_zapisz(out, "job_1", {"status": "ZROBIONE"})
    assert r["ok"] is False and r["powod"] == "NIEZNANY_STATUS_WYNIKU"
    assert not (out / "job_1.json").exists()
    r2 = S.outbox_zapisz(out, "job_1", {"werdykt": "DOPUSZCZONE"})   # brak statusu
    assert r2["ok"] is False and r2["powod"] == "NIEZNANY_STATUS_WYNIKU"


def test_outbox_nie_pozwala_nadpisac_id(tmp_path):
    out = tmp_path / "_mcp_outbox"
    S.outbox_zapisz(out, "job_2", {"status": "OK", "id": "obcy", "zakonczono": "kiedyś"})
    rek = json.loads((out / "job_2.json").read_text(encoding="utf-8"))
    assert rek["id"] == "job_2" and rek["zakonczono"] != "kiedyś"


def test_outbox_artefakty_musza_byc_lista(tmp_path):
    r = S.outbox_zapisz(tmp_path / "_mcp_outbox", "job_3",
                        {"status": "OK", "artefakty": "plik.pdf"})
    assert r["ok"] is False and r["powod"] == "ZLY_TYP_ARTEFAKTY"


# ── wykonywalny plan presetów + konfiguracja ścieżek ──
def test_preset_plan_komplet():
    plan = S.preset_plan()
    assert plan["ok"] and set(plan["presety"]) == set(S.PRESETY)
    assert [k["narzedzie"] for k in plan["presety"]["pismo"]] == \
        ["terminy_skanuj", "studio_draft", "gate_audyt"]
    assert [k["narzedzie"] for k in plan["presety"]["analiza"]] == \
        ["orchestrator_petla", "terminy_skanuj", "studio_analiza_prawna"]
    assert plan["petla"] and "OCZEKUJE_AKCEPTACJI_BRIEFU" in plan["punkt_kontrolny"]


def test_preset_terminy_w_kazdym_pipeline():
    """Zasada palety inicjatorów: krok terminów jest WBUDOWANY w każdy pipeline
    analityczno-pisemny (pismo/analiza/aktualizacja; 'terminy' to sam skan)."""
    for preset in ("pismo", "analiza", "aktualizacja", "terminy"):
        narzedzia = [k["narzedzie"] for k in S.PRESET_SEKWENCJE[preset]]
        assert "terminy_skanuj" in narzedzia, f"preset {preset} bez kroku terminów"


def test_preset_aktualizacja_pracuje_na_delcie():
    """Inicjator „Danaco Aktualizacja": sprawa w toku liczona z DELTY, nie od zera."""
    narzedzia = [k["narzedzie"] for k in S.PRESET_SEKWENCJE["aktualizacja"]]
    assert narzedzia == ["sprawa_projekcja", "sprawa_diff", "terminy_skanuj",
                         "orchestrator_petla"]


def test_preset_wokanda_memorandum():
    narzedzia = [k["narzedzie"] for k in S.PRESET_SEKWENCJE["wokanda"]]
    assert narzedzia == ["studio_memorandum_rozprawa"]


def test_preset_plan_odrzuca_nieznany():
    r = S.preset_plan("nieistnieje")
    assert r["ok"] is False and r["powod"] == "NIEZNANY_PRESET"


def test_preset_plan_pokrywa_narzedzia_serwera():
    """Każde narzędzie z sekwencji presetów MUSI istnieć na serwerze (anty-dryf proza↔kod)."""
    import importlib.util
    if importlib.util.find_spec("mcp") is None:
        import pytest
        pytest.skip("brak mcp SDK")
    import asyncio
    from pathlib import Path as P
    spec = importlib.util.spec_from_file_location(
        "srv_most", P(__file__).resolve().parents[1] / "server.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    nazwy = {t.name for t in asyncio.run(m._zbuduj_serwer().list_tools())}
    for preset, kroki in S.PRESET_SEKWENCJE.items():
        for krok in kroki:
            assert krok["narzedzie"] in nazwy, f"{preset}: brak narzędzia {krok['narzedzie']}"


def test_hub_sciezki_z_env(tmp_path, monkeypatch):
    monkeypatch.setenv("DANACO_HUB_DIR", str(tmp_path))
    s = S.hub_sciezki()
    assert s["ok"] and s["inbox"].endswith("_mcp_inbox") and s["vault"].endswith("vault.json")
    # funkcje obiegu działają BEZ jawnych ścieżek (konfiguracja z env):
    z = S.zapisz_zlecenie(None, "Sprawa E", "I C 7/26", "terminy")
    assert z["ok"]
    assert S.inbox_lista()[0]["id"] == z["job_id"]


def test_hub_sciezki_skladnik_nadpisuje_korzen(tmp_path, monkeypatch):
    monkeypatch.setenv("DANACO_HUB_DIR", str(tmp_path))
    monkeypatch.setenv("DANACO_MCP_INBOX", str(tmp_path / "inny_inbox"))
    s = S.hub_sciezki()
    assert s["inbox"].endswith("inny_inbox")


# ── punkt kontrolny briefu + pełny round-trip pętli ──
def test_zbierz_stan_punkt_kontrolny_briefu(tmp_path):
    case_dir, syg = tmp_path / "Sprawa B", "I C 11/26"
    r = _zbuduj_sprawe(case_dir, syg)
    r.zapisz_sekcje("brief", {"elementy": 11}, etap="DanacoStudio")
    delta = S.zbierz_stan(case_dir, syg)
    assert delta["inbox"]["stan"] == "OCZEKUJE_AKCEPTACJI_BRIEFU"


# ── W-degradacja-output-5: bogaty, ustrukturyzowany stan_sprawy na pulpit HUB ──
def test_zbuduj_stan_sprawy_pusty_brak_rekordu():
    """Brak substancji → None (most NIE gasi bogatszego rekordu operatora pustką)."""
    assert S._zbuduj_stan_sprawy({}) is None


def test_zbuduj_stan_sprawy_bogaty_z_licznikami():
    delta = {
        "etap": "strategia",
        "bramy": {"werdykt": "DO_POPRAWY", "scoring": 7, "zakres": "pelny"},
        "terminy": [{"data": "2026-06-20", "label": "zazalenie", "rodzaj": "termin"},
                    {"data": "2026-07-01", "label": "apelacja", "rodzaj": "termin"}],
        "brief": {"status": "DO_AKCEPTACJI", "wersja": 2},
        "inbox": {"stan": "OCZEKUJE_DECYZJI", "punkt": "WIODACA_LINIA",
                  "dozwolone": ["ZATWIERDZ", "ODRZUC"]},
        "armata_glowna": {"tytul": "Oś A", "uzasadnienie": "..."},
        "armata_zapasowa": {"tytul": "Oś B", "uzasadnienie": "..."},
        "dowody": [1, 2, 3], "subsumpcja_kotwice": [{"id": "T1"}, {"id": "T2"}],
        "warianty_pvp": {"warianty": [1, 2, 3]},
        "kontrargumenty": {"atak_dowodowy": [1, 2], "atak_proceduralny": [1]},
        "liczba_artefaktow": 4, "lex_trace_ok": True,
    }
    ss = S._zbuduj_stan_sprawy(delta)
    assert ss["etap"] == "strategia" and ss["audyt"]["werdykt"] == "DO_POPRAWY"
    # najbliższy termin = pierwszy (lista 'terminy' jest już posortowana rosnąco)
    assert ss["najblizszy_termin"]["data"] == "2026-06-20" and ss["liczba_terminow"] == 2
    assert ss["brief"]["status"] == "DO_AKCEPTACJI"
    assert ss["oczekuje"]["punkt"] == "WIODACA_LINIA"
    assert ss["os_glowna"]["teza"] == "Oś A" and ss["os_glowna"]["ma_zapasowa"] is True
    assert ss["liczniki"] == {"dowody": 3, "subsumpcje": 2, "warianty_pvp": 3,
                              "kontrargumenty": 3, "artefakty": 4}
    assert ss["lex_trace_ok"] is True


def test_sync_vault_projektuje_stan_sprawy(tmp_path):
    """W-degradacja-output-5: sync-back odbija bogaty stan_sprawy do vault i mapuje
    go na sekcję 2.2 'ewidencja' (stempel domyka wymaga_uzupelnienia)."""
    case_folder, syg = "Sprawa SS", "I C 321/26"
    case_dir = tmp_path / case_folder
    r = _zbuduj_sprawe(case_dir, syg)
    r.zapisz_sekcje("briefing", {"wiodaca_linia": "linia A"}, etap="strategia")
    r.zapisz_sekcje("terminy", [{"nazwa": "apelacja", "uplywa_dnia_roboczego": "2026-07-01"}],
                    etap="DanacoTerminy")
    gate.uruchom(str(case_dir), syg, ktore=[0])
    vault = _vault(tmp_path, case_folder, syg, extra={"klient": "X"})
    out = S.sync_vault(vault, tmp_path, case_folder, syg)
    assert out["ok"] and "stan_sprawy" in out["zmienione"], out
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    ss = case["stan_sprawy"]
    assert ss["etap"] == "strategia" and ss["najblizszy_termin"]["data"] == "2026-07-01"
    assert ss["audyt"]["werdykt"]
    assert case["meta"]["sekcje_status"]["ewidencja"]["wymaga_uzupelnienia"] is False
    assert case["klient"] == "X"                       # dane operatora nietknięte


def test_round_trip_petli(tmp_path):
    """Pełny obieg wg SKRZYNKA.md: NOWE → PRZETWARZANE → [preset audyt] → sync → outbox → GOTOWE."""
    inbox, outbox = tmp_path / "_mcp_inbox", tmp_path / "_mcp_outbox"
    case_folder, syg = "Sprawa RT", "I C 500/26"
    case_dir = tmp_path / case_folder
    _zbuduj_sprawe(case_dir, syg)
    vault = _vault(tmp_path, case_folder, syg)

    z = S.zapisz_zlecenie(inbox, case_folder, syg, "audyt")           # HUB: zlecenie
    jid = z["job_id"]
    assert S.inbox_lista(inbox)[0]["id"] == jid                       # 1. drenaż
    assert S.inbox_potwierdz(inbox, jid, "PRZETWARZANE")["ok"]        # 2a. przyjęcie
    assert S.inbox_lista(inbox) == []                                 # zdjęte z NOWE
    wynik_gate = gate.uruchom(str(case_dir), syg, ktore=[0])          # 2b. preset 'audyt'
    sync = S.sync_vault(vault, tmp_path, case_folder, syg)            # 2c. sync-back
    assert sync["ok"] and "audyt_gate" in sync["zmienione"]
    odp = S.outbox_zapisz(outbox, jid, {                              # 2d. wynik
        "status": "OK", "werdykt": wynik_gate.get("werdykt"),
        "etap": "DanacoGate", "artefakty": [],
        "log": [f"gate_audyt: {wynik_gate.get('werdykt')}"]})
    assert odp["ok"]
    assert S.inbox_potwierdz(inbox, jid, "GOTOWE")["ok"]              # 2e. domknięcie
    # stan końcowy spójny we wszystkich trzech miejscach obiegu:
    assert S.inbox_odczytaj(inbox, jid)["status"] == "GOTOWE"
    rek = json.loads((outbox / f"{jid}.json").read_text(encoding="utf-8"))
    assert rek["id"] == jid and rek["status"] == "OK"
    case = json.loads(vault.read_text(encoding="utf-8"))["cases"][0]
    assert case["audyt_gate"]["gate_0"] == "PASS"
