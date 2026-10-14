# -*- coding: utf-8 -*-
"""Kontrola: dwie postacie systemu tokenów — JSON i CSS — mówią to samo.

Pakiet wydaje tokeny w dwóch reprezentacjach: tokeny.json (drzewo warstw
prymityw → semantyka → komponent) i tokeny.css (płaskie deklaracje custom
properties). Obie opisują ten sam system i muszą się zgadzać co do wartości.
Kontrola kopii pilnuje, że kopie arkusza w makietach są zgodne z kanonem; ta
pilnuje czegoś innego — że kanon JSON i kanon CSS nie rozjechały się między sobą.

Reguła zgodności:
  • liść prymitywny (wartość literalna, np. #1A4D2E) — CSS musi mieć identyczną
    deklarację tej samej nazwy tokenu;
  • liść referencyjny w semantyce/komponencie — ścieżka JSON „a.b" odpowiada
    zapisowi CSS „var(--a-b)"; obie muszą wskazać ten sam token.

Nazwa tokenu z JSON: ścieżka bez segmentu warstwy, złączona łącznikami, z „--".
"""
import json, re, pathlib, sys

K = pathlib.Path(__file__).resolve().parent
KORZEN = K if (K / "00-czytaj-to-najpierw").is_dir() else (
    K.parent if (K.parent / "00-czytaj-to-najpierw").is_dir() else K)

def znajdz(nazwa):
    for p in KORZEN.rglob(nazwa):
        if "__pycache__" not in p.parts:
            return p
    return None

pj = znajdz("tokeny.json")
pc = znajdz("tokeny.css")
if not pj or not pc:
    print("PODSUMOWANIE: nie znaleziono tokeny.json lub tokeny.css")
    sys.exit(0)

tj = json.loads(pj.read_text(encoding="utf-8"))
css = dict((k, v.strip()) for k, v in
           re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', pc.read_text(encoding="utf-8")))
WARSTWY = {"prymityw", "semantyka", "komponent"}

def lisce(o, sc, out):
    if isinstance(o, dict):
        for k, v in o.items():
            lisce(v, sc + [k], out)
    else:
        out.append((sc, str(o)))
wszystkie = []
lisce(tj, [], wszystkie)

def na_token(sc):
    seg = sc[1:] if sc and sc[0] in WARSTWY else sc
    return "--" + "-".join(seg)

brak, rozne = [], []
for sc, war in wszystkie:
    tok = na_token(sc)
    if tok not in css:
        brak.append((".".join(sc), tok)); continue
    c = css[tok].replace(" ", "")
    if c == war.replace(" ", ""):                       # prymityw literalny
        continue
    oczek = ("var(--" + war.replace(".", "-") + ")").replace(" ", "")
    if c != oczek:                                       # referencja
        rozne.append((tok, war, css[tok]))

print(f"zgodność tokenów JSON ↔ CSS · {KORZEN}")
print(f"  liści w JSON {len(wszystkie)}, deklaracji w CSS {len(css)}")
for s, t in brak:
    print(f"  ✗ {s} — brak w CSS tokenu {t}")
for t, j, c in rozne:
    print(f"  ✗ {t} — JSON {j!r} ≠ CSS {c!r}")
print(f"PODSUMOWANIE: {len(wszystkie)} liści, {len(brak)} bez odpowiednika, {len(rozne)} rozbieżnych wartości")
sys.exit(1 if brak or rozne else 0)
