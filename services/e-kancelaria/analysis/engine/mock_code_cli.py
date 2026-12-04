# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Mock polecenia `danaco-code-cli` dla testów engine: wiersze poleceń config e-kancelaria/<agent> składane przez prawdziwy
`danaco-code-cli render` na danaco-server (migawki w `testy/polecenia-config`, ścieżki programu i katalogu config jako {PROGRAM}
i {KATALOG}). Migawki odświeża się po zmianie pliku config: `danaco-code-cli command e-kancelaria/<agent>` i podmiana ścieżek.
"""

import os
import stat

KATALOG_MIGAWEK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "testy", "polecenia-config")
AGENTS = ("lexaipro", "pan-paragraf")

SKRYPT = """#!/usr/bin/python3
import os
import sys

a = sys.argv[1:]
if len(a) == 2 and a[0] == "command":
    plik = os.path.join(os.path.dirname(os.path.abspath(__file__)), "polecenia", a[1].replace("/", "__") + ".json")
    if os.path.isfile(plik):
        with open(plik, encoding="utf-8") as f:
            sys.stdout.write(f.read())
        sys.exit(0)
    sys.stderr.write("danaco-code-cli: %s: brak konfiguracji złożonej (danaco-code-cli render %s)\\n" % (a[1], a[1]))
    sys.exit(1)
sys.exit(2)
"""


def zainstaluj(S, korzen: str) -> str:
    """Zakłada w `korzen` magazyn próbny (program, katalogi config, mock polecenia) i kieruje na niego `S.CODE_CLI`."""
    magazyn = os.path.join(korzen, "code-cli")
    program = os.path.join(magazyn, "bin", "claude-produkcja")
    os.makedirs(os.path.dirname(program), exist_ok=True)
    with open(program, "w", encoding="utf-8") as f:
        f.write("#!/bin/sh\nexit 0\n")
    os.chmod(program, 0o755)
    os.makedirs(os.path.join(magazyn, "polecenia"), exist_ok=True)
    for agent in AGENTS:
        katalog = os.path.join(magazyn, "miejsca", "e-kancelaria", agent)
        os.makedirs(katalog, exist_ok=True)
        with open(os.path.join(katalog, "ustawienia.json"), "w", encoding="utf-8") as f:
            f.write("{}\n")
        with open(os.path.join(KATALOG_MIGAWEK, agent + ".json"), encoding="utf-8") as f:
            tresc = f.read().replace("{PROGRAM}", program).replace("{KATALOG}", katalog)
        with open(os.path.join(magazyn, "polecenia", f"e-kancelaria__{agent}.json"), "w", encoding="utf-8") as f:
            f.write(tresc)
    polecenie = os.path.join(magazyn, "danaco-code-cli")
    with open(polecenie, "w", encoding="utf-8") as f:
        f.write(SKRYPT)
    os.chmod(polecenie, os.stat(polecenie).st_mode | stat.S_IXUSR)
    S.CODE_CLI = polecenie
    return magazyn
