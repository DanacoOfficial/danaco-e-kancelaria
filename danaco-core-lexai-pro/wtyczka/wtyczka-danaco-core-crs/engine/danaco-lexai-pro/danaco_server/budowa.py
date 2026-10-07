# -*- coding: utf-8 -*-
"""Złożenie serwera FastMCP z rejestracji modułów tools/ (faza 3)."""
from __future__ import annotations

import sys
from pathlib import Path

from .core.context import ServerContext
from .core.registry import RejestrNarzedzi

_KORZEN = Path(__file__).resolve().parents[2]


def zbuduj_serwer(ctx: ServerContext, auth_server_provider=None, auth=None):
    """Buduje serwer danaco-core: FastMCP + rejestracje rodzin narzędzi.
    Rejestr kontraktów jest odtwarzany przy każdej budowie (jeden katalog
    na jeden zbudowany serwer — bez duplikatów przy wielokrotnej budowie).
    Opcjonalne `auth_server_provider` i `auth` włączają OAuth SDK (MCP>=1.28)."""
    from mcp.server.fastmcp import FastMCP

    from .tools import (gate, hub, korelacje, lex, orchestrator, sedzia, sprawa,
                        studio, tools_dok)

    mcp_kwargs = {}
    if auth_server_provider is not None:
        mcp_kwargs["auth_server_provider"] = auth_server_provider
    if auth is not None:
        mcp_kwargs["auth"] = auth
    mcp = FastMCP("danaco-core", **mcp_kwargs)
    ctx.rejestr_narzedzi = RejestrNarzedzi()
    # Patch hotfix 2026-06-20 #5: defensywna rejestracja rodzin narzedzi.
    # Dotychczas pojedynczy wyjatek w register() rodziny (np. lex w trakcie
    # rozpakowywania lex.db.xz przy pierwszym starcie) wywracal CALA petle —
    # FastMCP zostawal z czesciowym rejestrem (np. tylko tools_dok), a klient
    # widzial "Tool 'sprawa_*' not found" bez jasnej diagnozy. Teraz kazdy
    # modul rejestrujemy osobno; awaria jednego nie blokuje pozostalych,
    # a typ wyjatku + nazwa rodziny ladowane sa do listy `awarie_rejestracji`
    # ServerContextu (do wgladu przez `selftest`/`capabilities`).
    awarie = []
    for modul in (tools_dok, lex, sprawa, studio, gate, orchestrator, sedzia, korelacje, hub):
        nazwa = getattr(modul, "__name__", str(modul)).rsplit(".", 1)[-1]
        try:
            modul.register(mcp, ctx)
        except Exception as e:  # noqa: BLE001 — kontrakt: rejestracja nie moze ubic serwera
            awarie.append({"rodzina": nazwa, "typ": type(e).__name__, "opis": str(e)})
            print(
                f"Danaco Core CRS: BLAD rejestracji rodziny '{nazwa}' "
                f"({type(e).__name__}): {e}. Pozostale rodziny rejestrowane dalej; "
                f"narzedzia tej rodziny beda nieobecne — uruchom selftest po diagnoze.",
                file=sys.stderr)
    # Lista awarii dostepna dla capabilities/selftestu (diagnostyka klienta).
    setattr(ctx, "awarie_rejestracji", awarie)
    return mcp


def serwer_albo_none(ctx: ServerContext):
    """Buduje serwer FastMCP. Brak SDK `mcp` w interpreterze = czytelna instrukcja
    naprawcza na stderr i None — nie surowy traceback przy pierwszym starcie
    w czystym srodowisku (recenzja 2026-06-10). Inne braki modulow ida dalej."""
    try:
        return zbuduj_serwer(ctx)
    except ModuleNotFoundError as e:
        if (getattr(e, "name", "") or "").split(".")[0] != "mcp":
            raise
        print(
            "Danaco Core CRS: brak pakietu 'mcp' (SDK serwera MCP) w tym Pythonie.\n"
            "Najprosciej — uruchom przez bootstrap (sam tworzy srodowisko i instaluje zaleznosci):\n"
            f"  python \"{_KORZEN / 'bootstrap.py'}\"\n"
            "albo zainstaluj zaleznosci recznie:\n"
            f"  python -m pip install -r \"{_KORZEN / 'requirements.txt'}\"",
            file=sys.stderr)
        return None


