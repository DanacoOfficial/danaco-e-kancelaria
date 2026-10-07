#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Walidator architektury Danaco Core CRS v1.0 — warstwa strukturalna (S-1..S-7).
Realizuje testy statyczne ze strategii (meta/testing-strategy.md §2).

Uruchomienie:  python meta/validate_architecture.py            (z repo root)
               python meta/validate_architecture.py <repo_root>
Wynik: raport PASS/FAIL per test + kod wyjścia 0 (OK) / 1 (są FAIL-e).
Audyt linków pomija katalog engine/ (port kodu, nie architektura .md).
"""
from __future__ import annotations
import re, sys, io
from pathlib import Path

# Wymusz UTF-8 na stdout — niezbędne na Windows (domyślny cp1250 nie obsługuje '—' U+2014)
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
OK, FAIL = "PASS", "FAIL"
wyniki: list[tuple[str, str, str]] = []  # (id, status, detal)

def md_files(skip_engine=True):
    for p in ROOT.rglob("*.md"):
        if skip_engine and "engine" in p.relative_to(ROOT).parts:
            continue
        yield p

# ── S-1: struktura katalogów (liczby per katalog) ──────────────────────────
EXPECT = {"contracts": 9, "stages": 108, "orchestrator": 16, "components": 79,
          "tools": 56, "vault": 12, "references": 8, "learning": 11, "tbd": 9}
braki = []
for d, n in EXPECT.items():
    have = sum(1 for _ in (ROOT / d).rglob("*.md")) + \
           (1 if d == "assets" else 0)
    have = sum(1 for _ in (ROOT / d).rglob("*")) if d == "assets" else \
           sum(1 for _ in (ROOT / d).rglob("*.md"))
    if have < n:
        braki.append(f"{d}={have}/{n}")
wyniki.append(("S-1 struktura drzewa", FAIL if braki else OK, ", ".join(braki) or "wszystkie katalogi kompletne"))

# ── S-2: kanon nazewnictwa v1.4+v3 ─────────────────────────────────────────
naruszenia = []
for p in md_files():
    rel = p.relative_to(ROOT).as_posix()
    # plik kontraktu nie może nosić starego aliasu w NAZWIE pliku
    if p.name.startswith("danaco-kontrakt-"):
        naruszenia.append(f"{rel}: nazwa pliku 'danaco-kontrakt-'")
    # komponent-slug w ścieżce nie może być danaco-case/danaco-ratio (etapy mogą)
    if "/components/" in "/"+rel and ("/danaco-case/" in "/"+rel or "/danaco-ratio/" in "/"+rel):
        naruszenia.append(f"{rel}: komponent-slug danaco-case/ratio (ma być wszczecie/subsumpcja)")
wyniki.append(("S-2 kanon nazewnictwa", FAIL if naruszenia else OK, "; ".join(naruszenia) or "0 naruszeń (danaco-contract-*, wszczecie/subsumpcja)"))

# ── S-3: integralność linków względnych ────────────────────────────────────
LINK = re.compile(r"\]\((?!https?://|#|mailto:)([^)\s]+)\)")
FENCE = re.compile(r"```.*?```", re.DOTALL)   # bloki kodu
INLINE = re.compile(r"`[^`]*`")               # kod inline
dead = []
for p in md_files():
    base = p.parent
    tekst = p.read_text(encoding="utf-8", errors="replace")
    tekst = INLINE.sub("", FENCE.sub("", tekst))  # linki w kodzie ≠ linki
    for m in LINK.finditer(tekst):
        target = m.group(1).split("#")[0].strip()
        if not target or target.startswith("`"):
            continue
        # pomiń artefakty runtime (vault/index/log nie są plikami repo)
        if any(k in target for k in ("danaco-vault", "danaco-index", "danaco-log", "danaco-agent-vault")):
            continue
        resolved = (base / target).resolve()
        if not resolved.exists():
            dead.append(f"{p.relative_to(ROOT).as_posix()} → {target}")
wyniki.append(("S-3 integralność linków", FAIL if dead else OK,
               f"{len(dead)} martwych" + (": " + "; ".join(dead[:8]) if dead else " (0)")))

# ── S-4: delta = 5 trybów (pliki taksonomii delty) ─────────────────────────
TRYBY = ["UTRZYMAJ", "KORYGUJ", "UZUPEŁNIJ", "DODATKOWY", "WYCOFANIE"]
taksonomia = ["stages/delta/zasada-delta.md", "stages/delta/learning/wyniki-delta.md",
              "vault/agent-vault-schemas/av-delta.md", "contracts/_schema.md"]
brakcy = []
for rel in taksonomia:
    f = ROOT / rel
    if f.exists():
        t = f.read_text(encoding="utf-8", errors="replace")
        miss = [x for x in TRYBY if x not in t]
        if miss:
            brakcy.append(f"{rel}: brak {miss}")
    else:
        brakcy.append(f"{rel}: BRAK PLIKU")
wyniki.append(("S-4 delta 5 trybów", FAIL if brakcy else OK, "; ".join(brakcy) or "5 trybów w plikach taksonomii"))

# ── S-6: brak atrap / plików zdawkowych (<400 B) ───────────────────────────
tiny = [p.relative_to(ROOT).as_posix() for p in md_files() if p.stat().st_size < 400]
wyniki.append(("S-6 brak atrap (<400B)", FAIL if tiny else OK, f"{len(tiny)} plików" + (": " + "; ".join(tiny[:6]) if tiny else " (0)")))

# ── S-7: 37 komponentów ma SKILL.md + contract.md ──────────────────────────
comp_dirs = [d for d in (ROOT / "components").rglob("*") if d.is_dir()
             and (d / "SKILL.md").exists() or (d / "contract.md").exists()]
leaf = [d for d in (ROOT / "components").glob("*-group/*") if d.is_dir()]
incompletne = [d.relative_to(ROOT).as_posix() for d in leaf
               if not ((d / "SKILL.md").exists() and (d / "contract.md").exists())]
wyniki.append(("S-7 komponenty kompletne", FAIL if (len(leaf) != 37 or incompletne) else OK,
               f"{len(leaf)} komponentów; niekompletne: {incompletne or '0'}"))

# ── RAPORT ─────────────────────────────────────────────────────────────────
print("=" * 64)
print("WALIDATOR ARCHITEKTURY — Danaco Core CRS v1.0 (warstwa S)")
print("repo:", ROOT)
print("=" * 64)
ile_fail = 0
for tid, st, det in wyniki:
    print(f"  [{st}] {tid:28s} — {det}")
    ile_fail += (st == FAIL)
print("=" * 64)
print(f"WYNIK: {len(wyniki)-ile_fail}/{len(wyniki)} PASS" + ("" if not ile_fail else f"  ({ile_fail} FAIL)"))
sys.exit(1 if ile_fail else 0)
