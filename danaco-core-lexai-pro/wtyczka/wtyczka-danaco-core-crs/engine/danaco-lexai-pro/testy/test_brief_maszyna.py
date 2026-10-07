# -*- coding: utf-8 -*-
"""Testy fazy 5 (to-be §8.4): maszyna stanów briefu odporna na cofnięcia.

Stan briefu jest jawnym polem `orkiestracja.brief = {wersja, hash, status}`
indexu: zapis sekcji 'brief' → DO_AKCEPTACJI; akceptacja operatora →
ZAAKCEPTOWANY (z migawką podstawy); późniejszy zapis sekcji wpływającej
(fakty/strategia/cytaty/graf) → NIEAKTUALNY; preset 'pismo' odmawia startu
na briefie NIEAKTUALNYM."""
import json

from danaco_most import skrzynka as S
from rejestr import DanacoRejestr


def _sprawa(case_dir, syg):
    r = DanacoRejestr(case_dir, syg)
    r.init(metryka={"rezim": "cywilny"})
    return r


def test_cykl_roboczy_do_akceptacji_zaakceptowany_nieaktualny(tmp_path):
    case_dir, syg = tmp_path / "Sprawa B", "I C 10/26"
    r = _sprawa(case_dir, syg)

    # ROBOCZY: brief jeszcze nie powstał
    assert S.brief_stan(case_dir, syg)["status"] == "ROBOCZY"
    # zapis sekcji 'brief' → DO_AKCEPTACJI (hash utrwalony w orkiestracja.brief)
    r.zapisz_sekcje("brief", {"elementy": 11}, etap="DanacoStudio")
    stan = S.brief_stan(case_dir, syg)
    assert stan["status"] == "DO_AKCEPTACJI" and stan["wersja"] == 1 and stan["hash"]
    idx = json.loads((case_dir / ".danaco-rejestr" / ".danaco-index")
                     .read_text(encoding="utf-8"))
    assert idx["orkiestracja"]["brief"]["status"] == "DO_AKCEPTACJI"
    # akceptacja operatora → ZAAKCEPTOWANY (idempotentna)
    a = S.brief_akceptuj(case_dir, syg)
    assert a["ok"] and a["brief"]["status"] == "ZAAKCEPTOWANY"
    assert S.brief_akceptuj(case_dir, syg).get("idempotentne") is True
    # zapis FAKTÓW po akceptacji → NIEAKTUALNY (cofnięcie punktu kontrolnego)
    r.zapisz_sekcje("fakty", [{"id": "F1"}], etap="DanacoDiagnostic")
    assert S.brief_stan(case_dir, syg)["status"] == "NIEAKTUALNY"
    # akceptacja NIEAKTUALNEGO briefu jest odmawiana
    odmowa = S.brief_akceptuj(case_dir, syg)
    assert odmowa["ok"] is False and odmowa["powod"] == "BRIEF_NIEAKTUALNY"


def test_nowy_brief_zdejmuje_nieaktualnosc_a_graf_cofa_akceptacje(tmp_path):
    case_dir, syg = tmp_path / "Sprawa G", "I C 11/26"
    r = _sprawa(case_dir, syg)
    r.zapisz_sekcje("brief", {"elementy": 1}, etap="DanacoStudio")
    assert S.brief_akceptuj(case_dir, syg)["ok"]
    r.zapisz_sekcje("strategia", {"linia": "A"}, etap="DanacoStrategia")
    assert S.brief_stan(case_dir, syg)["status"] == "NIEAKTUALNY"
    # regeneracja briefu (nowa treść = nowy hash) → znów DO_AKCEPTACJI
    r.zapisz_sekcje("brief", {"elementy": 2}, etap="DanacoStudio")
    assert S.brief_stan(case_dir, syg)["status"] == "DO_AKCEPTACJI"
    assert S.brief_akceptuj(case_dir, syg)["ok"]
    # zmiana GRAFU po akceptacji również cofa (hash grafu w podstawie)
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    assert S.brief_stan(case_dir, syg)["status"] == "NIEAKTUALNY"


