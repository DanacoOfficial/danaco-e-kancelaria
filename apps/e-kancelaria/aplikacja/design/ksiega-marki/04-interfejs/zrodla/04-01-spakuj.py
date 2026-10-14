# -*- coding: utf-8 -*-
"""Składa samodzielny podgląd prymitywów w jeden plik.

Powód: podgląd musi dać się otworzyć bez serwera i bez sieci, ale nie może być
kopią odklejoną od źródeł. Ten skrypt bierze podglad/index.html, wstawia w miejsce
odnośników treść arkusza tokenów i skompilowanych modułów, i zamienia zapis modułowy
na zwykły skrypt. Dzięki temu przebudowa tokenów albo komponentu przechodzi do
samodzielnego pliku bez ręcznego kopiowania.
"""
import pathlib, re, subprocess, sys

K = pathlib.Path(__file__).parent
POD = K / "podglad"

# 1. skompiluj komponenty i uzupełnij ścieżki
subprocess.run([sys.executable, str(K / "buduj_podglad.py")], check=True, cwd=K)

# 2. odśwież arkusz tokenów w podglądzie
zrodlo_tokenow = K.parent / "tokeny" / "tokeny.css"
(POD / "tokeny.css").write_text(zrodlo_tokenow.read_text(encoding="utf-8"), encoding="utf-8")

dok = (POD / "index.html").read_text(encoding="utf-8")

# 3. arkusz tokenów w miejsce odnośnika
dok = dok.replace('<link rel="stylesheet" href="tokeny.css">',
                  "<style>\n" + (POD / "tokeny.css").read_text(encoding="utf-8") + "\n</style>")

# 4. skrypty dostawcy w miejsce odnośników
def wstaw_skrypt(m):
    sciezka = POD / m.group(1)
    if not sciezka.exists():
        return m.group(0)
    return "<script>\n" + sciezka.read_text(encoding="utf-8") + "\n</script>"

dok = re.sub(r'<script src="((?:vendor|js)/[^"]+)"></script>', wstaw_skrypt, dok)

# 5. moduły komponentów: import → nazwy z globalnego Reacta, export → wspólny obiekt
moduly = ["Button", "Card", "Badge", "FileDrop", "CaseCard", "LegalCite"]
HAKI = ["forwardRef", "useState", "useEffect", "useCallback", "useRef", "useId",
        "useMemo", "Fragment", "createElement"]
sklejone = [
    "window.__prym = {};",
    "const React = window.React;",
    "const { " + ", ".join(HAKI) + " } = React;",
    "const Fragment_ = React.Fragment;",
    "function jsx(t, p, k) { const o = p || {}; const { children, ...r } = o;",
    "  return React.createElement(t, k === undefined ? r : Object.assign({}, r, {key: k}), children); }",
    "const jsxs = jsx;",
    # tsc importuje pod aliasami _jsx/_jsxs/_Fragment — po usunięciu importów
    # te nazwy muszą istnieć w zasięgu
    "const _jsx = jsx, _jsxs = jsx, _Fragment = React.Fragment;",
]
for nazwa in moduly:
    plik = POD / "js" / f"{nazwa}.js"
    if not plik.exists():
        continue
    tresc = plik.read_text(encoding="utf-8")
    # import znika: wszystkie potrzebne nazwy są już w zasięgu
    tresc = re.sub(r'^\s*import[^;\n]*;?\s*$', '', tresc, flags=re.M)
    tresc = re.sub(r'^export\s+', '', tresc, flags=re.M)
    sklejone.append(
        f"// ── {nazwa} ──\n(function(){{\n{tresc}\nwindow.__prym.{nazwa} = {nazwa};\n}})();")

blok = "<script>\n" + "\n".join(sklejone) + "\n</script>"

m = re.search(r'<script type="importmap">.*?</script>', dok, re.S)
if m:
    dok = dok.replace(m.group(0), blok)
m = re.search(r'<script type="module">(.*?)</script>', dok, re.S)
if m:
    cialo = m.group(1)
    cialo = re.sub(r'^\s*import\s*\{\s*(\w+)\s*\}[^\n]*$',
                   lambda x: f"const {x.group(1)} = window.__prym.{x.group(1)};", cialo, flags=re.M)
    dok = dok.replace(m.group(0), "<script>\n" + cialo + "\n</script>")

(K / "prymitywy-podglad.html").write_text(dok, encoding="utf-8")
print(f"prymitywy-podglad.html złożony · {len(dok) // 1024} kB")
