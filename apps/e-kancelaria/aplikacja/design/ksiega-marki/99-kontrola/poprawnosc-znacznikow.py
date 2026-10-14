# -*- coding: utf-8 -*-
"""Kontrola: dokumenty HTML i pliki SVG parsują się poprawnie, arkusze CSS są zbilansowane.

Poprzednie kontrole pilnują treści (liczby, kontrast, odnośniki). Ta pilnuje
nośnika: czy dokument w ogóle jest dobrze zbudowany. Łapie trzy rzeczy, które
psują stronę cicho — bez błędu w składarce, za to widoczne dopiero w przeglądarce:
uszkodzone kodowanie (znak zastępczy U+FFFD), niedomknięty kluczowy kontener
(html, body, section, table, lista) oraz arkusz CSS z niezbilansowanymi
nawiasami lub niedomkniętym komentarzem, a także plik SVG, który nie jest poprawnym
XML lub nie ma układu współrzędnych (poza arkuszem sprite z ukrytym kontenerem).

Elementy puste HTML i SVG (img, br, path, rect, stop, use, filtry…) nie wymagają
domknięcia i są pomijane; wnętrza <script>/<style> parser HTML pomija sam.
"""
import pathlib, html.parser, re, sys

KORZEN = pathlib.Path(__file__).resolve().parent
KORZEN = KORZEN if (KORZEN / "00-czytaj-to-najpierw").is_dir() else (
    KORZEN.parent if (KORZEN.parent / "00-czytaj-to-najpierw").is_dir() else KORZEN)

PUSTE = {"area","base","br","col","embed","hr","img","input","link","meta","param",
         "source","track","wbr","path","rect","circle","line","polygon","polyline",
         "ellipse","stop","use","image","animate","animatetransform","animatemotion",
         "mpath","fegaussianblur","fecolormatrix","feoffset","femerge","femergenode",
         "feblend","fecomposite","feflood","fefuncr","fefuncg","fefuncb","fefunca",
         "fedropshadow","feturbulence","fedisplacementmap","fecomponenttransfer",
         "fepointlight","fespotlight","fedistantlight"}
KLUCZOWE = ("html","head","body","div","section","main","article","table","ul","ol")


class Kontroler(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stos = []
    def handle_starttag(self, tag, attrs):
        if tag not in PUSTE:
            self.stos.append((tag, self.getpos()[0]))
    def handle_endtag(self, tag):
        if tag in PUSTE:
            return
        for i in range(len(self.stos) - 1, -1, -1):
            if self.stos[i][0] == tag:
                del self.stos[i:]
                return


problemy = []
html_n = css_n = 0
for dok in sorted(KORZEN.rglob("*.html")):
    if "__pycache__" in dok.parts:
        continue
    html_n += 1
    tekst = dok.read_text(encoding="utf-8", errors="replace")
    wzgl = str(dok.relative_to(KORZEN)).replace("\\", "/")
    if "�" in tekst:
        problemy.append((wzgl, "znak zastępczy U+FFFD — uszkodzone kodowanie"))
    k = Kontroler()
    try:
        k.feed(tekst); k.close()
    except Exception as e:
        problemy.append((wzgl, f"parser HTML: {e}")); continue
    otwarte = [s for s in k.stos if s[0] in KLUCZOWE]
    if otwarte:
        problemy.append((wzgl, "niedomknięte: " + ", ".join(f"{t}@{l}" for t, l in otwarte[:5])))

import xml.dom.minidom as _M
svg_n = 0
for s in sorted(KORZEN.rglob("*.svg")):
    if "__pycache__" in s.parts:
        continue
    svg_n += 1
    tekst = s.read_text(encoding="utf-8", errors="replace")
    wzgl = str(s.relative_to(KORZEN)).replace("\\", "/")
    try:
        root = _M.parseString(tekst).documentElement
    except Exception as e:
        problemy.append((wzgl, f"XML: {e}")); continue
    if root.tagName != "svg":
        problemy.append((wzgl, f"korzeń <{root.tagName}>, nie <svg>")); continue
    ma_uklad = bool(root.getAttribute("viewBox") or
                    (root.getAttribute("width") and root.getAttribute("height")))
    # arkusz sprite: ukryty kontener <svg style="display:none"> z <symbol> mającymi własny viewBox
    sprite = ("display:none" in root.getAttribute("style").replace(" ", "")
              and root.getElementsByTagName("symbol"))
    if not ma_uklad and not sprite:
        problemy.append((wzgl, "brak viewBox i wymiarów"))

for c in sorted(KORZEN.rglob("*.css")):
    if "__pycache__" in c.parts:
        continue
    css_n += 1
    t = c.read_text(encoding="utf-8", errors="replace")
    wzgl = str(c.relative_to(KORZEN)).replace("\\", "/")
    bilans = t.count("{") - t.count("}")
    if bilans:
        problemy.append((wzgl, f"nawiasy {{ }} niezbilansowane: {bilans:+d}"))
    if t.count("/*") != t.count("*/"):
        problemy.append((wzgl, "komentarz /* */ niedomknięty"))

print(f"poprawność znaczników · {KORZEN}")
print(f"  dokumentów HTML {html_n}, plików SVG {svg_n}, arkuszy CSS {css_n}")
for d, o in problemy:
    print(f"  ✗ {d} — {o}")
print(f"PODSUMOWANIE: {html_n} HTML, {svg_n} SVG, {css_n} CSS, {len(problemy)} problemów")
sys.exit(1 if problemy else 0)
