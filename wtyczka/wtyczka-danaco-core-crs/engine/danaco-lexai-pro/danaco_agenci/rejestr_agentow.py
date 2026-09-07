#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoRejestrAgentow — tozsamosci agentow 1:1 z komponentami (Danaco Core CRS Pro / F1)
=======================================================================================

Kazdy z 37 komponentow funkcjonalnych ma TOZSAMOSC AGENTA. Agent to nie nowy byt
obok skilla — to formalne spiecie czterech rzeczy lezacych dotad luzem:
  kompetencja (skill) + kontrakt (progi/reguly/zakazy) + artefakt + bramki.

Rejestr jest GENEROWANY z jednego zrodla prawdy — danaco_kontrakty.KONTRAKTY oraz
MODUL_SKILLE — bez duplikacji progow. Dodaje wylacznie warstwe tozsamosci:
identyfikator agenta, nazwe lacinska, katalog skilla, klaster i sasiedztwo w toku.

Orkiestrator (inzynier glowny) deleguje wykonanie komponentu jego agentowi i
ocenia wynik wzgledem kontraktu (danaco_orchestrator.deleguj / petla_scenariusza).

API:
    from danaco_agenci import rejestr_agentow as RA
    RA.agent("DanacoLex")          # tozsamosc + kontrakt
    RA.sekwencja_pelna()           # tok akta->pismo (komponenty etapowe)
    RA.wszyscy()                   # 37 tozsamosci
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from danaco_kontrakty import kontrakty as K  # noqa: E402

# ── Warstwa tozsamosci (nazwa lacinska + katalog skilla + klaster) ───────────
# Etap-agenci: klucz == klucz KONTRAKTY (kontrakt 1:1). Modul-agenci: klucz == MODUL_SKILLE.
_TOZSAMOSC_ETAPOW: dict[str, dict] = {
    "DanacoWszczecie":       {"lacina": "Referens causae",     "skill": "danaco-wszczecie",        "klaster": "wejscie"},
    "DanacoDiagnostic": {"lacina": "Anatomista actorum",  "skill": "danaco-diagnostic",  "klaster": "diagnostyka", "rownolegly_z": "DanacoProof"},
    "DanacoLex":        {"lacina": "Inquisitor iuris",    "skill": "danaco-lex",         "klaster": "prawo"},
    "DanacoSentinel":   {"lacina": "Custos accessus",     "skill": "danaco-sentinel",    "klaster": "prawo"},
    "DanacoSubsumpcja":      {"lacina": "Subsumptor evidens",  "skill": "danaco-subsumpcja",       "klaster": "subsumpcja",  "rownolegly_z": "DanacoFlow"},
    "DanacoFlow":       {"lacina": "Subsumptor inveniens","skill": "danaco-flow",        "klaster": "subsumpcja",  "rownolegly_z": "DanacoSubsumpcja"},
    "DanacoContra":     {"lacina": "Advocatus diaboli",   "skill": "danaco-contra",      "klaster": "konfrontacja", "rownolegly_z": "DanacoTrigger"},
    "DanacoTrigger":    {"lacina": "Strategos",           "skill": "danaco-trigger",     "klaster": "strategia",    "rownolegly_z": "DanacoContra"},
    "DanacoSedzia":     {"lacina": "Iudex probationis",   "skill": "danaco-sedzia",      "klaster": "werdykt"},
    "DanacoStudio":     {"lacina": "Redactor plenus",     "skill": "danaco-studio",      "klaster": "redakcja"},
    "DanacoGate":       {"lacina": "Custos qualitatis",   "skill": "danaco-gate",        "klaster": "audyt"},
    "DanacoReach":      {"lacina": "Executor",            "skill": "danaco-reach",       "klaster": "wykonanie"},
}

