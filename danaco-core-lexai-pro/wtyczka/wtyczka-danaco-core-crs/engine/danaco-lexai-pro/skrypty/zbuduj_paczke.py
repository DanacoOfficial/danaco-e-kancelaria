#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoZbudujPaczke — kompletna paczka dystrybucyjna `.plugin` (archiwum ZIP)
============================================================================

Buduje jednoplikową paczkę pluginu gotową do przeniesienia/instalacji:

  - zawartość = pliki śledzone przez git (`git archive HEAD`) — bez .git,
    worktree'ów, cache'y i surowej bazy `lex.db` (jest w .gitignore);
  - PLUS `danaco-lex/lex.db.xz` — baza prawna skompresowana LZMA (limity MB
    paczek); serwer rozpakowuje ją AUTOMATYCZNIE przy pierwszym starcie
    (`server._zapewnij_lex_db`), więc instalacja nie wymaga żadnego kroku.

Wyjście: `<katalog-nadrzędny-pakietu>/danaco-core-crs-<wersja>.plugin`
(wersja z .claude-plugin/plugin.json). Plik jest zwykłym ZIP-em — instalacja:
  a) rozpakuj i `/plugin marketplace add <katalog>` + `/plugin install
     danaco-core-crs@danaco` (zalecane), albo
  b) `claude --plugin-dir <plik>` po zmianie rozszerzenia na .zip
     (Claude Code ≥ 2.1.128 przyjmuje archiwa ZIP).

Użycie:  python skrypty/zbuduj_paczke.py [--wyjscie SCIEZKA]
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

_TU = Path(__file__).resolve()
_KORZEN = _TU.parents[2]


def _znajdz_claude() -> "str | None":
    """`claude` z PATH; na Windows także instalacja zarządzana przez aplikację
    (%APPDATA%\\Claude\\claude-code\\<wersja>\\claude.exe — najświeższa wersja)."""
    import os
    import shutil
    w = shutil.which("claude") or shutil.which("claude.cmd")
    if w:
        return w
    baza = Path(os.environ.get("APPDATA", "")) / "Claude" / "claude-code"
    if baza.is_dir():
        kandydaci = sorted(baza.glob("*/claude.exe"),
                           key=lambda p: p.stat().st_mtime, reverse=True)
        if kandydaci:
            return str(kandydaci[0])
    return None


