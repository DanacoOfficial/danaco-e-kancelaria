#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Etapy pipeline'u Danaco Core CRS 0.6.6 dla silnika e-kancelaria.app (od 07.10.2026).

Uzupełnia moduły tam, gdzie silnik 8.3.15 nie ma wywołania z wiersza poleceń:

    ekancelaria_etapy.py proc --root <vault> --sygnatura <syg> [--profil <profil_pisma>]
        DanacoProc: waliduj_proc_wstepny na nagłówku z DanacoBrief, zapis `proc_wynik`
        (bez tego workflow.py nigdy nie przechodzi do PROC_OK).

    ekancelaria_etapy.py audyt-wyniku --root <vault> --sygnatura <syg> --wynik <wynik.json>
        DanacoAudit na scalonym wyniku e-kancelarii (bieg priorytetowy bez pipeline'u):
        Gate 3 (istnienie sygnatur i przepisów w pełnej bazie LEX) i deep-lint pisma
        (Gate 4, markery hipotez, hedging). Zapis `audit_wynik` w vault, raport JSON.

    ekancelaria_etapy.py audyt-bez-pisma --root <vault> --sygnatura <syg>
        DanacoAudit pakietu bez pisma (od 08.10.2026): Gate 2 (subsumpcje z dokumentami
        z DanacoCompas) i Gate 3 (przepisy i sygnatury w pełnej bazie LEX) na danych z vault.
        audit.py wymaga draft_pisma, więc w pakiecie bez pisma bieg tworzył pismo tylko dla audytu.

    ekancelaria_etapy.py stan --root <vault>
        Zestawienie wykonanych etapów każdej sprawy w vault (JSON) — sprawdza je
        silnik e-kancelarii po biegu i zapisuje w `_meta.etapy_plugin`.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from danaco_index.index import DanacoIndex, audyt_aktualny  # noqa: E402
from danaco_proc.proc import waliduj_proc_wstepny  # noqa: E402
from workflow import detect_etap  # noqa: E402

# Komponenty vault świadczące o wykonaniu etapu.
ETAPY = (
    ("brief", "naglowek_sprawy"),
    ("proc", "proc_wynik"),
    ("compas", "dokumenty"),
    ("ratio", "subsumpcje"),
    ("wzmocnienia_lex", "wzmocnienia"),
    ("rekomendacja", "rekomendacja_strategiczna"),
    ("contra", "kontrargumenty"),
    ("strategia", "strategia_pelna"),
    ("draft", "draft_pisma"),
    ("audit", "audit_wynik"),
)


def proc(root: str, sygnatura: str, profil: str = "") -> dict:
    idx = DanacoIndex(root, sygnatura)
    naglowek = idx.load("naglowek_sprawy") or {}
    if not naglowek.get("sygnatura"):
        raise SystemExit("Brak nagłówka sprawy — najpierw DanacoBrief (danaco_brief/brief.py).")
    if profil:
        naglowek = {**naglowek, "profil_pisma": profil}
    problemy = waliduj_proc_wstepny(naglowek)
    blokady = [p for p in problemy if p.startswith("PROC_BLOK")]
    wynik = {"ok": not blokady, "problemy": problemy, "profil_pisma": naglowek.get("profil_pisma", "")}
    idx.save("proc_wynik", wynik)
    return wynik


def _lista(wartosc) -> list:
    if isinstance(wartosc, dict):
        return wartosc.get("lista") or []
    return wartosc if isinstance(wartosc, list) else []


def _blokady_audytu(audit: dict) -> list:
    """Aktywne blokady z audit_wynik; jedno pole `blokady_aktywne` we wszystkich trzech ścieżkach
    audytu, `blokady` tylko dla vault zapisanych przed 08.10.2026."""
    blokady = audit.get("blokady_aktywne")
    if blokady is None:
        blokady = audit.get("blokady")
    return blokady if isinstance(blokady, list) else []


def stan(root: str) -> dict:
    sprawy = []
    for katalog in sorted(Path(root).glob("Danaco_LexAI_Pro_*")):
        plik = katalog / "stan_sprawy.json"
        if not plik.exists():
            continue
        # Stan czytany z pliku tego katalogu: sygnatura z nagłówka może nie odpowiadać nazwie
        # katalogu (albo jej brak), a ponowne wyznaczenie ścieżki wskazałoby inny, pusty vault.
        try:
            stan_pelny = json.loads(plik.read_text(encoding="utf-8"))
            if not isinstance(stan_pelny, dict):
                raise ValueError("vault nie jest obiektem JSON")
        except (OSError, ValueError) as e:
            sprawy.append({"katalog": katalog.name, "blad": f"vault nieczytelny: {e}"[:200]})
            continue
        sygnatura = ((stan_pelny.get("naglowek_sprawy") or {}).get("sygnatura")
                     or stan_pelny.get("sygnatura") or katalog.name)
        etapy = {nazwa: bool(stan_pelny.get(klucz)) for nazwa, klucz in ETAPY}
        audit = stan_pelny.get("audit_wynik") if isinstance(stan_pelny.get("audit_wynik"), dict) else {}
        sprawy.append({
            "sygnatura": sygnatura,
            "etap": detect_etap(stan_pelny),
            "etapy": etapy,
            "subsumpcje": len(_lista(stan_pelny.get("subsumpcje"))),
            "wzmocnienia_lex": len(_lista(stan_pelny.get("wzmocnienia"))),
            "audit_zgodnosc": audit.get("ostateczna_zgodnosc"),
            "audit_aktualny": audyt_aktualny(stan_pelny) if audit else None,
            "audit_blokady": len(_blokady_audytu(audit)),
        })
    return {"vault": root, "sprawy": sprawy}


# Miękkie frazy w uzasadnieniu pisma. Całe wyrazy: „uprawdopodobnienie”, „zapewnienie” i ustawowe
# „chyba że” nie są hedgingiem.
HEDGING = {
    "wydaje się": r"\bwydaje się\b",
    "być może": r"\bbyć może\b",
    "prawdopodobnie": r"\bprawdopodobnie\b",
    "chyba": r"\bchyba\b(?!,?\s+że\b)",
    "raczej": r"\braczej\b",
    "podobno": r"\bpodobno\b",
    "pewnie": r"\bpewnie\b",
    "możliwe że": r"\bmożliwe,?\s+że\b",
}


def hedging_w_tekscie(tekst: str) -> list:
    tekst = (tekst or "").lower()
    return [fraza for fraza, wzorzec in HEDGING.items() if re.search(wzorzec, tekst)]


def _teksty_wyniku(wartosc, sciezka: str = ""):
    """(lokalizacja, tekst) każdego napisu w wyniku, z pominięciem `_meta`."""
    if isinstance(wartosc, str):
        yield sciezka, wartosc
    elif isinstance(wartosc, dict):
        for klucz, w in wartosc.items():
            if not str(klucz).startswith("_"):
                yield from _teksty_wyniku(w, f"{sciezka}.{klucz}" if sciezka else str(klucz))
    elif isinstance(wartosc, list):
        for i, w in enumerate(wartosc):
            yield from _teksty_wyniku(w, f"{sciezka}[{i}]")


def cytowania_wyniku(wynik: dict, pomin=("sprawa", "rulings")) -> tuple[dict, dict]:
    """({sygnatura: lokalizacja}, {norma: lokalizacja}) z wyniku i pisma, bez pól z `pomin`."""
    from danaco_audit.walidatory_lex import _normalize_sygnatura, cytowania_w_tekscie

    sygnatury, normy, znane = {}, {}, set()
    for lokalizacja, tekst in _teksty_wyniku({k: v for k, v in wynik.items() if k not in pomin}):
        syg, nor = cytowania_w_tekscie(tekst)
        for s in sorted(syg):
            if _normalize_sygnatura(s) not in znane:
                znane.add(_normalize_sygnatura(s))
                sygnatury[s] = lokalizacja
        for n in sorted(nor):
            normy.setdefault(n, lokalizacja)
    return sygnatury, normy


def audyt_wyniku(root: str, sygnatura: str, wynik: dict, navigator=None) -> dict:
    """Kontrola DanacoAudit dla wyniku złożonego z części liczonych równolegle.

    Kontrola obejmuje findings[].legalBasis, rulings[].signature, findings[].ruling oraz każdą
    sygnaturę i każdy przepis powołany w pozostałych polach wyniku, w tym w treści pisma.
    Sygnatury z pola `sprawa` (postępowanie, którego dotyczy wynik) nie są orzecznictwem."""
    import os
    os.environ.setdefault("DANACO_NO_REGEN", "1")
    from danaco_audit.audit import gate3_prawo
    from danaco_audit.walidatory_lex import (
        SYG_PATTERN, _normalize_sygnatura, tekst_pisma, waliduj_pismo_deep, waliduj_sygnatury_tekstu)

    idx = DanacoIndex(root, sygnatura)
    if not idx.load("naglowek_sprawy"):
        idx.save("naglowek_sprawy", {"sygnatura": sygnatura, "zrodlo": "e-kancelaria, bieg priorytetowy"})
    findings = [f for f in wynik.get("findings") or [] if isinstance(f, dict)]
    cytowane_sygnatury, cytowane_normy = cytowania_wyniku(wynik)

    subsumpcje = [
        {"norma_prawna": str(f.get("legalBasis") or ""), "fakt": str(f.get("description") or "")[:400], "dokument": "D-01"}
        for f in findings]
    subsumpcje += [
        {"norma_prawna": norma, "fakt": f"cytowanie w {lokalizacja}", "dokument": "D-01", "zrodlo_cytowania": lokalizacja}
        for norma, lokalizacja in sorted(cytowane_normy.items())]
    idx.save("subsumpcje", {"lista": subsumpcje})

    wzmocnienia = [
        {"typ": "orzeczenie", "sygnatura": str(r.get("signature") or ""), "sad": r.get("court"), "data": r.get("date"),
         "zrodlo_cytowania": "rulings"}
        for r in wynik.get("rulings") or [] if isinstance(r, dict) and r.get("signature")]
    wzmocnienia += [
        {"typ": "orzeczenie", "sygnatura": s, "zrodlo_cytowania": f"findings[{i}].ruling"}
        for i, f in enumerate(findings) for s in SYG_PATTERN.findall(str(f.get("ruling") or ""))]
    idx.save("wzmocnienia", {"lista": wzmocnienia})

    sprawa = wynik.get("sprawa") if isinstance(wynik.get("sprawa"), dict) else {}
    pomijane = {_normalize_sygnatura(w["sygnatura"]) for w in wzmocnienia}
    pomijane |= {_normalize_sygnatura(s) for _, tekst in _teksty_wyniku(sprawa) for s in SYG_PATTERN.findall(tekst)}
    sygnatury_tresci = {s: lok for s, lok in cytowane_sygnatury.items() if _normalize_sygnatura(s) not in pomijane}

    pismo = wynik.get("pismo") if isinstance(wynik.get("pismo"), dict) else None
    if pismo:
        idx.save("draft_pisma", {"petitum": pismo.get("petitum") or "", "uzasadnienie": pismo.get("uzasadnienie") or "",
                                 "pelny_tekst": pismo.get("podpis_section") or ""})
    gate3 = gate3_prawo(idx)
    if sygnatury_tresci:
        if navigator is None:
            from danaco_lex.navigator import LexNavigator
            navigator = LexNavigator()
        tresc = waliduj_sygnatury_tekstu(sygnatury_tresci, navigator)
        blokujace = [f"[{p['kod']}] {p.get('kontekst', '')}: {p['opis']}" for p in tresc if p.get("severity") == "BLOK"]
        ostrzezenia = [f"[{p['kod']}] {p.get('kontekst', '')}: {p['opis']}" for p in tresc if p.get("severity") != "BLOK"]
        if blokujace:
            opis = str(gate3.get("opis") or "Kontrola prawna:")
            gate3 = {**gate3, "ok": False, "gate": "GATE_3_PRAWO", "blokada": "WYSOKA",
                     "opis": opis + "".join(f"\n  - {b}" for b in blokujace)}
        if ostrzezenia:
            gate3 = {**gate3, "ostrzezenia": list(gate3.get("ostrzezenia") or []) + ostrzezenia}

    pismo_wynik = {"ok": True, "pominiete": not pismo}
    if pismo:
        problemy = [p for p in waliduj_pismo_deep(idx) if p.get("severity") == "BLOK"]
        hedging = hedging_w_tekscie(tekst_pisma(pismo.get("uzasadnienie")))
        pismo_wynik = {"ok": not problemy and not hedging and bool(str(pismo.get("petitum") or "").strip()),
                       "problemy": [p.get("opis") for p in problemy], "hedging": hedging}
    # Sygnatury spoza bazy są wyłącznie ostrzeżeniami Gate 3 (decyzja właściciela 08.10.2026); lista służy
    # silnikowi do usunięcia ich z rulings, nie do blokady wyniku.
    linie = str(gate3.get("opis") or "").splitlines() + [str(o) for o in gate3.get("ostrzezenia") or []]
    nieistniejace = sorted({line.split("'")[1] for line in linie
                            if "[NOT_FOUND]" in line and "'" in line})
    raport = {"ok": bool(gate3.get("ok")) and pismo_wynik["ok"], "gate3": gate3, "pismo": pismo_wynik,
              "sygnatury_spoza_bazy": nieistniejace,
              "sprawdzone_cytowania": {"sygnatury": len(wzmocnienia) + len(sygnatury_tresci),
                                       "przepisy": len(subsumpcje)}}
    blokady = []
    if not gate3.get("ok"):
        blokady.append({"gate": gate3.get("gate", "GATE_3_PRAWO"), "priorytet": gate3.get("blokada", "WYSOKA"),
                        "opis": gate3.get("opis", "")})
    if not pismo_wynik["ok"]:
        blokady.append({"gate": "PISMO_DEEP_LINT", "priorytet": "WYSOKA",
                        "opis": "; ".join([*pismo_wynik.get("problemy", []),
                                           *[f"hedging: {h}" for h in pismo_wynik.get("hedging", [])]])
                        or "brak petitum"})
    idx.save("audit_wynik", {"ostateczna_zgodnosc": raport["ok"], "blokady_aktywne": blokady,
                             "tryb": "audyt-wyniku", "raport": raport})
    return raport


def audyt_bez_pisma(root: str, sygnatura: str) -> dict:
    """Gate 2 i Gate 3 DanacoAudit bez projektu pisma; zapis `audit_wynik` i punkt kontrolny po-audit."""
    from danaco_audit.audit import gate2_dowody, gate3_prawo

    idx = DanacoIndex(root, sygnatura)
    if not idx.load("naglowek_sprawy"):
        raise SystemExit("Brak nagłówka sprawy — najpierw DanacoBrief (danaco_brief/brief.py).")
    kontrole = [gate2_dowody(idx, {}), gate3_prawo(idx)]
    blokady = [{"gate": g["gate"], "priorytet": g.get("blokada", "ŚREDNIA"), "opis": g.get("opis", "")}
               for g in kontrole if not g["ok"]]
    zgodnosc = not [b for b in blokady if b["priorytet"] in ("KRYTYCZNA", "WYSOKA")]
    idx.save("audit_wynik", {"gate2": kontrole[0], "gate3": kontrole[1], "blokady_aktywne": blokady,
                             "ostateczna_zgodnosc": zgodnosc, "tryb": "bez-pisma"})
    idx.save("_meta_etap", {"etap": "AUDIT_OK → GOTOWE" if zgodnosc else "BLOKADA — wymaga naprawy"})
    idx.checkpoint("po-audit")
    return {"ok": zgodnosc, "tryb": "bez-pisma", "blokady": blokady,
            "ostrzezenia": len(kontrole[1].get("ostrzezenia") or [])}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("proc")
    p.add_argument("--root", required=True)
    p.add_argument("--sygnatura", required=True)
    p.add_argument("--profil", default="")
    s = sub.add_parser("stan")
    s.add_argument("--root", required=True)
    a = sub.add_parser("audyt-wyniku")
    a.add_argument("--root", required=True)
    a.add_argument("--sygnatura", required=True)
    a.add_argument("--wynik", required=True)
    b = sub.add_parser("audyt-bez-pisma")
    b.add_argument("--root", required=True)
    b.add_argument("--sygnatura", required=True)
    args = ap.parse_args()
    if args.cmd == "audyt-bez-pisma":
        wynik = audyt_bez_pisma(args.root, args.sygnatura)
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
        return 0 if wynik["ok"] else 1
    if args.cmd == "audyt-wyniku":
        wynik = audyt_wyniku(args.root, args.sygnatura, json.loads(Path(args.wynik).read_text(encoding="utf-8")))
    else:
        wynik = proc(args.root, args.sygnatura, args.profil) if args.cmd == "proc" else stan(args.root)
    print(json.dumps(wynik, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