_TOZSAMOSC_MODULOW: dict[str, dict] = {
    "DanacoForum":         {"lacina": "Index fori",         "skill": "danaco-forum"},
    "DanacoTerminy":       {"lacina": "Custos temporis",    "skill": "danaco-terminy"},
    "DanacoKoszty":        {"lacina": "Computator sumptuum","skill": "danaco-koszty"},
    "DanacoKorelacje":     {"lacina": "Nexus causarum",     "skill": "danaco-korelacje"},
    "DanacoCompas":        {"lacina": "Mensor actorum",     "skill": "danaco-compas"},
    "DanacoStreszczenia":  {"lacina": "Epitomator",         "skill": "danaco-streszczenia"},
    "DanacoProof":         {"lacina": "Onus probandi",      "skill": "danaco-proof"},
    "DanacoOrzecznictwo":  {"lacina": "Lector iudicii",     "skill": "danaco-orzecznictwo"},
    "DanacoZarzuty":       {"lacina": "Faber querelarum",   "skill": "danaco-zarzuty"},
    "DanacoZabezpieczenie":{"lacina": "Tutor pignoris",     "skill": "danaco-zabezpieczenie"},
    "DanacoPrognoza":      {"lacina": "Augur litis",        "skill": "danaco-prognoza"},
    "DanacoEgzekucja":     {"lacina": "Executor realis",    "skill": "danaco-egzekucja"},
    "DanacoZgodnosc":      {"lacina": "Custos constitutionis","skill": "danaco-zgodnosc"},
    "DanacoUgoda":         {"lacina": "Negotiator",         "skill": "danaco-ugoda"},
    "DanacoDoreczenia":    {"lacina": "Apparitor",          "skill": "danaco-doreczenia"},
    # W-jezyk-2: DanacoStyl jest PARTNEREM REDAKCJI — diagnozuje pismo zredagowane
    # przez DanacoStudio i (przez orchestrator.petla_stylu) zawraca poprawki w pętli.
    # `diagnozuje` deklaruje to sprzężenie jako DANE rejestru (jak `rownolegly_z`),
    # by partner pętli stylu był jawny na warstwie tożsamości, nie tylko w kodzie pętli.
    "DanacoStyl":          {"lacina": "Stilista",           "skill": "danaco-styl",
                            "diagnozuje": "DanacoStudio"},
}

# Sterowanie (4) + scenariusze (5) — bez kontraktu progowego; koordynacja toku.
_TOZSAMOSC_STEROWANIA: dict[str, dict] = {
    "DanacoOrchestrator": {"lacina": "Magister operis", "skill": "danaco-orchestrator", "rola": "Orkiestracja — inżynier główny (bez merytoryki)"},
    "DanacoRejestr":      {"lacina": "Archivarius",     "skill": "danaco-rejestr",      "rola": "Rejestr stanu sprawy"},
    "DanacoTools":        {"lacina": "Faber documenti",  "skill": "danaco-tools",        "rola": "Narzędzia dokumentowe (OCR/PDF/skład)"},
    "DanacoMost":         {"lacina": "Pontifex",         "skill": "danaco-most",         "rola": "Most z aplikacją DanacoHUB (skrzynka zleceń + sync-back)"},
}
_TOZSAMOSC_SCENARIUSZY: dict[str, dict] = {
    "DanacoEntry":   {"lacina": "Ianitor",        "skill": "danaco-entry",   "rola": "Rozpoznanie wejścia"},
    "DanacoDissect": {"lacina": "Director causae", "skill": "danaco-dissect", "rola": "Pełne prowadzenie sprawy"},
    "DanacoArmata":  {"lacina": "Explorator",      "skill": "danaco-armata",  "rola": "Pogłębiona analiza stanowiska przeciwnego"},
    "DanacoUpdate":  {"lacina": "Vigil",           "skill": "danaco-update",  "rola": "Aktualizacja sprawy w toku"},
    "DanacoEvent":   {"lacina": "Incidens",        "skill": "danaco-event",   "rola": "Wątek wpadkowy"},
}

