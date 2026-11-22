#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — rejestr_argumentow.py  [v8.2.1]
MASTER_ARGUMENT_REGISTER — centralny rejestr argumentów całej sesji.

Cel: Model przestaje "płynąć" z ostatnim kontekstem i zaczyna pracować projektowo.
Każdy argument zarejestrowany w toku całej sesji jest tutaj — nie tylko z ostatniej fazy.

Użycie:
    python skrypty/rejestr_argumentow.py --init                        Utwórz nowy rejestr
    python skrypty/rejestr_argumentow.py --add register.json           Dodaj argument (stdin)
    python skrypty/rejestr_argumentow.py --list register.json          Wyświetl wszystkie
    python skrypty/rejestr_argumentow.py --list register.json --filter do_pisma=TAK
    python skrypty/rejestr_argumentow.py --stats register.json         Statystyki
    python skrypty/rejestr_argumentow.py --export register.json        Eksport do pisma
    python skrypty/rejestr_argumentow.py --validate register.json      Walidacja kompletności
"""
from __future__ import annotations
import argparse, json, sys
from dataclasses import dataclass, field, asdict
from datetime import datetime
from pathlib import Path
from typing import Optional

# ── Stałe ────────────────────────────────────────────────────────────────────

VALID_SOURCES  = {"akta", "operator", "analiza_modelu", "dokument_dodatkowy"}
VALID_STRENGTH = {"hard", "mixed", "narrative", "counterattack", "weak"}
VALID_FUNCTION = {"główny", "wspierający", "killer", "kontrujący", "neutralizujący"}
VALID_STATUS   = {"aktywny", "odrzucony", "roboczy"}
VALID_PLEADING = {"TAK", "NIE", "EWENTUALNE"}
VALID_RECONSTR = {"wykonana", "wymagana", "niepotrzebna"}
VALID_VERIFIED = {"ZWERYFIKOWANY", "ROBOCZY", "WYMAGA_KONTROLI"}


@dataclass
class Argument:
    """Pojedynczy argument w MASTER_ARGUMENT_REGISTER."""
    ar_id:          str
    tresc:          str
    zrodlo:         str     # akta / operator / analiza_modelu / dokument_dodatkowy
    doc_id:         str     # D001... lub BRAK
    sila:           str     # hard / mixed / narrative / counterattack / weak
    funkcja:        str     # główny / wspierający / killer / kontrujący / neutralizujący
    status:         str = "roboczy"     # aktywny / odrzucony / roboczy
    do_pisma:       str = "EWENTUALNE" # TAK / NIE / EWENTUALNE
    reconstruction: str = "niepotrzebna"  # wykonana / wymagana / niepotrzebna
    rekonstrukcja_sciezka: Optional[int] = None  # 1–10 z reconstruction-engine.md
    weryfikacja:    str = "ROBOCZY"    # ZWERYFIKOWANY / ROBOCZY / WYMAGA_KONTROLI
    etap_dodania:   str = ""           # TRYB_X w którym zarejestrowano
    timestamp:      str = field(default_factory=lambda: datetime.now().isoformat())
    notatka:        str = ""

    def validate(self) -> list[str]:
        errors = []
        if not self.ar_id or not self.ar_id.startswith("AR-"):
            errors.append(f"ar_id musi zaczynać się od 'AR-' (got: {self.ar_id!r})")
        if not self.tresc.strip():
            errors.append("tresc nie może być pusta")
        if self.zrodlo not in VALID_SOURCES:
            errors.append(f"zrodlo musi być jednym z: {VALID_SOURCES}")
        if self.sila not in VALID_STRENGTH:
            errors.append(f"sila musi być jednym z: {VALID_STRENGTH}")
        if self.funkcja not in VALID_FUNCTION:
            errors.append(f"funkcja musi być jedną z: {VALID_FUNCTION}")
        if self.status not in VALID_STATUS:
            errors.append(f"status musi być jednym z: {VALID_STATUS}")
        if self.do_pisma not in VALID_PLEADING:
            errors.append(f"do_pisma musi być jednym z: {VALID_PLEADING}")
        if self.reconstruction not in VALID_RECONSTR:
            errors.append(f"reconstruction musi być jednym z: {VALID_RECONSTR}")
        if self.weryfikacja not in VALID_VERIFIED:
            errors.append(f"weryfikacja musi być jedną z: {VALID_VERIFIED}")
        if self.do_pisma == "TAK" and self.reconstruction == "wymagana":
            errors.append(f"[{self.ar_id}] Do pisma=TAK ale reconstruction=wymagana — wykonaj rekonstrukcję")
        if self.do_pisma == "TAK" and self.weryfikacja == "ROBOCZY":
            errors.append(f"[{self.ar_id}] Do pisma=TAK ale weryfikacja=ROBOCZY — argument musi być ZWERYFIKOWANY")
        return errors


@dataclass
class ArgumentRegister:
    """MASTER_ARGUMENT_REGISTER — rejestr całej sesji."""
    sprawa_sygnatura: str = "NIEUSTALONE"
    etap_sesji:       str = "TRYB_ROZBIORU_SPRAWY"
    created_at:       str = field(default_factory=lambda: datetime.now().isoformat())
    updated_at:       str = field(default_factory=lambda: datetime.now().isoformat())
    argumenty:        list = field(default_factory=list)  # lista Argument jako dict

    def next_id(self) -> str:
        if not self.argumenty:
            return "AR-001"
        nums = [int(a["ar_id"].split("-")[1]) for a in self.argumenty
                if a.get("ar_id", "").startswith("AR-")]
        return f"AR-{(max(nums, default=0) + 1):03d}"

    def add(self, arg: Argument) -> None:
        if not arg.ar_id:
            arg.ar_id = self.next_id()
        self.argumenty.append(asdict(arg))
        self.updated_at = datetime.now().isoformat()

    def get(self, ar_id: str) -> Optional[dict]:
        return next((a for a in self.argumenty if a["ar_id"] == ar_id), None)

    def filter(self, **kwargs) -> list[dict]:
        result = self.argumenty
        for k, v in kwargs.items():
            result = [a for a in result if a.get(k) == v]
        return result

    def stats(self) -> dict:
        total       = len(self.argumenty)
        per_sila    = {}
        per_status  = {}
        per_pisma   = {}
        for a in self.argumenty:
            per_sila[a.get("sila", "?")] = per_sila.get(a.get("sila", "?"), 0) + 1
            per_status[a.get("status", "?")] = per_status.get(a.get("status", "?"), 0) + 1
            per_pisma[a.get("do_pisma", "?")] = per_pisma.get(a.get("do_pisma", "?"), 0) + 1
        do_pisma_tak = sum(1 for a in self.argumenty if a.get("do_pisma") == "TAK")
        wymagaja_reconstr = sum(1 for a in self.argumenty if a.get("reconstruction") == "wymagana")
        robocze     = sum(1 for a in self.argumenty if a.get("weryfikacja") == "ROBOCZY")
        return {
            "total": total,
            "per_sila": per_sila,
            "per_status": per_status,
            "per_do_pisma": per_pisma,
            "do_pisma_tak": do_pisma_tak,
            "wymagaja_reconstruction": wymagaja_reconstr,
            "weryfikacja_robocze": robocze,
            "killers": sum(1 for a in self.argumenty if a.get("funkcja") == "killer"),
        }

    def validate(self) -> tuple[list[str], list[str]]:
        errors, warnings = [], []
        ids = set()
        for a_dict in self.argumenty:
            try:
                arg = Argument(**{k: v for k, v in a_dict.items()
                                  if k in Argument.__dataclass_fields__})
                errs = arg.validate()
                errors.extend(errs)
                if arg.ar_id in ids:
                    errors.append(f"Zduplikowany ar_id: {arg.ar_id}")
                ids.add(arg.ar_id)
            except Exception as e:
                errors.append(f"Błąd parsowania argumentu: {e}")
        if not any(a.get("funkcja") == "killer" for a in self.argumenty):
            warnings.append("Brak argumentu z funkcją 'killer' — KILLER_DISCOVERY_ENGINE wymagany")
        if not any(a.get("do_pisma") == "TAK" for a in self.argumenty):
            warnings.append("Brak argumentów oznaczonych do_pisma=TAK")
        hard_count = sum(1 for a in self.argumenty
                         if a.get("sila") in ("hard", "counterattack")
                         and a.get("do_pisma") == "TAK")
        if hard_count == 0:
            warnings.append("Brak argumentów 'hard' lub 'counterattack' do pisma — pozycja słaba")
        return errors, warnings

    def to_dict(self) -> dict:
        return {
            "sprawa_sygnatura": self.sprawa_sygnatura,
            "etap_sesji":       self.etap_sesji,
            "created_at":       self.created_at,
            "updated_at":       self.updated_at,
            "argumenty":        self.argumenty,
        }

    @classmethod
    def from_dict(cls, d: dict) -> "ArgumentRegister":
        r = cls()
        r.sprawa_sygnatura = d.get("sprawa_sygnatura", "NIEUSTALONE")
        r.etap_sesji       = d.get("etap_sesji", "TRYB_ROZBIORU_SPRAWY")
        r.created_at       = d.get("created_at", r.created_at)
        r.updated_at       = d.get("updated_at", r.updated_at)
        r.argumenty        = d.get("argumenty", [])
        return r


# ── Formatowanie outputu ──────────────────────────────────────────────────────

def _sila_icon(sila: str) -> str:
    return {"hard": "🔴", "mixed": "🟡", "narrative": "🔵",
            "counterattack": "⚡", "weak": "⚪"}.get(sila, "❓")

def _pisma_icon(do_pisma: str) -> str:
    return {"TAK": "✅", "NIE": "❌", "EWENTUALNE": "⚠️ "}.get(do_pisma, "❓")

def _reconstr_icon(rec: str) -> str:
    return {"wykonana": "✅", "wymagana": "⛔", "niepotrzebna": "—"}.get(rec, "❓")

def format_list(reg: ArgumentRegister, filter_kwargs: dict = None) -> str:
    args = reg.filter(**filter_kwargs) if filter_kwargs else reg.argumenty
    if not args:
        return "\n  Brak argumentów spełniających kryteria.\n"
    lines = [
        "",
        "╔══════════════════════════════════════════════════════════════════╗",
        "║           MASTER_ARGUMENT_REGISTER                              ║",
        f"║  Sprawa: {reg.sprawa_sygnatura:<55}║",
        f"║  Etap:   {reg.etap_sesji:<55}║",
        f"║  Łącznie: {len(reg.argumenty)} argumentów | Wyfiltrowanych: {len(args)}{'':>30}║",
        "╚══════════════════════════════════════════════════════════════════╝",
        "",
    ]
    for a in args:
        lines += [
            f"  {a.get('ar_id', '?')}  {_sila_icon(a.get('sila','?'))} [{a.get('sila','?')}]"
            f"  {_pisma_icon(a.get('do_pisma','?'))} Do pisma: {a.get('do_pisma','?')}",
            f"  Treść:    {a.get('tresc', '')[:80]}{'...' if len(a.get('tresc','')) > 80 else ''}",
            f"  Źródło:   {a.get('zrodlo','?')}  |  doc_id: {a.get('doc_id','BRAK')}",
            f"  Funkcja:  {a.get('funkcja','?')}  |  Status: {a.get('status','?')}",
            f"  Reconstr: {_reconstr_icon(a.get('reconstruction','?'))} {a.get('reconstruction','?')}  |  Weryfikacja: {a.get('weryfikacja','?')}",
            f"  Etap:     {a.get('etap_dodania','—')}",
            "",
        ]
    return "\n".join(lines)

def format_stats(reg: ArgumentRegister) -> str:
    s = reg.stats()
    lines = [
        "",
        "╔══════════════════════════════════════════════╗",
        "║   MASTER_ARGUMENT_REGISTER — Statystyki      ║",
        "╚══════════════════════════════════════════════╝",
        "",
        f"  Łącznie argumentów:         {s['total']}",
        f"  Do pisma (TAK):             {s['do_pisma_tak']}",
        f"  Wymagają reconstruction:    {s['wymagaja_reconstruction']}",
        f"  Weryfikacja ROBOCZY:        {s['weryfikacja_robocze']}",
        f"  Killer arguments:           {s['killers']}",
        "",
        "  Siła procesowa:",
    ]
    for k, v in s["per_sila"].items():
        lines.append(f"    {_sila_icon(k)} {k:15s}: {v}")
    lines += ["", "  Status:"]
    for k, v in s["per_status"].items():
        lines.append(f"    {k:15s}: {v}")
    lines += ["", "  Do pisma:"]
    for k, v in s["per_do_pisma"].items():
        lines.append(f"    {_pisma_icon(k)} {k:15s}: {v}")
    lines.append("")
    return "\n".join(lines)

def format_validation(errors: list, warnings: list) -> str:
    lines = [
        "",
        "╔══════════════════════════════════════════════╗",
        "║   MASTER_ARGUMENT_REGISTER — Walidacja       ║",
        "╚══════════════════════════════════════════════╝",
        "",
    ]
    verdict = "PRZESZŁO ✅" if not errors else f"NIEZALICZONE ❌ ({len(errors)} błędów)"
    lines.append(f"  Wynik: {verdict}")
    if errors:
        lines += ["", "  ❌ Błędy:"]
        for e in errors:
            lines.append(f"     • {e}")
    if warnings:
        lines += ["", "  ⚠️  Ostrzeżenia:"]
        for w in warnings:
            lines.append(f"     • {w}")
    lines.append("")
    return "\n".join(lines)


# ── CLI ───────────────────────────────────────────────────────────────────────

def load_register(path: str) -> ArgumentRegister:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return ArgumentRegister.from_dict(data)

def save_register(reg: ArgumentRegister, path: str) -> None:
    Path(path).write_text(
        json.dumps(reg.to_dict(), ensure_ascii=False, indent=2),
        encoding="utf-8"
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Danaco — MASTER_ARGUMENT_REGISTER")
    p.add_argument("path", nargs="?", help="Plik rejestru JSON")
    p.add_argument("--init",     action="store_true", help="Utwórz nowy rejestr")
    p.add_argument("--add",      action="store_true", help="Dodaj argument z stdin (JSON)")
    p.add_argument("--list",     action="store_true", help="Wyświetl argumenty")
    p.add_argument("--stats",    action="store_true", help="Statystyki")
    p.add_argument("--export",   action="store_true", help="Eksport argumentów do pisma")
    p.add_argument("--validate", action="store_true", help="Walidacja kompletności")
    p.add_argument("--filter",   nargs="*", help="Filtr: klucz=wartość")
    p.add_argument("--sygnatura", default="NIEUSTALONE", help="Sygnatura sprawy")
    p.add_argument("--etap",     default="TRYB_ROZBIORU_SPRAWY", help="Etap sesji")
    args = p.parse_args()

    if args.init:
        reg = ArgumentRegister(
            sprawa_sygnatura=args.sygnatura,
            etap_sesji=args.etap
        )
        out = args.path or "rejestr_argumentow.json"
        save_register(reg, out)
        print(f"\n  ✅ Nowy MASTER_ARGUMENT_REGISTER: {out}\n")
        sys.exit(0)

    if not args.path:
        print("Błąd: podaj ścieżkę do rejestru."); sys.exit(1)

    if args.add:
        reg = load_register(args.path)
        raw = json.load(sys.stdin)
        if not raw.get("ar_id"):
            raw["ar_id"] = reg.next_id()
        arg = Argument(**{k: v for k, v in raw.items()
                         if k in Argument.__dataclass_fields__})
        errs = arg.validate()
        if errs:
            print("\n  ❌ Argument nieprawidłowy:")
            for e in errs: print(f"     • {e}")
            sys.exit(1)
        reg.add(arg)
        save_register(reg, args.path)
        print(f"\n  ✅ Dodano {arg.ar_id}: {arg.tresc[:60]}\n")
        sys.exit(0)

    reg = load_register(args.path)

    if args.validate:
        errs, warns = reg.validate()
        print(format_validation(errs, warns))
        sys.exit(0 if not errs else 1)

    if args.stats:
        print(format_stats(reg))
        sys.exit(0)

    if args.list:
        fk = {}
        if args.filter:
            for f in args.filter:
                k, v = f.split("=", 1)
                fk[k] = v
        print(format_list(reg, fk if fk else None))
        sys.exit(0)

    if args.export:
        do_pisma = reg.filter(do_pisma="TAK")
        print(json.dumps(do_pisma, ensure_ascii=False, indent=2))
        sys.exit(0)

    p.print_help()