def test_akceptacja_bez_briefu_odmowa(tmp_path):
    case_dir, syg = tmp_path / "Sprawa N", "I C 12/26"
    _sprawa(case_dir, syg)
    a = S.brief_akceptuj(case_dir, syg)
    assert a["ok"] is False and a["powod"] == "BRAK_BRIEFU"
    assert S.brief_akceptuj(tmp_path / "nie_ma", syg)["powod"] == "BRAK_SPRAWY"


def test_zbierz_stan_raportuje_stan_briefu_do_ui(tmp_path):
    case_dir, syg = tmp_path / "Sprawa U", "I C 13/26"
    r = _sprawa(case_dir, syg)
    # DO_AKCEPTACJI → inbox OCZEKUJE_AKCEPTACJI_BRIEFU (punkt kontrolny w UI)
    r.zapisz_sekcje("brief", {"elementy": 11}, etap="DanacoStudio")
    delta = S.zbierz_stan(case_dir, syg)
    assert delta["brief"]["status"] == "DO_AKCEPTACJI"
    assert delta["inbox"]["stan"] == "OCZEKUJE_AKCEPTACJI_BRIEFU"
    # ZAAKCEPTOWANY → brak flagi inbox (nic nie czeka na operatora)
    assert S.brief_akceptuj(case_dir, syg)["ok"]
    delta = S.zbierz_stan(case_dir, syg)
    assert delta["brief"]["status"] == "ZAAKCEPTOWANY" and "inbox" not in delta
    # zapis faktów po akceptacji → NIEAKTUALNY, UI dostaje ostrzeżenie
    r.zapisz_sekcje("fakty", [{"id": "F1"}], etap="DanacoDiagnostic")
    delta = S.zbierz_stan(case_dir, syg)
    assert delta["brief"]["status"] == "NIEAKTUALNY"
    assert delta["inbox"]["stan"] == "BRIEF_NIEAKTUALNY"


def test_preset_pismo_odmawia_przy_nieaktualnym_briefie(tmp_path):
    """Domknięcie scenariusza §8.4: operator zaakceptował brief, agent wrócił
    do analizy (zapis faktów) — preset 'pismo' NIE startuje na cofniętym briefie."""
    inbox = tmp_path / "_mcp_inbox"
    case_folder, syg = "Sprawa P", "I C 14/26"
    r = _sprawa(tmp_path / case_folder, syg)
    r.zapisz_sekcje("brief", {"elementy": 11}, etap="DanacoStudio")
    assert S.brief_akceptuj(tmp_path / case_folder, syg)["ok"]
    r.zapisz_sekcje("fakty", [{"id": "F1"}], etap="DanacoDiagnostic")  # cofnięcie

    z = S.zapisz_zlecenie(inbox, case_folder, syg, "pismo")
    w = S.podejmij_zlecenie(inbox, z["job_id"], sprawy_dir=tmp_path)
    assert w["ok"] is False and w["powod"] == "BRIEF_NIEAKTUALNY"
    # odmowa NIE podjęła zlecenia (zostaje NOWE — operator widzi je w obiegu)
    assert S.inbox_odczytaj(inbox, z["job_id"])["status"] == "NOWE"


def test_preset_pismo_startuje_na_swiezej_sprawie_i_ostrzega_przy_do_akceptacji(tmp_path):
    inbox = tmp_path / "_mcp_inbox"
    case_folder, syg = "Sprawa S", "I C 15/26"
    r = _sprawa(tmp_path / case_folder, syg)
    # ROBOCZY (brief dopiero powstanie) → podjęcie bez przeszkód
    z1 = S.zapisz_zlecenie(inbox, case_folder, syg, "pismo")
    w1 = S.podejmij_zlecenie(inbox, z1["job_id"], sprawy_dir=tmp_path)
    assert w1["ok"] and "ostrzezenie" not in w1
    # DO_AKCEPTACJI → podjęcie z ostrzeżeniem (ponowny przebieg nadpisze brief)
    r.zapisz_sekcje("brief", {"elementy": 11}, etap="DanacoStudio")
    z2 = S.zapisz_zlecenie(inbox, case_folder, syg, "pismo")
    w2 = S.podejmij_zlecenie(inbox, z2["job_id"], sprawy_dir=tmp_path)
    assert w2["ok"] and "BRIEF_CZEKA_NA_AKCEPTACJE" in w2["ostrzezenie"]
