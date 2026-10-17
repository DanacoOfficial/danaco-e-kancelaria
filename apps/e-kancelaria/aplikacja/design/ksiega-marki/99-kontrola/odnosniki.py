# -*- coding: utf-8 -*-
"""Kontrola: każde odwołanie lokalne w dokumentach trafia w istniejący plik.

Kontrola scalenia sprawdza odwołania w chwili składania wydania; ta kontrola patrzy na
złożony pakiet od strony czytelnika — tak, jak przeglądarka rozwiąże każdy
href, src i url() względem pliku, w którym leży. Łapie to, czego składarka nie
zobaczy: obraz skopiowany bez aktualizacji ścieżki, arkusz przeniesiony do
innego działu, załącznik, którego nazwa rozjechała się z odwołaniem.

Pomijane są zasoby zewnętrzne (http, data:), kotwice w dokumencie (#id) oraz
serwery malowania SVG url(#id) — także zapisane z kodowaniem procentowym
(%23id), bo tak zapisuje je część generatorów w atrybucie filter/fill.
"""
import re, pathlib, sys, urllib.parse

KORZEN = pathlib.Path(__file__).resolve().parent
KORZEN = KORZEN if (KORZEN / "00-czytaj-to-najpierw").is_dir() else (
    KORZEN.parent if (KORZEN.parent / "00-czytaj-to-najpierw").is_dir() else KORZEN)
SKRYPT = re.compile(r'<script\b[^>]*>.*?</script>', re.I | re.S)
WZORY = [re.compile(r'(?:href|src)\s*=\s*["\']([^"\']+)["\']', re.I),
         re.compile(r'url\(\s*["\']?([^"\')]+?)["\']?\s*\)', re.I)]
ZEWN = ("http://", "https://", "data:", "mailto:", "tel:", "javascript:")

sprawdzonych = 0
martwe = []
for dok in sorted(KORZEN.rglob("*")):
    if dok.suffix.lower() not in (".html", ".css") or "__pycache__" in dok.parts:
        continue
    tekst = dok.read_text(encoding="utf-8", errors="replace")
    if dok.suffix.lower() == ".html":
        tekst = SKRYPT.sub("", tekst)
    for wzor in WZORY:
        for m in wzor.finditer(tekst):
            cel = urllib.parse.unquote(m.group(1).strip())
            if cel.startswith("#") or cel.startswith("{"):     # kotwica / szablon
                continue
            cel = cel.split("#", 1)[0].split("?", 1)[0]
            if not cel or cel.startswith(ZEWN):
                continue
            sprawdzonych += 1
            if not (dok.parent / cel).resolve().exists():
                martwe.append((str(dok.relative_to(KORZEN)).replace("\\", "/"), cel))

print(f"odwołania lokalne w dokumentach · {KORZEN}")
for d, c in martwe:
    print(f"  ✗ {d}  →  {c}")
print(f"PODSUMOWANIE: {sprawdzonych} odwołań lokalnych, {len(martwe)} martwych")
sys.exit(1 if martwe else 0)
