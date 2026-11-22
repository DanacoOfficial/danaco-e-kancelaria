#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — rejestr_dokumentow.py  [v8.2.1]
MASTER_DOCUMENT_LEDGER — centralny rejestr dokumentów i załączników całej sesji.

Cel: Model przestaje zachowywać się tak, jakby widział tylko to co ostatnio dostał.
Każdy dokument — wgrany, brakujący, referowany, planowany — jest tutaj skatalogowany.

Użycie:
    python skrypty/rejestr_dokumentow.py --init                        Utwórz nowy rejestr
    python skrypty/rejestr_dokumentow.py --add ledger.json             Dodaj dokument (stdin)
    python skrypty/rejestr_dokumentow.py --list ledger.json            Wyświetl wszystkie
    python skrypty/rejestr_dokumentow.py --list ledger.json --filter status=brakujący
    python skrypty/rejestr_dokumentow.py --stats ledger.json           Statystyki
    python skrypty/rejestr_dokumentow.py --missing ledger.json         Lista brakujących
    python skrypty/rejestr_dokumentow.py --validate ledger.json        Walidacja
    python skrypty/rejestr_dokumentow.py --attachments ledger.json     Lista załączników do pisma
"""
from __future__ import annotations
import argparse, json, sys
from dataclasses import dataclass, field, asdict
from datetime import datetime
from pathlib import Path
from typing import Optional

# ── Stałe ────────────────────────────────────────────────────────────────────

VALID_TYPES = {
    "główny",
    "wspierający",
    "dowód",
    "załącznik_planowany",
    "załącznik_do_pisma",
    "znany_z_przywołania",
    "niewgrany_referowany",
    "pomocniczy",
}
VALID_STATUS = {"wgrany", "brakujący", "referowany", "planowany"}
VALID_ROLE   = {"petitum", "uzasadnienie", "załącznik", "nie_wchodzi"}


@dataclass
class Document:
    """Pojedynczy dokument w MASTER_DOCUMENT_LEDGER."""
    dl_id:         str
    nazwa:         str
    typ:           str           # główny / wspierający / dowód / załącznik_planowany / ...
    doc_id:        str = "BRAK"  # D001... lub BRAK
    status:        str = "planowany"   # wgrany / brakujący / referowany / planowany
    rola_w_pismie: str = "nie_wchodzi" # petitum / uzasadnienie / załącznik / nie_wchodzi
    argumenty:     list = field(default_factory=list)  # lista AR-ID
    etap_dodania:  str = ""
    timestamp:     str = field(default_factory=lambda: datetime.now().isoformat())
    notatka:       str = ""

    def validate(self) -> list[str]:
        errors = []
        if not self.dl_id or not self.dl_id.startswith("DL-"):
            errors.append(f"dl_id musi zaczynać się od 'DL-' (got: {self.dl_id!r})")
        if not self.nazwa.strip():
            errors.append("nazwa nie może być pusta")
        if self.typ not in VALID_TYPES:
            errors.append(f"typ musi być jednym z: {VALID_TYPES}")
        if self.status not in VALID_STATUS:
            errors.append(f"status musi być jednym z: {VALID_STATUS}")
        if self.rola_w_pismie not in VALID_ROLE:
            errors.append(f"rola_w_pismie musi być jedną z: {VALID_ROLE}")
        if self.status == "wgrany" and self.doc_id == "BRAK":
            errors.append(f"[{self.dl_id}] Status=wgrany ale doc_id=BRAK — przypisz doc_id")
        if self.rola_w_pismie == "załącznik" and self.status == "brakujący":
            errors.append(f"[{self.dl_id}] Rola=załącznik ale status=brakujący — dokument musi być dostarczony")
        return errors


@dataclass
class DocumentLedger:
    """MASTER_DOCUMENT_LEDGER — rejestr dokumentów całej sesji."""
    sprawa_sygnatura: str = "NIEUSTALONE"
    etap_sesji:       str = "TRYB_ROZBIORU_SPRAWY"
    created_at:       str = field(default_factory=lambda: datetime.now().isoformat())
    updated_at:       str = field(default_factory=lambda: datetime.now().isoformat())
    dokumenty:        list = field(default_factory=list)

    def next_id(self) -> str:
        if not self.dokumenty:
            return "DL-001"
        nums = [int(d["dl_id"].split("-")[1]) for d in self.dokumenty
                if d.get("dl_id", "").startswith("DL-")]
        return f"DL-{(max(nums, default=0) + 1):03d}"

    def add(self, doc: Document) -> None:
        if not doc.dl_id:
            doc.dl_id = self.next_id()
        self.dokumenty.append(asdict(doc))
        self.updated_at = datetime.now().isoformat()

    def filter(self, **kwargs) -> list[dict]:
        result = self.dokumenty
        for k, v in kwargs.items():
            result = [d for d in result if d.get(k) == v]
        return result

    def missing(self) -> list[dict]:
        return self.filter(status="brakujący")

    def attachments(self) -> list[dict]:
        return self.filter(rola_w_pismie="załącznik")

    def stats(self) -> dict:
        total = len(self.dokumenty)
        per_status = {}
        per_typ    = {}
        per_rola   = {}
        for d in self.dokumenty:
            per_status[d.get("status", "?")] = per_status.get(d.get("status", "?"), 0) + 1
            per_typ[d.get("typ", "?")] = per_typ.get(d.get("typ", "?"), 0) + 1
            per_rola[d.get("rola_w_pismie", "?")] = per_rola.get(d.get("rola_w_pismie", "?"), 0) + 1
        return {
            "total": total,
            "per_status": per_status,
            "per_typ": per_typ,
            "per_rola": per_rola,
            "wgrane":   per_status.get("wgrany", 0),
            "brakujace": per_status.get("brakujący", 0),
            "referowane": per_status.get("referowany", 0),
            "zalaczniki_do_pisma": per_rola.get("załącznik", 0),
        }

    def validate(self) -> tuple[list[str], list[str]]:
        errors, warnings = [], []
        ids = set()
        for d_dict in self.dokumenty:
            try:
                doc = Document(**{k: v for k, v in d_dict.items()
                                  if k in Document.__dataclass_fields__})
                errs = doc.validate()
                errors.extend(errs)
                if doc.dl_id in ids:
                    errors.append(f"Zduplikowany dl_id: {doc.dl_id}")
                ids.add(doc.dl_id)
            except Exception as e:
                errors.append(f"Błąd parsowania dokumentu: {e}")
        missing = self.missing()
        if missing:
            warnings.append(f"{len(missing)} brakujących dokumentów — dostarczyć przed pismem")
        attach_missing = [d for d in self.attachments() if d.get("status") == "brakujący"]
        if attach_missing:
            errors.append(f"{len(attach_missing)} załączników do pisma ma status=brakujący")
        if not any(d.get("typ") == "główny" for d in self.dokumenty):
            warnings.append("Brak dokumentu z typ=główny — zidentyfikuj dokument centralny")
        return errors, warnings

    def to_dict(self) -> dict:
        return {
            "sprawa_sygnatura": self.sprawa_sygnatura,
            "etap_sesji":       self.etap_sesji,
            "created_at":       self.created_at,
            "updated_at":       self.updated_at,
            "dokumenty":        self.dokumenty,
        }

    @classmethod
    def from_dict(cls, d: dict) -> "DocumentLedger":
        r = cls()
        r.sprawa_sygnatura = d.get("sprawa_sygnatura", "NIEUSTALONE")
        r.etap_sesji       = d.get("etap_sesji", "TRYB_ROZBIORU_SPRAWY")
        r.created_at       = d.get("created_at", r.created_at)
        r.updated_at       = d.get("updated_at", r.updated_at)
        r.dokumenty        = d.get("dokumenty", [])
        return r


# ── Formatowanie ──────────────────────────────────────────────────────────────

def _status_icon(status: str) -> str:
    return {"wgrany": "✅", "brakujący": "❌", "referowany": "🔵", "planowany": "⚠️ "}.get(status, "❓")

def _rola_icon(rola: str) -> str:
    return {"petitum": "📋", "uzasadnienie": "📝", "załącznik": "📎", "nie_wchodzi": "—"}.get(rola, "❓")

def format_list(ledger: DocumentLedger, filter_kwargs: dict = None) -> str:
    docs = ledger.filter(**filter_kwargs) if filter_kwargs else ledger.dokumenty
    if not docs:
        return "\n  Brak dokumentów spełniających kryteria.\n"
    lines = [
        "",
        "╔══════════════════════════════════════════════════════════════════╗",
        "║           MASTER_DOCUMENT_LEDGER                                ║",
        f"║  Sprawa: {ledger.sprawa_sygnatura:<55}║",
        f"║  Łącznie: {len(ledger.dokumenty)} | Wyfiltrowanych: {len(docs)}{'':>40}║",
        "╚══════════════════════════════════════════════════════════════════╝",
        "",
    ]
    for d in docs:
        lines += [
            f"  {d.get('dl_id','?')}  {_status_icon(d.get('status','?'))} [{d.get('status','?')}]"
            f"  {_rola_icon(d.get('rola_w_pismie','?'))} Rola: {d.get('rola_w_pismie','?')}",
            f"  Nazwa:    {d.get('nazwa','')[:80]}",
            f"  Typ:      {d.get('typ','?')}  |  doc_id: {d.get('doc_id','BRAK')}",
            f"  Argumenty: {', '.join(d.get('argumenty', [])) or '—'}",
            f"  Etap:     {d.get('etap_dodania','—')}",
            "",
        ]
    return "\n".join(lines)

def format_stats(ledger: DocumentLedger) -> str:
    s = ledger.stats()
    lines = [
        "",
        "╔══════════════════════════════════════════════╗",
        "║   MASTER_DOCUMENT_LEDGER — Statystyki        ║",
        "╚══════════════════════════════════════════════╝",
        "",
        f"  Łącznie dokumentów:        {s['total']}",
        f"  Wgrane:                    {s['wgrane']}",
        f"  Brakujące:                 {s['brakujace']}",
        f"  Referowane:                {s['referowane']}",
        f"  Załączniki do pisma:       {s['zalaczniki_do_pisma']}",
        "",
        "  Status:",
    ]
    for k, v in s["per_status"].items():
        lines.append(f"    {_status_icon(k)} {k:20s}: {v}")
    lines += ["", "  Typ:"]
    for k, v in s["per_typ"].items():
        lines.append(f"    {k:25s}: {v}")
    lines.append("")
    return "\n".join(lines)


# ── CLI ───────────────────────────────────────────────────────────────────────

def load_ledger(path: str) -> DocumentLedger:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return DocumentLedger.from_dict(data)

def save_ledger(ledger: DocumentLedger, path: str) -> None:
    Path(path).write_text(
        json.dumps(ledger.to_dict(), ensure_ascii=False, indent=2),
        encoding="utf-8"
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Danaco — MASTER_DOCUMENT_LEDGER")
    p.add_argument("path", nargs="?", help="Plik ledgera JSON")
    p.add_argument("--init",        action="store_true", help="Utwórz nowy ledger")
    p.add_argument("--add",         action="store_true", help="Dodaj dokument (stdin JSON)")
    p.add_argument("--list",        action="store_true", help="Wyświetl dokumenty")
    p.add_argument("--stats",       action="store_true", help="Statystyki")
    p.add_argument("--missing",     action="store_true", help="Lista brakujących dokumentów")
    p.add_argument("--attachments", action="store_true", help="Lista załączników do pisma")
    p.add_argument("--validate",    action="store_true", help="Walidacja kompletności")
    p.add_argument("--filter",      nargs="*", help="Filtr: klucz=wartość")
    p.add_argument("--sygnatura", default="NIEUSTALONE")
    p.add_argument("--etap",      default="TRYB_ROZBIORU_SPRAWY")
    args = p.parse_args()

    if args.init:
        ledger = DocumentLedger(sprawa_sygnatura=args.sygnatura, etap_sesji=args.etap)
        out = args.path or "dokumenty.json"
        save_ledger(ledger, out)
        print(f"\n  ✅ Nowy MASTER_DOCUMENT_LEDGER: {out}\n")
        sys.exit(0)

    if not args.path:
        print("Błąd: podaj ścieżkę do ledgera."); sys.exit(1)

    if args.add:
        ledger = load_ledger(args.path)
        raw = json.load(sys.stdin)
        if not raw.get("dl_id"):
            raw["dl_id"] = ledger.next_id()
        doc = Document(**{k: v for k, v in raw.items()
                         if k in Document.__dataclass_fields__})
        errs = doc.validate()
        if errs:
            print("\n  ❌ Dokument nieprawidłowy:")
            for e in errs: print(f"     • {e}")
            sys.exit(1)
        ledger.add(doc)
        save_ledger(ledger, args.path)
        print(f"\n  ✅ Dodano {doc.dl_id}: {doc.nazwa[:60]}\n")
        sys.exit(0)

    ledger = load_ledger(args.path)

    if args.validate:
        errs, warns = ledger.validate()
        ok = "PRZESZŁO ✅" if not errs else f"NIEZALICZONE ❌ ({len(errs)} błędów)"
        print(f"\n  {ok}")
        for e in errs:   print(f"  ❌ {e}")
        for w in warns:  print(f"  ⚠️  {w}")
        print()
        sys.exit(0 if not errs else 1)

    if args.stats:
        print(format_stats(ledger)); sys.exit(0)

    if args.missing:
        print(format_list(ledger, {"status": "brakujący"})); sys.exit(0)

    if args.attachments:
        print(format_list(ledger, {"rola_w_pismie": "załącznik"})); sys.exit(0)

    if args.list:
        fk = {}
        if args.filter:
            for f in args.filter:
                k, v = f.split("=", 1)
                fk[k] = v
        print(format_list(ledger, fk if fk else None)); sys.exit(0)

    p.print_help()