# Pelny tok akta -> pismo (komponenty etapowe; Ratio||Flow rownolegle).
# DanacoSedzia (probny sad) wchodzi PO DanacoTrigger (wybor wiodacej linii) i PRZED
# DanacoStudio (redakcja): niezalezny agent probuje obalic wybrana linie, zanim
# powstanie pismo. Wokol niego stoja twarde checkpointy operatora (orchestrator).
# DanacoSentinel (krok NIEZALEŻNY — sonda dostępności LEX, audyt W-sekwencja-1)
# wchodzi PO DanacoLex (jest co sondować — ślad LEX_TRACE), a PRZED pracą prawną
# (DanacoSubsumpcja/subsumpcja). Odróżnia awarię bazy od pustej odpowiedzi i zasila
# Gate 3 rekomendacją KONTYNUUJ/DEGRADED/STOP, zanim tok wejdzie w rozumowanie.
# DanacoArmata (audyt W-sekwencja-2 / W-glebia-5) — DRUGA postawa konfrontacji:
# punkty przecięcia z najsilniejszą linią przeciwnika. Kanon (ARCHITEKTURA_AGENTOWA
# §3.5) czyni konfrontację dwoma przeciwstawnymi spojrzeniami (Contra ‖ Armata),
# karmiącymi syntezę PRZED wyborem wiodącej linii. Wcześniej Armata była tylko w
# klastrze Contra i NIE w domyślnym torze — synteza (DanacoTrigger) wybierała oś bez
# analizy przecięć z najmocniejszym uderzeniem przeciwnika. Wchodzi PO DanacoContra,
# a PRZED DanacoTrigger. Bez kontraktu progowego → deleguj() oznacza ją BEZ_PROGOW
# (aktywacja + ślad w logu), nie wprowadza twardego stopu — domyka adwersaryjną
# głębię toru bez zmiany mechaniki checkpointów.
_SEKWENCJA_PELNA = ["DanacoWszczecie", "DanacoDiagnostic", "DanacoLex", "DanacoSentinel",
                    "DanacoSubsumpcja", "DanacoFlow", "DanacoContra", "DanacoArmata",
                    "DanacoTrigger", "DanacoSedzia", "DanacoStudio", "DanacoGate"]


# ── Topologia klastra DanacoStrategia (audyt W-sekwencja-4 / W-sekwencja-6) ──
# ZMIANA CZYSTO DEKLARATYWNA I ADDYTYWNA: tu NIE zmieniamy zachowania ani petli
# (STRATEG<->SEDZIA, STYL<->REDAKCJA, #33) — ujawniamy WYLACZNIE jako DANE rejestru
# to, co kanonicznie definiuje `danaco_kontrakty.KLASTRY_OPERACYJNE["DanacoStrategia"]`:
# kolejnosc komponentow w klastrze oraz miejsce checkpointu werdyktu probnego sadu.
#
# W-sekwencja-4 (kolejnosc w klastrze Strategia): Prognoza/Koszty/Ugoda lezą PO
# probnym sadzie. Kanoniczna kolejnosc klastra (zrodlo prawdy: KLASTRY_OPERACYJNE)
# to: Trigger -> Sedzia (probny sad) -> Prognoza -> Koszty -> Ugoda. Tutaj zapisana
# 1:1 jako DANE (kolejnosc_w_klastrze = pozycja na tej liscie), nie zaszyta w if.
#
# W-sekwencja-6 (checkpoint WERDYKT_SEDZIEGO w obrebie klastra Strategia): twardy
# checkpoint operatora po werdykcie probnego sadu (DanacoSedzia) nalezy do tego
# klastra. Orchestrator trzyma sam checkpoint (orchestrator.CHECKPOINTY); rejestr
# jedynie DEKLARUJE, ze nastepuje on PO komponencie DanacoSedzia (`checkpoint_po`).
# DanacoStudio (redakcja) NIE nalezy do klastra Strategia — checkpoint stoi na
# granicy klastra Strategia -> Studio, nie wewnatrz redakcji.
#
# UWAGA o spojnosci: kolejnosc i sklad sa kopia kanonu z `kontrakty.py`. Gdyby
# kanon kiedys sie zmienil, ta deklaracja wymaga reczowej synchronizacji (rejestr
# CELOWO nie importuje KLASTRY_OPERACYJNE, by warstwa tozsamosci pozostala lekka i
# niezalezna od pelnego modulu kontraktow — wzorem istniejacych pol `klaster`).
_KLASTER_STRATEGIA = "DanacoStrategia"
# Kolejnosc delegacji w klastrze Strategia = DANE rejestru (1:1 z kanonem).
_KOLEJNOSC_KLASTRA_STRATEGIA: list[str] = [
    "DanacoTrigger",    # selekcja wiodacej linii / armaty glownej
    "DanacoSedzia",     # probny sad — wydaje werdykt (checkpoint WERDYKT_SEDZIEGO PO nim)
    "DanacoPrognoza",   # prognoza/BATNA — PO probnym sadzie
    "DanacoKoszty",     # kosztorys — PO probnym sadzie
    "DanacoUgoda",      # widelki ugodowe — PO probnym sadzie
]
# Checkpoint werdyktu probnego sadu (twardy stop operatora) nastepuje PO DanacoSedzia.
# Sam checkpoint zyje w orchestrator.CHECKPOINTY["WERDYKT_SEDZIEGO"]; tu deklaracja.
_CHECKPOINT_PO_W_KLASTRZE: dict[str, str] = {
    "DanacoSedzia": "WERDYKT_SEDZIEGO",
}


