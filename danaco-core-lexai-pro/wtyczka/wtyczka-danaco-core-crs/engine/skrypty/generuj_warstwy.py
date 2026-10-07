#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
generuj_warstwy.py — synchronizacja warstwy `narzedzia` z kontraktów (Danaco Core CRS)
======================================================================================

ŹRÓDŁO PRAWDY: `danaco-kontrakty/<skill>.yaml`, pole top-level `narzedzia`.
Z niego wyprowadzane są dwie warstwy pochodne, które potrafiły dryfować:

  1. `skills/<skill>/runner.py`     — literał `"narzedzia": [...]`,
  2. `skills/<skill>/SKILL.md`      — frontmatter `narzedzia: [...]` (blok `danaco:`).

Skrypt sprawdza zgodność tych dwóch warstw z kontraktem i — w trybie `--zapisz` —
ujednolica je do listy z kontraktu. NIE zmienia niczego innego w plikach:
podmienia wyłącznie literał listy narzędzi (reszta runnera/SKILL.md bez zmian).

`kontrakty.py` (KONTRAKTY) jest osobną warstwą generowaną z tych samych YAML-i —
ten skrypt go NIE nadpisuje; weryfikuje tylko, że żadne narzędzie nie wisi poza
kanonem rodzin (prefiksy z core/registry.py).

Bez zależności (czysty stdlib) — parsuje wyłącznie prosty, top-level blok
`narzedzia:` (nazwy narzędzi to pojedyncze tokeny), więc nie wymaga PyYAML.

Użycie:
    python generuj_warstwy.py            # --sprawdz (dry-run): raport rozbieżności
    python generuj_warstwy.py --zapisz   # zastosuj synchronizację
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

KORZEN = Path(__file__).resolve().parent.parent
KAT_KONTRAKTY = KORZEN / "danaco-kontrakty"
KAT_SKILLE = KORZEN / "skills"
KAT_TOOLS = KORZEN / "danaco-lexai-pro" / "danaco_server" / "tools"

# Kanon rodzin narzędzi (spójny z danaco_server/core/registry.py:RODZINY) — do
# wykrycia narzędzia spoza kanonu (literówka / nieistniejąca rodzina).
RODZINY = ("tools_", "lex_", "gate_", "etap_", "kontrakt_", "studio_", "sprawa_",
           "orchestrator_", "styl_", "koszty_", "proc_", "contra_", "agent_",
           "terminy_", "wynik_", "prognoza_", "ugoda_", "intake_", "doreczenia_",
           "hub_", "strategia_", "egzekucja_", "profil_", "role_", "capabilities",
           # rodziny obecne w kontraktach, a dodawane do kanonu serwera osobno:
           "sedzia_")

# Dwa style literału narzędzi w runnerach: klucz w dict ("narzedzia": [...])
# oraz stała modułowa (NARZEDZIA = [...], np. danaco-tools).
_RE_RUNNER = re.compile(r'("narzedzia"\s*:\s*)\[[^\]]*\]')
_RE_RUNNER_CONST = re.compile(r'(NARZEDZIA\s*=\s*)\[[^\]]*\]')
_RE_FRONT = re.compile(r'(^\s*narzedzia:\s*)\[[^\]]*\]', re.MULTILINE)

# Nazwa narzędzia = funkcja dekorowana `@narz(...)` (alias na `narzedzie(mcp, ctx)`)
# w `danaco_server/tools/*.py`. `def` stoi w linii bezpośrednio po dekoratorze.
_RE_NARZ_DEKORATOR = re.compile(
    r'^\s*@(?:narz|narzedzie)\b[^\n]*\n\s*def\s+(\w+)\s*\(', re.MULTILINE)


def narzedzia_serwera() -> set[str]:
    """Zbiór realnych nazw narzędzi serwera — funkcje dekorowane `@narz`/`@narzedzie`
    w `danaco_server/tools/*.py`. Tylko odczyt; służy do wykrycia literówek/narzędzi
    nieistniejących w serwerze (uzupełnia walidację kanonu rodzin)."""
    nazwy: set[str] = set()
    if not KAT_TOOLS.is_dir():
        return nazwy
    for p in sorted(KAT_TOOLS.glob("*.py")):
        src = p.read_text(encoding="utf-8")
        nazwy |= set(_RE_NARZ_DEKORATOR.findall(src))
    return nazwy


def wczytaj_narzedzia_kontraktu(plik: Path) -> tuple[str, list[str]]:
    """Zwraca (skill, narzedzia[]) z YAML kontraktu — parsuje top-level `skill:`
    oraz blok `narzedzia:` (lista `- token`). Bez PyYAML; działa, bo nazwy
    narzędzi są pojedynczymi tokenami, a blok jest top-level."""
    skill = ""
    narz: list[str] = []
    w_narzedziach = False
    for linia in plik.read_text(encoding="utf-8").splitlines():
        if not w_narzedziach:
            m = re.match(r"^skill:\s*(\S+)\s*$", linia)
            if m:
                skill = m.group(1)
            if re.match(r"^narzedzia:\s*$", linia):
                w_narzedziach = True
            continue
        m = re.match(r"^-\s*(\S+)\s*$", linia)
        if m:
            narz.append(m.group(1))
        else:
            w_narzedziach = False  # koniec listy top-level (np. `kontrakt:`)
    return skill, narz


