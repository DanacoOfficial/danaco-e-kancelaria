#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoEtapyRuntime — warstwa kontraktu ZŁOŻONEGO etapu (F1 buduj-OBOK)
=====================================================================

FUNDAMENT przebudowy 34→7 (spec wiążący: danaco-core-crs_PRZEBUDOWA_SPEC.md).
Moduł komponuje JEDEN złożony kontrakt etapu z istniejących, niezmienionych
danych źródła prawdy (`danaco_kontrakty.kontrakty` = GENEROWANE; nie edytujemy go):

  - K.MODULY_ZBIORCZE[etap]['komponenty']  → lista slugów `danaco-*` etapu,
  - K.KONTRAKTY[NazwaKomponentu]           → pełny kontrakt komponentu etapowego,
  - K.MODUL_SKILLE[NazwaKomponentu]        → lekki kontrakt komponentu modułowego
                                              (bramki/zakres, bez progów twardych),
  - K.MODULY_ZBIORCZE[etap]['tytul'/'opis'/'sekcje_vault'] → artefakt i sekcje vault.

Warstwa jest CZYSTA: zero I/O, zero importu serwera, zero edycji kontraktów —
tylko odczyt + scalenie. Atrybucja per-komponent (progi) jest ZACHOWANA, by nie
stracić diagnostyki „która kompetencja oblała którą bramkę" (spec §3).

Niezmienne reguły spójności (spec §1.1/§2):
  - DanacoSedzia NIE jest modułem etapu Strategia — próbny sąd (bramka 9) należy
    do Orchestratora. Komponowanie POMIJA Sedziego ze śladem (świadomie, wg spec),
    więc 'moduly' etapu strategia go nie zawiera.
  - Gate/Sentinel są instrumentami Orchestratora; jeśli wystąpią w komponentach
    etapu (nie występują w MODULY_ZBIORCZE), również byłyby pominięte ze śladem.

API (dla warstwy następnej — runner etapu / orchestrator.deleguj_etap):
    from danaco_kontrakty import etapy_runtime as ER
    ER.ETAPY_PIPELINE                 # 7 slugów w kolejności wykonania
    ER.kontrakt_etapu('ratio')        # złożony kontrakt etapu (dict)
    ER.agent_etapu('ratio')           # 'agent_etap_ratio'
    ER.skille_etapu('ratio')          # ['danaco-sentinel', 'danaco-lex', ...]
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from danaco_kontrakty import kontrakty as K  # noqa: E402

# ── Kolejność wykonania 7 etapów pipeline case → delta (spec §1.2, §3) ──────
ETAPY_PIPELINE: list[str] = [
    "case",
    "akta",
    "ratio",
    "strategia",
    "sad",
    "redakcja",
    "delta",
]

# Komponenty należące do Orchestratora, NIE do etapu (spec §1.1/§2). Pomijane ze
# śladem przy komponowaniu kontraktu etapu. Kanon GEN3 (v1.2.0): DanacoSedzia jest
# komponentem WŁASNEGO etapu `sad` (próbny sąd jako etap), a DanacoSentinel —
# modułem etapu `ratio` (sonda LEX); oba KOMPONUJĄ się do swoich etapów. Jedynie
# DanacoGate pozostaje instrumentem bramek Orchestratora (audyt 0–9, nie etap).
_KOMPONENTY_ORCHESTRATORA: frozenset[str] = frozenset({
    "DanacoGate",
})


def _slug_na_klucz(slug: str) -> str:
    """Slug `danaco-lex` → klucz kontraktu `DanacoLex` (kanon nazwy_kanon.json).

    Wszystkie segmenty po łączniku składane CamelCase; ASCII zachowane 1:1 wobec
    kluczy K.KONTRAKTY / K.MODUL_SKILLE (np. danaco-zgodnosc → DanacoZgodnosc).
    """
    return "".join(seg.capitalize() for seg in slug.split("-"))


def _kontrakt_komponentu(klucz: str) -> tuple[dict | None, str | None]:
    """Zwraca (kontrakt_komponentu, warstwa) odczytany z istniejących danych.

    Najpierw pełny kontrakt etapowy (K.KONTRAKTY), w przeciwnym razie lekki
    kontrakt modułowy (K.MODUL_SKILLE). Komponent spoza obu źródeł → (None, None)
    — wołający pomija go ze śladem (defensywnie, bez wyjątku).
    """
    if klucz in K.KONTRAKTY:
        return K.KONTRAKTY[klucz], "etap"
    if klucz in K.MODUL_SKILLE:
        return K.MODUL_SKILLE[klucz], "modul"
    return None, None


