# -*- coding: utf-8 -*-
"""Kontrola: kazdy token uzyty w komponencie musi istniec w warstwie tokenow."""
import re, json, pathlib, sys

tok = json.load(open("tokeny.json", encoding="utf-8"))
znane = set()
for grupa, wart in tok["prymityw"].items():
    znane |= {f"--{grupa}-{st}" for st in wart}
znane |= {f"--{n}" for n in tok["semantyka"]}
znane |= {f"--{n}" for n in tok["komponent"]}

uzyte = {}
for p in sorted(pathlib.Path("ui").glob("*.tsx")):
    for m in re.findall(r"var\((--[a-z0-9-]+)\)", p.read_text(encoding="utf-8")):
        uzyte.setdefault(m, set()).add(p.name)

brakujace = {t: sorted(pl) for t, pl in uzyte.items() if t not in znane}
print(f"tokenow w warstwach: {len(znane)} · uzytych w komponentach: {len(uzyte)}")
if brakujace:
    print(f"\nBRAK W WARSTWIE TOKENOW — {len(brakujace)}:")
    for t, pl in sorted(brakujace.items()):
        print(f"  {t:34} ← {', '.join(pl)}")
    sys.exit(1)
print("wszystkie tokeny rozwiazane")
