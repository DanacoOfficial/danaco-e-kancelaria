#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoSprawdzSpojnosc — jednokomendowa bramka spójności pakietu (D / release-readiness)
=======================================================================================

Problem: liczby kanoniczne (narzędzia, agenci, moduły, foldery skilli) pojawiają się
w wielu dokumentach i przy aktywnej edycji szybko się rozjeżdżają z kodem. Manifest
LEX i bloki kontraktowe skilli też potrafią zadryfować. Ten skrypt jest JEDNĄ komendą,
która mówi „czy pakiet jest wewnętrznie spójny" — i wyprowadza kanon **z kodu**
(introspekcja serwera + rejestru agentów + kontraktów), więc sam się nie starzeje.

Co sprawdza (każde uchybienie → kod wyjścia 1):
  1. KANON ↔ DOKUMENTY — czy bieżące dokumenty produktowe cytują właściwe liczby
     (narzędzia / agenci-komponenty / foldery skilli). Dokumenty historyczne
     (CHANGELOG, AUDYT_*, archiwum/, bloki generowane, danaco-lex/) są POMIJANE.
  2. INTEGRALNOŚĆ SUBSTRATU — `danaco-lex/verify_lex.py --zakres kod_dane` (kod + lex.db;
     proza .md nie jest bramką — patrz tamtejszy docstring).
  3. DRYF BLOKÓW SKILLI — `skrypty/generuj_instrukcje.py --sprawdz` (kontrakt == instrukcja).
  4. (opcjonalnie, --testy) pełny `pytest` — asercje testów kodują kanon (np. 64 narzędzia).

Użycie:
    python3 skrypty/sprawdz_spojnosc.py              # bramki 1–3 (szybkie, bez pytest)
    python3 skrypty/sprawdz_spojnosc.py --testy      # + pełny pytest (bramka CI)
    python3 skrypty/sprawdz_spojnosc.py --kanon       # tylko wypisz kanon z kodu i wyjdź