def _dodaj_unikalne(cel: list, zrodlo) -> None:
    """Dokłada elementy `zrodlo` do `cel`, zachowując kolejność i unikalność."""
    for el in zrodlo or ():
        if el not in cel:
            cel.append(el)


def kontrakt_etapu(etap: str) -> dict:
    """Złożony kontrakt etapu — scalenie kontraktów komponentów (czysta funkcja).

    Bierze K.MODULY_ZBIORCZE[etap]['komponenty'] i dla każdego komponentu odczytuje
    jego kontrakt z K.KONTRAKTY (pełny) lub K.MODUL_SKILLE (lekki). Scala:
      - wymagane_sekcje : suma unikalna z komponentów + sekcje_vault etapu,
      - bramki          : suma unikalna (posortowana) z komponentów,
      - narzedzia       : suma unikalna z komponentów (pole opcjonalne kontraktu),
      - progi           : dict zagnieżdżony per-komponent — ATRYBUCJA ZACHOWANA,
                          progi = {NazwaKomponentu: {...}} (+ progi_per_rygor gdy są),
      - reguly / zakazy : suma (kolejność i unikalność zachowane),
      - artefakt        : z MODULY_ZBIORCZE (tytul + opis etapu),
      - moduly          : lista komponentów WŁĄCZONYCH (Danaco*),
      - pozycja_pipeline: indeks 1..7 w ETAPY_PIPELINE.
    Defensywnie: komponent spoza KONTRAKTY/MODUL_SKILLE → pominięty ze śladem
    ('pominiete'); komponent Orchestratora (Sedzia/Gate/Sentinel) → pominięty ze
    śladem ('pominiete_orchestrator') wg spec (nie należy do etapu).

    ValueError gdy etap nieznany (lista dozwolonych w komunikacie).
    """
    if etap not in K.MODULY_ZBIORCZE:
        raise ValueError(
            f"Nieznany etap: {etap}. Dozwolone: {list(K.MODULY_ZBIORCZE)}"
        )

    definicja = K.MODULY_ZBIORCZE[etap]
    komponenty_slugi = definicja.get("komponenty", [])

    moduly: list[str] = []
    wymagane_sekcje: list = []
    bramki: list = []
    narzedzia: list = []
    progi: dict[str, dict] = {}
    reguly: list = []
    zakazy: list = []
    pominiete: list[str] = []                 # komponent spoza KONTRAKTY/MODUL_SKILLE
    pominiete_orchestrator: list[str] = []    # Sedzia/Gate/Sentinel — wg spec

    for slug in komponenty_slugi:
        klucz = _slug_na_klucz(slug)

        # Spec §1.1/§2: byty Orchestratora nie są modułami etapu — pomiń ze śladem,
        # ale świadomie (atrybucja, nie cisza). Dotyczy zwłaszcza strategia→Sedzia.
        if klucz in _KOMPONENTY_ORCHESTRATORA:
            if klucz not in pominiete_orchestrator:
                pominiete_orchestrator.append(klucz)
            continue

        kontr, _warstwa = _kontrakt_komponentu(klucz)
        if kontr is None:
            # Komponent bez kontraktu (np. DanacoEntry/Update/Event/Armata) —
            # nie wywalaj, odnotuj ślad i pomiń (kontrakt złożony pozostaje spójny).
            if klucz not in pominiete:
                pominiete.append(klucz)
            continue

        moduly.append(klucz)

        # Sekcje wymagane (komponenty etapowe mają, modułowe zwykle nie).
        _dodaj_unikalne(wymagane_sekcje, kontr.get("wymagane_sekcje"))

        # Bramki — suma z obu warstw (komponent etapowy + ewentualny modułowy).
        _dodaj_unikalne(bramki, kontr.get("bramki"))

        # Narzędzia — pole opcjonalne kontraktu (przyszłościowo; dziś zwykle brak).
        _dodaj_unikalne(narzedzia, kontr.get("narzedzia"))

        # Progi — ATRYBUCJA per-komponent zachowana (nie spłaszczamy!).
        progi_komponentu: dict = {}
        if kontr.get("progi"):
            progi_komponentu.update(kontr["progi"])
        if kontr.get("progi_per_rygor"):
            # Progi zależne od rygoru przechowujemy pod jawnym kluczem, by nie
            # zderzyć się z progami płaskimi; atrybucja per-komponent nadal jasna.
            progi_komponentu["per_rygor"] = kontr["progi_per_rygor"]
        if progi_komponentu:
            progi[klucz] = progi_komponentu

        # Reguły i zakazy — suma (komponenty modułowe zwykle ich nie niosą).
        _dodaj_unikalne(reguly, kontr.get("reguly"))
        _dodaj_unikalne(zakazy, kontr.get("zakazy"))

    # Artefakt etapu — z warstwy zbiorczej (tytuł + opis), spójnie ze spec §1.2.
    tytul = definicja.get("tytul", "")
    opis = definicja.get("opis", "")
    artefakt = tytul if not opis else f"{tytul} — {opis}" if tytul else opis

    return {
        "etap": etap,
        "nazwa": definicja.get("nazwa", ""),
        "pozycja_pipeline": ETAPY_PIPELINE.index(etap) + 1
        if etap in ETAPY_PIPELINE else None,
        "agent": agent_etapu(etap),
        "moduly": moduly,
        "wymagane_sekcje": _suma_sekcji(wymagane_sekcje, definicja.get("sekcje_vault")),
        "bramki": sorted(bramki),
        "narzedzia": narzedzia,
        "progi": progi,
        "reguly": reguly,
        "zakazy": zakazy,
        "artefakt": artefakt,
        "sekcje_vault": list(definicja.get("sekcje_vault", [])),
        "pominiete": pominiete,
        "pominiete_orchestrator": pominiete_orchestrator,
    }


