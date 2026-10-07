#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
walidator_artefaktow.py — kontrakt sekcji artefaktów Danaco Core CRS
====================================================================

Maszynowy kontrakt ctx generatorów DanacoStudio. Dotąd generatory wypełniały
szablon ślepo (`ctx.get(...)` z cichym fallbackiem) — brakująca sekcja
renderowała się jako pusty nagłówek, a niekanoniczna struktura (np. lista
słowników zamiast listy par) wywracała generator wyjątkiem bez diagnozy.

Ten moduł — wywoływany przez `studio.generuj()` PRZED generatorem — egzekwuje:

  1. SEKCJE TWARDE (`WYMAGANIA_TWARDE`) — bez nich artefakt nie powstaje;
     podnosimy `BladWalidacjiArtefaktu` z listą braków po polsku.
  2. SEKCJE OCZEKIWANE (`SEKCJE_OCZEKIWANE`) — brak trafia do raportu
     walidacji (`braki_miekkie`) zwracanego operatorowi i logowanego
     w `.danaco-index`; artefakt powstaje, ale ślad jest jawny.
  3. NORMALIZACJĘ STRUKTUR — kanoniczna postać sekcji analizy to listy
     par/trójek; akceptujemy też równoważne struktury słownikowe
     produkowane przez agentów LLM i sprowadzamy je do kanonu.
     Struktura niesprowadzalna = błąd twardy (zamiast wyjątku w generatorze).

Tryb egzekwowania: env `DANACO_WALIDACJA_ARTEFAKTOW`
  "twardy" (domyślnie) — braki twarde przerywają generację,
  "raport"            — wszystko przechodzi, braki tylko w raporcie.