"""
from __future__ import annotations

import argparse
import asyncio
import importlib.util
import re
import subprocess
import sys
from pathlib import Path

# Wymuszenie UTF-8 na wyjsciu — raport zawiera znaki spoza cp1250 (✓ ✗ · ↳ §).
# Bez tego skrypt wywala sie UnicodeEncodeError na konsoli Windows (cp1250).
for _strumien in (sys.stdout, sys.stderr):
    try:
        _strumien.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    except (AttributeError, ValueError):
        pass

_TU = Path(__file__).resolve()
_LEXAI = _TU.parents[1]
_KORZEN = _TU.parents[2]
sys.path.insert(0, str(_LEXAI))

# Dokumenty „stanu bieżącego" — muszą zgadzać się z kanonem.
# CHANGELOG (historia), AUDYT_* (logi), archiwum/ (zarchiwizowane) są świadomie pominięte.
_DOKI_STANU = ["README.md", "SKILL.md", "INSTALACJA.md", "GLOSARIUSZ.md",
               "LICENCJA.md", "METODYKA.md", "DOKUMENTACJA.md",
               "ARCHITEKTURA_AGENTOWA.md", "BEZPIECZENSTWO.md"]


def kanon_z_kodu() -> dict:
    """Wyprowadza liczby kanoniczne wprost z kodu — bez hardkodu, więc bez starzenia."""
    from danaco_agenci import rejestr_agentow as RA
    from danaco_kontrakty import kontrakty as K

    s = importlib.util.spec_from_file_location("srv", _LEXAI / "server.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    narzedzia = len(asyncio.run(m._zbuduj_serwer().list_tools()))

    foldery = len([d for d in (_KORZEN / "skills").iterdir() if d.is_dir()])
    return {
        "narzedzia": narzedzia,
        "agenci": len(RA.wszyscy()),
        "komponenty": len(RA.wszystkie_komponenty()),
        "moduly": len(K.MODUL_SKILLE),
        "etapy": len(K.KONTRAKTY),
        # Warstwy skilli: komponentowe (1:1 z rejestrem agentów) + zbiorcze
        # („widoczne drzwi" Start–Renewal — MODULY_ZBIORCZE; P-1 skasował 10 `etap-*`,
        # ich rolę przejęło 7 modułów) = wszystkie foldery.
        "skille_komponentowe": len(RA.wszyscy()),
        "skille_etapowe": len(K.MODULY_ZBIORCZE),
        "foldery_skilli": foldery,
    }


# Wzorce: (etykieta, regex z grupą liczby, klucz kanonu do porównania)
_WZORCE = [
    ("tabela: Narzędzia serwera", re.compile(r"\|\s*Narzędzia serwera\s*\|\s*(\d+)"), "narzedzia"),
    ("proza: N narzędzi",         re.compile(r"(\d+)\s+narzędz"),                      "narzedzia"),
    # nagłówek §4 SKILL.md — to tu siedział dryf 68/71 wykryty recenzją 2026-06-10
    ("nagłówek: Katalog narzędzi serwera (N)",
     re.compile(r"Katalog narzędzi serwera \((\d+)\)"),                                "narzedzia"),
    ("tabela: Komponenty",        re.compile(r"\|\s*Komponenty funkcjonalne\s*\|\s*(\d+)"), "komponenty"),
    ("proza: N komponentów",      re.compile(r"(\d+)\s+komponent[óo]w"),               "komponenty"),
    ("proza: N agentów",          re.compile(r"(\d+)\s+(?:wyspecjalizowanych\s+tożsamości|agent[óo]w)"), "agenci"),
    # luźniejsza fleksja: „32 foldery komponentowe", „32 folderów komponentowych", „32 skille komponentowe"
    ("proza: N folderów/skilli komponentowych",
     re.compile(r"(\d+)\s+(?:folder\w*\s+komponentow\w*|skill\w*\s+komponentow\w*)"),  "skille_komponentowe"),
    # warstwa etapowa: „10 skilli etapowych", „10 skillach etapowych"
    ("proza: N skilli etapowych",
     re.compile(r"(\d+)\s+skill\w*\s+etapow\w*"),                                      "skille_etapowe"),
    # suma warstw: „42 foldery skilli", „42 folderów skilli"
    ("proza: N folderów skilli (łącznie)",
     re.compile(r"(\d+)\s+folder\w*\s+skilli"),                                        "foldery_skilli"),
]


def sprawdz_doki(kanon: dict) -> list[str]:
    """Skanuje dokumenty stanu bieżącego; zwraca listę rozbieżności (plik:wiersz)."""
    problemy = []
    for nazwa in _DOKI_STANU:
        p = _KORZEN / nazwa
        if not p.exists():
            continue
        for nr, linia in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
            for etk, rx, klucz in _WZORCE:
                for mm in rx.finditer(linia):
                    val = int(mm.group(1))
                    if val != kanon[klucz]:
                        problemy.append(
                            f"{nazwa}:{nr}  [{etk}] = {val}, kanon[{klucz}] = {kanon[klucz]}"
                            f"  ↳ {linia.strip()[:90]}")
    return problemy


def _uruchom(opis: str, args: list[str], cwd: Path) -> tuple[bool, str]:
    import os
    env = {**os.environ, "PYTHONIOENCODING": "utf-8"}   # dziecko emituje UTF-8 do pipe'a
    r = subprocess.run([sys.executable, *args], cwd=str(cwd), env=env,
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r.returncode == 0, (r.stdout or "") + (r.stderr or "")


def main() -> int:
    ap = argparse.ArgumentParser(description="Bramka spójności pakietu Danaco Core CRS")
    ap.add_argument("--testy", action="store_true", help="dołącz pełny pytest")
    ap.add_argument("--kanon", action="store_true", help="wypisz kanon z kodu i zakończ")
    a = ap.parse_args()

    kanon = kanon_z_kodu()
    print("KANON (z kodu):", " · ".join(f"{k}={v}" for k, v in kanon.items()))
    if a.kanon:
        return 0

    ok = True

    # 1. Kanon ↔ dokumenty
    rozjazdy = sprawdz_doki(kanon)
    if rozjazdy:
        ok = False
        print(f"\n[1] DRYF DOKUMENTÓW ({len(rozjazdy)}):")
        for r in rozjazdy:
            print("  ✗ " + r)
    else:
        print("[1] Dokumenty stanu bieżącego zgodne z kanonem ✓")

    # 2. Integralność substratu LEX (kod + lex.db). Baza jest dostarczana OSOBNO
    # (poza gitem — limit GitHub 100 MB/plik): na checkoucie bez bazy krok jest
    # POMIJANY z jawnym ostrzeżeniem (czysty checkout / CI nie może być trwale
    # czerwony przez artefakt spoza repo); z bazą — bramkuje jak dotychczas.
    if not (_KORZEN / "danaco-lex" / "lex.db").exists():
        print("[2] Integralność LEX (kod_dane): POMINIĘTO — brak lex.db "
              "(dostarczana osobno, zob. INSTALACJA.md §2.1)")
    else:
        g_ok, g_out = _uruchom("verify_lex", ["verify_lex.py", "--zakres", "kod_dane"],
                               _KORZEN / "danaco-lex")
        print(f"[2] Integralność LEX (kod_dane): {'✓' if g_ok else '✗'}  {g_out.strip().splitlines()[0] if g_out.strip() else ''}")
        ok &= g_ok

    # 3. Dryf bloków kontraktowych skilli
    s_ok, s_out = _uruchom("generuj_instrukcje", ["skrypty/generuj_instrukcje.py", "--sprawdz"], _LEXAI)
    print(f"[3] Bloki skilli (generator --sprawdz): {'✓' if s_ok else '✗'}  {s_out.strip().splitlines()[-1] if s_out.strip() else ''}")
    ok &= s_ok

    # 3b. Dryf warstwy agentowej pluginu (agents/ generowane z rejestru + kontraktów)
    a_ok, a_out = _uruchom("generuj_agentow", ["skrypty/generuj_agentow.py", "--sprawdz"], _LEXAI)
    print(f"[3b] Agenci pluginu (generator --sprawdz): {'✓' if a_ok else '✗'}  {a_out.strip().splitlines()[0] if a_out.strip() else ''}")
    ok &= a_ok

    # 3c. Dryf MODUŁÓW ZBIORCZYCH Start–Renewal (skills/<modul>/ generowane z
    #     MODULY_ZBIORCZE; P-1 skasował 10 `etap-*`).
    e_ok, e_out = _uruchom("generuj_etapy", ["skrypty/generuj_etapy.py", "--sprawdz"], _LEXAI)
    print(f"[3c] Moduły zbiorcze (generator --sprawdz): {'✓' if e_ok else '✗'}  {e_out.strip().splitlines()[0] if e_out.strip() else ''}")
    ok &= e_ok

    # 3d. Suma warstw skilli: każdy folder w skills/ należy do dokładnie jednej
    #     warstwy (komponentowa 1:1 z rejestrem albo zbiorcza z MODULY_ZBIORCZE) —
    #     folder-sierota to błąd struktury, nie nowa funkcja.
    if kanon["foldery_skilli"] != kanon["skille_komponentowe"] + kanon["skille_etapowe"]:
        print(f"[3d] Suma warstw skilli: ✗ foldery={kanon['foldery_skilli']} ≠ "
              f"komponentowe({kanon['skille_komponentowe']}) + etapowe({kanon['skille_etapowe']})")
        ok = False
    else:
        print(f"[3d] Suma warstw skilli: ✓ {kanon['skille_komponentowe']} komponentowych "
              f"+ {kanon['skille_etapowe']} etapowych = {kanon['foldery_skilli']} folderów")

    # 4. LICZBA TESTÓW ↔ dokumenty — deterministyczna bramka. Kanonem jest liczba
    #    ZEBRANYCH przypadków (`pytest --collect-only`): nie zależy od środowiska
    #    (lex.db/OCR/LibreOffice/SDK MCP), w przeciwieństwie do „passed/skipped".
    #    Dokument prawniczy musi mieć liczby nudno spójne — dlatego rozjazd GATUJE.
    # uwaga: `--co -q` UCINA linię „N tests collected" — collect bez -q (tree + summary).
    c_ok, c_out = _uruchom("collect", ["-m", "pytest", "danaco-lexai-pro/testy", "--co"], _KORZEN)
    mcol = re.search(r"(\d+)\s+tests?\s+collected", c_out)
    if not mcol:
        print("[4] Liczba testów (zebrane): ✗ nie udało się policzyć (collect-only)")
        ok = False
    else:
        zebrane = int(mcol.group(1))
        # Dopasowanie tolerancyjne fleksyjnie: „N przypadków testowych", „N testów"
        # (z opcjonalnym „zielone/zielonych"); NIE łapie „N plików testów" (inny rdzeń).
        rx_test = re.compile(r"(\d+)\s+(?:zielone\s+|zielonych\s+)?"
                             r"(?:przypadk\w*\s+testow\w*|testów\b)")
        doki_testy = list(_DOKI_STANU) + ["danaco-lexai-pro/testy/README.md"]
        rozjazdy_t = []
        for nazwa in doki_testy:
            p = _KORZEN / nazwa
            if not p.exists():
                continue
            for nr, linia in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
                if "plików test" in linia.replace("ó", "o"):  # pomiń „N plików testów"
                    linia_skan = re.sub(r"\d+\s+plik\w*\s+testow\w*", "", linia)
                else:
                    linia_skan = linia
                for mm in rx_test.finditer(linia_skan):
                    if int(mm.group(1)) != zebrane:
                        rozjazdy_t.append(f"{nazwa}:{nr}  cytuje {mm.group(1)}, "
                                          f"zebrane = {zebrane}  ↳ {linia.strip()[:80]}")
        if rozjazdy_t:
            ok = False
            print(f"[4] Liczba testów (zebrane = {zebrane}): ✗ DRYF ({len(rozjazdy_t)}):")
            for r in rozjazdy_t:
                print("  ✗ " + r)
        else:
            print(f"[4] Liczba testów (zebrane = {zebrane}): ✓ dokumenty zgodne")

    # 5. (opcjonalnie) pełny pytest — wykonanie (passed/skipped zależy od środowiska)
    if a.testy:
        t_ok, t_out = _uruchom("pytest", ["-m", "pytest"], _LEXAI)
        msum = re.search(r"(\d+)\s+passed(?:.*?(\d+)\s+skipped)?", t_out)
        podsum = msum.group(0) if msum else (t_out.strip().splitlines()[-1] if t_out.strip() else "")
        print(f"[5] pytest: {'✓' if t_ok else '✗'}  {podsum}")
        ok &= t_ok

    print("\n" + ("WYNIK: SPÓJNY ✓" if ok else "WYNIK: ROZJAZD — wymaga naprawy ✗"))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