def _metadane_klastra_strategia(komponent: str) -> dict:
    """Addytywne metadane topologii klastra Strategia dla danego komponentu.

    Zwraca pola ujawniane przez `agent()` wzorem `rownolegly_z`/`diagnozuje`:
      - `klaster_strategii`   : nazwa klastra operacyjnego, gdy komponent do niego nalezy,
      - `kolejnosc_w_klastrze`: pozycja 1..N w kanonicznej kolejnosci klastra,
      - `checkpoint_po`       : nazwa checkpointu operatora nastepujacego PO komponencie.
    Dla komponentow spoza klastra Strategia zwraca {} (nic nie dokleja).
    """
    out: dict = {}
    if komponent in _KOLEJNOSC_KLASTRA_STRATEGIA:
        out["klaster_strategii"] = _KLASTER_STRATEGIA
        out["kolejnosc_w_klastrze"] = _KOLEJNOSC_KLASTRA_STRATEGIA.index(komponent) + 1
    if komponent in _CHECKPOINT_PO_W_KLASTRZE:
        out["checkpoint_po"] = _CHECKPOINT_PO_W_KLASTRZE[komponent]
    return out


def _id(komponent: str) -> str:
    """Identyfikator agenta: agent_danacowszczecie z DanacoWszczecie."""
    return "agent_" + komponent.lower()


def agent(komponent: str) -> dict:
    """
    Zwraca tozsamosc agenta zwiazana z komponentem, scalona z jego kontraktem.
    Klucze: id, komponent, nazwa(=rola), lacina, skill, klaster, kontrakt, bramki,
    poprzednik, nastepca, rownolegly_z. Nieznany komponent -> {"_brak": True}.
    """
    if komponent in _TOZSAMOSC_ETAPOW:
        t = _TOZSAMOSC_ETAPOW[komponent]
        kontr = K.KONTRAKTY.get(komponent, {})
        i = _SEKWENCJA_PELNA.index(komponent) if komponent in _SEKWENCJA_PELNA else -1
        wynik = {
            "id": _id(komponent), "komponent": komponent, "warstwa": "etap",
            "nazwa": kontr.get("rola", ""), "lacina": t["lacina"], "skill": t["skill"],
            "klaster": t["klaster"], "rownolegly_z": t.get("rownolegly_z"),
            "kontrakt": komponent, "bramki": kontr.get("bramki", []),
            "artefakt": kontr.get("artefakt", ""),
            "poprzednik": _SEKWENCJA_PELNA[i - 1] if i > 0 else None,
            "nastepca": _SEKWENCJA_PELNA[i + 1] if 0 <= i < len(_SEKWENCJA_PELNA) - 1 else None,
        }
        # W-sekwencja-4/6: dolacz metadane topologii klastra Strategia (kolejnosc,
        # checkpoint po) addytywnie — tylko dla komponentow klastra (Trigger/Sedzia).
        wynik.update(_metadane_klastra_strategia(komponent))
        return wynik
    if komponent in _TOZSAMOSC_MODULOW:
        t = _TOZSAMOSC_MODULOW[komponent]
        m = K.MODUL_SKILLE.get(komponent, {})
        wynik = {
            "id": _id(komponent), "komponent": komponent, "warstwa": "modul",
            "nazwa": m.get("zakres", ""), "lacina": t["lacina"], "skill": t["skill"],
            "klaster": "modul", "rownolegly_z": None,
            "kontrakt": None, "bramki": m.get("bramki", []),
            "artefakt": m.get("artefakt", "Analiza prawna"), "poprzednik": None, "nastepca": None,
        }
        # W-jezyk-2: ujawnij partnera pętli stylu (DanacoStyl diagnozuje DanacoStudio),
        # gdy zadeklarowany w tożsamości — addytywnie, nie zmienia istniejących pól.
        if t.get("diagnozuje"):
            wynik["diagnozuje"] = t["diagnozuje"]
        # W-sekwencja-4: Prognoza/Koszty/Ugoda to moduly NALEZACE do klastra Strategia
        # i wykonywane PO probnym sadzie — dolacz ich kolejnosc w klastrze addytywnie.
        wynik.update(_metadane_klastra_strategia(komponent))
        return wynik
    for grupa, warstwa in ((_TOZSAMOSC_STEROWANIA, "sterowanie"),
                           (_TOZSAMOSC_SCENARIUSZY, "scenariusz")):
        if komponent in grupa:
            t = grupa[komponent]
            return {
                "id": _id(komponent), "komponent": komponent, "warstwa": warstwa,
                "nazwa": t["rola"], "lacina": t["lacina"], "skill": t["skill"],
                "klaster": warstwa, "rownolegly_z": None,
                "kontrakt": None, "bramki": [], "artefakt": "",
                "poprzednik": None, "nastepca": None,
            }
    return {"_brak": True, "komponent": komponent, "dostepne": list(wszystkie_komponenty())}


