# -*- coding: utf-8 -*-
"""Kontrola: warianty kolorystyczne znaku mają identyczną geometrię.

Znak jest wydany w kilku wariantach barwnych (jasny, ciemny, mono bialy, mono
czarny) w kilku miejscach pakietu. Wariant to ta sama litera w innym kolorze —
nigdy inny rysunek. Rozjazd geometrii między wariantami to typowy, cichy błąd:
ktoś poprawia jeden plik i zapomina o reszcie, a znak zaczyna wyglądać inaczej
zależnie od tła. Kontrola porównuje geometrię (ścieżki d, viewBox, zestaw
kształtów) wewnątrz każdej grupy wariantów i pomija atrybuty barwne.

Grupy rozpoznaje po nazwie: pliki różniące się tylko końcówką wariantu
(-jasne / -ciemne / -mono-bialy / -mono-czarny) należą do jednej grupy.
"""
import re, pathlib, sys
from collections import defaultdict

K = pathlib.Path(__file__).resolve().parent
KORZEN = K if (K / "00-czytaj-to-najpierw").is_dir() else (
    K.parent if (K.parent / "00-czytaj-to-najpierw").is_dir() else K)

WARIANTY = ("-jasne", "-ciemne", "-mono-bialy", "-mono-czarny")

def klucz_grupy(nazwa):
    for w in WARIANTY:
        if nazwa.endswith(w + ".svg"):
            return nazwa[: -len(w + ".svg")]
    return None

def geometria(p):
    t = p.read_text(encoding="utf-8")
    d = tuple(re.findall(r'\bd="([^"]+)"', t))
    v = tuple(re.findall(r'viewBox="([^"]+)"', t))
    ksztalty = tuple(re.findall(r'<(rect|circle|path|polygon|line|ellipse)\b', t))
    return (d, v, ksztalty)

grupy = defaultdict(list)
for p in sorted(KORZEN.rglob("*.svg")):
    if "__pycache__" in p.parts:
        continue
    k = klucz_grupy(p.name)
    if k:
        grupy[(str(p.parent), k)].append(p)

problemy = []
sprawdzonych_grup = 0
for (kat, k), pliki in sorted(grupy.items()):
    if len(pliki) < 2:
        continue
    sprawdzonych_grup += 1
    wzor = geometria(pliki[0])
    for p in pliki[1:]:
        if geometria(p) != wzor:
            problemy.append((str(p.relative_to(KORZEN)).replace("\\", "/"),
                             str(pliki[0].relative_to(KORZEN)).replace("\\", "/")))

print(f"warianty znaku · {KORZEN}")
print(f"  grup wariantów: {sprawdzonych_grup}")
for p, wzor in problemy:
    print(f"  ✗ {p} — geometria różna od {wzor}")
print(f"PODSUMOWANIE: {sprawdzonych_grup} grup, {len(problemy)} rozjechanych wariantów")
sys.exit(1 if problemy else 0)
