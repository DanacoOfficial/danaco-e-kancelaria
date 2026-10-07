# -*- coding: utf-8 -*-
"""Testy kontraktu sekcji artefaktów (walidator_artefaktow) + dopięcia mostu.

Pokrycie:
  1. Twarde wymagania sekcji per dokument (fail-loud zamiast pustych PDF).
  2. Tryb 'raport' (env DANACO_WALIDACJA_ARTEFAKTOW) — bez przerywania.
  3. Miękkie braki sekcji — raportowane, nie blokują.
  4. Normalizacja struktur LLM → kanon generatora (dicts → listy par/trójek).
  5. Most: outbox_zapisz egzekwuje komplet pól rekordu artefaktu + sha256.
  6. Most: timeout blokady vaulta konfigurowalny env DANACO_LOCK_TIMEOUT_S.
  7. Most: sync terminów pomija wpisy bez daty lub nazwy.
"""
import sys
from pathlib import Path

import pytest

_SRV = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(_SRV / "danaco_most"))

import walidator_artefaktow as W
import skrzynka as S


# ── 1–2. wymagania twarde ────────────────────────────────────────────────────
def test_analiza_bez_streszczenia_blad_twardy():
    with pytest.raises(W.BladWalidacjiArtefaktu) as e:
        W.przygotuj_ctx("analiza_prawna", {"analiza": {"wnioski": "x"}})
    assert "analiza.streszczenie" in str(e.value)


def test_analiza_bez_sekcji_analiza_blad_twardy():
    with pytest.raises(W.BladWalidacjiArtefaktu):
        W.przygotuj_ctx("analiza_prawna", {})


def test_mapa_bez_state_blad_twardy():
    with pytest.raises(W.BladWalidacjiArtefaktu) as e:
        W.przygotuj_ctx("mapa_sprawy", {"register": {}})
    assert "state" in str(e.value)


def test_state_zlego_typu_blad_twardy():
    with pytest.raises(W.BladWalidacjiArtefaktu):
        W.przygotuj_ctx("karta_kontrolna", {"state": "tekst zamiast dict"})


def test_tryb_raport_nie_przerywa(monkeypatch):
    monkeypatch.setenv("DANACO_WALIDACJA_ARTEFAKTOW", "raport")
    ctx, raport = W.przygotuj_ctx("analiza_prawna", {})
    assert raport["ok"] is False and raport["braki_twarde"]
    assert raport["tryb"] == "raport"


def test_memorandum_bez_niczego_przechodzi():
    ctx, raport = W.przygotuj_ctx("memorandum", {})
    assert raport["ok"] is True
    assert "dossier.termin_rozprawy" in raport["braki_miekkie"]


# ── 3. miękkie braki ─────────────────────────────────────────────────────────
def test_braki_miekkie_raportowane_nie_blokuja():
    ctx, raport = W.przygotuj_ctx("analiza_prawna",
                                  {"analiza": {"streszczenie": "ok"}})
    assert raport["ok"] is True
    assert "analiza.wnioski" in raport["braki_miekkie"]
    assert "analiza.contra" in raport["braki_miekkie"]
    assert "analiza.streszczenie" not in raport["braki_miekkie"]


def test_komplet_sekcji_bez_brakow():
    pelna = {"streszczenie": "s", "rekomendacja": [("Linia", "PATH A")],
             "dekonstrukcja": [("wymiar", [("z", "zn")])],
             "lex": {"artykuly": [("art. 1", "teza")]},
             "subsumpcja": {"kotwica": [("norma", "art. 415 KC")]},
             "kreatywna": [("wymiar", ["prop"])],
             "contra": [("atak", [("k", "o", "R1")])],
             "wnioski": "w"}
    ctx, raport = W.przygotuj_ctx("analiza_prawna", {"analiza": pelna})
    assert raport["braki_miekkie"] == [] and raport["znormalizowano"] == []


# ── 4. normalizacja struktur LLM ─────────────────────────────────────────────
def test_normalizacja_dekonstrukcji_ze_slownikow():
    ctx, raport = W.przygotuj_ctx("analiza_prawna", {"analiza": {
        "streszczenie": "s",
        "dekonstrukcja": [{"wymiar": "chronologia",
                           "znaleziska": [{"znalezisko": "luka dat",
                                           "znaczenie": "podważa wiarygodność"}]}]}})
    assert ctx["analiza"]["dekonstrukcja"] == \
        [("chronologia", [("luka dat", "podważa wiarygodność")])]
    assert "analiza.dekonstrukcja" in raport["znormalizowano"]


