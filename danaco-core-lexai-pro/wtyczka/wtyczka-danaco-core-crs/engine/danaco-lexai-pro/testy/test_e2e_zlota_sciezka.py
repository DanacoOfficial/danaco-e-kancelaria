# -*- coding: utf-8 -*-
"""
E2E — złota ścieżka: jeden tok przez całą architekturę F1–F6.

Walidacja INTEGRACYJNA (nie jednostkowa): jedna realistyczna sprawa cywilna
przechodzi przez wszystkie warstwy systemu i na każdym etapie wytwarza spójny,
audytowalny wynik. Test jest jednocześnie wykonywalnym „worked example" — czyta
się go jak instrukcję prowadzenia sprawy:

  pre-0 (konflikt interesów) → wszczęcie i metryka → graf sprawy (diagnostyka) →
  prawo + prowenancja (LEX_TRACE) → magistrala terminów (z doręczenia) →
  prognoza ilościowa (EV) → analiza ugodowa (widełki) → audyt bramek → werdykt.

Nie zależy od LibreOffice (pomija skład PDF) — uruchamia się w każdym środowisku
z `lex.db` + numpy. Sprawdza zarówno wyniki modułów, jak i to, że rejestr stanu
sprawy (`.danaco-index`) i kronika (`.danaco-log`) gromadzą komplet śladów.
"""
import sys
from pathlib import Path

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "danaco_rejestr"))

from rejestr import DanacoRejestr            # noqa: E402
from danaco_audit import gate                 # noqa: E402
from danaco_intake import konflikt as KF      # noqa: E402
from danaco_strategia import prognoza as PR   # noqa: E402
from danaco_strategia import ugoda as U       # noqa: E402
from danaco_egzekucja import doreczenia as D  # noqa: E402

SYG = "I C 100/26"
METRYKA = {
    "rezim": "cywilny", "profil": "pozew", "rola": "powod",
    "wartosc_przedmiotu_sporu": 100000,
    # dane przyjęcia (pre-0): identyfikacja klienta + podstawa RODO
    "klient": "Spółka Alfa", "klient_id": "NIP1112223344",
    "przeciwnik": "Jan Kowalski",
    "identyfikacja_klienta": "KRS 0000111", "podstawa_rodo": "art. 6 ust. 1 lit. b RODO",
}


def _zbuduj_graf(rej: DanacoRejestr) -> None:
    """Diagnostyka akt → graf: dowód udowadnia fakt; łańcuch fakt→norma→orzeczenie→skutek."""
    for wid, typ in [("D1", "dowod"), ("F1", "fakt"), ("N1", "norma"),
                     ("O1", "orzeczenie"), ("S1", "skutek"), ("TP", "teza")]:
        rej.dodaj_wezel(wid, typ, pewnosc="wysoka")
    rej.dodaj_krawedz("D1", "F1", "udowadnia")
    rej.dodaj_krawedz("F1", "TP", "wynika_z")     # teza ma pokrycie dowodowe (gate 2)
    rej.dodaj_krawedz("F1", "N1", "wynika_z")
    rej.dodaj_krawedz("N1", "O1", "wzmacnia")
    rej.dodaj_krawedz("O1", "S1", "wzmacnia")      # ścieżka armaty fakt→skutek (prognoza)


