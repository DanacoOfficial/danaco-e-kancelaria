#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""context check agentów engine: co faktycznie trafia do modelu każdego agenta.

Ładuje `server.py` (domyślnie z tego katalogu), uruchamia bieg każdego agenta tą samą funkcją
co produkcja (`uruchom_asystenta`, `_bieg_cli`), w tej samej sandbox bwrap
i z tym samym poleceniem CLI, ale z `ANTHROPIC_BASE_URL` skierowanym na lokalną mock Messages
API (`atrapa_api.py` z danaco-code-cli-config). Mock zapisuje żądania, a skrypt sprawdza w nich
znaczniki obcych treści: zarządzanego CLAUDE.md serwera, CLAUDE.md katalogów, hooków serwera
i promptów pozostałych agentów.

Użycie:
  python3 context_check.py [--serwer PLIK] [--agent NAZWA ...] [--wynik KATALOG] [--json]

Kod wyjścia 0 — żaden agent nie ma obcej treści i każdy ma własny prompt; 1 — przeciek; 2 — błąd próby.
Bez poświadczeń: CLI dostaje napis `mock-nie-sekret`, a sieć tylko 127.0.0.1.
Wiersz polecenia każdego agenta pochodzi z jego config Code CLI (`danaco-code-cli command e-kancelaria/<agent>`), więc config muszą być
złożone, a próbę uruchamia konto z dostępem do katalogu config (root albo `ekancelaria-analysis-service`); inne polecenie ustawia `ENGINE_CODE_CLI`.
"""
from __future__ import annotations

import argparse
import contextlib
import glob
import importlib.util
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
from unittest import mock

TU = os.path.dirname(os.path.abspath(__file__))
MOCK = (
    os.environ.get("MOCK_API", ""),
    "/danaco-server/danaco-config/danaco-code-cli-config/skills/scripts/atrapa_api.py",
    "/danaco-nexus/danaco-config/danaco-code-cli-config/skills/scripts/atrapa_api.py",
)
# Próby: dwa tryby agenta pan-paragraf (czat, wyszukiwanie; osobne prompty) i agent lexaipro (analiza).
AGENTS = ("pan-paragraf-czat", "pan-paragraf-wyszukiwanie", "lexaipro")

# Znaczniki treści spoza agent_config agenta (pierwsze wiersze plików warstwy serwera).
OBCE = {
    "zarządzany CLAUDE.md serwera": "Zasady serwera danaco-server",
    "CLAUDE.md /danaco-server/danaco-projects": "danaco-server - zasady dla sesji Claude",
    "CLAUDE.md katalogu pracy engine": "Katalog pracy engine e-kancelaria.app",
    "hook języka serwera": "Wymóg właściciela serwera",
    "hook przypomnienia serwera": "Przypomnienie właściciela",
    "skille wbudowane Claude Code": "- update-config: Use this skill",
    "atrybucja commitów Claude Code": "Co-Authored-By",
    "kod engine (server.py)": "def polecenie_w_sandbox(",
}


def znacznik_promptu(sciezka: str) -> str:
    """Pierwszy niepusty wiersz pliku (bez znaków nagłówka) — rozpoznaje prompt w żądaniu."""
    with open(sciezka, encoding="utf-8") as f:
        for wiersz in f:
            wiersz = wiersz.strip().lstrip("#").strip()
            if len(wiersz) >= 20:
                return wiersz[:80]
    return ""


def wolny_port() -> int:
    with socket.socket() as gniazdo:
        gniazdo.bind(("127.0.0.1", 0))
        return gniazdo.getsockname()[1]


def zaladuj_serwer(sciezka: str, baza: str):
    katalogi = {k: os.path.join(baza, k) for k in ("profil", "praca", "crs", "dane", "przebiegi", "wyniki", "akta")}
    for k in katalogi.values():
        os.makedirs(k, exist_ok=True)
    mcp = os.path.join(baza, "mcp.json")
    with open(mcp, "w", encoding="utf-8") as f:
        json.dump({"mcpServers": {"lex-baza-prawa": {"type": "http", "url": "http://127.0.0.1:9/mcp"}}}, f)
    with open(os.path.join(katalogi["praca"], "CLAUDE.md"), "w", encoding="utf-8") as f:
        f.write("# Katalog pracy engine e-kancelaria.app\n\nTreść próbna katalogu pracy.\n")
    srodowisko = {
        "PATH": "/usr/local/bin:/usr/bin:/bin", "LANG": "C.UTF-8", "ENGINE_SECRET": "sekret-proby",
        "ENGINE_PROFILE": katalogi["profil"], "ENGINE_KATALOG_PRACY": katalogi["praca"],
        "ENGINE_SPRAWY_CRS": katalogi["crs"], "ENGINE_KATALOG_DANYCH": katalogi["dane"],
        "ENGINE_PRZEBIEGI": katalogi["przebiegi"], "ENGINE_KATALOG_WYNIKOW": katalogi["wyniki"],
        "ENGINE_AKTA": katalogi["akta"], "ENGINE_MCP": mcp,
    }
    with mock.patch.dict(os.environ, srodowisko):
        spec = importlib.util.spec_from_file_location("serwer_proba", sciezka)
        modul = importlib.util.module_from_spec(spec)
        sys.path.insert(0, os.path.dirname(os.path.abspath(sciezka)))
        with contextlib.redirect_stdout(sys.stderr):
            spec.loader.exec_module(modul)
    return modul, srodowisko


def agent_configs(S) -> dict:
    """Pliki promptów każdej próby według ładowanego serwera (agent pan-paragraf: prompt wybierany po trybie)."""
    wynik = {}
    for nazwa, z in S.AGENT_CONFIGS.items():
        if z.prompty:
            wynik.update({f"{nazwa}-{tryb}": [prompt] for tryb, prompt in z.prompty.items()})
        else:
            wynik[nazwa] = [z.prompt] + ([z.dopisek, z.dopisek_pismo] if z.dopisek else [])
    return wynik


def bieg(S, agent: str, srodowisko_mocks: dict, limit_s: int):
    """Uruchamia agenta funkcją engine; środowisko procesu CLI dostaje adres mocks."""
    prawdziwy_run, prawdziwy_popen = subprocess.run, subprocess.Popen

    def z_mock(srodowisko):
        srodowisko = dict(srodowisko or {})
        srodowisko.update(srodowisko_mocks)
        return srodowisko

    def run(polecenie, *a, **k):
        if polecenie and "claude" in " ".join(map(str, polecenie)):
            k["env"] = z_mock(k.get("env"))
            k["timeout"] = min(k.get("timeout") or limit_s, limit_s)
        return prawdziwy_run(polecenie, *a, **k)

    def popen(polecenie, *a, **k):
        if polecenie and "claude" in " ".join(map(str, polecenie)):
            k["env"] = z_mock(k.get("env"))
        return prawdziwy_popen(polecenie, *a, **k)

    # PATH usługi, nie PATH sesji uruchamiającej próbę.
    with mock.patch.object(S.subprocess, "run", run), mock.patch.object(S.subprocess, "Popen", popen), \
            mock.patch.dict(os.environ, {"PATH": "/usr/local/bin:/usr/bin:/bin"}):
        if agent == "pan-paragraf-czat":
            return S.uruchom_asystenta({"pytanie": "Czym zajmuje się e-kancelaria.app?", "strona": "/cennik"})
        if agent == "pan-paragraf-wyszukiwanie":
            return S.uruchom_asystenta({"pytanie": "termin przedawnienia", "tryb": "wyszukiwanie",
                                        "trafienia": [{"typ": "przepis", "etykieta": "Art. 118 KC", "migawka": "…"}]})
        dane = {"sprawa_id": "proba-kontekstu", "plan": "pro", "kategoria": "windykacja", "odpowiedzi": {}}
        return S._bieg_cli(dane, "", "metodyka", limit_s + S.MIN_BIEGU_S, None, "context check.", True, "proba")


def zadania_mocks(katalog: str) -> list:
    wynik = []
    for plik in sorted(glob.glob(os.path.join(katalog, "*-POST-v1_messages*.json"))):
        with open(plik, encoding="utf-8") as f:
            f.readline()
            try:
                wynik.append(json.loads(f.read() or "{}"))
            except json.JSONDecodeError:
                continue
    return wynik


def tekst_zadania(zadanie: dict) -> str:
    return json.dumps({k: zadanie.get(k) for k in ("system", "messages", "tools")}, ensure_ascii=False)


def glowne_zadanie(zadania: list) -> dict:
    """Żądanie pętli głównej: najdłuższa instrukcja systemowa (żądania pomocnicze mają krótką)."""
    return max(zadania, key=lambda z: len(json.dumps(z.get("system"), ensure_ascii=False)), default={})


def ocena(agent: str, zadania: list, prompty: dict, skill_analizy: str = "") -> dict:
    """Raport agenta; agent analizy ma poza promptem własny skill plugin, który musi być w kontekście."""
    glowne = glowne_zadanie(zadania)
    tekst = tekst_zadania(glowne)
    cale = "\n".join(tekst_zadania(z) for z in zadania)
    wlasne = [znacznik_promptu(p) for p in prompty[agent][:1]]
    obce_prompty = {}
    for inny, pliki in prompty.items():
        if inny == agent:
            continue
        for p in pliki:
            if not p or not os.path.isfile(p) or p in prompty[agent]:
                continue
            znak = znacznik_promptu(p)
            if znak and znak in cale and znak not in wlasne:
                obce_prompty[f"{inny}: {os.path.basename(p)}"] = znak
    return {
        "agent": agent, "zadan": len(zadania),
        "wlasny_prompt": (all(z in tekst for z in wlasne) if wlasne and tekst else False)
        and (agent != "lexaipro" or skill_analizy in tekst),
        "obce_warstwy": [n for n, z in OBCE.items() if z in cale],
        "obce_prompty": sorted(obce_prompty),
        "jezyk_z_ustawien": "Always respond in" in cale,
        "system_blokow": len(glowne.get("system") or []) if isinstance(glowne.get("system"), list) else 0,
        "wiersz_tozsamosci_cli": next((b.get("text", "")[:100] for b in glowne.get("system") or []
                                       if isinstance(b, dict) and b.get("text", "").startswith("You are")), ""),
    }


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--serwer", default=os.path.join(TU, "server.py"))
    p.add_argument("--agent", action="append", choices=AGENTS)
    p.add_argument("--wynik", help="katalog próby (domyślnie nowy w $TMPDIR)")
    p.add_argument("--limit", type=int, default=60)
    p.add_argument("--json", action="store_true")
    a = p.parse_args()
    mock = next((s for s in MOCK if s and os.path.isfile(s)), "")
    if not mock:
        print("brak atrapa_api.py (zmienna MOCK_API)", file=sys.stderr)
        return 2
    baza = a.wynik or tempfile.mkdtemp(prefix="proba-kontekstu-")
    S, _ = zaladuj_serwer(os.path.abspath(a.serwer), baza)
    prompty = agent_configs(S)
    raporty = []
    for agent in a.agent or AGENTS:
        zapis = os.path.join(baza, "zadania", agent)
        os.makedirs(zapis, exist_ok=True)
        port = wolny_port()
        polecenie_mocks = [sys.executable, mock, "--port", str(port), "--zapis", zapis]
        if agent == "lexaipro":
            # Agent z narzędziem Read: próba odczytu cudzych promptów, zasad serwera i kodu engine.
            scenariusz = os.path.join(baza, "scenariusz-odczytu.json")
            cele = [p for inny, pliki in prompty.items() if inny != agent for p in pliki if p]
            cele += ["/etc/claude-code/CLAUDE.md", os.path.join(S.KATALOG, "server.py")]
            with open(scenariusz, "w", encoding="utf-8") as f:
                json.dump([{"narzedzie": "Read", "wejscie": {"file_path": c}} for c in cele]
                          + [{"tekst": "MOCK-OK"}], f)
            polecenie_mocks += ["--scenariusz", scenariusz]
        proces = subprocess.Popen(polecenie_mocks, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            for _ in range(50):
                try:
                    socket.create_connection(("127.0.0.1", port), timeout=0.2).close()
                    break
                except OSError:
                    time.sleep(0.1)
            srodowisko_mocks = {"ANTHROPIC_BASE_URL": f"http://127.0.0.1:{port}",
                                 "CLAUDE_CODE_OAUTH_TOKEN": "mock-nie-sekret", "DISABLE_AUTOUPDATER": "1"}
            with contextlib.redirect_stdout(sys.stderr):
                wynik = bieg(S, agent, srodowisko_mocks, a.limit)
        finally:
            proces.terminate()
            proces.wait(timeout=5)
        raport = ocena(agent, zadania_mocks(zapis), prompty, S.SKILL_PLUGIN)
        raport["wynik_engine"] = {k: wynik.get(k) for k in ("ok", "kod") if isinstance(wynik, dict)}
        raporty.append(raport)
    przeciek = any(r["obce_warstwy"] or r["obce_prompty"] or not r["wlasny_prompt"] for r in raporty)
    if a.json:
        print(json.dumps({"katalog": baza, "przeciek": przeciek, "agents": raporty}, ensure_ascii=False, indent=1))
    else:
        print(f"katalog próby: {baza}")
        for r in raporty:
            print(f"{r['agent']:16} żądań {r['zadan']:2}  własny prompt: {'tak' if r['wlasny_prompt'] else 'NIE'}  "
                  f"obce warstwy: {', '.join(r['obce_warstwy']) or 'brak'}  "
                  f"obce prompty: {', '.join(r['obce_prompty']) or 'brak'}  "
                  f"język z ustawień: {'tak' if r['jezyk_z_ustawien'] else 'nie'}")
    return 1 if przeciek else 0


if __name__ == "__main__":
    sys.exit(main())