def waliduj_kanon(narz: list[str]) -> list[str]:
    """Narzędzia spoza kanonu rodzin (potencjalny dangling/literówka)."""
    zle = []
    for n in narz:
        if not any(n == r.rstrip("_") or n.startswith(r) for r in RODZINY):
            zle.append(n)
    return zle


def _lista_py(narz: list[str]) -> str:
    return "[" + ", ".join(f'"{n}"' for n in narz) + "]"


def _lista_yaml(narz: list[str]) -> str:
    return "[" + ", ".join(narz) + "]"


def synchronizuj(zapis: bool) -> int:
    if not KAT_KONTRAKTY.is_dir():
        print(f"BŁĄD: brak katalogu kontraktów {KAT_KONTRAKTY}", file=sys.stderr)
        return 2
    dostepne = narzedzia_serwera()  # realne nazwy narzędzi zarejestrowanych w serwerze
    zadeklarowane: set[str] = set()  # suma `narzedzia` ze WSZYSTKICH komponentów (E-05)
    zmiany = 0
    ostrzezenia = 0
    bledy = 0
    sprawdzone = 0
    for yaml_plik in sorted(KAT_KONTRAKTY.glob("*.yaml")):
        if yaml_plik.name.startswith("_"):
            continue  # _wspolne.yaml — konfiguracja, nie komponent
        skill, narz = wczytaj_narzedzia_kontraktu(yaml_plik)
        if not skill or not narz:
            continue
        sprawdzone += 1
        zadeklarowane.update(narz)
        # E-04: narzędzie z kontraktu musi mieć realną definicję `@narz def <nazwa>`
        # w serwerze — łapie literówki (np. lex_artykul -> lex_artkul), których sama
        # walidacja prefiksu rodziny by nie wykryła. Pomijamy gdy zbiór serwera pusty
        # (brak pakietu tools/ — np. slim checkout) by nie generować fałszywych błędów.
        if dostepne:
            nieistniejace = [n for n in narz if n not in dostepne]
            if nieistniejace:
                bledy += 1
                print(f"  [BŁĄD] {skill}: narzędzia bez definicji w serwerze "
                      f"(danaco_server/tools/): {nieistniejace}")
        spoza = waliduj_kanon(narz)
        if spoza:
            ostrzezenia += 1
            print(f"  [OSTRZEŻENIE] {skill}: narzędzia spoza kanonu rodzin: {spoza}")

        kat = KAT_SKILLE / skill
        # 1) runner.py — literał "narzedzia": [...]
        runner = kat / "runner.py"
        if runner.exists():
            tekst = runner.read_text(encoding="utf-8")
            rx = _RE_RUNNER if _RE_RUNNER.search(tekst) else (
                _RE_RUNNER_CONST if _RE_RUNNER_CONST.search(tekst) else None)
            if rx is not None:
                m = rx.search(tekst)
                obecne = re.findall(r'"([^"]+)"', m.group(0).split("[", 1)[1])
                if obecne != narz:
                    zmiany += 1
                    print(f"  [RUNNER]  {skill}: {obecne} -> {narz}")
                    if zapis:
                        nowy = rx.sub(
                            lambda mm: mm.group(1) + _lista_py(narz), tekst, count=1)
                        runner.write_text(nowy, encoding="utf-8", newline="\n")
            else:
                print(f"  [UWAGA]   {skill}: runner.py bez literału 'narzedzia'")
        else:
            print(f"  [UWAGA]   {skill}: brak {runner} (kontrakt bez wdrożonego skilla)")

        # 2) SKILL.md — frontmatter narzedzia: [...]
        skillmd = kat / "SKILL.md"
        if skillmd.exists():
            tekst = skillmd.read_text(encoding="utf-8")
            m = _RE_FRONT.search(tekst)
            if m:
                obecne = [t.strip() for t in m.group(0).split("[", 1)[1].rstrip("]").split(",") if t.strip()]
                if obecne != narz:
                    zmiany += 1
                    print(f"  [SKILL.md] {skill}: {obecne} -> {narz}")
                    if zapis:
                        nowy = _RE_FRONT.sub(
                            lambda mm: mm.group(1) + _lista_yaml(narz), tekst, count=1)
                        skillmd.write_text(nowy, encoding="utf-8", newline="\n")

    # E-05: walidacja odwrotna — zarejestrowane narzędzie serwera spoza sumy pól
    # `narzedzia` wszystkich komponentów. Informacyjnie (nie blokuje): wykrywa
    # narzędzia nieogłoszone w żadnym skillu (np. orchestrator_petla).
    nieogloszone = sorted(dostepne - zadeklarowane) if dostepne else []
    for n in nieogloszone:
        print(f"  [NARZĘDZIE NIEOGŁOSZONE] {n}: zarejestrowane w serwerze, "
              f"ale nieobecne w żadnym kontrakcie")

    tryb = "ZAPIS" if zapis else "SPRAWDZENIE (dry-run)"
    print(f"\n[{tryb}] kontraktów: {sprawdzone} · rozbieżności: {zmiany} · "
          f"błędy narzędzi: {bledy} · ostrzeżenia kanonu: {ostrzezenia} · "
          f"nieogłoszone narzędzia: {len(nieogloszone)}")
    if not zapis and zmiany:
        print("Uruchom z --zapisz, aby ujednolicić.")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Synchronizacja warstwy narzedzia z kontraktów Danaco")
    ap.add_argument("--zapisz", action="store_true",
                    help="zastosuj zmiany (domyślnie tylko raport)")
    return synchronizuj(ap.parse_args().zapisz)


if __name__ == "__main__":
    sys.exit(main())
