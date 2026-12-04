# -*- coding: utf-8 -*-
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Znak bez kafla — jedyna dopuszczona postać sygnetu we wszystkich materiałach.
   Decyzja właściciela marki z 3 września 2026; zastępuje rozdz. 8.3 księgi znaku.
   Barwy dobrane pomiarem: na tle jasnym rama i litera e w złocie 700 (4,20–4,74 : 1),
   na tle ciemnym w złocie 500 (5,31 : 1)."""

RAMA = ("M 11 8 H 53 A 3 3 0 0 1 56 11 V 53 A 3 3 0 0 1 53 56 H 11 "
        "A 3 3 0 0 1 8 53 V 11 A 3 3 0 0 1 11 8 Z")
LITERA_E = ("M7.16 0.42Q4.87 0.42 3.26 -0.53Q1.66 -1.48 0.83 -3.05Q0 -4.62 0 -6.42Q0 -8.5 1.02 -10.2"
 "Q2.05 -11.89 3.85 -12.91Q5.64 -13.94 7.97 -13.94Q10.05 -13.94 11.31 -12.98Q12.56 -12.03 12.56 -9.88"
 "Q12.56 -9.42 12.49 -9.1Q12.42 -8.78 12.17 -8.78H8.78Q8.86 -10.8 8.4 -12.01Q7.94 -13.23 6.63 -13.23"
 "Q5.22 -13.23 4.39 -11.78Q3.56 -10.34 3.56 -7.94Q3.56 -5.89 4.2 -4.41Q4.83 -2.93 6.07 -2.12"
 "Q7.3 -1.31 9.1 -1.31Q10.16 -1.31 10.88 -1.57Q11.61 -1.83 12.49 -2.29Q12.56 -2.36 12.68 -2.22"
 "Q12.81 -2.08 12.74 -1.98Q11.43 -0.67 10.07 -0.12Q8.71 0.42 7.16 0.42ZM2.33 -8.75 2.29 -9.42 10.02 -9.56V-8.78Z")
LITERA_K = ("M0.73 0Q0.66 0 0.66 -0.21Q0.66 -0.42 0.73 -0.42Q1.83 -0.42 2.23 -0.93Q2.64 -1.45 2.64 -2.86"
 "V-20.78Q2.64 -21.98 2.43 -22.53Q2.22 -23.07 1.62 -23.07Q1.12 -23.07 0.28 -22.69Q0.17 -22.65 0.06 -22.86"
 "Q-0.04 -23.07 0.03 -23.11L5.18 -25.54Q5.28 -25.58 5.36 -25.58Q5.53 -25.58 5.73 -25.42Q5.92 -25.26 5.92 -25.12"
 "V-2.86Q5.92 -1.45 6.33 -0.93Q6.73 -0.42 7.83 -0.42Q7.97 -0.42 7.97 -0.21Q7.97 0 7.83 0Q7.12 0 6.22 -0.04"
 "Q5.32 -0.07 4.3 -0.07Q3.27 -0.07 2.36 -0.04Q1.44 0 0.73 0ZM9.62 0Q9.52 0 9.52 -0.21Q9.52 -0.42 9.62 -0.42"
 "Q10.58 -0.42 10.82 -0.85Q11.07 -1.27 10.61 -1.87L6.34 -7.34L8.74 -9.17L13.68 -2.86Q14.7 -1.55 15.64 -0.99"
 "Q16.57 -0.42 17.53 -0.42Q17.63 -0.42 17.63 -0.21Q17.63 0 17.53 0Q16.82 0 15.9 -0.04Q14.99 -0.07 13.96 -0.07"
 "Q12.55 -0.07 11.51 -0.04Q10.47 0 9.62 0ZM4.65 -5.26 4.44 -5.82 9.2 -10.41Q10.19 -11.32 10.1 -12.26"
 "Q10.01 -13.19 8.78 -13.19Q8.71 -13.19 8.71 -13.41Q8.71 -13.62 8.78 -13.62Q9.69 -13.62 10.63 -13.58"
 "Q11.56 -13.55 13.15 -13.55Q14.6 -13.55 15.46 -13.58Q16.33 -13.62 17.1 -13.62Q17.21 -13.62 17.21 -13.41"
 "Q17.21 -13.19 17.1 -13.19Q16.22 -13.19 15 -12.89Q13.79 -12.59 12.52 -11.94Q11.25 -11.29 10.12 -10.23Z")

BARWY = {
    "jasne":  {"akcent": "#8C6F2D", "litera": "#1A4D2E"},   # 4,74 / 4,20 / 4,43 : 1
    "ciemne": {"akcent": "#AE8A38", "litera": "#F3F1EB"},   # 5,31 : 1 na #0C1F14
    "mono-czarny": {"akcent": "#000000", "litera": "#000000"},
    "mono-bialy":  {"akcent": "#FFFFFF", "litera": "#FFFFFF"},
}

def sygnet(rozmiar=64, tlo="jasne", styl="", atrybuty=""):
    """Sygnet bez kafla. Pole 4 4 56 56 — obrys ramy, bez marginesu kafla."""
    b = BARWY[tlo]
    st = f' style="{styl}"' if styl else ""
    wym = f' width="{rozmiar}" height="{rozmiar}"' if rozmiar else ""
    return (f'<svg viewBox="4 4 56 56"{wym}{st} aria-hidden="true"{atrybuty}>'
            f'<path d="{RAMA}" fill="none" stroke="{b["akcent"]}" stroke-width="2.2" stroke-linejoin="round"/>'
            f'<path transform="translate(17.00,44.58)" d="{LITERA_E}" fill="{b["akcent"]}"/>'
            f'<path transform="translate(29.36,44.58)" d="{LITERA_K}" fill="{b["litera"]}"/></svg>')

if __name__ == "__main__":
    import pathlib
    for t in ("jasne", "ciemne", "mono-czarny", "mono-bialy"):
        pathlib.Path(f"znak-bez-kafla-{t}.svg").write_text(
            sygnet(64, t).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1), encoding="utf-8")
    print("wytworzone warianty:", ", ".join(BARWY))