def test_zlota_sciezka_pelny_tok(tmp_path, nav):
    portfel = tmp_path
    kat = str(portfel / "sprawa")

    # ── Etap 0 — wszczęcie i metryka (Referent sprawy / DanacoWszczecie) ──────────
    rej = DanacoRejestr(kat, SYG)
    rej.init(metryka=METRYKA)

    # ── Bramka pre-0 — konflikt interesów i zgodność przyjęcia (Recepcja) ────
    pre0 = KF.ocena_pre0(kat, SYG, str(portfel))
    assert pre0["status"] == "PASS", f"pre-0 nie przeszła: {pre0['blokady']}"

    # Świeża instancja rejestru — w realnym użyciu (MCP) każde narzędzie czyta
    # bieżący stan z dysku; w teście musimy odświeżyć, by nie nadpisać sekcji
    # `konflikt` zapisanej przez ocena_pre0 starą kopią w pamięci.
    rej = DanacoRejestr(kat, SYG)

    # ── Diagnostyka akt — graf sprawy ────────────────────────────────────────
    _zbuduj_graf(rej)

    # ── Praca z prawem — pakiet LEX + prowenancja (LEX_TRACE) ────────────────
    nav.pakiet("KC", "471")                     # realne wywołanie bazy → ślad prowenancji
    raport = nav.lex_trace_raport()
    rej.dopisz_lex_trace(raport)
    # Cytujemy REALNE orzeczenie z pobranego pakietu (sygnatura obecna w LEX_TRACE) —
    # tylko taki cytat przechodzi bramkę 3 (prowenancja) i ma sens dla bramki 8 (wierność).
    sygnatura = next((z for e in raport for z in (e.get("zrodla") or [])
                      if z and not str(z).lower().startswith("art")), None)
    assert sygnatura, "brak sygnatury orzeczenia w LEX_TRACE"
    rej.zapisz_sekcje("cytaty", [{
        "sygnatura": sygnatura,
        "teza_pisma": "Nienależyte wykonanie zobowiązania rodzi odpowiedzialność odszkodowawczą",
    }], etap="DanacoLex")

    # ── Prognoza ilościowa (Prognosta) — wartość oczekiwana sporu ────────────
    prog = PR.prognoza_sprawy(kat, SYG, koszt_wlasny=8000, koszt_przeciwnika=5400)
    assert not prog.get("_brak"), "prognoza ilościowa niemożliwa"
    assert prog["wartosc_oczekiwana"] is not None
    assert "graf" in prog["zrodla"]

    # ── Analiza ugodowa (Negocjator) — widełki + spór vs ugoda ───────────────
    ug = U.analiza_ugodowa_sprawy(kat, SYG, oferta=40000,
                                  koszt_wlasny=8000, koszt_przeciwnika=5400)
    assert not ug.get("_brak")
    assert "widelki_ugodowe" in ug and "spor_vs_ugoda" in ug
    assert ug["spor_vs_ugoda"]["rekomendacja"] in ("PRZYJMIJ", "NEGOCJUJ", "ODRZUC")

    # ── Doręczenie wyroku → magistrala terminów (Doręczyciel) ────────────────
    dorez = D.zarejestruj_doreczenie(kat, SYG, {
        "pismo": "wyrok z uzasadnieniem", "kanal": "portal_informacyjny",
        "kierunek": "przychodzace", "adresat": "pełnomocnik", "data_doreczenia": "2026-06-01",
    }, termin={"nazwa": "apelacja", "profil": "apelacja", "rezim": "cywilny",
               "termin_dni": 14, "podstawa": "art. 369 KPC"})
    assert dorez["termin"] is not None
    assert dorez["termin"]["data_uplywu"] == "2026-06-15"   # 1.06 + 14 dni

    # ── Audyt jakości — pełny łańcuch z pre-0 (Audytor) ──────────────────────
    rap = gate.uruchom(kat, SYG, ktore=["pre-0", 0, 1, 2, 3, 4, 5, 6, 7, 8],
                       wiernosc_fn=lambda t, s: nav.wiernosc_cytatu(t, s))
    bramki = {b["gate"]: b for b in rap["bramki"]}
    assert bramki["pre-0"]["status"] == "PASS"      # wolno prowadzić sprawę
    assert bramki[0]["status"] == "PASS"            # reżim cywilny rozpoznany
    assert bramki[2]["status"] == "PASS"            # każda teza ma pokrycie dowodowe
    assert bramki[3]["status"] == "PASS"            # każdy cytat ma ślad LEX_TRACE (prowenancja)
    # Kryterium integracji: pismo NIE jest ZABLOKOWANE i nie ma otwartej blokady
    # krytycznej. DO_POPRAWY jest poprawnym wynikiem złotej ścieżki — bramka 8
    # (wierność cytatu) słusznie sygnalizuje placeholderową tezę do dopracowania;
    # to dowód, że audyt rozróżnia, a nie pozoruje. ZABLOKOWANE = błąd integracji.
    assert rap["blokady_krytyczne"] == 0, \
        f"otwarta blokada krytyczna: {[b['nazwa'] for b in rap['bramki'] if b['blokada'] in ('KRYTYCZNA', 'BLOK')]}"
    assert rap["werdykt"] in ("DOPUSZCZONE", "DO_POPRAWY"), f"werdykt={rap['werdykt']}"

    # ── Weryfikacja kompletności rejestru i kroniki ──────────────────────────
    proj = DanacoRejestr(kat, SYG).projekcja()
    for sekcja in ("konflikt", "prognoza_ilosciowa", "ugoda", "doreczenia", "terminy", "cytaty"):
        assert DanacoRejestr(kat, SYG).odczytaj_sekcje(sekcja) is not None, f"brak sekcji {sekcja}"
    assert proj["lex_trace"] >= 1

    zdarzenia = {w["zdarzenie"] for w in DanacoRejestr(kat, SYG).odczytaj_log()}
    for slad in ("PRE0_KONFLIKT", "PROGNOZA_ILOSCIOWA", "UGODA_ANALIZA",
                 "DORECZENIE_ZAREJESTROWANE", "TERMIN_ZAREJESTROWANY"):
        assert slad in zdarzenia, f"brak śladu {slad} w kronice"
