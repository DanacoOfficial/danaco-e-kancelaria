#!/usr/bin/env python3
"""Etapy pipeline'u Danaco Core CRS 0.6.6 dla silnika e-kancelaria.app (od 07.10.2026).

Uzupełnia moduły tam, gdzie silnik 8.3.15 nie ma wywołania z wiersza poleceń:

    ekancelaria_etapy.py proc --root <vault> --sygnatura <syg> [--profil <profil_pisma>]
        DanacoProc: waliduj_proc_wstepny na nagłówku z DanacoBrief, zapis `proc_wynik`
        (bez tego workflow.py nigdy nie przechodzi do PROC_OK).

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


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("proc")
    p.add_argument("--root", required=True)
    p.add_argument("--sygnatura", required=True)
    p.add_argument("--profil", default="")
    s = sub.add_parser("stan")
    s.add_argument("--root", required=True)
    args = ap.parse_args()
    wynik = proc(args.root, args.sygnatura, args.profil) if args.cmd == "proc" else stan(args.root)
    print(json.dumps(wynik, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