def sekwencja_pelna() -> list[str]:
    """Komponenty etapowe pelnego toku akta->pismo (kolejnosc delegacji)."""
    return list(_SEKWENCJA_PELNA)


def agenci_etapowi() -> list[str]:
    return list(_TOZSAMOSC_ETAPOW)


def agenci_modulowi() -> list[str]:
    return list(_TOZSAMOSC_MODULOW)


def wszystkie_komponenty() -> list[str]:
    return (list(_TOZSAMOSC_STEROWANIA) + list(_TOZSAMOSC_SCENARIUSZY)
            + list(_TOZSAMOSC_ETAPOW) + list(_TOZSAMOSC_MODULOW))


def wszyscy() -> list[dict]:
    """Pelny rejestr 33 tozsamosci agentow."""
    return [agent(k) for k in wszystkie_komponenty()]


def klastry() -> dict[str, list[str]]:
    """Grupowanie etap-agentow po klastrze kompetencyjnym."""
    out: dict[str, list[str]] = {}
    for k, t in _TOZSAMOSC_ETAPOW.items():
        out.setdefault(t["klaster"], []).append(k)
    return out


def klaster_strategia() -> dict:
    """Deklaratywna topologia klastra operacyjnego DanacoStrategia (W-sekwencja-4/6).

    Czysta projekcja DANYCH rejestru (nie steruje wykonaniem): ujawnia kanoniczna
    kolejnosc komponentow klastra (Trigger -> Sedzia -> Prognoza -> Koszty -> Ugoda,
    czyli Prognoza/Koszty/Ugoda PO probnym sadzie) oraz miejsce checkpointu werdyktu.
    Zrodlo prawdy kolejnosci/skladu: `danaco_kontrakty.KLASTRY_OPERACYJNE`
    (tu kopia jako DANE warstwy tozsamosci). Wzorem `klastry()` — tylko odczyt.

    Zwraca: {klaster, kolejnosc:[...], checkpoint_po:{komponent:punkt}}.
    """
    return {
        "klaster": _KLASTER_STRATEGIA,
        "kolejnosc": list(_KOLEJNOSC_KLASTRA_STRATEGIA),
        "checkpoint_po": dict(_CHECKPOINT_PO_W_KLASTRZE),
    }


if __name__ == "__main__":
    import json
    print("liczba agentow:", len(wszyscy()))
    print("sekwencja pelna:", sekwencja_pelna())
    print("DanacoLex:", json.dumps(agent("DanacoLex"), ensure_ascii=False))
    print("DanacoTerminy:", json.dumps(agent("DanacoTerminy"), ensure_ascii=False))
    print("klastry:", json.dumps(klastry(), ensure_ascii=False))
    print("klaster_strategia:", json.dumps(klaster_strategia(), ensure_ascii=False))
