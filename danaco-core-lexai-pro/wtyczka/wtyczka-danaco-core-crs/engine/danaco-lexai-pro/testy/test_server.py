import importlib.util
import pytest
from pathlib import Path

SRV = Path(__file__).resolve().parents[1] / "server.py"

def _server_mod():
    spec = importlib.util.spec_from_file_location("danaco_server", SRV)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m

@pytest.mark.skipif(importlib.util.find_spec("mcp") is None, reason="brak mcp SDK")
def test_serwer_buduje_sie():
    m = _server_mod()
    import asyncio
    mcp = m._zbuduj_serwer()
    tools = asyncio.run(mcp.list_tools())
    # F4 to-be: liczba narzędzi rośnie wraz z fazami (sprawa_graf_waliduj,
    # sprawa_dodaj_podgraf, orchestrator_wznow); jedynym źródłem liczby jest
    # `capabilities` — tu tylko dolna granica strzegąca przed regresją rejestracji.
    assert len(tools) >= 74

@pytest.mark.skipif(importlib.util.find_spec("mcp") is None, reason="brak mcp SDK")
def test_kluczowe_narzedzia_obecne():
    m = _server_mod()
    import asyncio
    nazwy = {t.name for t in asyncio.run(m._zbuduj_serwer().list_tools())}
    for n in ("lex_pakiet", "lex_wiernosc_cytatu", "gate_audyt", "etap_waliduj",
              "kontrakt_etap", "studio_analiza_prawna", "sprawa_init", "orchestrator_router",
              "styl_waliduj", "styl_diagnozuj", "styl_most_argumentacyjny",
              "studio_draft", "studio_mowa_koncowa", "studio_render",
              "koszty_oplata_cywilna", "proc_wlasciwosc_rzeczowa", "contra_szkielet",
              # warstwa agentowa (F1) i magistrala terminów (F3)
              "agent_rejestr", "orchestrator_deleguj", "orchestrator_petla",
              "orchestrator_etap",
              "terminy_zarejestruj", "terminy_skanuj", "terminy_portfel",
              # pętla wyników + prognoza ilościowa (F4); ugoda, pre-0, asystent rozprawy (F5)
              "wynik_zapisz", "wynik_rozstrzygniecia", "wynik_kalibracja",
              "prognoza_ilosciowa", "ugoda_analiza", "intake_pre0",
              "studio_memorandum_rozprawa",
              # interfejs doręczeń (F6)
              "doreczenia_pakiet", "doreczenia_zarejestruj",
              # most z aplikacją DanacoHUB (konfiguracja+plan, skrzynka, sync-back)
              "hub_plan", "hub_inbox_lista", "hub_inbox_potwierdz",
              "hub_outbox_zapisz", "hub_sync_vault", "hub_metadane_zapisz",
              # faza 5 to-be (§8.2–8.4): lease, finalizacja, pojednanie, brief
              "hub_podejmij", "hub_zakoncz", "hub_pojednaj", "hub_brief_akceptuj",
              # pipeline aktualności i prowenancji bazy LEX (blueprint §3.6)
              "lex_aktualnosc", "lex_manifest", "lex_synchronizacja_diff",
              "lex_prowenancja_orzeczenia"):
        assert n in nazwy

def test_capabilities_zawiera_lex_db():
    m = _server_mod()
    assert "lex_db" in m._capabilities()


@pytest.mark.skipif(importlib.util.find_spec("mcp") is None, reason="brak mcp SDK")
def test_zapewnij_lex_db_rozpakowuje_xz(tmp_path):
    """Wariant paczki .plugin: brak lex.db + obecny lex.db.xz => automatyczne
    rozpakowanie (zapis atomowy) + weryfikacja integralności (quick_check);
    z bazą na miejscu — idempotentny no-op. Zawartość musi być PRAWDZIWĄ bazą
    SQLite — od recenzji 2026-06-10 śmieciowe bajty są odrzucane i usuwane."""
    import lzma
    import sqlite3
    m = _server_mod()
    src = tmp_path / "src.db"
    con = sqlite3.connect(str(src))
    con.execute("CREATE TABLE akty(a)")
    con.commit(); con.close()
    dane = src.read_bytes()
    db = tmp_path / "lex.db"
    with lzma.open(str(db) + ".xz", "wb") as z:
        z.write(dane)
    assert m._zapewnij_lex_db(db) is True
    assert db.read_bytes() == dane
    assert m._zapewnij_lex_db(db) is True          # idempotencja
    assert m._zapewnij_lex_db(tmp_path / "nie_ma.db") is False


def test_capabilities_ocr_to_modul_i_binarka():
    """OCR raportowany jako koniunkcja modułu pytesseract i binarki tesseract
    (sam moduł dawał fałszywie zielony status); numpy jawnie w raporcie."""
    cap = _server_mod()._capabilities()
    assert "tesseract_bin" in cap and "numpy" in cap
    if not cap["tesseract_bin"]:
        assert cap["pytesseract"] is False