"""
from __future__ import annotations

import os
from typing import Any

__all__ = ["BladWalidacjiArtefaktu", "przygotuj_ctx", "WYMAGANIA_TWARDE",
           "SEKCJE_OCZEKIWANE"]


# Patch hotfix 2026-06-20 #1: BladWalidacjiArtefaktu dziedziczy po DanacoError, dzięki czemu
# koperta MCP zwraca operatorowi listę `braki` zamiast anonimowego BLAD_WEWNETRZNY.
# Leniwy import unika cyklu i pozwala importować walidator standalone (testy).
try:
    from danaco_server.core.envelope import DanacoError as _BazaBledu
    _BAZA_DANACO = True
except Exception:  # pragma: no cover — fallback dla testów standalone
    _BazaBledu = ValueError  # type: ignore[misc,assignment]
    _BAZA_DANACO = False


class BladWalidacjiArtefaktu(_BazaBledu):
    """Ctx artefaktu nie spełnia twardego kontraktu sekcji.

    Patch hotfix 2026-06-20: po dziedziczeniu z DanacoError koperta narzędzia pakuje błąd
    do {kod:'BRAK_KONTRAKTU_ARTEFAKTU', szczegoly:{dokument,braki,uwagi}} —
    operator widzi listę brakujących sekcji od razu, bez zaglądania w log.
    """

    KOD = "BRAK_KONTRAKTU_ARTEFAKTU"

    def __init__(self, dokument: str, braki: list, szczegoly: str = ""):
        self.dokument = dokument
        self.braki = list(braki)
        kom = (f"Artefakt '{dokument}' nie może powstać — braki twarde: "
               f"{', '.join(self.braki)}.")
        if szczegoly:
            kom += f" {szczegoly}"
        if _BAZA_DANACO:
            # DanacoError(kod, opis, szczegoly) — koperta odczyta to bez utraty informacji.
            super().__init__(self.KOD, kom,
                             {"dokument": dokument, "braki": list(braki),
                              "uwagi": szczegoly})
        else:
            super().__init__(kom)


# ── Kontrakt sekcji ─────────────────────────────────────────────────────────
# Twarde: (sciezka_w_ctx, opis) — ścieżka "analiza.streszczenie" = ctx["analiza"]["streszczenie"].
# Wartość twarda musi istnieć i być niepusta (str po .strip(), dict/list dowolne, byle właściwy typ).
WYMAGANIA_TWARDE: dict[str, tuple[tuple[str, str], ...]] = {
    "analiza_prawna": (
        ("analiza", "sekcja 'analiza' (dict z wynikiem modułu/agentów)"),
        ("analiza.streszczenie", "streszczenie zarządcze (Agent-0)"),
    ),
    "mapa_sprawy": (
        ("state", "stan sprawy (dict rejestru — nagłówek, oś sporu, killer path)"),
    ),
    "karta_kontrolna": (
        ("state", "stan sprawy (dict rejestru — blokady, bramki)"),
    ),
    "memorandum": (),          # dossier/analiza/state w pełni opcjonalne (generator używa .get)
}

# Miękkie: pełny zakres sekcji szablonu — brak nie blokuje, ale jest raportowany.
SEKCJE_OCZEKIWANE: dict[str, tuple[str, ...]] = {
    "analiza_prawna": ("analiza.streszczenie", "analiza.rekomendacja",
                       "analiza.dekonstrukcja", "analiza.lex", "analiza.subsumpcja",
                       "analiza.kreatywna", "analiza.contra", "analiza.wnioski"),
    "mapa_sprawy": ("state.sygnatura", "state.os_sporu", "state.tezy_procesowe",
                    "state.ryzyka", "state.killer_path", "state.sciezki_wygrywajace",
                    "register.argumenty", "ledger.dokumenty"),
    "karta_kontrolna": ("state.blokady_aktywne", "register.argumenty",
                        "ledger.dokumenty"),
    "memorandum": ("dossier.termin_rozprawy", "dossier.streszczenie",
                   "dossier.pytania", "dossier.wnioski", "dossier.checklista",
                   "analiza.lex", "state.ryzyka"),
}


def _pobierz(ctx: dict, sciezka: str) -> Any:
    cel: Any = ctx
    for czesc in sciezka.split("."):
        if not isinstance(cel, dict):
            return None
        cel = cel.get(czesc)
    return cel


def _puste(v: Any) -> bool:
    if v is None:
        return True
    if isinstance(v, str):
        return not v.strip()
    if isinstance(v, (list, tuple, dict)):
        return len(v) == 0
    return False


# ── Normalizacja struktur sekcji analizy ────────────────────────────────────
def _para(w: Any, *, n: int = 2, dopelnij: str = "—") -> list:
    """Sprowadza element do listy n wartości (krotka/lista/str)."""
    if isinstance(w, (list, tuple)):
        out = [str(x) for x in w[:n]]
    else:
        out = [str(w)]
    while len(out) < n:
        out.append(dopelnij)
    return out


def _norm_wymiarowa(sekcja: Any, *, pol_elementu: tuple[str, ...],
                    n_elementu: int) -> list | None:
    """Normalizuje sekcję wymiarową: kanon = [(wymiar, [element, ...]), ...],
    element = krotka n_elementu wartości. Akceptuje wiele wariantów (liberalnie):
      - string → 1 wymiar "—" z 1 elementem (string)
      - lista stringów → 1 wymiar "—" z elementami
      - dict {wymiar: [...]} → kanoniczny wymiar→lista
      - lista dictów {"wymiar":..., "<pole_listy>":[...]} (znaleziska/propozycje/kontrargumenty/elementy/pozycje/wpisy/tezy/mosty/linie)
      - lista dictów BEZ "wymiar" — owijane w 1 wymiar "—" (każdy dict to wpis)
      - lista par (wymiar, lista|string)
    Zwraca kanon albo None (struktura niesprowadzalna)."""
    if sekcja is None:
        return []
    # Liberalne pre-processing: string → kanoniczny dict
    if isinstance(sekcja, str):
        if not sekcja.strip():
            return []
        sekcja = [{"wymiar": "—", "wpisy": [sekcja]}]
    pozycje: list = []
    if isinstance(sekcja, dict):
        sekcja = list(sekcja.items())
    if not isinstance(sekcja, (list, tuple)):
        return None
    # Liberalne: lista stringów → 1 wymiar
    if sekcja and all(isinstance(x, str) for x in sekcja):
        sekcja = [{"wymiar": "—", "wpisy": list(sekcja)}]
    # Liberalne: lista dictów BEZ "wymiar"/"nazwa" i bez klucza listy → owijaj w 1 wymiar (każdy dict=wpis)
    _klucze_list = ("znaleziska", "propozycje", "kontrargumenty",
                    "elementy", "pozycje", "wpisy", "tezy", "mosty", "linie")
    if (sekcja and isinstance(sekcja, list)
        and all(isinstance(x, dict) for x in sekcja)
        and not any((x.get("wymiar") or x.get("nazwa")) for x in sekcja)
        and not any(isinstance(x.get(k), (list, tuple))
                    for x in sekcja for k in _klucze_list)):
        sekcja = [{"wymiar": "—", "wpisy": list(sekcja)}]
    for w in sekcja:
        if isinstance(w, dict):
            wymiar = str(w.get("wymiar") or w.get("nazwa") or w.get("klucz") or "—")
            elementy = None
            for klucz in _klucze_list:
                if isinstance(w.get(klucz), (list, tuple)):
                    elementy = w[klucz]
                    break
            # Liberalne: dict zawierający pola pol_elementu → traktuj cały dict jako 1 wpis
            if elementy is None and any(p in w for p in pol_elementu):
                elementy = [w]
            if elementy is None:
                return None
        elif isinstance(w, (list, tuple)) and len(w) == 2:
            wymiar, elementy = str(w[0]), w[1]
            if isinstance(elementy, str):
                elementy = [elementy]
            if not isinstance(elementy, (list, tuple)):
                return None
        elif isinstance(w, str):
            # Liberalne: pojedynczy string w liście → traktuj jako 1-elementowy wymiar
            wymiar, elementy = "—", [w]
        else:
            return None
        kanon_elementy = []
        for e in elementy:
            if isinstance(e, dict):
                kanon_elementy.append(tuple(
                    str(e.get(p, "—")) for p in pol_elementu[:n_elementu]))
            elif n_elementu == 1:
                kanon_elementy.append(str(e))
            else:
                kanon_elementy.append(tuple(_para(e, n=n_elementu)))
        pozycje.append((wymiar, kanon_elementy))
    return pozycje


def _norm_pary(sekcja: Any) -> list | None:
    """Kanon = [(klucz, wartosc), ...]; akceptuje dict, listę słowników, string i listę stringów."""
    if sekcja is None:
        return []
    # Liberalne: string → 1 para (—, string)
    if isinstance(sekcja, str):
        return [("—", sekcja)] if sekcja.strip() else []
    if isinstance(sekcja, dict):
        return [(str(k), v) for k, v in sekcja.items()]
    if isinstance(sekcja, (list, tuple)):
        out = []
        for w in sekcja:
            if isinstance(w, dict):
                if len(w) == 1:
                    k, v = next(iter(w.items()))
                    out.append((str(k), v))
                elif {"pozycja", "teza"} <= set(w):
                    out.append((str(w["pozycja"]), w["teza"]))
                else:
                    return None
            elif isinstance(w, (list, tuple)) and len(w) >= 2:
                out.append((str(w[0]), w[1]))
            else:
                return None
        return out
    return None


def _normalizuj_analize(an: dict, raport: dict) -> dict:
    """Sprowadza sekcje analizy do kanonu generatora. Modyfikuje kopię."""
    an = dict(an)

    def _zapisz(klucz: str, nowa: Any, stara: Any) -> None:
        if nowa is None:
            raise BladWalidacjiArtefaktu(
                "analiza_prawna", [f"analiza.{klucz}"],
                f"Struktura sekcji '{klucz}' niesprowadzalna do kanonu "
                f"(otrzymano {type(stara).__name__}). "
                f"Oczekiwany format: lista [{{'wymiar': 'X', 'znaleziska'|'propozycje'|'kontrargumenty': [...]}}, ...] "
                f"lub dict {{'X': [...]}} lub lista stringów lub pojedynczy string.")
        if nowa != stara:
            raport["znormalizowano"].append(f"analiza.{klucz}")
        an[klucz] = nowa

    if "dekonstrukcja" in an:
        _zapisz("dekonstrukcja",
                _norm_wymiarowa(an["dekonstrukcja"],
                                pol_elementu=("znalezisko", "znaczenie"),
                                n_elementu=2),
                an["dekonstrukcja"])
    if "kreatywna" in an:
        _zapisz("kreatywna",
                _norm_wymiarowa(an["kreatywna"],
                                pol_elementu=("propozycja",), n_elementu=1),
                an["kreatywna"])
    if "contra" in an:
        _zapisz("contra",
                _norm_wymiarowa(an["contra"],
                                pol_elementu=("kontrargument", "odpowiedz", "ryzyko"),
                                n_elementu=3),
                an["contra"])
    if "rekomendacja" in an:
        _zapisz("rekomendacja", _norm_pary(an["rekomendacja"]), an["rekomendacja"])
    if isinstance(an.get("lex"), dict):
        lex = dict(an["lex"])
        for k in ("artykuly", "linie", "komentarze"):
            if k in lex:
                nowa = _norm_pary(lex[k])
                if nowa is None:
                    raise BladWalidacjiArtefaktu(
                        "analiza_prawna", [f"analiza.lex.{k}"],
                        f"Struktura 'lex.{k}' niesprowadzalna do listy par.")
                if nowa != lex[k]:
                    raport["znormalizowano"].append(f"analiza.lex.{k}")
                lex[k] = nowa
        an["lex"] = lex
    if isinstance(an.get("subsumpcja"), dict):
        sub = dict(an["subsumpcja"])
        if "kotwica" in sub:
            nowa = _norm_pary(sub["kotwica"])
            if nowa is None:
                raise BladWalidacjiArtefaktu(
                    "analiza_prawna", ["analiza.subsumpcja.kotwica"],
                    "Kotwica subsumpcji niesprowadzalna do listy par.")
            if nowa != sub["kotwica"]:
                raport["znormalizowano"].append("analiza.subsumpcja.kotwica")
            sub["kotwica"] = nowa
        if isinstance(sub.get("pvp"), (list, tuple)):
            pvp = [_para(w, n=3) for w in sub["pvp"]]
            if pvp != list(sub["pvp"]):
                raport["znormalizowano"].append("analiza.subsumpcja.pvp")
            sub["pvp"] = pvp
        an["subsumpcja"] = sub
    return an


# ── API ─────────────────────────────────────────────────────────────────────
def przygotuj_ctx(dokument: str, ctx: dict) -> tuple[dict, dict]:
    """Waliduje i normalizuje ctx artefaktu PRZED generatorem.

    Zwraca (ctx_znormalizowany, raport). Raport:
      {ok, dokument, tryb, braki_twarde, braki_miekkie, znormalizowano}
    W trybie 'twardy' braki twarde podnoszą BladWalidacjiArtefaktu.
    """
    tryb = os.environ.get("DANACO_WALIDACJA_ARTEFAKTOW", "twardy").strip().lower()
    if tryb not in ("twardy", "raport"):
        tryb = "twardy"
    raport = {"ok": True, "dokument": dokument, "tryb": tryb,
              "braki_twarde": [], "braki_miekkie": [], "znormalizowano": []}
    ctx = dict(ctx or {})

    # 1. twarde
    for sciezka, opis in WYMAGANIA_TWARDE.get(dokument, ()):  # nieznany dokument
        w = _pobierz(ctx, sciezka)                            # odrzuca studio.generuj
        if w is None or (isinstance(w, str) and not w.strip()):
            raport["braki_twarde"].append(f"{sciezka} ({opis})")
        elif sciezka in ("analiza", "state") and not isinstance(w, dict):
            raport["braki_twarde"].append(
                f"{sciezka} (oczekiwano dict, otrzymano {type(w).__name__})")
    if raport["braki_twarde"]:
        raport["ok"] = False
        if tryb == "twardy":
            raise BladWalidacjiArtefaktu(dokument, raport["braki_twarde"])

    # 2. normalizacja struktur (analiza — także w memorandum/dossier)
    if isinstance(ctx.get("analiza"), dict):
        ctx["analiza"] = _normalizuj_analize(ctx["analiza"], raport)

    # 3. miękkie — pełny zakres sekcji szablonu
    for sciezka in SEKCJE_OCZEKIWANE.get(dokument, ()):
        if _puste(_pobierz(ctx, sciezka)):
            raport["braki_miekkie"].append(sciezka)

    return ctx, raport