# Zdolnosci KRYTYCZNE dla pelnego toku redakcyjnego (DoD produkcyjny). Brak
# ktorejkolwiek degraduje tok: docx->pdf (sklad pisma), OCR PDF (skany akt),
# natywny PDF (tekst/tabele). W trybie --strict ich brak to twardy FAIL (kod 1),
# zeby build kontenera nie przeszedl z niemym brakiem binariow (LibreOffice,
# tesseract-ocr-pol, poppler). Para (etykieta -> predykat nad capabilities).
def _ocena_produkcyjna(cap: dict, narzedzia: list, wymagaj_lex: bool = True) -> "tuple[dict, list]":
    """Zdolnosci wymagane (DoD) + lista brakow. `wymagaj_lex=False` dla bramki
    BUILDU kontenera (baza lex.db jest wolumenem runtime — przy buildzie jeszcze
    nie zamontowana; binaria obrazu sprawdzamy mimo to)."""
    wymagane = {
        "narzedzia_zarejestrowane": bool(narzedzia),
        "docx_pdf (LibreOffice)": cap.get("docx_pdf") is not None,
        "raster_pdf (pypdfium2/poppler)": bool(cap.get("raster_pdf")),
        "ocr_pdf (tesseract+raster)": bool(cap.get("ocr_pdf")),
        "tesseract_pol (model jezyka)": cap.get("tesseract_pol") is True,
        "pdfplumber (natywny PDF)": bool(cap.get("pdfplumber")),
    }
    if wymagaj_lex:
        wymagane["lex_db"] = bool(cap.get("lex_db"))
    braki = [k for k, v in wymagane.items() if not v]
    return wymagane, braki


def selftest(mcp, ctx: ServerContext, strict: bool = False, wymagaj_lex: bool = True) -> int:
    """Tryb diagnostyczny bez MCP: raportuje dostepnosc skladnikow i rejestracje
    narzedzi.

    Domyslnie (strict=False): zwraca 0 gdy baza LEX dostepna i sa narzedzia
    (reszta to lagodna degradacja). W trybie strict=True selftest jest
    DEFINITION OF DONE wdrozenia produkcyjnego: zwraca 0 tylko gdy obecny jest
    PELNY zestaw zdolnosci redakcyjnych (`_ocena_produkcyjna`) — inaczej kod 1
    z jawna lista brakow (bramka buildu kontenera / healthcheck)."""
    import asyncio
    for _s in (sys.stdout, sys.stderr):
        try:
            _s.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
        except (AttributeError, ValueError):
            pass
    cap = ctx.capabilities_srodowiska()
    if cap.get("mcp_sdk") and mcp is not None:
        narzedzia = asyncio.run(mcp.list_tools())
    else:
        narzedzia = []
    tryb = "PRODUKCYJNY (strict — definition of done)" if strict else "diagnostyczny (lagodna degradacja)"
    print(f"Danaco Core CRS — selftest serwera danaco-core [{tryb}]")
    print(f"  narzedzia zarejestrowane: {len(narzedzia)}")
    print("  dostepnosc skladnikow:")
    for k, v in cap.items():
        print(f"    {'OK ' if v else '-- '} {k}")
    # E-07: awarie rejestracji rodzin (zbierane w zbuduj_serwer) — diagnostyka
    # ladowania narzedzi widoczna w selfteście, nie tylko w capabilities.
    awarie = getattr(ctx, "awarie_rejestracji", [])
    if awarie:
        print(f"  awarie rejestracji rodzin: {len(awarie)}")
        for a in awarie:
            print(f"    BLAD {a.get('rodzina', '?')} ({a.get('typ', '?')}): {a.get('opis', '')}")
    else:
        print("  awarie rejestracji rodzin: brak")

    if strict:
        wymagane, braki = _ocena_produkcyjna(cap, narzedzia, wymagaj_lex=wymagaj_lex)
        print("  zdolnosci produkcyjne (DoD" + ("" if wymagaj_lex else ", bramka buildu — bez lex.db") + "):")
        for k, v in wymagane.items():
            print(f"    {'OK ' if v else 'BRAK'} {k}")
        # audyt v2 #31: w trybie produkcyjnym (DoD) AWARIA REJESTRACJI RODZINY to
        # twardy FAIL — inaczej handshake zwraca sukces z mniejsza liczba narzedzi
        # (np. 71 zamiast 83), a klient dostaje „Tool not found" bez diagnozy.
        ok = (not braki) and (not awarie)
        if ok:
            print("WYNIK: OK — pelny tok redakcyjny dostepny (docx->pdf, OCR PDF, natywny PDF, LEX)")
        else:
            powody = []
            if braki:
                powody.append("brak zdolnosci: " + ", ".join(braki))
            if awarie:
                powody.append(f"awarie rejestracji rodzin ({len(awarie)}): "
                              + ", ".join(a.get("rodzina", "?") for a in awarie))
            print("WYNIK: FAIL (produkcyjny) — " + "; ".join(powody))
            print("  Napraw: dostarcz binaria/zaleznosci (LibreOffice, tesseract-ocr + "
                  "tesseract-ocr-pol, poppler-utils, pip: pytesseract/Pillow/pdfplumber, "
                  "baza lex.db) oraz usun przyczyne awarii rejestracji rodzin. "
                  "Wzorzec: Dockerfile (obraz produkcyjny).")
        return 0 if ok else 1

    ok = bool(narzedzia) and cap.get("lex_db", False)
    print("WYNIK:", "OK" if ok else "UWAGA (sprawdz dostepnosc skladnikow powyzej)")
    return 0 if ok else 1
