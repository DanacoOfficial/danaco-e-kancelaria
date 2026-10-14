# -*- coding: utf-8 -*-
"""Kompilacja komponentow do podgladu. Zrodlo pozostaje idiomatyczne dla Next.js
   (import bez rozszerzenia); przegladarka wymaga pelnej sciezki, wiec dopisujemy ja tutaj."""
import re, subprocess, pathlib, sys

subprocess.run(["npx", "tsc", "-p", "tsconfig.build.json"], check=True)
zmienione = 0
for p in pathlib.Path("podglad/js").glob("*.js"):
    s = p.read_text(encoding="utf-8")
    nowy = re.sub(r'(from\s+"\./[A-Za-z0-9_-]+)"', r'\1.js"', s)
    if nowy != s:
        p.write_text(nowy, encoding="utf-8")
        zmienione += 1
print(f"skompilowano; sciezek uzupelnionych o rozszerzenie: {zmienione}")
