#!/usr/bin/env python3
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
        silnik e-kancelarii po biegu i zapisuje w `_meta.etapy_wtyczki`.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from danaco_index.index import DanacoIndex  # noqa: E402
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


def stan(root: str) -> dict:
    sprawy = []
    for katalog in sorted(Path(root).glob("Danaco_LexAI_Pro_*")):
        plik = katalog / "stan_sprawy.json"
        if not plik.exists():
            continue
        dane = json.loads(plik.read_text(encoding="utf-8"))
        sygnatura = (dane.get("naglowek_sprawy") or {}).get("sygnatura", katalog.name)
        stan_pelny = DanacoIndex(root, sygnatura).load_all()
        etapy = {nazwa: bool(stan_pelny.get(klucz)) for nazwa, klucz in ETAPY}
        audit = stan_pelny.get("audit_wynik") or {}
        sprawy.append({
            "sygnatura": sygnatura,
            "etap": detect_etap(stan_pelny),
            "etapy": etapy,
            "subsumpcje": len(_lista(stan_pelny.get("subsumpcje"))),
            "wzmocnienia_lex": len(_lista(stan_pelny.get("wzmocnienia"))),
            "audit_zgodnosc": audit.get("ostateczna_zgodnosc"),
            "audit_blokady": len(audit.get("blokady") or []),
        })
    return {"vault": root, "sprawy": sprawy}


HEDGING = ("wydaje się", "być może", "prawdopodobnie", "chyba", "raczej", "podobno", "pewnie", "możliwe że")


def audyt_wyniku(root: str, sygnatura: str, wynik: dict) -> dict:
    """Bramka DanacoAudit dla wyniku złożonego z części liczonych równolegle."""
    import os
    os.environ.setdefault("DANACO_NO_REGEN", "1")
    from danaco_audit.audit import gate3_prawo
    from danaco_audit.walidatory_lex import waliduj_pismo_deep

    idx = DanacoIndex(root, sygnatura)
    if not idx.load("naglowek_sprawy"):
        idx.save("naglowek_sprawy", {"sygnatura": sygnatura, "zrodlo": "e-kancelaria, bieg priorytetowy"})
    idx.save("subsumpcje", {"lista": [
        {"norma_prawna": str(f.get("legalBasis") or ""), "fakt": str(f.get("description") or "")[:400], "dokument": "D-01"}
        for f in wynik.get("findings") or [] if isinstance(f, dict)]})
    idx.save("wzmocnienia", {"lista": [
        {"typ": "orzeczenie", "sygnatura": str(r.get("signature") or ""), "sad": r.get("court"), "data": r.get("date")}
        for r in wynik.get("rulings") or [] if isinstance(r, dict) and r.get("signature")]})
    pismo = wynik.get("pismo") if isinstance(wynik.get("pismo"), dict) else None
    if pismo:
        idx.save("draft_pisma", {"petitum": pismo.get("petitum") or "", "uzasadnienie": pismo.get("uzasadnienie") or "",
                                 "pelny_tekst": pismo.get("podpis_section") or ""})
    gate3 = gate3_prawo(idx)
    pismo_wynik = {"ok": True, "pominiete": not pismo}
    if pismo:
        problemy = [p for p in waliduj_pismo_deep(idx) if p.get("severity") == "BLOK"]
        tresc = str(pismo.get("uzasadnienie") or "").lower()
        hedging = [h for h in HEDGING if h in tresc]
        pismo_wynik = {"ok": not problemy and not hedging and bool(str(pismo.get("petitum") or "").strip()),
                       "problemy": [p.get("opis") for p in problemy], "hedging": hedging}
    nieistniejace = sorted({line.split("'")[1] for line in str(gate3.get("opis") or "").splitlines()
                            if "[NOT_FOUND]" in line and "'" in line})
    raport = {"ok": bool(gate3.get("ok")) and pismo_wynik["ok"], "gate3": gate3, "pismo": pismo_wynik,
              "sygnatury_spoza_bazy": nieistniejace}
    idx.save("audit_wynik", {"ostateczna_zgodnosc": raport["ok"], "blokady": [] if raport["ok"] else ["audyt-wyniku"],
                             "tryb": "audyt-wyniku", "raport": raport})
    return raport


def audyt_bez_pisma(root: str, sygnatura: str) -> dict:
    """Gate 2 i Gate 3 DanacoAudit bez projektu pisma; zapis `audit_wynik` i punkt kontrolny po-audit."""
    from danaco_audit.audit import gate2_dowody, gate3_prawo

    idx = DanacoIndex(root, sygnatura)
    if not idx.load("naglowek_sprawy"):
        raise SystemExit("Brak nagłówka sprawy — najpierw DanacoBrief (danaco_brief/brief.py).")
    bramki = [gate2_dowody(idx, {}), gate3_prawo(idx)]
    blokady = [{"gate": g["gate"], "priorytet": g.get("blokada", "ŚREDNIA"), "opis": g.get("opis", "")}
               for g in bramki if not g["ok"]]
    zgodnosc = not [b for b in blokady if b["priorytet"] in ("KRYTYCZNA", "WYSOKA")]
    idx.save("audit_wynik", {"gate2": bramki[0], "gate3": bramki[1], "blokady_aktywne": blokady,
                             "ostateczna_zgodnosc": zgodnosc, "tryb": "bez-pisma"})
    idx.save("_meta_etap", {"etap": "AUDIT_OK → GOTOWE" if zgodnosc else "BLOKADA — wymaga naprawy"})
    idx.checkpoint("po-audit")
    return {"ok": zgodnosc, "tryb": "bez-pisma", "blokady": blokady,
            "ostrzezenia": len(bramki[1].get("ostrzezenia") or [])}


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