def test_normalizacja_contra_dopelnia_trojki():
    ctx, _ = W.przygotuj_ctx("analiza_prawna", {"analiza": {
        "streszczenie": "s",
        "contra": [("procesowy", [("zarzut",)])]}})
    assert ctx["analiza"]["contra"] == [("procesowy", [("zarzut", "—", "—")])]


def test_normalizacja_rekomendacji_ze_slownika():
    ctx, _ = W.przygotuj_ctx("analiza_prawna", {"analiza": {
        "streszczenie": "s", "rekomendacja": {"Linia": "PATH A", "Decyzja": "pozew"}}})
    assert ("Linia", "PATH A") in ctx["analiza"]["rekomendacja"]


def test_normalizacja_lex_ze_slownikow():
    ctx, raport = W.przygotuj_ctx("analiza_prawna", {"analiza": {
        "streszczenie": "s",
        "lex": {"artykuly": [{"pozycja": "art. 415 KC", "teza": "wina"}]}}})
    assert ctx["analiza"]["lex"]["artykuly"] == [("art. 415 KC", "wina")]


def test_struktura_niesprowadzalna_blad_twardy():
    with pytest.raises(W.BladWalidacjiArtefaktu):
        W.przygotuj_ctx("analiza_prawna", {"analiza": {
            "streszczenie": "s", "dekonstrukcja": 42}})


# ── 5. most: walidacja rekordów artefaktów w outbox ─────────────────────────
_SHA = "a" * 64


def test_outbox_artefakt_kompletny_przechodzi(tmp_path):
    r = S.outbox_zapisz(tmp_path / "ob", "job_a", {"status": "OK", "artefakty": [
        {"typ": "analiza_prawna", "format": "pdf",
         "sciezka": "danaco-canvas/analiza_prawna_v1.pdf", "sha256": _SHA}]})
    assert r["ok"] is True


def test_outbox_artefakt_bez_pol_odrzucony(tmp_path):
    r = S.outbox_zapisz(tmp_path / "ob", "job_b", {"status": "OK", "artefakty": [
        {"typ": "analiza_prawna", "sciezka": "x.pdf"}]})
    assert r["ok"] is False and r["powod"] == "NIEPELNY_ARTEFAKT"
    assert set(r["braki"]) == {"format", "sha256"}
    assert not (tmp_path / "ob" / "job_b.json").exists()


def test_outbox_artefakt_zly_sha_odrzucony(tmp_path):
    r = S.outbox_zapisz(tmp_path / "ob", "job_c", {"status": "OK", "artefakty": [
        {"typ": "t", "format": "pdf", "sciezka": "x.pdf", "sha256": "zly"}]})
    assert r["ok"] is False and r["powod"] == "ZLY_SHA256_ARTEFAKTU"


def test_outbox_artefakt_nie_dict_odrzucony(tmp_path):
    r = S.outbox_zapisz(tmp_path / "ob", "job_d",
                        {"status": "OK", "artefakty": ["plik.pdf"]})
    assert r["ok"] is False and r["powod"] == "ZLY_TYP_ARTEFAKTY"


# ── 6. most: konfigurowalny timeout blokady ──────────────────────────────────
def test_lock_timeout_z_env(monkeypatch):
    monkeypatch.setenv("DANACO_LOCK_TIMEOUT_S", "7.5")
    assert S._lock_timeout_s() == 7.5
    monkeypatch.setenv("DANACO_LOCK_TIMEOUT_S", "nie-liczba")
    assert S._lock_timeout_s() == S._LOCK_TIMEOUT_S
    monkeypatch.setenv("DANACO_LOCK_TIMEOUT_S", "-1")
    assert S._lock_timeout_s() == S._LOCK_TIMEOUT_S
    monkeypatch.delenv("DANACO_LOCK_TIMEOUT_S")
    assert S._lock_timeout_s() == S._LOCK_TIMEOUT_S


# ── 7. most: schemat terminów na moście ──────────────────────────────────────
def test_zbierz_stan_pomija_wadliwe_terminy(tmp_path):
    from rejestr import DanacoRejestr
    syg = "I C 900/26"
    r = DanacoRejestr(str(tmp_path / "Sprawa W"), syg)
    r.init(metryka={"rezim": "cywilny"})
    r.zapisz_sekcje("terminy", [
        {"nazwa": "apelacja", "uplywa_dnia_roboczego": "2026-07-01"},
        {"uplywa_dnia_roboczego": "2026-06-20"},          # bez nazwy — odpada
        {"nazwa": "bez daty"},                            # bez daty — odpada
        "smieciowy wpis",                                 # zły typ — odpada
    ], etap="DanacoTerminy")
    delta = S.zbierz_stan(tmp_path / "Sprawa W", syg)
    assert [t["nazwa"] for t in delta["terminy"]] == ["apelacja"]