def main() -> int:
    ap = argparse.ArgumentParser(description="Budowa paczki .plugin (ZIP) pakietu Danaco Core CRS")
    ap.add_argument("--wyjscie", default="", help="ścieżka pliku wyjściowego (.plugin)")
    ap.add_argument("--lite", action="store_true",
                    help="wariant LITE bez bazy lex.db.xz (~2 MB) — pod limity uploadu "
                         "Chat/Cowork; bazę dostarcza się osobno (INSTALACJA §2.1), "
                         "do tego czasu narzędzia lex_* działają w łagodnej degradacji")
    ap.add_argument("--cowork", action="store_true",
                    help="wariant COWORK/CHAT LITE: jak --lite, dodatkowo BEZ serwera MCP "
                         "(usuwa .mcp.json i pole `mcpServers` z manifestu). Aplikacje "
                         "Claude nie przyjmują pluginu z bundlowanym lokalnym serwerem MCP "
                         "(VM/sandbox) — serwer dodaje się OSOBNO jako lokalny serwer MCP "
                         "w aplikacji desktop (claude_desktop_config.json / Desktop Extension)")
    ap.add_argument("--bez-mcp", dest="bez_mcp", action="store_true",
                    help="usuwa wyłącznie warstwę MCP (.mcp.json + pole `mcpServers`), "
                         "ZACHOWUJĄC całą resztę WRAZ Z BAZĄ lex.db.xz. Wynik .zip ~101 MB "
                         "— przekracza limit uploadu aplikacji Claude (50 MB); pełna "
                         "zawartość bez warstwy MCP na życzenie operatora")
    a = ap.parse_args()
    # Dwie ortogonalne osie: obecność bazy (--lite = bez) i obecność MCP (--bez-mcp = bez).
    # --cowork to skrót: bez bazy I bez MCP (mała paczka pod limit uploadu).
    bez_bazy = a.lite or a.cowork
    bez_mcp = a.cowork or a.bez_mcp

    manifest = json.loads((_KORZEN / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
    nazwa, wersja = manifest["name"], manifest["version"]

    # Bramka walidacji: `claude plugin validate` to TEN SAM zestaw reguł, którego
    # używa upload w aplikacjach Claude (Desktop/Cowork/Chat). Lekcja 0.2.3:
    # niedozwolone pole manifestu (agents jako string) instalowało się w Claude Code,
    # ale wywalało upload w aplikacjach komunikatem "Plugin validation failed".
    claude = _znajdz_claude()
    if claude:
        r = subprocess.run([claude, "plugin", "validate", str(_KORZEN)],
                           capture_output=True, text=True, encoding="utf-8",
                           errors="replace")
        if r.returncode != 0:
            print("BŁĄD: `claude plugin validate` odrzucił pakiet — paczka NIE zostanie zbudowana:")
            print((r.stdout or "") + (r.stderr or ""))
            return 1
        print("walidacja manifestu (claude plugin validate): OK")
    else:
        print("UWAGA: nie znaleziono `claude` — pomijam walidację manifestu przed budową")

    # Bramka integralności pakietu LEX: wydanie musi przechodzić --zakres wszystko
    # (kod + dane + DOKUMENTACJA). Manifest dokumentacji jest częścią dowodu
    # integralności pakietu — recenzja 2026-06-10 zastała 11 plików .md w drifcie,
    # bo manifest nie był odświeżany przed budową. Bez lex.db (czysty checkout)
    # bramka jest pomijana z ostrzeżeniem — wtedy NIE buduj paczki wydaniowej.
    if (_KORZEN / "danaco-lex" / "lex.db").exists():
        r = subprocess.run([sys.executable, str(_KORZEN / "danaco-lex" / "verify_lex.py"),
                            "--zakres", "wszystko"],
                           capture_output=True, text=True, encoding="utf-8",
                           errors="replace")
        if r.returncode != 0:
            print("BŁĄD: verify_lex --zakres wszystko wykrył drift — paczka NIE zostanie zbudowana:")
            print((r.stdout or "") + (r.stderr or ""))
            print("Po świadomej zmianie plików: python danaco-lex/verify_lex.py --aktualizuj")
            return 1
        print("integralność pakietu LEX (--zakres wszystko): OK")
    else:
        print("UWAGA: brak lex.db — pomijam bramkę integralności LEX (--zakres wszystko)")

    xz = _KORZEN / "danaco-lex" / "lex.db.xz"
    if not bez_bazy and not xz.exists():
        print(f"BŁĄD: brak {xz} — zbuduj archiwum bazy:\n"
              f"  python -c \"import lzma,shutil; "
              f"shutil.copyfileobj(open(r'danaco-lex/lex.db','rb'), "
              f"lzma.open(r'danaco-lex/lex.db.xz','wb',preset=6), 1<<22)\"")
        return 1

    # Wariant LITE wychodzi jako .zip: upload w aplikacjach Claude (Cowork/Chat)
    # przyjmuje WYŁĄCZNIE rozszerzenie .zip i maksymalnie 50 MB (support.claude.com,
    # art. 13837433) — rozszerzenie .plugin jest tam odrzucane generycznym
    # "Plugin validation failed". Pełna paczka (>50 MB) zostaje .plugin — Claude Code.
    if a.cowork:
        wyjscie = Path(a.wyjscie) if a.wyjscie else _KORZEN.parent / f"{nazwa}-{wersja}-cowork.zip"
    elif a.bez_mcp:
        # pełna zawartość (z bazą) bez warstwy MCP — .zip pod aplikacje Claude
        wyjscie = Path(a.wyjscie) if a.wyjscie else _KORZEN.parent / f"{nazwa}-{wersja}-cowork-pelny.zip"
    elif a.lite:
        wyjscie = Path(a.wyjscie) if a.wyjscie else _KORZEN.parent / f"{nazwa}-{wersja}-lite.zip"
    else:
        wyjscie = Path(a.wyjscie) if a.wyjscie else _KORZEN.parent / f"{nazwa}-{wersja}.plugin"

    # 1. Pliki śledzone przez git -> tymczasowy ZIP (deterministyczna zawartość pakietu).
    with tempfile.TemporaryDirectory() as td:
        tmp_zip = Path(td) / "base.zip"
        r = subprocess.run(["git", "archive", "--format=zip", "-o", str(tmp_zip), "HEAD"],
                           cwd=str(_KORZEN), capture_output=True, text=True)
        if r.returncode != 0:
            print("BŁĄD git archive:", (r.stderr or "").strip())
            return 1

        # 2. Przepisanie pakietu z dwiema KANONIZACJAMI struktury (zawsze) + odsiewem MCP:
        #
        #    (a) Katalog skilli -> ./skills (ZAWSZE). Schemat pluginu Cowork
        #        (skill `create-cowork-plugin`, component-schemas.md) wykrywa skille
        #        WYŁĄCZNIE z `skills/<nazwa>/SKILL.md`; pole `skills` NIE jest ścieżką
        #        nadpisywalną (nadpisywalne są tylko commands/agents/hooks/mcpServers).
        #        Repo trzyma je w `danaco-skills/` (historyczna nazwa) — w paczce mapujemy
        #        na kanoniczne `skills/` i usuwamy pole `skills` z manifestu (auto-discovery).
        #    (b) Wariant --cowork/--bez-mcp: pomija .mcp.json i zdejmuje `mcpServers`
        #        z manifestu (aplikacje Claude odrzucają plugin z bundlowanym serwerem MCP).
        pominieto_mcp = False
        remap_skille = 0
        PRZEDR = "danaco-skills/"
        with zipfile.ZipFile(tmp_zip) as zin, \
             zipfile.ZipFile(wyjscie, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zout:
            for info in zin.infolist():
                if bez_mcp and info.filename == ".mcp.json":
                    pominieto_mcp = True
                    continue
                dane = zin.read(info)
                if info.filename == ".claude-plugin/plugin.json":
                    m = json.loads(dane)
                    m.pop("skills", None)            # skille = auto-discovery z ./skills
                    if bez_mcp:
                        m.pop("mcpServers", None)
                    dane = (json.dumps(m, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
                elif info.filename.startswith(PRZEDR):
                    info.filename = "skills/" + info.filename[len(PRZEDR):]
                    remap_skille += 1
                zout.writestr(info, dane)
            if not bez_bazy:
                # baza już skompresowana LZMA — w ZIP bez ponownej kompresji (STORED)
                zout.write(xz, "danaco-lex/lex.db.xz", compress_type=zipfile.ZIP_STORED)
            liczba = len(zout.infolist())
        print(f"kanonizacja struktury: danaco-skills/ -> skills/ ({remap_skille} pozycji), "
              "pole `skills` usunięte z manifestu (auto-discovery)")

    if a.cowork:
        wariant = " COWORK (bez MCP, bez bazy)"
    elif a.bez_mcp:
        wariant = " COWORK PEŁNY (bez MCP, Z BAZĄ)"
    elif a.lite:
        wariant = " LITE (bez bazy)"
    else:
        wariant = ""
    if pominieto_mcp:
        print("usunięto .mcp.json i pole `mcpServers` z manifestu")
    print(f"Paczka{wariant}: {wyjscie}")
    print(f"  pozycji w archiwum: {liczba}")
    print(f"  rozmiar: {wyjscie.stat().st_size / 1e6:.1f} MB"
          + ("" if bez_bazy else f" (w tym lex.db.xz {xz.stat().st_size / 1e6:.1f} MB)"))
    print("Instalacja: rozpakuj + /plugin marketplace add <katalog> "
          "+ /plugin install danaco-core-crs@danaco (zob. INSTALACJA.md §5)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
