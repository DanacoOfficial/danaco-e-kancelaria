#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoOrchestrator — rdzen routingu i decyzji (Danaco Core CRS Pro)
==================================================================

Orkiestrator jest INZYNIEREM GLOWNYM: koordynuje, mierzy jakosc i kieruje tok.
Nie podejmuje decyzji merytorycznych — wybor wiodacej linii argumentacyjnej
(„armaty") nalezy do agenta Strateg (danaco_strategia.strateg).

- router_wejscia()      : klasyfikuje stan wejscia sprawy -> pipeline 1a/1b/1c
- selekcja_armaty()     : DELEGUJE do Stratega (selekcja: min + wartosc oczekiwana, nie srednia)
- samoocena()           : porownuje wynik etapu z progami kontraktu (routing po jakosci)
- deleguj()             : delegacja jednego komponentu agentowi + ocena (etap_waliduj)
- deleguj_etap()        : delegacja CALEGO etapu jednemu agentowi etapu (kontrakt zlozony 34->7, F2 obok)
- checkpoint()          : TWARDY checkpoint decyzji operatora — staje i czeka (osad czlowieka jako krok)
- petla_scenariusza()   : pelna petla deleguj->ocena->DALEJ/ZAWROC, ze stopami na checkpointach
- petla_stylu()         : DELEGUJE diagnoze do DanacoStyl i petluje poprawki redakcji (W-jezyk-2)
- wznow()               : plan wznowienia przerwanej petli od ostatniego spojnego punktu

Orkiestracja odporna na blad: przed kazda delegacja petla stawia
punkt kontrolny — wpis CHECKPOINT w .danaco-log + pozycja petli w sekcji
`orkiestracja` indexu. Po bledzie/przerwaniu sprawa ma jawny stan
WYMAGA_WZNOWIENIA z zapisana pozycja; `wznow` czyta pozycje, waliduje spojnosc
ukonczonych komponentow i zwraca plan kontynuacji. Rollback nie jest celem —
celem jest jawnosc niedokonczenia zamiast cichej czesciowosci.
"""
from __future__ import annotations

import sys
from datetime import datetime, timezone
from pathlib import Path

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

from rejestr import DanacoRejestr, KAT_REJESTR, KAT_CANVAS  # noqa: E402
from danaco_strategia.strateg import selekcja_armaty as _selekcja_armaty  # noqa: E402
from danaco_wspolne.typy import WynikSamooceny  # noqa: E402 — tylko anotacje

_AKTA_EXT = {".pdf", ".docx", ".doc", ".jpg", ".jpeg", ".png", ".tif", ".tiff", ".txt", ".rtf"}

# A-06: sekcja indexu, w ktorej modul-skill zapisuje swoj wynik. Sluzy do wykrycia
# „modul przeszedl DALEJ bez progow, ale nie wniosl danych" (MODUL_BEZ_DANYCH).
# Komponent spoza mapy -> sekcja nieznana -> bez ostrzezenia (brak falszywych alarmow).
_SEKCJA_MODULU = {
    "DanacoKoszty": "kalkulacja_kosztow",
    "DanacoPrognoza": "prognoza_ilosciowa",
    "DanacoUgoda": "ugoda",
    "DanacoZarzuty": "zarzuty_apelacji",
    # Forum/Terminy/Proof/Orzecznictwo/Zabezpieczenie/Egzekucja/Zgodnosc/
    # Doreczenia/Styl nie persystuja dedykowanej sekcji per-sprawa (pisza przez
    # tools/HUB lub zwracaja transient). Pozostaja NIEZMAPOWANE — _sekcja_ma_dane
    # zwroci None, a orkiestrator zostawi jawny slad MODUL_SEKCJA_NIEZMAPOWANA
    # (audyt v2 #33: koniec cichego DALEJ bez sladu; bez falszywych MODUL_BEZ_DANYCH
    # dla modulow, ktorych wkladu nie umiemy zlokalizowac w indeksie).
}


def _sekcja_ma_dane(rej: DanacoRejestr, sekcja: "str | None") -> "bool | None":
    """Czy modul wniosl dane do swojej sekcji indexu. Sekcja niezmapowana
    (None) -> None (nie wiemy — sygnalizujemy osobno). Sprawa bez rejestru lub
    pusta/brak sekcji -> False (modul nic nie wniosl); dane obecne -> True."""
    if sekcja is None:
        return None
    if not rej.istnieje():
        return False
    try:
        dane = rej.odczytaj_sekcje(sekcja)
    except Exception:
        return False
    return bool(dane)

# Stany petli w sekcji `orkiestracja`
PETLA_W_TOKU = "W_TOKU"
PETLA_ZATRZYMANA = "ZATRZYMANA"          # ZAWROC/CZEKA — normalny stop jakosciowy
PETLA_WYMAGA_WZNOWIENIA = "WYMAGA_WZNOWIENIA"  # wyjatek albo BLAD wywolania
PETLA_UKONCZONA = "UKONCZONA"
PETLA_CZEKA_NA_DECYZJE = "CZEKA_NA_DECYZJE"   # twardy checkpoint — petla staje i czeka na operatora
PETLA_KONTYNUOWAC_NA_SESJI = "KONTYNUACJA_W_NOWEJ_SESJI"  # Patch hotfix 2026-06-20 #4: limit sesji
# Pętla iteracyjna STRATEG↔SĘDZIA (audyt W-sedzia-1/2, W-glebia-1/2): werdykt
# UPADA/DO PRZEBUDOWY ZAWRACA tok do Stratega (DanacoTrigger) z licznikiem prób.
PETLA_ZAWRACA_DO_STRATEGA = "ZAWRACA_DO_STRATEGA"  # auto-iteracja przebudowy osi
PETLA_LIMIT_PROB_PRZEBUDOWY = "LIMIT_PROB_PRZEBUDOWY"  # wyczerpany limit — czeka na operatora

# Komponent, do którego zawraca tok po obaleniu osi przez próbny sąd (wybór osi).
KOMPONENT_STRATEGA = "DanacoTrigger"

# Patch hotfix 2026-06-20 #4: maksymalna liczba delegacji na jedna sesje petli.
# Cel: chronic przed urywaniem sesji (budzet tokenow modelu klienta) — gdy
# liczba krokow przekracza limit, petla zatrzymuje sie z zachowanym checkpointem
# i instrukcja wznowienia w nowej sesji (`orchestrator_wznow`).
# Override przez env DANACO_PETLA_MAX_KROKOW (0 = bez limitu, zachowanie sprzed patcha).
import os as _os
try:
    PETLA_MAX_KROKOW = int(_os.environ.get("DANACO_PETLA_MAX_KROKOW", "12"))
except (TypeError, ValueError):
    PETLA_MAX_KROKOW = 12

# ── Twarde checkpointy decyzji operatora (osad czlowieka jako KROK) ───────────
# Decyzja prowadzacego nie jest zdaniem w prozie — jest punktem, w ktorym maszyna
# STAJE i czeka na jawna decyzje (zapisana przez `checkpoint`/orchestrator_checkpoint),
# zamiast „przeleciec" do bramki. Operacjonalizuje pozycje systemu jako rusztowania.
# Dwa checkpointy sa stopami petli (przed komponentem); BRIEF jest stopem wewnatrz
# DanacoStudio (brief przed redakcja pelnego pisma).
CHECKPOINTY = {
    "WIODACA_LINIA": {
        "przed": "DanacoSedzia",
        "co": "Zatwierdzenie wiodacej linii (armaty glownej) wybranej przez DanacoTrigger.",
        "zrodlo": "armata",
        "decyzje": ["ZATWIERDZ", "ZMIEN_LINIE", "ODRZUC"],
        "przepuszczaja": ["ZATWIERDZ"],
    },
    "WERDYKT_SEDZIEGO": {
        "przed": "DanacoStudio",
        "co": "Reakcja na werdykt probnego sadu (BRONI SIE / UPADA / DO PRZEBUDOWY).",
        "zrodlo": "werdykt_sedziego",
        "decyzje": ["PRZYJMIJ", "ARMATA_ZAPASOWA", "PRZEBUDUJ", "MIMO_TO_DALEJ"],
        "przepuszczaja": ["PRZYJMIJ", "MIMO_TO_DALEJ"],
    },
    "BRIEF": {
        "przed": "pismo",   # stop wewnatrz DanacoStudio (nie granica petli komponentow)
        "co": "Zatwierdzenie briefu pisma (11 elementow) przed redakcja pelnego pisma.",
        "zrodlo": "brief",
        "decyzje": ["ZATWIERDZ", "POPRAW"],
        "przepuszczaja": ["ZATWIERDZ"],
    },
}
# Gate wymagany PRZED wejsciem w komponent petli (klucz=komponent -> punkt checkpointu).
CHECKPOINT_PRZED_KOMPONENTEM = {
    cfg["przed"]: punkt for punkt, cfg in CHECKPOINTY.items()
    if cfg["przed"] in ("DanacoSedzia", "DanacoStudio")
}
SEKCJA_DECYZJI = "decyzje_operatora"


def stan_checkpointu(katalog_sprawy: str, sygnatura: str, punkt: str) -> dict:
    """Stan decyzji operatora dla danego checkpointu (z sekcji `decyzje_operatora`).

    Zwraca {punkt, status, decyzja, przepuszcza}. `przepuszcza`=True dopiero gdy
    operator podjal decyzje akceptujaca (CHECKPOINTY[punkt]['przepuszczaja']) —
    inaczej petla nie przekroczy tego punktu.
    """
    cfg = CHECKPOINTY.get(punkt)
    if not cfg:
        return {"punkt": punkt, "_blad": "NIEZNANY_CHECKPOINT",
                "dozwolone": list(CHECKPOINTY)}
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    wszystkie = rej.odczytaj_sekcje(SEKCJA_DECYZJI) if rej.istnieje() else None
    wpis = (wszystkie or {}).get(punkt) if isinstance(wszystkie, dict) else None
    decyzja = (wpis or {}).get("decyzja")
    przepuszcza = bool(decyzja in cfg["przepuszczaja"])
    return {"punkt": punkt, "status": (wpis or {}).get("status", "BRAK"),
            "decyzja": decyzja, "przepuszcza": przepuszcza,
            "co": cfg["co"], "zrodlo": cfg["zrodlo"], "decyzje": cfg["decyzje"]}


def checkpoint(katalog_sprawy: str, sygnatura: str, punkt: str,
               decyzja: str | None = None, uzasadnienie: str = "") -> dict:
    """Twardy checkpoint decyzji operatora — rejestruje decyzje albo zwraca, co
    decydujemy.

    Bez `decyzja`: zwraca specyfikacje punktu (co zatwierdzasz, gdzie zajrzec,
    dozwolone decyzje) i znaczy status OCZEKUJE — system jawnie czeka.
    Z `decyzja`: waliduje ja wzgledem katalogu, zapisuje do sekcji
    `decyzje_operatora[punkt]` i znaczy w dzienniku. Decyzja akceptujaca otwiera
    bramke (petla rusza dalej); pozostale zawracaja tok (zmiana linii, armata
    zapasowa, przebudowa, poprawa briefu).
    """
    cfg = CHECKPOINTY.get(punkt)
    if not cfg:
        return {"_blad": "NIEZNANY_CHECKPOINT", "punkt": punkt, "dozwolone": list(CHECKPOINTY)}
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    if not rej.istnieje():
        return {"_blad": "BRAK_SPRAWY", "punkt": punkt,
                "opis": "sprawa nie ma rejestru (.danaco-index) — checkpoint dotyczy prowadzonej sprawy"}
    biezace = rej.odczytaj_sekcje(SEKCJA_DECYZJI)
    biezace = dict(biezace) if isinstance(biezace, dict) else {}

    if not decyzja:
        biezace[punkt] = {"status": "OCZEKUJE", "decyzja": None, "ts": _teraz()}
        rej.zapisz_sekcje(SEKCJA_DECYZJI, biezace, etap="DanacoOrchestrator")
        rej.dopisz_log("CHECKPOINT_OCZEKUJE", etap="DanacoOrchestrator",
                       szczegoly={"punkt": punkt})
        return {"punkt": punkt, "status": "OCZEKUJE", "przepuszcza": False,
                "co": cfg["co"], "zrodlo": cfg["zrodlo"], "decyzje": cfg["decyzje"],
                "instrukcja": (f"Przejrzyj sekcje '{cfg['zrodlo']}' i podejmij decyzje: "
                               f"orchestrator_checkpoint(..., '{punkt}', decyzja=...) "
                               f"z jednej z: {cfg['decyzje']}")}

    d = str(decyzja).strip().upper()
    if d not in cfg["decyzje"]:
        return {"_blad": "NIEDOZWOLONA_DECYZJA", "punkt": punkt,
                "decyzja": d, "dozwolone": cfg["decyzje"]}

    # SPÓJNOŚĆ TREŚCI WERDYKTU ↔ DECYZJI (audyt W-sedzia-4): przy werdykcie
    # UPADA / DO PRZEBUDOWY nie wolno „PRZYJMIJ" obalonej osi jednym klikiem —
    # przyjęcie znaczy „oś się broni", co przeczy werdyktowi. Dozwolone są wtedy
    # tylko ścieżki przebudowy (ARMATA_ZAPASOWA / PRZEBUDUJ) albo ŚWIADOME
    # MIMO_TO_DALEJ (z obowiązkowym uzasadnieniem). To wiąże jakościowy werdykt
    # z siłą sprawczą w przepływie, zamiast pozwalać przepuścić obaloną oś.
    if punkt == "WERDYKT_SEDZIEGO":
        werdykt = _werdykt_aktualny(rej)
        if werdykt in ("UPADA", "DO_PRZEBUDOWY"):
            if d == "PRZYJMIJ":
                return {"_blad": "DECYZJA_SPRZECZNA_Z_WERDYKTEM", "punkt": punkt,
                        "decyzja": d, "werdykt": werdykt,
                        "opis": (f"werdykt próbnego sądu to {werdykt} — nie można PRZYJMIJ "
                                 "obalonej osi; wybierz PRZEBUDUJ / ARMATA_ZAPASOWA, "
                                 "albo świadome MIMO_TO_DALEJ z uzasadnieniem"),
                        "dozwolone": ["ARMATA_ZAPASOWA", "PRZEBUDUJ", "MIMO_TO_DALEJ"]}
            if d == "MIMO_TO_DALEJ" and not (uzasadnienie or "").strip():
                return {"_blad": "MIMO_TO_DALEJ_WYMAGA_UZASADNIENIA", "punkt": punkt,
                        "decyzja": d, "werdykt": werdykt,
                        "opis": ("przejście MIMO werdyktu obalającego wymaga świadomego "
                                 "uzasadnienia — wpisz, dlaczego pismo ma powstać na osi, "
                                 "którą próbny sąd uznał za obaloną")}
    przepuszcza = d in cfg["przepuszczaja"]
    biezace[punkt] = {"status": "PODJETA", "decyzja": d, "przepuszcza": przepuszcza,
                      "uzasadnienie": (uzasadnienie or "").strip(), "ts": _teraz()}
    rej.zapisz_sekcje(SEKCJA_DECYZJI, biezace, etap="DanacoOrchestrator")
    rej.dopisz_log("CHECKPOINT_DECYZJA", etap="DanacoOrchestrator",
                   szczegoly={"punkt": punkt, "decyzja": d, "przepuszcza": przepuszcza})
    return {"punkt": punkt, "status": "PODJETA", "decyzja": d, "przepuszcza": przepuszcza,
            "nastepny_krok": ("tok moze ruszyc dalej (orchestrator_petla)" if przepuszcza
                              else "tok zawraca — wykonaj decyzje przed kontynuacja")}


def _teraz() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


# ── Licznik prób przebudowy osi (pętla STRATEG↔SĘDZIA) ──────────────────────
# Trwały w sekcji `orkiestracja` pod kluczem 'proby_przebudowy', by limit działał
# między wywołaniami pętli (model przebudowuje oś poza orkiestratorem i wznawia).
def _limit_prob_przebudowy() -> int:
    try:
        from danaco_wspolne import progi as P
        return int(P.ITERACJA_STRATEG_SEDZIA["max_prob_przebudowy_osi"])
    except Exception:
        return 3


def _proby_przebudowy(rej: DanacoRejestr) -> int:
    if not rej.istnieje():
        return 0
    try:
        d = rej.odczytaj_orkiestracje("proby_przebudowy")
    except Exception:
        return 0
    if isinstance(d, dict):
        return int(d.get("liczba", 0) or 0)
    return int(d or 0) if isinstance(d, (int, float)) else 0


def _zapisz_proby_przebudowy(rej: DanacoRejestr, liczba: int) -> None:
    if rej.istnieje():
        rej.zapisz_orkiestracje("proby_przebudowy", {"liczba": int(liczba), "ts": _teraz()})


def _werdykt_aktualny(rej: DanacoRejestr) -> "str | None":
    """Kanoniczny klucz werdyktu próbnego sądu z sekcji `werdykt_sedziego`
    (UPADA / DO_PRZEBUDOWY / BRONI_SIE) albo None. Służy do wiązania treści
    werdyktu z dozwolonymi decyzjami operatora na checkpoincie."""
    if not rej.istnieje():
        return None
    try:
        w = rej.odczytaj_sekcje("werdykt_sedziego")
    except Exception:
        return None
    if not isinstance(w, dict):
        return None
    sur = str(w.get("werdykt", "")).strip().upper().replace(" ", "_").replace("Ę", "E")
    return sur or None


def _rozstrzygnij_bramke_autonomicznie(rej: "DanacoRejestr", punkt: str) -> "tuple[str | None, str]":
    """Orchestrator ROZSTRZYGA WŁASNĄ bramkę kontrolną ze swojego stanu — bez
    operatora. WIODĄCA_LINIA / WERDYKT_SĘDZIEGO to bramki STERUJĄCE orchestratora
    (nie pytania do człowieka): tok ma jechać autonomicznie. Zwraca
    (decyzja_przepuszczająca, uzasadnienie) albo (None, powod) — i dopiero (None)
    znaczy realny wyjątek, w którym tok faktycznie czeka na operatora.

    Reguły = stan toku, nie zgadywanie:
      WIODĄCA_LINIA   → armata wybrana przez Trigger ⇒ ZATWIERDZ; brak armaty ⇒ None.
      WERDYKT_SĘDZIEGO→ BRONI_SIE/brak ⇒ PRZYJMIJ; UPADA/DO_PRZEBUDOWY (po wyczerpaniu
                        pętli STRATEG↔SĘDZIA) ⇒ MIMO_TO_DALEJ z jawnym uzasadnieniem
                        (redakcja na najlepszej dostępnej osi — operator ocenia WYNIK).
    """
    if punkt == "WIODACA_LINIA":
        try:
            armata = rej.odczytaj_sekcje("armata")
        except Exception:
            armata = None
        if armata:
            return ("ZATWIERDZ", "orchestrator: wiodąca linia (armata) wybrana przez Trigger — tok rusza do próbnego sądu")
        return (None, "brak wybranej armaty głównej — nie ma czego zatwierdzić")
    if punkt == "WERDYKT_SEDZIEGO":
        werdykt = _werdykt_aktualny(rej)
        if werdykt in ("UPADA", "DO_PRZEBUDOWY"):
            return ("MIMO_TO_DALEJ",
                    f"orchestrator: werdykt {werdykt} po wyczerpaniu pętli przebudowy osi "
                    "— redakcja na najlepszej dostępnej osi do oceny operatora")
        return ("PRZYJMIJ", "orchestrator: oś broni się przed próbnym sądem — tok do redakcji")
    return (None, f"bramka {punkt} bez reguły autonomicznej")


# ── Pętla iteracyjna STYL↔REDAKCJA (W-jezyk-2) ──────────────────────────────
# Kanon (Legal Style / METODYKA — redakcja jest jakościowa, nie jednorazowa):
# po redakcji pisma (DanacoStudio) warstwa stylu (DanacoStyl) DIAGNOZUJE tekst
# (siedmiowymiarowa diagnostyka językowa + linter SN). Gdy diagnoza FAIL, tok
# ZAWRACA do redakcji z konkretną listą naruszeń do usunięcia — i pętli, aż
# pismo przejdzie albo wyczerpie limit prób (wtedy staje na operatorze). Wcześniej
# warstwa stylu istniała (diagnostyka_jezykowa_rozszerzona / styl_api / Gate 6),
# ale NIE była SPIĘTA z pętlą poprawek: orchestrator delegował DanacoStudio i szedł
# dalej bez sprzężenia zwrotnego stylu. To wiring tej pętli — analogiczny do
# STRATEG↔SĘDZIA: licznik prób trwały w `orkiestracja`, eskalacja do operatora po
# limicie. Orchestrator NIE redaguje merytorycznie — diagnozuje (deleguje do styl)
# i zwraca dyrektywę poprawki (faktyczne przepisanie robi agent redakcji/model).
PETLA_STYL_PASS = "STYL_PASS"                     # diagnoza językowa zielona — pismo gotowe stylistycznie
PETLA_ZAWRACA_DO_REDAKCJI = "ZAWRACA_DO_REDAKCJI"  # diagnoza FAIL — poprawka stylu i ponowna diagnoza
PETLA_LIMIT_PROB_REDAKCJI = "LIMIT_PROB_REDAKCJI"  # wyczerpany limit poprawek — czeka na operatora
PETLA_STYL_BRAK_PISMA = "STYL_BRAK_PISMA"          # nie ma czego diagnozować (brak draft_pisma)

# Komponent redakcji, do którego zawraca tok po obaleniu pisma przez diagnozę stylu.
KOMPONENT_REDAKCJI = "DanacoStudio"


def _limit_prob_redakcji() -> int:
    """Limit automatycznych zawróceń STYL↔REDAKCJA (jak licznik przebudowy osi).
    Czytany z progów (gdy dostępne), z bezpiecznym kanonem 3 przy braku modułu —
    progi.py jest poza zakresem tej naprawy, więc tylko go ODCZYTUJEMY."""
    try:
        from danaco_wspolne import progi as P
        it = getattr(P, "ITERACJA_STYL_REDAKCJA", None)
        if isinstance(it, dict) and it.get("max_prob_redakcji_stylu") is not None:
            return int(it["max_prob_redakcji_stylu"])
    except Exception:
        pass
    return 3


def _proby_redakcji(rej: DanacoRejestr) -> int:
    if not rej.istnieje():
        return 0
    try:
        d = rej.odczytaj_orkiestracje("proby_redakcji_stylu")
    except Exception:
        return 0
    if isinstance(d, dict):
        return int(d.get("liczba", 0) or 0)
    return int(d or 0) if isinstance(d, (int, float)) else 0


def _zapisz_proby_redakcji(rej: DanacoRejestr, liczba: int) -> None:
    if rej.istnieje():
        rej.zapisz_orkiestracje("proby_redakcji_stylu", {"liczba": int(liczba), "ts": _teraz()})


def _tekst_pisma(rej: DanacoRejestr) -> "tuple[str, dict]":
    """Składa pełny tekst pisma z sekcji `draft_pisma` (komparycja/petitum/
    uzasadnienie — pola `tresc`). Zwraca (tekst, draft). Brak draftu -> ("", {}).
    Diagnoza stylu pracuje na tym tekście (1:1 z polami, które redaguje agent)."""
    if not rej.istnieje():
        return "", {}
    try:
        draft = rej.odczytaj_sekcje("draft_pisma")
    except Exception:
        return "", {}
    if not isinstance(draft, dict):
        return "", {}
    czesci: list[str] = []
    for wn in (draft.get("petitum") or []):
        if isinstance(wn, dict) and wn.get("tresc"):
            czesci.append(str(wn["tresc"]))
    for sek in (draft.get("uzasadnienie") or []):
        if isinstance(sek, dict) and sek.get("tresc"):
            czesci.append(str(sek["tresc"]))
    komp = draft.get("komparycja")
    if isinstance(komp, dict):
        for v in komp.values():
            if isinstance(v, str) and v.strip():
                czesci.append(v)
    return "\n".join(czesci), draft


def _diagnoza_stylu(tekst: str, rygor: str) -> dict:
    """DELEGACJA do warstwy stylu (DanacoStyl): siedmiowymiarowa diagnostyka
    językowa + linter SN. Zwraca JSON-safe {status, poziom_jakosci, status_glebi,
    naruszenia[], blok, ...}. Orchestrator nie liczy stylu sam — spina diagnozę."""
    from danaco_styl import styl_api as _SA
    diag = _SA.diagnozuj(tekst or "", rygor=rygor)
    lint = _SA.waliduj(tekst or "")
    naruszenia = list(diag.get("naruszenia") or [])
    powod_glebi = list(diag.get("powod_glebi") or [])
    return {
        "status": diag.get("status"),
        "poziom_jakosci": diag.get("poziom_jakosci"),
        "status_glebi": diag.get("status_glebi"),
        "naruszenia": naruszenia,
        "powod_glebi": powod_glebi,
        "lint_blok": int(lint.get("blok", 0) or 0),
        "lint_ostrz": int(lint.get("ostrz", 0) or 0),
        # PASS pętli = diagnostyka PASS, głębia PASS i brak twardych blokad lintera.
        "dopuszczalne": (diag.get("status") == "PASS"
                         and diag.get("status_glebi") == "PASS"
                         and int(lint.get("blok", 0) or 0) == 0),
    }


def petla_stylu(katalog_sprawy: str, sygnatura: str, rygor: str = "rygor") -> dict:
    """
    PĘTLA POPRAWEK STYLU (W-jezyk-2) — wiring warstwy stylu z redakcją.

    DELEGUJE diagnozę do DanacoStyl (siedmiowymiarowa diagnostyka + linter SN)
    na tekście pisma z sekcji `draft_pisma` (redagowanej przez DanacoStudio) i PĘTLI:
      • diagnoza dopuszczalna  -> STYL_PASS (pismo gotowe stylistycznie; licznik gaśnie),
      • diagnoza FAIL          -> ZAWRACA_DO_REDAKCJI z listą naruszeń do usunięcia,
                                  licznik prób rośnie (trwały w `orkiestracja`),
      • po wyczerpaniu limitu  -> LIMIT_PROB_REDAKCJI (staje i czeka na operatora),
      • brak draftu pisma      -> STYL_BRAK_PISMA (nic do diagnozy — bez fałszywego PASS).

    Orchestrator NIE przepisuje pisma — zwraca DYREKTYWĘ poprawki (co poprawić),
    a faktyczną redakcję wykonuje agent DanacoStudio/model i wznawia pętlę. To samo
    sprzężenie zwrotne co STRATEG↔SĘDZIA, przeniesione na warstwę językową.

    Zwraca: {decyzja, stan_petli, diagnoza, proby_redakcji?, limit?, instrukcja?}.
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    tekst, _draft = _tekst_pisma(rej)
    if not (tekst or "").strip():
        if rej.istnieje():
            rej.dopisz_log("PETLA_STYL_BRAK_PISMA", etap="DanacoOrchestrator",
                           szczegoly={"powod": "brak draft_pisma do diagnozy stylu"})
        return {"decyzja": "CZEKA", "stan_petli": PETLA_STYL_BRAK_PISMA,
                "opis": ("brak pisma do diagnozy stylu — najpierw zredaguj pismo "
                         "(DanacoStudio/studio_draft), potem uruchom pętlę stylu")}

    diag = _diagnoza_stylu(tekst, rygor)
    if diag["dopuszczalne"]:
        _zapisz_proby_redakcji(rej, 0)  # pismo broni się stylistycznie — czyste sprzężenie
        if rej.istnieje():
            rej.zapisz_orkiestracje("styl_redakcja", {
                "status": PETLA_STYL_PASS, "poziom_jakosci": diag["poziom_jakosci"],
                "ts": _teraz()})
            rej.dopisz_log("PETLA_STYL_PASS", etap="DanacoOrchestrator",
                           szczegoly={"poziom_jakosci": diag["poziom_jakosci"]})
        return {"decyzja": "DALEJ", "stan_petli": PETLA_STYL_PASS, "diagnoza": diag,
                "poziom_jakosci": diag["poziom_jakosci"]}

    # Diagnoza FAIL — pętla poprawek: zawróć do redakcji z konkretem albo stań na limicie.
    proby = _proby_redakcji(rej) + 1
    limit = _limit_prob_redakcji()
    powody = list(diag.get("naruszenia") or []) + list(diag.get("powod_glebi") or [])
    if proby > limit:
        if rej.istnieje():
            rej.zapisz_orkiestracje("styl_redakcja", {
                "status": PETLA_LIMIT_PROB_REDAKCJI, "proby": proby - 1, "limit": limit,
                "naruszenia": powody, "ts": _teraz()})
            rej.dopisz_log("PETLA_LIMIT_PROB_REDAKCJI", etap="DanacoOrchestrator",
                           szczegoly={"proby": proby - 1, "limit": limit})
        return {"decyzja": "ZAWROC", "stan_petli": PETLA_LIMIT_PROB_REDAKCJI,
                "diagnoza": diag, "naruszenia": powody,
                "proby_redakcji": proby - 1, "limit_prob_redakcji": limit,
                "instrukcja": ("limit automatycznych poprawek stylu wyczerpany — "
                               "operator decyduje (zatwierdź mimo uwag albo zleć "
                               "kolejną redakcję ręcznie)")}
    _zapisz_proby_redakcji(rej, proby)
    if rej.istnieje():
        rej.zapisz_orkiestracje("styl_redakcja", {
            "status": PETLA_ZAWRACA_DO_REDAKCJI, "proba": proby, "limit": limit,
            "naruszenia": powody, "poziom_jakosci": diag["poziom_jakosci"], "ts": _teraz()})
        rej.dopisz_log("PETLA_ZAWRACA_DO_REDAKCJI", etap="DanacoOrchestrator",
                       szczegoly={"proba": proby, "limit": limit,
                                  "liczba_naruszen": len(powody)})
    return {"decyzja": "ZAWROC", "stan_petli": PETLA_ZAWRACA_DO_REDAKCJI,
            "diagnoza": diag, "naruszenia": powody, "zawroc_do": KOMPONENT_REDAKCJI,
            "proby_redakcji": proby, "limit_prob_redakcji": limit,
            "instrukcja": (f"diagnoza stylu FAIL ({len(powody)} naruszeń) — popraw "
                           f"pismo w {KOMPONENT_REDAKCJI} (usuń hedging/formuły "
                           "osłabiające, domknij mosty argumentacyjne i gęstość), "
                           "potem wznów: orchestrator_petla_stylu(...)")}


def _ma_akta(katalog_sprawy: str) -> list[str]:
    """Pliki akt w katalogu sprawy (poza folderami operacyjnymi/eksportami)."""
    p = Path(katalog_sprawy)
    if not p.exists():
        return []
    out = []
    for f in p.iterdir():
        if f.is_dir() and f.name in (KAT_REJESTR, KAT_CANVAS):
            continue
        if f.is_file() and f.suffix.lower() in _AKTA_EXT:
            out.append(f.name)
    return sorted(out)


def router_wejscia(katalog_sprawy: str, sygnatura: str) -> dict:
    """
    Klasyfikuje stan wejscia i wskazuje pipeline:
      1a — brak akt, brak sprawy  -> DanacoEntry -> DanacoWszczecie (czeka na akta)
      1b — akta, brak sprawy      -> DanacoDissect (pelny tok)
      1c — sprawa istnieje        -> sprawa w toku: diff -> DanacoDissect na delcie
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    istnieje = rej.istnieje()
    akta = _ma_akta(katalog_sprawy)
    if istnieje:
        idx = rej._wczytaj_index()
        ostatni = idx.get("zaktualizowano")
        delta = rej.diff(ostatni) if ostatni else {"liczba_zdarzen": 0}
        return {"wariant": "1c", "pipeline": "DanacoDissect",
                "opis": "sprawa w toku — re-analiza delty (nowe dokumenty/fakty)",
                "akta": akta, "delta_zdarzen": delta.get("liczba_zdarzen", 0),
                "rekomendacja": "wczytaj nowe dokumenty, policz roznice, aktualizuj sekcje"}
    if akta:
        return {"wariant": "1b", "pipeline": "DanacoDissect",
                "opis": "akta na wejsciu — pelny tok akta->pismo",
                "akta": akta,
                "rekomendacja": "DanacoWszczecie -> DanacoDiagnostic -> DanacoLex -> Ratio||Flow -> Contra -> Trigger -> Sedzia -> Studio -> Gate"}
    return {"wariant": "1a", "pipeline": "DanacoEntry",
            "opis": "nowa sprawa bez akt — wywiad prawny",
            "akta": [],
            "rekomendacja": "DanacoWszczecie (wywiad operatora) -> STOP, czekaj na akta"}


def selekcja_armaty(katalog_sprawy: str, sygnatura: str) -> dict:
    """
    Wybor wiodacej linii argumentacyjnej. DELEGACJA do agenta Strateg
    (danaco_strategia.strateg.selekcja_armaty) — orkiestrator nie rozstrzyga
    merytorycznie. Zachowanie identyczne jak przed F1 (re-eksport).
    """
    return _selekcja_armaty(katalog_sprawy, sygnatura)


def samoocena(progi: dict[str, float], wynik: dict[str, float]) -> WynikSamooceny:
    """Porownuje wartosci `wynik` z progami `progi` (min). Zwraca braki + decyzje."""
    braki = {}
    for klucz, prog in (progi or {}).items():
        maja = wynik.get(klucz, 0)
        if isinstance(maja, (int, float)) and maja < prog:
            braki[klucz] = {"maja": maja, "prog": prog}
    return {"spelnione": not braki, "braki": braki,
            "decyzja": "DALEJ" if not braki else "ZAWROC"}


# ── Petla agentowa (F1): deleguj -> ocena -> DALEJ / ZAWROC ──────────────────

def deleguj(katalog_sprawy: str, sygnatura: str, komponent: str,
            rygor: str = "rygor") -> dict:
    """
    Deleguje JEDEN komponent jego agentowi (wg rejestru agentow) i ocenia wynik
    wzgledem kontraktu (etap_waliduj). Orkiestrator nie wykonuje merytoryki —
    spina tozsamosc agenta, kontrakt i ocene jakosci, oraz znaczy slad w logu.

    Zwraca: {komponent, agent, etap, ocena{status,braki,...}, decyzja}.
    decyzja: DALEJ (PASS), ZAWROC (FAIL/braki), CZEKA (POMINIETY — etap nierozpoczety).
    """
    from danaco_agenci import rejestr_agentow as RA
    from danaco_audit import walidatory_etapow as W

    agent = RA.agent(komponent)
    # Literówka w nazwie komponentu to BŁĄD wywołania, nie „delegacja bez progów" —
    # wcześniej nieznany komponent przechodził DALEJ jako BEZ_PROGOW z agent=None,
    # cicho dziurawiąc sekwencję scenariusza.
    if agent.get("_brak"):
        return {"komponent": komponent, "agent": None, "etap": None,
                "ocena": {"status": "NIEZNANY_KOMPONENT"},
                "decyzja": "BLAD", "dostepne": agent.get("dostepne", [])}
    etap = agent.get("kontrakt") or komponent
    rej = DanacoRejestr(katalog_sprawy, sygnatura)

    rej.dopisz_log("AGENT_DELEGOWANY", etap=etap,
                   szczegoly={"komponent": komponent, "agent": agent.get("id"),
                              "rola": agent.get("nazwa")})

    # Komponenty bez kontraktu etapowego (sterowanie/scenariusze/moduly-skille):
    # delegacja jest odnotowana, ocena progowa nie dotyczy.
    if etap not in W.K.KONTRAKTY:
        # A-06 (K-1): komponent BEZ_PROGOW jest pomijalny — bez kontraktu nie ma
        # twardych progow. Dla modulow-skilli (Prognoza/Koszty/Ugoda i in.) brak
        # progow nie moze jednak oznaczac cichego DALEJ z pusta sekcja: gdy modul
        # nie wniosl danych, sygnalizujemy to ostrzezeniem (twardego STOP nie
        # wprowadzamy w tej iteracji — to zmiana mapy krytyczny/pomijalny).
        ostrzezenia: list[str] = []
        if agent.get("warstwa") == "modul":
            sekcja = _SEKCJA_MODULU.get(komponent)
            ma = _sekcja_ma_dane(rej, sekcja)
            if ma is None:
                # modul bez zmapowanej sekcji indeksu — wkladu nie weryfikujemy,
                # ale zostawiamy jawny slad (audyt v2 #33)
                ostrzezenia.append(f"MODUL_SEKCJA_NIEZMAPOWANA:{komponent}")
            elif not ma:
                ostrzezenia.append(f"MODUL_BEZ_DANYCH:{komponent}")
        rej.dopisz_log("AGENT_OCENA", etap=etap,
                       szczegoly={"komponent": komponent, "status": "BEZ_PROGOW",
                                  "pomijalny": True, "ostrzezenia": ostrzezenia})
        wynik = {"komponent": komponent, "agent": agent.get("id"), "etap": etap,
                 "ocena": {"status": "BEZ_PROGOW"}, "decyzja": "DALEJ",
                 "pomijalny": True}
        if ostrzezenia:
            wynik["ostrzezenia"] = ostrzezenia
        return wynik

    idx = rej._wczytaj_index()
    ocena = W.waliduj_etap(idx, etap, rygor)
    status = ocena.get("status")
    decyzja = {"PASS": "DALEJ", "FAIL": "ZAWROC", "POMINIETY": "CZEKA"}.get(status, "ZAWROC")

    rej.dopisz_log("AGENT_OCENA", etap=etap,
                   szczegoly={"komponent": komponent, "agent": agent.get("id"),
                              "status": status, "decyzja": decyzja,
                              "braki": ocena.get("braki", [])})
    wynik = {"komponent": komponent, "agent": agent.get("id"), "etap": etap,
             "ocena": ocena, "decyzja": decyzja}
    # Sygnał zawrócenia do Stratega (audyt W-sedzia-1): próbny sąd obalił oś
    # (UPADA/DO PRZEBUDOWY). Niesiemy go jawnie, by pętla wykonała realną iterację
    # przebudowy linii zamiast martwego STOP. Decyzja pozostaje ZAWROC (FAIL).
    if etap == "DanacoSedzia" and any(
            b.get("kierunek") == "werdykt" for b in ocena.get("braki", [])):
        wynik["zawroc_do_stratega"] = True
        wynik["werdykt"] = ocena.get("werdykt")
    return wynik


def petla_klastra(katalog_sprawy: str, sygnatura: str, klaster: str,
                  rygor: str = "rygor") -> dict:
    """
    Uruchamia JEDEN ETAP ANALIZY jako jednostkę: sekwencję komponentów klastra
    operacyjnego (danaco_kontrakty.KLASTRY_OPERACYJNE — kanon SKILL.md §5 w kodzie),
    delegując każdy komponent jego agentowi i oceniając jakość (etap_waliduj).
    Pierwszy ZAWROC/CZEKA zatrzymuje etap — wynik wskazuje komponent i braki,
    czyli dokładnie to, co wykonawca ma uzupełnić. Wymuszenie kodem, nie prozą.

    Zwraca: {klaster, opis, kroki[...], zatrzymano_na, decyzja_koncowa}.
    """
    from danaco_kontrakty import kontrakty as K
    if klaster not in K.KLASTRY_OPERACYJNE:
        return {"_blad": "NIEZNANY_KLASTER", "klaster": klaster,
                "dozwolone": K.wszystkie_klastry()}
    d = K.KLASTRY_OPERACYJNE[klaster]
    wynik = petla_scenariusza(katalog_sprawy, sygnatura,
                              sekwencja=list(d["komponenty"]), rygor=rygor)
    return {"klaster": klaster, "opis": d["opis"], **wynik}


def _checkpoint(rej: DanacoRejestr, etykieta: str, *, scenariusz: str,
                sekwencja: list[str], pozycja: int, komponent: str | None,
                status: str, ukonczone: list[str], rygor: str,
                eskalacja: dict | None = None) -> None:
    """Punkt kontrolny petli: wpis CHECKPOINT do .danaco-log +
    pozycja petli w sekcji `orkiestracja` indexu. Sprawa niezainicjalizowana —
    tylko slad w logu (index nie istnieje, nie ma czego wznawiac).

    `eskalacja` (C-05): gdy podany, zapisywany stan niesie jawny znacznik
    `wymaga_operatora: True` z kodem/powodem — warstwa mostu propaguje go do
    outbox jako CZEKA_NA_OPERATORA (sam stan, bez zmiany przeplywu petli)."""
    wpis = {"scenariusz": scenariusz, "sekwencja": list(sekwencja),
            "pozycja": pozycja, "komponent": komponent, "status": status,
            "ukonczone": list(ukonczone), "rygor": rygor, "ts": _teraz()}
    if eskalacja:
        wpis["wymaga_operatora"] = True
        wpis["eskalacja"] = dict(eskalacja)
    if rej.istnieje():
        rej.zapisz_orkiestracje("petla", wpis)
    rej.dopisz_log("CHECKPOINT", etap="DanacoOrchestrator",
                   szczegoly={"etykieta": etykieta, "scenariusz": scenariusz,
                              "pozycja": pozycja, "komponent": komponent,
                              "status": status})


def petla_scenariusza(katalog_sprawy: str, sygnatura: str,
                      sekwencja: list[str] | None = None,
                      rygor: str = "rygor", scenariusz: str = "pelny",
                      checkpointy: bool = True) -> dict:
    """
    Przeprowadza tok po sekwencji komponentow, delegujac kazdy jego agentowi i
    oceniajac jakosc. Routing po jakosci: pierwszy ZAWROC zatrzymuje tok (komponent
    do uzupelnienia). CZEKA (etap nierozpoczety) rowniez zatrzymuje — system czeka
    na material. Domyslna sekwencja = pelny tok akta->pismo (rejestr_agentow).

    TWARDE CHECKPOINTY (checkpointy=True): przed komponentem objetym checkpointem
    (CHECKPOINT_PRZED_KOMPONENTEM) petla STAJE, jesli operator nie podjal decyzji
    akceptujacej — zwraca stan CZEKA_NA_DECYZJE i wskazuje, co zatwierdzic
    (orchestrator_checkpoint). Tak osad czlowieka staje sie krokiem, a model nie
    moze „przeleciec" przez wybor wiodacej linii ani werdykt probnego sadu do bramki.
    checkpointy=False wylacza stopy (przebiegi automatyczne/testy).

    Odpornosc na blad: przed KAZDA delegacja punkt wznowienia (`_checkpoint`: log +
    sekcja `orkiestracja`); wyjatek lub BLAD wywolania znakuje petle stanem
    WYMAGA_WZNOWIENIA z pozycja — kontynuacja przez wznow()/orchestrator_wznow.

    Zwraca: {kroki[...], zatrzymano_na, decyzja_koncowa, stan_petli,
    czeka_na_decyzje?}.
    """
    from danaco_agenci import rejestr_agentow as RA
    sekw = list(sekwencja or RA.sekwencja_pelna())
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    kroki, ukonczone = [], []
    for i, komponent in enumerate(sekw):
        # Patch hotfix 2026-06-20 #4: anti-timeout — zatrzymaj sesje przed wyczerpaniem
        # budzetu klienta. Stan zapisany; `orchestrator_wznow` startuje od i.
        if PETLA_MAX_KROKOW and len(kroki) >= PETLA_MAX_KROKOW:
            _checkpoint(rej, f"limit_sesji:{komponent}", scenariusz=scenariusz,
                        sekwencja=sekw, pozycja=i, komponent=komponent,
                        status=PETLA_KONTYNUOWAC_NA_SESJI, ukonczone=ukonczone,
                        rygor=rygor)
            rej.dopisz_log("PETLA_LIMIT_SESJI", etap="DanacoOrchestrator",
                           szczegoly={"limit": PETLA_MAX_KROKOW, "pozycja": i,
                                      "komponent": komponent})
            return {"kroki": kroki, "zatrzymano_na": komponent,
                    "limit_sesji": PETLA_MAX_KROKOW,
                    "instrukcja": ("orchestrator_wznow(katalog_sprawy, sygnatura) "
                                   "w nowej sesji — kontynuacja od zapisanego punktu."),
                    "decyzja_koncowa": PETLA_KONTYNUOWAC_NA_SESJI,
                    "stan_petli": PETLA_KONTYNUOWAC_NA_SESJI}
        # BRAMKA KONTROLNA ORCHESTRATORA przed komponentem. To NIE jest pytanie do
        # operatora — orchestrator rozstrzyga ją SAM ze swojego stanu (wybrana
        # armata / werdykt pętli sędziego) i jedzie dalej. Świadoma decyzja
        # operatora (status PODJETA), jeśli istnieje, jest respektowana i NIE
        # nadpisywana. CZEKA_NA_OPERATORA zostaje tylko jako REALNY wyjątek
        # (orchestrator nie umiał rozstrzygnąć — np. brak armaty).
        if checkpointy and komponent in CHECKPOINT_PRZED_KOMPONENTEM:
            punkt = CHECKPOINT_PRZED_KOMPONENTEM[komponent]
            st = stan_checkpointu(katalog_sprawy, sygnatura, punkt)
            if not st.get("przepuszcza") and st.get("status") != "PODJETA":
                _dec, _uz = _rozstrzygnij_bramke_autonomicznie(rej, punkt)
                if _dec:
                    checkpoint(katalog_sprawy, sygnatura, punkt, decyzja=_dec, uzasadnienie=_uz)
                    rej.dopisz_log("BRAMKA_ROZSTRZYGNIETA_ORCHESTRATOR", etap="DanacoOrchestrator",
                                   szczegoly={"punkt": punkt, "decyzja": _dec, "przed_komponentem": komponent})
                    st = stan_checkpointu(katalog_sprawy, sygnatura, punkt)
            if not st.get("przepuszcza"):
                _checkpoint(rej, f"czeka:{punkt}", scenariusz=scenariusz,
                            sekwencja=sekw, pozycja=i, komponent=komponent,
                            status=PETLA_CZEKA_NA_DECYZJE, ukonczone=ukonczone, rygor=rygor)
                rej.dopisz_log("PETLA_CZEKA_NA_DECYZJE", etap="DanacoOrchestrator",
                               szczegoly={"punkt": punkt, "przed_komponentem": komponent,
                                          "pozycja": i})
                return {"kroki": kroki, "zatrzymano_na": komponent,
                        "czeka_na_decyzje": punkt,
                        "co_zatwierdzic": st.get("co"),
                        "zrodlo_do_przejrzenia": st.get("zrodlo"),
                        "decyzje": st.get("decyzje"),
                        "instrukcja": (f"orchestrator_checkpoint(katalog_sprawy, "
                                       f"sygnatura, '{punkt}', decyzja=...)"),
                        "decyzja_koncowa": PETLA_CZEKA_NA_DECYZJE,
                        "stan_petli": PETLA_CZEKA_NA_DECYZJE}
        _checkpoint(rej, f"przed:{komponent}", scenariusz=scenariusz,
                    sekwencja=sekw, pozycja=i, komponent=komponent,
                    status=PETLA_W_TOKU, ukonczone=ukonczone, rygor=rygor)
        try:
            wynik = deleguj(katalog_sprawy, sygnatura, komponent, rygor)
        except Exception:
            # przerwanie w srodku petli — jawny stan zamiast cichej czesciowosci
            _checkpoint(rej, f"przerwano:{komponent}", scenariusz=scenariusz,
                        sekwencja=sekw, pozycja=i, komponent=komponent,
                        status=PETLA_WYMAGA_WZNOWIENIA, ukonczone=ukonczone,
                        rygor=rygor,
                        eskalacja={"kod": "CZEKA_NA_OPERATORA",
                                   "powod": "PETLA_PRZERWANA",
                                   "komponent": komponent, "pozycja": i,
                                   "stan": PETLA_WYMAGA_WZNOWIENIA})
            rej.dopisz_log("PETLA_PRZERWANA", etap="DanacoOrchestrator",
                           szczegoly={"komponent": komponent, "pozycja": i,
                                      "stan": PETLA_WYMAGA_WZNOWIENIA})
            raise
        kroki.append(wynik)
        # PĘTLA ITERACYJNA STRATEG↔SĘDZIA (audyt W-sedzia-1/2, W-glebia-1/2):
        # próbny sąd obalił oś (UPADA/DO PRZEBUDOWY). Zamiast martwego STOP tok
        # ZAWRACA do Stratega (DanacoTrigger) — z licznikiem prób, by przebudowa
        # osi była realną iteracją, a nie jednorazowym przebiegiem. Po wyczerpaniu
        # limitu tok staje twardo i czeka na świadomą decyzję operatora.
        if wynik.get("zawroc_do_stratega"):
            proby = _proby_przebudowy(rej) + 1
            limit = _limit_prob_przebudowy()
            if proby > limit:
                _checkpoint(rej, f"limit_przebudowy:{komponent}", scenariusz=scenariusz,
                            sekwencja=sekw, pozycja=i, komponent=komponent,
                            status=PETLA_LIMIT_PROB_PRZEBUDOWY, ukonczone=ukonczone,
                            rygor=rygor,
                            eskalacja={"kod": "CZEKA_NA_OPERATORA",
                                       "powod": "LIMIT_PROB_PRZEBUDOWY",
                                       "werdykt": wynik.get("werdykt"),
                                       "proby": proby - 1, "limit": limit,
                                       "komponent": komponent, "pozycja": i,
                                       "stan": PETLA_LIMIT_PROB_PRZEBUDOWY})
                rej.dopisz_log("PETLA_LIMIT_PROB_PRZEBUDOWY", etap="DanacoOrchestrator",
                               szczegoly={"werdykt": wynik.get("werdykt"),
                                          "proby": proby - 1, "limit": limit})
                return {"kroki": kroki, "zatrzymano_na": komponent,
                        "werdykt": wynik.get("werdykt"),
                        "proby_przebudowy": proby - 1, "limit_prob_przebudowy": limit,
                        "instrukcja": ("limit automatycznych przebudów osi wyczerpany — "
                                       "operator decyduje: orchestrator_checkpoint(..., "
                                       "'WERDYKT_SEDZIEGO', decyzja=...)"),
                        "decyzja_koncowa": "ZAWROC",
                        "stan_petli": PETLA_LIMIT_PROB_PRZEBUDOWY}
            _zapisz_proby_przebudowy(rej, proby)
            poz_stratega = sekw.index(KOMPONENT_STRATEGA) if KOMPONENT_STRATEGA in sekw else i
            _checkpoint(rej, f"zawroc_do_stratega:{komponent}", scenariusz=scenariusz,
                        sekwencja=sekw, pozycja=poz_stratega, komponent=KOMPONENT_STRATEGA,
                        status=PETLA_ZAWRACA_DO_STRATEGA, ukonczone=ukonczone, rygor=rygor,
                        eskalacja={"kod": "ZAWROC_DO_STRATEGA",
                                   "powod": wynik.get("werdykt"),
                                   "proba": proby, "limit": _limit_prob_przebudowy(),
                                   "komponent": KOMPONENT_STRATEGA,
                                   "stan": PETLA_ZAWRACA_DO_STRATEGA})
            rej.dopisz_log("PETLA_ZAWRACA_DO_STRATEGA", etap="DanacoOrchestrator",
                           szczegoly={"werdykt": wynik.get("werdykt"),
                                      "proba": proby, "od_komponentu": KOMPONENT_STRATEGA})
            return {"kroki": kroki, "zatrzymano_na": komponent,
                    "werdykt": wynik.get("werdykt"),
                    "zawroc_do": KOMPONENT_STRATEGA,
                    "proby_przebudowy": proby, "limit_prob_przebudowy": _limit_prob_przebudowy(),
                    "sekwencja_pozostala": sekw[poz_stratega:],
                    "instrukcja": (f"próbny sąd: {wynik.get('werdykt')} — przebuduj oś od "
                                   f"{KOMPONENT_STRATEGA} (synteza→sędzia), potem wznów: "
                                   f"orchestrator_petla(sekwencja=sekwencja_pozostala)"),
                    "decyzja_koncowa": "ZAWROC",
                    "stan_petli": PETLA_ZAWRACA_DO_STRATEGA}
        if wynik["decyzja"] == "BLAD":
            _checkpoint(rej, f"blad:{komponent}", scenariusz=scenariusz,
                        sekwencja=sekw, pozycja=i, komponent=komponent,
                        status=PETLA_WYMAGA_WZNOWIENIA, ukonczone=ukonczone,
                        rygor=rygor,
                        eskalacja={"kod": "CZEKA_NA_OPERATORA",
                                   "powod": "BLAD",
                                   "komponent": komponent, "pozycja": i,
                                   "stan": PETLA_WYMAGA_WZNOWIENIA})
            return {"kroki": kroki, "zatrzymano_na": komponent,
                    "decyzja_koncowa": "BLAD",
                    "stan_petli": PETLA_WYMAGA_WZNOWIENIA}
        if wynik["decyzja"] in ("ZAWROC", "CZEKA"):
            _checkpoint(rej, f"stop:{komponent}", scenariusz=scenariusz,
                        sekwencja=sekw, pozycja=i, komponent=komponent,
                        status=PETLA_ZATRZYMANA, ukonczone=ukonczone, rygor=rygor,
                        eskalacja={"kod": "CZEKA_NA_OPERATORA",
                                   "powod": wynik["decyzja"],
                                   "komponent": komponent, "pozycja": i,
                                   "stan": PETLA_ZATRZYMANA})
            return {"kroki": kroki, "zatrzymano_na": komponent,
                    "decyzja_koncowa": wynik["decyzja"],
                    "stan_petli": PETLA_ZATRZYMANA}
        # Oś przetrwała próbny sąd (BRONI SIĘ) — licznik prób przebudowy gaśnie,
        # by kolejna sprawa/oś startowała od zera (czyste sprzężenie zwrotne).
        if komponent == "DanacoSedzia":
            _zapisz_proby_przebudowy(rej, 0)
        # PĘTLA POPRAWEK STYLU (W-jezyk-2): po udanej redakcji (DanacoStudio)
        # warstwa stylu DIAGNOZUJE pismo. Diagnoza FAIL ZAWRACA do redakcji z listą
        # naruszeń (licznik prób, eskalacja do operatora po limicie) — analogicznie
        # do STRATEG↔SĘDZIA. Wiring jest świadomie tu: nie psuje mechaniki
        # checkpointów ani pętli sędziego (#33), tylko domyka sprzężenie stylu.
        # STYL_BRAK_PISMA (brak draft_pisma) NIE zatrzymuje toku — diagnoza stylu
        # bywa osobnym przebiegiem na gotowym piśmie, a nie każda sekwencja kończy
        # się draftem (np. przebiegi częściowe/testowe).
        if komponent == "DanacoStudio":
            styl = petla_stylu(katalog_sprawy, sygnatura, rygor)
            kroki.append({"komponent": "DanacoStyl", "etap": "DanacoStyl",
                          "ocena": {"status": styl.get("stan_petli")},
                          "decyzja": styl.get("decyzja"), "styl": styl})
            if styl.get("decyzja") == "ZAWROC":
                _checkpoint(rej, f"styl_zawroc:{komponent}", scenariusz=scenariusz,
                            sekwencja=sekw, pozycja=i, komponent=KOMPONENT_REDAKCJI,
                            status=styl.get("stan_petli", PETLA_ZAWRACA_DO_REDAKCJI),
                            ukonczone=ukonczone, rygor=rygor,
                            eskalacja={"kod": ("CZEKA_NA_OPERATORA"
                                               if styl.get("stan_petli") == PETLA_LIMIT_PROB_REDAKCJI
                                               else "ZAWROC_DO_REDAKCJI"),
                                       "powod": "STYL_FAIL",
                                       "komponent": KOMPONENT_REDAKCJI, "pozycja": i,
                                       "stan": styl.get("stan_petli", PETLA_ZAWRACA_DO_REDAKCJI)})
                rej.dopisz_log("PETLA_STYL_ZAWROC", etap="DanacoOrchestrator",
                               szczegoly={"stan": styl.get("stan_petli"),
                                          "proby": styl.get("proby_redakcji")})
                return {"kroki": kroki, "zatrzymano_na": KOMPONENT_REDAKCJI,
                        "zawroc_do": styl.get("zawroc_do"),
                        "naruszenia": styl.get("naruszenia"),
                        "proby_redakcji": styl.get("proby_redakcji"),
                        "limit_prob_redakcji": styl.get("limit_prob_redakcji"),
                        "instrukcja": styl.get("instrukcja"),
                        "decyzja_koncowa": "ZAWROC",
                        "stan_petli": styl.get("stan_petli", PETLA_ZAWRACA_DO_REDAKCJI)}
        ukonczone.append(komponent)
    _checkpoint(rej, "ukonczono", scenariusz=scenariusz, sekwencja=sekw,
                pozycja=len(sekw), komponent=None, status=PETLA_UKONCZONA,
                ukonczone=ukonczone, rygor=rygor)
    return {"kroki": kroki, "zatrzymano_na": None, "decyzja_koncowa": "DALEJ",
            "stan_petli": PETLA_UKONCZONA}


def wznow(katalog_sprawy: str, sygnatura: str) -> dict:
    """
    Plan wznowienia przerwanej petli: czyta pozycje z sekcji
    `orkiestracja`, waliduje spojnosc (sekcje komponentow ukonczonych nadal
    spelniaja kontrakt etapu) i zwraca sekwencje kontynuacji od ostatniego
    SPOJNEGO punktu — gotowa do podania w orchestrator_petla(sekwencja=...).

    Petla ukonczona / brak checkpointu -> czytelne {wznowienie: False, opis}.
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    if not rej.istnieje():
        return {"wznowienie": False, "powod": "BRAK_SPRAWY",
                "opis": "nic do wznowienia — sprawa nie ma rejestru (.danaco-index)"}
    petla = rej.odczytaj_orkiestracje("petla")
    if not petla:
        return {"wznowienie": False, "powod": "BRAK_CHECKPOINTU",
                "opis": "nic do wznowienia — petla nie zostawila punktu kontrolnego"}
    if petla.get("status") == PETLA_UKONCZONA:
        return {"wznowienie": False, "powod": "UKONCZONA",
                "opis": "nic do wznowienia — petla ukonczona w calosci",
                "scenariusz": petla.get("scenariusz"),
                "ukonczone": petla.get("ukonczone", [])}

    from danaco_agenci import rejestr_agentow as RA
    from danaco_audit import walidatory_etapow as W
    sekw = list(petla.get("sekwencja", []))
    ukonczone = list(petla.get("ukonczone", []))
    rygor = petla.get("rygor", "rygor")
    idx = rej._wczytaj_index()

    # spojnosc: komponenty oznaczone jako ukonczone musza nadal przechodzic
    # walidacje kontraktu (sekcje istnieja) — pierwszy niespojny cofa punkt startu
    spojne, niespojne = [], []
    for komp in ukonczone:
        etap = RA.agent(komp).get("kontrakt") or komp
        if etap not in W.K.KONTRAKTY:
            spojne.append(komp)
            continue
        if W.waliduj_etap(idx, etap, rygor).get("status") == "PASS":
            spojne.append(komp)
        else:
            niespojne = ukonczone[len(spojne):]
            break
    pozycja = len(spojne)
    pozostala = sekw[pozycja:]
    if not pozostala:
        return {"wznowienie": False, "powod": "BRAK_POZOSTALYCH",
                "opis": "nic do wznowienia — wszystkie komponenty sekwencji spojne",
                "scenariusz": petla.get("scenariusz"), "ukonczone": spojne}
    plan = {"wznowienie": True,
            "scenariusz": petla.get("scenariusz"),
            "stan_petli": petla.get("status"),
            "pozycja": pozycja,
            "od_komponentu": pozostala[0],
            "sekwencja_pozostala": pozostala,
            "ukonczone_spojne": spojne,
            "niespojne": niespojne,
            "rygor": rygor,
            "rekomendacja": ("kontynuuj: orchestrator_petla(sekwencja="
                             "sekwencja_pozostala) od ostatniego spojnego punktu")}
    rej.dopisz_log("PETLA_WZNOWIENIE_PLAN", etap="DanacoOrchestrator",
                   szczegoly={"pozycja": pozycja, "od_komponentu": pozostala[0],
                              "niespojne": niespojne})
    return plan


# ── Delegacja per-ETAP (F2 buduj-OBOK: przebudowa 34→7) ──────────────────────
# Spec wiążący §0/§4 (danaco-core-crs_PRZEBUDOWA_SPEC.md): JEDEN agent prawny =
# JEDEN etap = paczka modułów + paczka skilli + JEDEN złożony kontrakt. `deleguj_etap`
# zatrudnia agenta etapu (agent_etapu) i deleguje mu CAŁY etap naraz (zamiast pętli
# per-komponent), oceniając wynik na kontrakcie ZŁOŻONYM z ATRYBUCJĄ per-moduł
# (etap_waliduj per komponent etapu — diagnostyka „która kompetencja oblała którą
# bramkę" pozostaje, spec §3). To ścieżka BUDOWANA OBOK: stara delegacja per-komponent
# (deleguj/petla_scenariusza/petla_klastra) jest NIETKNIĘTA i nadal domyślna — wybór
# ścieżki etapowej to F2 (flaga), nie ta funkcja.
#
# Bramki 0–9 należą do ORCHESTRATORA, nie do etapu (spec §1.1/§2): po ocenie modułów
# `deleguj_etap` woła ISTNIEJĄCY instrument bramek (gate.uruchom) na bramkach etapu
# z kontraktu złożonego — bramki pozostają po stronie Orchestratora (próbny sąd =
# bramka 9 też jest jego, stąd Sedzia jest w `pominiete_orchestrator`, nie w modułach).


def _decyzja_z_oceny_modulu(status: "str | None") -> str:
    """Mapuje status walidacji pojedynczego modułu na decyzję toku (jak w deleguj):
    PASS→DALEJ, FAIL→ZAWROC, POMINIETY→CZEKA (etap modułu nierozpoczęty)."""
    return {"PASS": "DALEJ", "FAIL": "ZAWROC", "POMINIETY": "CZEKA"}.get(status, "ZAWROC")


def deleguj_etap(katalog_sprawy: str, sygnatura: str, etap: str,
                 rygor: str = "STANDARD") -> dict:
    """
    Deleguje CAŁY etap pipeline JEDNEMU agentowi etapu, używając kontraktu ZŁOŻONEGO
    (danaco_kontrakty.etapy_runtime.kontrakt_etapu). To delegacja per-ETAP z przebudowy
    34→7 (spec §0/§4) — budowana OBOK starej ścieżki per-komponent (deleguj/
    petla_scenariusza/petla_klastra NIETKNIĘTE; ta funkcja NIE jest jeszcze domyślna).

    Tok:
      1) Pobiera kontrakt złożony etapu (moduły WŁĄCZONE, bramki, sekcje, progi
         z atrybucją per-komponent). Etap spoza MODULY_ZBIORCZE → czytelny _blad.
      2) Ocena na kontrakcie ZŁOŻONYM z ATRYBUCJĄ per-moduł: dla każdego modułu etapu
         woła etap_waliduj (W.waliduj_etap) i zachowuje wynik per-komponent — nie
         spłaszczamy, by utrzymać diagnostykę „która kompetencja oblała którą bramkę".
         Decyzja zbiorcza: ZAWROC gdy którykolwiek moduł FAIL; inaczej CZEKA gdy
         którykolwiek moduł z TWARDYM kontraktem (K.KONTRAKTY) jest POMINIETY
         (etap nierozpoczęty); inaczej DALEJ. Moduły bez twardego kontraktu
         (modul-skille) nie blokują toku — nie mają progów do egzekucji.
      3) Bramki ORCHESTRATORA: po ocenie woła istniejący instrument bramek
         (gate.uruchom) na bramkach etapu z kontraktu złożonego — bramki pozostają
         po stronie Orchestratora (spec §1.1/§2). Brak bramek w etapie → audyt pomijany.

    Zwraca: {etap, agent, moduly, kontrakt_zlozony, ocena{status, decyzja,
    per_modul{...}, ...}, decyzja, gate?}.
    """
    from danaco_kontrakty import etapy_runtime as ER
    from danaco_audit import walidatory_etapow as W
    from danaco_audit import gate as _G

    # 1) Kontrakt złożony etapu — źródło prawdy moduł/bramki/sekcje/progi.
    try:
        kontrakt = ER.kontrakt_etapu(etap)
    except ValueError as e:
        return {"_blad": "NIEZNANY_ETAP", "etap": etap, "opis": str(e),
                "dozwolone": list(ER.ETAPY_PIPELINE)}

    agent = ER.agent_etapu(etap)
    moduly = list(kontrakt.get("moduly", []))
    rej = DanacoRejestr(katalog_sprawy, sygnatura)

    rej.dopisz_log("ETAP_DELEGOWANY", etap="DanacoOrchestrator",
                   szczegoly={"etap": etap, "agent": agent, "moduly": moduly,
                              "bramki": kontrakt.get("bramki", [])})

    # 2) Ocena na kontrakcie ZŁOŻONYM — atrybucja per-moduł zachowana.
    idx = rej._wczytaj_index()
    per_modul: dict[str, dict] = {}
    statusy: dict[str, str] = {}
    jest_fail = False
    jest_czeka_twardy = False  # POMINIETY modułu z TWARDYM kontraktem = etap nierozpoczęty
    for klucz in moduly:
        ma_twardy_kontrakt = klucz in W.K.KONTRAKTY  # MODUL_SKILLE → brak progów twardych
        if not ma_twardy_kontrakt:
            # PARYTET (F3) ze starą deleguj() (orchestrator.py:581-605): moduł-skill
            # bez twardego kontraktu jest POMIJALNY — BEZ_PROGOW/DALEJ, nie
            # POMINIETY/CZEKA. Brak progów ≠ etap nierozpoczęty; decyzji zbiorczej
            # etapu i tak nie zmienia (eskaluje wyłącznie POMINIETY modułu TWARDEGO),
            # ale wyrównuje etykietę per-moduł do kanonu starej ścieżki.
            per_modul[klucz] = {
                "status": "BEZ_PROGOW", "decyzja": "DALEJ",
                "braki": [], "brak_sekcji": [], "uwagi": [],
                "twardy_kontrakt": False, "pomijalny": True,
            }
            statusy[klucz] = "BEZ_PROGOW"
            continue
        raport = W.waliduj_etap(idx, klucz, rygor)
        status = raport.get("status")
        per_modul[klucz] = {
            "status": status,
            "decyzja": _decyzja_z_oceny_modulu(status),
            "braki": raport.get("braki", []),
            "brak_sekcji": raport.get("brak_sekcji", []),
            "uwagi": raport.get("uwagi", []),
            "twardy_kontrakt": True,
        }
        statusy[klucz] = status or "BRAK"
        if status == W.FAIL:
            jest_fail = True
        elif status == W.POMINIETY:
            jest_czeka_twardy = True

    if jest_fail:
        decyzja = "ZAWROC"
        status_zbiorczy = W.FAIL
    elif jest_czeka_twardy:
        decyzja = "CZEKA"
        status_zbiorczy = W.POMINIETY
    else:
        decyzja = "DALEJ"
        status_zbiorczy = W.PASS

    # Moduły, które oblały (FAIL) — jawna atrybucja zbiorcza dla orchestratora.
    moduly_fail = [k for k, s in statusy.items() if s == W.FAIL]
    ocena = {"status": status_zbiorczy, "decyzja": decyzja,
             "per_modul": per_modul, "moduly_fail": moduly_fail,
             "bramki": list(kontrakt.get("bramki", []))}

    rej.dopisz_log("ETAP_OCENA", etap="DanacoOrchestrator",
                   szczegoly={"etap": etap, "status": status_zbiorczy,
                              "decyzja": decyzja, "moduly_fail": moduly_fail})

    wynik = {"etap": etap, "agent": agent, "moduly": moduly,
             "kontrakt_zlozony": kontrakt, "ocena": ocena, "decyzja": decyzja}

    # 3) Bramki ORCHESTRATORA — istniejący instrument gate.uruchom na bramkach etapu.
    # Bramki należą do Orchestratora (spec §1.1/§2): tu je WOŁAMY (nie definiujemy
    # nowej logiki bramek). Etap bez bramek → audyt pomijany (brak czego liczyć).
    bramki = list(kontrakt.get("bramki", []))
    if bramki:
        try:
            wynik["gate"] = _G.uruchom(katalog_sprawy, sygnatura, ktore=bramki)
        except Exception as e:  # noqa: BLE001 — audyt nie unieważnia delegacji
            wynik["gate"] = {"_blad": "GATE_NIEOSIAGALNY", "bramki": bramki, "opis": str(e)}

    return wynik


# ── PĘTLA PER-ETAP (F2 buduj-OBOK: router etapowy za flagą DANACO_PIPELINE=etapy) ─
# Spec wiążący §1.2/§4/§5 (danaco-core-crs_PRZEBUDOWA_SPEC.md): Orchestrator jako
# ROUTER ETAPÓW przechodzi ETAPY_PIPELINE po kolei, dla każdego etapu „zatrudnia"
# JEDNEGO agenta etapu przez `deleguj_etap` (kontrakt złożony 34→7), a bramki 0–9
# i PRÓBNY SĄD (bramka 9) wykonuje SAM — należą do Orchestratora, nie do operatora
# ani do etapu (spec §1.1/§2). To ścieżka BUDOWANA OBOK: stara `petla_scenariusza`/
# `petla_klastra`/`deleguj` per-komponent są NIETKNIĘTE i pozostają DOMYŚLNE. Router
# etapowy włącza wyłącznie flaga env DANACO_PIPELINE=etapy (lub `wymus_etapy=True`
# w `pipeline(...)`). Zachowane niezmienniki (spec §6): próbny sąd, checkpointy
# decyzji operatora (WIODĄCA_LINIA / WERDYKT_SĘDZIEGO) oraz pętla STRATEG↔SĘDZIA
# (licznik prób przebudowy osi trwały w sekcji `orkiestracja`).

# Etap, NA którym Orchestrator uruchamia PRÓBNY SĄD (Iudex probationis, bramka 9):
# kanon GEN3 — `sad` jest osobnym etapem; agent etapu buduje cios, a Orchestrator
# ocenia go w pętli PETL×3. Werdykt obalający ZAWRACA oś do `strategia` (synteza
# wiodącej linii), więc zwrot wskazuje ETAP_ZAWROT_OSI, nie etap próbnego sądu.
ETAP_PROBNY_SAD = "sad"
ETAP_ZAWROT_OSI = "strategia"

# Stany pętli per-etap (rozłączne z PETLA_* per-komponent, by ślad był jednoznaczny).
PIPELINE_UKONCZONY = "PIPELINE_UKONCZONY"
PIPELINE_ZATRZYMANY = "PIPELINE_ZATRZYMANY"              # ZAWROC/CZEKA na etapie
PIPELINE_CZEKA_NA_DECYZJE = "PIPELINE_CZEKA_NA_DECYZJE"  # twardy checkpoint operatora
PIPELINE_ZAWRACA_DO_STRATEGII = "PIPELINE_ZAWRACA_DO_STRATEGII"  # próbny sąd obalił oś
PIPELINE_LIMIT_PROB_PRZEBUDOWY = "PIPELINE_LIMIT_PROB_PRZEBUDOWY"  # limit — czeka na operatora


def _probny_sad_etapowy(katalog_sprawy: str, sygnatura: str, rygor: str) -> dict:
    """PRÓBNY SĄD Orchestratora po etapie 'strategia' (bramka 9, spec §1.1/§4).

    Wchłania istniejącą logikę DanacoSedzia/werdykt: czyta stan werdyktu
    próbnego sądu nad wybraną wiodącą linią (sekcja `werdykt_sedziego`) i wiąże go
    z pętlą STRATEG↔SĘDZIA dokładnie jak stara `petla_scenariusza`:
      • werdykt UPADA / DO_PRZEBUDOWY → tok ZAWRACA do strategii (przebudowa osi),
        z licznikiem prób trwałym w `orkiestracja`; po wyczerpaniu limitu staje
        twardo na operatorze (PIPELINE_LIMIT_PROB_PRZEBUDOWY),
      • werdykt BRONI_SIE / brak osobnego werdyktu → próbny sąd przepuszcza (oś się
        broni — tok do redakcji); licznik prób gaśnie (czyste sprzężenie zwrotne).
    Dodatkowo woła ISTNIEJĄCY instrument bramek na bramce 9 (gate.uruchom([9])) —
    synteza audytu należy do Orchestratora. Orchestrator NIE redaguje werdyktu
    merytorycznie (to robi agent Sędzia/model) — tu spina werdykt z przepływem.

    Zwraca: {decyzja, stan, werdykt?, proby_przebudowy?, limit?, gate9?, instrukcja?}.
    decyzja: DALEJ (oś się broni — idź do redakcji), ZAWROC (przebuduj oś / limit).
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    werdykt = _werdykt_aktualny(rej)

    # Bramka 9 (synteza) — istniejący instrument; audyt nie unieważnia toku przy błędzie.
    try:
        gate9 = _G_uruchom(katalog_sprawy, sygnatura, [9])
    except Exception as e:  # noqa: BLE001
        gate9 = {"_blad": "GATE_NIEOSIAGALNY", "bramki": [9], "opis": str(e)}

    if werdykt in ("UPADA", "DO_PRZEBUDOWY"):
        proby = _proby_przebudowy(rej) + 1
        limit = _limit_prob_przebudowy()
        if proby > limit:
            if rej.istnieje():
                rej.dopisz_log("PIPELINE_LIMIT_PROB_PRZEBUDOWY", etap="DanacoOrchestrator",
                               szczegoly={"werdykt": werdykt, "proby": proby - 1, "limit": limit})
            return {"decyzja": "ZAWROC", "stan": PIPELINE_LIMIT_PROB_PRZEBUDOWY,
                    "werdykt": werdykt, "proby_przebudowy": proby - 1,
                    "limit_prob_przebudowy": limit, "gate9": gate9,
                    "instrukcja": ("limit automatycznych przebudów osi wyczerpany — "
                                   "operator decyduje: orchestrator_checkpoint(..., "
                                   "'WERDYKT_SEDZIEGO', decyzja=...)")}
        _zapisz_proby_przebudowy(rej, proby)
        if rej.istnieje():
            rej.dopisz_log("PIPELINE_ZAWRACA_DO_STRATEGII", etap="DanacoOrchestrator",
                           szczegoly={"werdykt": werdykt, "proba": proby, "limit": limit})
        return {"decyzja": "ZAWROC", "stan": PIPELINE_ZAWRACA_DO_STRATEGII,
                "werdykt": werdykt, "zawroc_do_etapu": ETAP_ZAWROT_OSI,
                "proby_przebudowy": proby, "limit_prob_przebudowy": limit, "gate9": gate9,
                "instrukcja": (f"próbny sąd: {werdykt} — przebuduj oś (etap "
                               f"'{ETAP_ZAWROT_OSI}': synteza→Sędzia), potem wznów pętlę "
                               "etapową: orchestrator_petla(... DANACO_PIPELINE=etapy)")}

    # Oś broni się (lub brak osobnego werdyktu) — licznik prób gaśnie, tok do redakcji.
    _zapisz_proby_przebudowy(rej, 0)
    if rej.istnieje():
        rej.dopisz_log("PIPELINE_PROBNY_SAD_PASS", etap="DanacoOrchestrator",
                       szczegoly={"werdykt": werdykt or "BRAK"})
    return {"decyzja": "DALEJ", "stan": "PROBNY_SAD_PASS",
            "werdykt": werdykt or "BRAK", "gate9": gate9}


def _G_uruchom(katalog_sprawy: str, sygnatura: str, ktore):
    """Cienka osłona istniejącego instrumentu bramek (danaco_audit.gate.uruchom).
    Wydzielona, by router etapowy wołał bramki przez jeden punkt (i by test mógł go
    podmienić). Nie definiuje nowej logiki bramek — deleguje 1:1."""
    from danaco_audit import gate as _G
    return _G.uruchom(katalog_sprawy, sygnatura, ktore=ktore)


def _krok_z_etapu(e: dict) -> dict:
    """ADAPTER KSZTAŁTU (F4): mapuje JEDEN wpis etapowy ('etapy[]') na pozycję listy
    'kroki' zgodną wstecz ze starą `petla_scenariusza` (stary konsument czyta z kroku
    'komponent'/'decyzja'). Niesie ADDYTYWNIE pola etapowe (etap/agent/moduly/ocena),
    a 'komponent' aliasuje do 'etap', by stary odczyt po 'komponent' nie wracał pusty.
    Próbny sąd (krok 'probny_sad') przechodzi tak samo — jest krokiem Orchestratora."""
    etap = e.get("etap")
    ocena = e.get("ocena") if isinstance(e.get("ocena"), dict) else {}
    krok = {
        "etap": etap,
        "komponent": etap,                       # alias wstecz: stary konsument czyta 'komponent'
        "agent": e.get("agent"),
        "decyzja": e.get("decyzja"),
        "moduly": e.get("moduly", []),
        "ocena": ocena,
    }
    if e.get("probny_sad") is not None:
        krok["probny_sad"] = e.get("probny_sad")
    return krok


def _adapter_ksztaltu_etapy(wynik: dict) -> dict:
    """ADAPTER KSZTAŁTU per CUTOVER F4 (spec §F4.3): wynik ścieżki etapowej MUSI być
    zgodny WSTECZ ze starymi konsumentami (HUB/watcher/testy czytały kształt
    `petla_scenariusza`: klucze 'kroki' oraz 'decyzja_koncowa'/'stan').

    DODAJE ADDYTYWNIE, nie nadpisując i ZACHOWUJĄC 'tryb':'etapy' oraz natywne klucze
    etapowe ('etapy'/'stan_pipeline'/'zatrzymano_na' itd.):
      • 'kroki'           — przejście etapów ('etapy[]') zmapowane na listę
                            [{etap, komponent(=etap), decyzja, ...}] (`_krok_z_etapu`),
      • 'stan'            — alias 'stan_pipeline' (stary konsument czyta 'stan'),
      • 'decyzja_koncowa' — gdy z jakiegoś powodu nie ustawiona, wyprowadzona ze
                            'stan_pipeline' (UKONCZONY→DALEJ; inaczej decyzja stopu).

    To czysta projekcja kształtu — NIE zmienia przepływu pętli ani jej natywnego
    wyniku; gwarantuje tylko, że konsument starego kontraktu nie zobaczy pustki."""
    if not isinstance(wynik, dict):
        return wynik
    # 'kroki' z przejścia etapów (gdy router już nie podał — addytywnie, bez nadpisania).
    if "kroki" not in wynik:
        wynik["kroki"] = [_krok_z_etapu(e) for e in wynik.get("etapy", [])
                          if isinstance(e, dict)]
    # 'stan' = alias 'stan_pipeline' (stary konsument czyta 'stan').
    if "stan" not in wynik and "stan_pipeline" in wynik:
        wynik["stan"] = wynik["stan_pipeline"]
    # 'decyzja_koncowa' — domknij ze stanu, gdyby brakowało (wszystkie ścieżki ją mają,
    # to wentyl na przyszłe gałęzie).
    if "decyzja_koncowa" not in wynik:
        wynik["decyzja_koncowa"] = ("DALEJ" if wynik.get("stan_pipeline") == PIPELINE_UKONCZONY
                                    else "ZAWROC")
    return wynik


def petla_pipeline_etapy(katalog_sprawy: str, sygnatura: str,
                         rygor: str = "STANDARD") -> dict:
    """ROUTER PER-ETAP z ADAPTEREM KSZTAŁTU (cienka osłona, F4).

    Woła rdzeń routera (`_petla_pipeline_etapy_rdzen`) i przepuszcza JEGO wynik przez
    `_adapter_ksztaltu_etapy`, by każdy zwrot — niezależnie od gałęzi (ukończony /
    czeka na decyzję / stop etapu / zawrót próbnego sądu) — był zgodny wstecz ze
    starym kontraktem konsumentów (klucze 'kroki' + 'decyzja_koncowa'/'stan')
    ZACHOWUJĄC 'tryb':'etapy'. Sygnatura i semantyka pętli niezmienione."""
    return _adapter_ksztaltu_etapy(
        _petla_pipeline_etapy_rdzen(katalog_sprawy, sygnatura, rygor=rygor))


def _petla_pipeline_etapy_rdzen(katalog_sprawy: str, sygnatura: str,
                                rygor: str = "STANDARD") -> dict:
    """
    ROUTER PER-ETAP (F2) — Orchestrator przechodzi ETAPY_PIPELINE Start→Renewal.

    Dla każdego z 7 etapów „zatrudnia" agenta etapu przez `deleguj_etap` (kontrakt
    ZŁOŻONY 34→7 z atrybucją per-moduł), który po ocenie modułów woła bramki etapu
    (gate.uruchom) — bramki należą do Orchestratora (spec §1.1/§2). Po etapie
    'strategia' (ETAP_PROBNY_SAD) Orchestrator uruchamia PRÓBNY SĄD (Iudex
    probationis, bramka 9): werdykt obalający (UPADA/DO_PRZEBUDOWY) ZAWRACA tok w
    pętli STRATEG↔SĘDZIA (licznik prób, eskalacja do operatora po limicie) — tak jak
    stara `petla_scenariusza`.

    Stopy (jak w starej pętli, należą do Orchestratora):
      • TWARDE CHECKPOINTY decyzji operatora — przed etapem objętym checkpointem
        ('strategia'→WIODĄCA_LINIA, 'redakcja'→WERDYKT_SĘDZIEGO) Orchestrator próbuje
        rozstrzygnąć bramkę SAM ze swojego stanu (`_rozstrzygnij_bramke_autonomicznie`);
        jeśli nie umie i operator nie podjął decyzji → staje (PIPELINE_CZEKA_NA_DECYZJE),
      • ZAWROC/CZEKA na etapie (moduł oblał próg / etap nierozpoczęty) zatrzymuje tok
        i wskazuje etap + moduły do uzupełnienia,
      • próbny sąd: UPADA/DO_PRZEBUDOWY → ZAWROC do strategii albo limit.

    ADDYTYWNIE: NIE zmienia `petla_scenariusza`/`petla_klastra`/`deleguj` — to równoległa
    ścieżka etapowa (domyślnie WYŁĄCZONA; włącza ją flaga przez `pipeline(...)`).

    Zwraca: {tryb:'etapy', etapy[...], zatrzymano_na, decyzja_koncowa, stan_pipeline,
    probny_sad?, czeka_na_decyzje?}.
    """
    from danaco_kontrakty import etapy_runtime as ER
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    # Mapowanie etap→checkpoint operatora (te same punkty co per-komponent): wybór
    # wiodącej linii przed strategią/próbnym sądem i reakcja na werdykt przed redakcją.
    checkpoint_przed_etapem = {
        "sad": "WIODACA_LINIA",
        "redakcja": "WERDYKT_SEDZIEGO",
    }
    etapy_wynik: list[dict] = []
    rej.dopisz_log("PIPELINE_ETAPY_START", etap="DanacoOrchestrator",
                   szczegoly={"etapy": list(ER.ETAPY_PIPELINE), "rygor": rygor})

    for poz, etap in enumerate(ER.ETAPY_PIPELINE):
        # 1) BRAMKA KONTROLNA ORCHESTRATORA przed etapem (osad operatora jako krok).
        #    Orchestrator rozstrzyga ją SAM ze swojego stanu (wybrana armata / werdykt);
        #    świadoma decyzja operatora (PODJETA) jest respektowana i nie nadpisywana.
        #    CZEKA zostaje tylko jako REALNY wyjątek (np. brak armaty do zatwierdzenia).
        punkt = checkpoint_przed_etapem.get(etap)
        if punkt:
            st = stan_checkpointu(katalog_sprawy, sygnatura, punkt)
            if not st.get("przepuszcza") and st.get("status") != "PODJETA":
                _dec, _uz = _rozstrzygnij_bramke_autonomicznie(rej, punkt)
                if _dec:
                    checkpoint(katalog_sprawy, sygnatura, punkt, decyzja=_dec, uzasadnienie=_uz)
                    rej.dopisz_log("BRAMKA_ROZSTRZYGNIETA_ORCHESTRATOR", etap="DanacoOrchestrator",
                                   szczegoly={"punkt": punkt, "decyzja": _dec, "przed_etapem": etap})
                    st = stan_checkpointu(katalog_sprawy, sygnatura, punkt)
            if not st.get("przepuszcza"):
                rej.dopisz_log("PIPELINE_CZEKA_NA_DECYZJE", etap="DanacoOrchestrator",
                               szczegoly={"punkt": punkt, "przed_etapem": etap, "pozycja": poz})
                return {"tryb": "etapy", "etapy": etapy_wynik, "zatrzymano_na": etap,
                        "czeka_na_decyzje": punkt, "co_zatwierdzic": st.get("co"),
                        "zrodlo_do_przejrzenia": st.get("zrodlo"), "decyzje": st.get("decyzje"),
                        "instrukcja": (f"orchestrator_checkpoint(katalog_sprawy, sygnatura, "
                                       f"'{punkt}', decyzja=...)"),
                        "decyzja_koncowa": PIPELINE_CZEKA_NA_DECYZJE,
                        "stan_pipeline": PIPELINE_CZEKA_NA_DECYZJE}

        # 2) DELEGACJA CAŁEGO ETAPU jednemu agentowi (kontrakt złożony) + bramki etapu.
        wynik_etapu = deleguj_etap(katalog_sprawy, sygnatura, etap, rygor)
        etapy_wynik.append(wynik_etapu)
        decyzja = wynik_etapu.get("decyzja")
        if decyzja in ("ZAWROC", "CZEKA"):
            rej.dopisz_log("PIPELINE_ETAP_STOP", etap="DanacoOrchestrator",
                           szczegoly={"etap": etap, "decyzja": decyzja,
                                      "moduly_fail": wynik_etapu.get("ocena", {}).get("moduly_fail", [])})
            return {"tryb": "etapy", "etapy": etapy_wynik, "zatrzymano_na": etap,
                    "decyzja_koncowa": decyzja, "stan_pipeline": PIPELINE_ZATRZYMANY,
                    "moduly_fail": wynik_etapu.get("ocena", {}).get("moduly_fail", [])}

        # 3) PRÓBNY SĄD po etapie 'strategia' (bramka 9) — pętla STRATEG↔SĘDZIA.
        if etap == ETAP_PROBNY_SAD:
            ps = _probny_sad_etapowy(katalog_sprawy, sygnatura, rygor)
            etapy_wynik.append({"etap": "probny_sad", "agent": "orchestrator_iudex",
                                "ocena": {"status": ps.get("stan")},
                                "decyzja": ps.get("decyzja"), "probny_sad": ps})
            if ps.get("decyzja") == "ZAWROC":
                rej.dopisz_log("PIPELINE_PROBNY_SAD_ZAWROC", etap="DanacoOrchestrator",
                               szczegoly={"werdykt": ps.get("werdykt"), "stan": ps.get("stan")})
                return {"tryb": "etapy", "etapy": etapy_wynik, "zatrzymano_na": ETAP_ZAWROT_OSI,
                        "probny_sad": ps, "werdykt": ps.get("werdykt"),
                        "zawroc_do_etapu": ps.get("zawroc_do_etapu"),
                        "proby_przebudowy": ps.get("proby_przebudowy"),
                        "limit_prob_przebudowy": ps.get("limit_prob_przebudowy"),
                        "instrukcja": ps.get("instrukcja"),
                        "decyzja_koncowa": "ZAWROC", "stan_pipeline": ps.get("stan")}

    rej.dopisz_log("PIPELINE_ETAPY_UKONCZONY", etap="DanacoOrchestrator",
                   szczegoly={"etapy": list(ER.ETAPY_PIPELINE)})
    return {"tryb": "etapy", "etapy": etapy_wynik, "zatrzymano_na": None,
            "decyzja_koncowa": "DALEJ", "stan_pipeline": PIPELINE_UKONCZONY}


# ── Cienka bramka wpięcia flagi (F4 CUTOVER): per-etap DOMYŚLNIE, rollback flagą ─
def pipeline(katalog_sprawy: str, sygnatura: str,
             sekwencja: list[str] | None = None, rygor: str = "rygor",
             scenariusz: str = "pelny", checkpointy: bool = True,
             wymus_etapy: bool | None = None) -> dict:
    """
    WEJŚCIE STERUJĄCE wyborem ścieżki. CUTOVER F4 (spec §F4, zatwierdzony pełny):
    ŚCIEŻKA PER-ETAP (`petla_pipeline_etapy`, 7 agentów) jest DOMYŚLNA i JEDYNĄ
    widoczną. Domyślne przejście odwrócone:
      • env  DANACO_PIPELINE != 'komponenty'  → ETAPY (domyślnie, po cutover),
      • env  DANACO_PIPELINE == 'komponenty'  → AWARYJNY ROLLBACK do starej
        `petla_scenariusza` (per-komponent) — wentyl bezpieczeństwa, nie tryb pracy.
      • parametr `wymus_etapy` NADRZĘDNY wobec env (jawne wywołania/testy):
        `wymus_etapy=True` → etapy bez env; `wymus_etapy=False` → stara ścieżka
        nawet bez ustawionej flagi rollbacku.

    Przed cutoverem domyślną była `petla_scenariusza`, a etapy włączała flaga
    DANACO_PIPELINE=etapy. Po cutoverze proporcja jest odwrócona: brak flagi = etapy.
    Stare funkcje (`petla_scenariusza`/`petla_klastra`/`deleguj`) pozostają NIETKNIĘTE
    jako wewnętrzne źródło i ścieżka rollbacku — nie kasujemy mechaniki, zmieniamy
    tylko, która jest domyślna. Rygor per-etap to 'STANDARD' (kanon kontraktu
    złożonego), gdy wołający nie poda innego niż domyślny 'rygor'.

    Zwraca wynik wybranej pętli. Ścieżka etapowa niesie ADAPTER KSZTAŁTU wstecz
    zgodny ze starymi konsumentami ('kroki' + 'decyzja_koncowa'/'stan') ZACHOWUJĄC
    'tryb':'etapy' — patrz `petla_pipeline_etapy`.
    """
    if wymus_etapy is None:
        # CUTOVER: domyślnie etapy; jedynie jawny rollback env=komponenty wraca do starej pętli.
        wlaczone = _os.environ.get("DANACO_PIPELINE") != "komponenty"
    else:
        wlaczone = bool(wymus_etapy)
    if wlaczone:
        # Domyślny 'rygor' (sentinel starej ścieżki) → kanon etapowy 'STANDARD'.
        rygor_etapy = rygor if rygor != "rygor" else "STANDARD"
        return petla_pipeline_etapy(katalog_sprawy, sygnatura, rygor=rygor_etapy)
    # ROLLBACK AWARYJNY (DANACO_PIPELINE=komponenty / wymus_etapy=False): stara ścieżka — nietknięta.
    return petla_scenariusza(katalog_sprawy, sygnatura, sekwencja=sekwencja,
                             rygor=rygor, scenariusz=scenariusz, checkpointy=checkpointy)


if __name__ == "__main__":
    import json, tempfile, shutil  # noqa: F401
    tmp = tempfile.mkdtemp(prefix="orch_")
    try:
        print("1a:", router_wejscia(tmp, "II K 1329/24")["wariant"])
        (Path(tmp) / "akt_oskarzenia.pdf").write_bytes(b"%PDF-1.4 demo")
        print("1b:", router_wejscia(tmp, "II K 1329/24")["wariant"])
        r = DanacoRejestr(tmp, "II K 1329/24"); r.init(metryka={"rezim": "karny"})
        print("1c:", router_wejscia(tmp, "II K 1329/24")["wariant"])
        for wid, typ, pew in [("F1", "fakt", "wysoka"), ("N1", "norma", "srednia"),
                              ("O1", "orzeczenie", "wysoka"), ("S1", "skutek", "wysoka")]:
            r.dodaj_wezel(wid, typ, pewnosc=pew)
        r.dodaj_krawedz("F1", "N1", "wynika_z"); r.dodaj_krawedz("N1", "O1", "wzmacnia")
        r.dodaj_krawedz("O1", "S1", "wzmacnia")
        a = selekcja_armaty(tmp, "II K 1329/24")
        print("armata sila:", a["armata_glowna"]["sila"], "ogniw:", a["armata_glowna"]["ogniw"])
        print("samoocena:", samoocena({"min_norm": 5}, {"min_norm": 3})["decyzja"])
        print("wznow (bez checkpointu):", wznow(tmp, "II K 1329/24")["powod"])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