def _suma_sekcji(z_komponentow: list, sekcje_vault) -> list:
    """Wymagane sekcje = sekcje kontraktów komponentów + sekcje vault etapu.

    Komponenty modułowe (np. Studio/Reach/Terminy) często mają puste wymagane_sekcje
    w swoim kontrakcie — sekcje_vault etapu (MODULY_ZBIORCZE) gwarantują, że złożony
    kontrakt etapu ma niepustą listę sekcji do zasilenia w vault 2.2. Suma unikalna,
    kolejność: najpierw sekcje z kontraktów, potem dołożone sekcje vault.
    """
    wynik = list(z_komponentow)
    _dodaj_unikalne(wynik, sekcje_vault)
    return wynik


def agent_etapu(etap: str) -> str:
    """Stały identyfikator agenta etapu, np. 'agent_etap_lexratio'.

    JEDEN agent na etap (spec §0/§1.2). Identyfikator stabilny (nie zależy od
    składu modułów) — runner etapu „zatrudnia" go pod tym id.
    """
    return "agent_etap_" + etap


def skille_etapu(etap: str) -> list[str]:
    """Slugi skilli modułów etapu (z rejestru tożsamości agentów / kontraktów).

    Dla każdego WŁĄCZONEGO komponentu etapu zwraca slug jego skilla (`danaco-*`)
    z `danaco_agenci.rejestr_agentow` (źródło prawdy slugu skilla komponentu).
    Komponenty pominięte (bez kontraktu / Orchestratora) nie wnoszą skilla.
    Import rejestru jest lokalny — moduł pozostaje czysty (brak importu serwera;
    rejestr czyta wyłącznie z kontraktów). Brak duplikatów, kolejność delegacji.
    """
    from danaco_agenci import rejestr_agentow as RA  # noqa: E402 — import lokalny

    skille: list[str] = []
    for klucz in kontrakt_etapu(etap)["moduly"]:
        tozsamosc = RA.agent(klucz)
        slug = tozsamosc.get("skill")
        if slug and slug not in skille:
            skille.append(slug)
    return skille


if __name__ == "__main__":
    import json

    print("ETAPY_PIPELINE:", ETAPY_PIPELINE)
    for _e in ETAPY_PIPELINE:
        k = kontrakt_etapu(_e)
        print(
            f"\n== {_e} (poz. {k['pozycja_pipeline']}) agent={k['agent']}"
        )
        print("  moduly:", k["moduly"])
        print("  wymagane_sekcje:", k["wymagane_sekcje"])
        print("  bramki:", k["bramki"])
        print("  skille:", skille_etapu(_e))
        print("  progi (atrybucja):", json.dumps(list(k["progi"].keys()), ensure_ascii=False))
        if k["pominiete"] or k["pominiete_orchestrator"]:
            print("  pominiete:", k["pominiete"], "| orchestrator:", k["pominiete_orchestrator"])
