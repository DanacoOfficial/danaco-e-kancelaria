# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Staging Danaco Core LexArena: etap instancji engine i chwilowe podłączenie staging do aplikacji.

Produkcja (LEXARENA_ENGINE_ETAP=production) czyta przy każdym zleceniu plik podłączenia. Gdy plik wskazuje czas
w przyszłości, zlecenia /zrodla, /runda, /ocena i /skrypt idą do staging (LEXARENA_ENGINE_STAGING_URL); po tym czasie
produkcja obsługuje je sama, bez restartu. Staging nie przekazuje dalej.
Plik podłączenia jest własny (podlaczenie-staging.json w katalogu danych LexAreny), niezależny od LexAI Pro.
"""
import json
import math
import os
import time
import urllib.error
import urllib.request

KATALOG_DANYCH_DOMYSLNY = "/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/lexarena"
ETAP = os.environ.get("LEXARENA_ENGINE_ETAP", "production")
STAGING_URL = os.environ.get("LEXARENA_ENGINE_STAGING_URL", "http://127.0.0.1:8799")
PLIK_PODLACZENIA = os.environ.get(
    "LEXARENA_ENGINE_PODLACZENIE", os.path.join(
        os.environ.get("LEXARENA_ENGINE_KATALOG_DANYCH", KATALOG_DANYCH_DOMYSLNY), "podlaczenie-staging.json"))
SCIEZKI_PRZEKAZYWANE = ("/zrodla", "/runda", "/ocena", "/skrypt")
NAGLOWEK_SEKRETU = "X-Lexarena-Engine-Secret"
# Czas oczekiwania produkcji na odpowiedź staging: krok mieści się w minucie proxy, zapas na wolniejszy start.
LIMIT_PRZEKAZANIA_S = 120


def podlaczenie(plik: str = PLIK_PODLACZENIA, teraz: float | None = None) -> dict | None:
    """Aktywne podłączenie staging ({"od", "do", "release"}) albo None (brak pliku, wygasłe, uszkodzone)."""
    try:
        with open(plik, encoding="utf-8") as f:
            dane = json.load(f)
        wartosc_do = dane["do"]
        if isinstance(wartosc_do, bool):
            return None
        do = float(wartosc_do)
    except (OSError, ValueError, KeyError, TypeError, OverflowError):
        return None
    # Pythonowy parser JSON akceptuje NaN i Infinity mimo że nie należą do JSON.
    # NaN omija porównanie `do <= teraz`, a Infinity trzymałoby przekierowanie bez końca.
    if not math.isfinite(do):
        return None
    if do <= (time.time() if teraz is None else teraz):
        return None
    return {"od": dane.get("od"), "do": do, "release": dane.get("release")}


def przekazac(sciezka: str, etap: str = ETAP, plik: str = PLIK_PODLACZENIA) -> dict | None:
    """Podłączenie, gdy to zlecenie produkcji ma obsłużyć staging; inaczej None."""
    if etap == "staging" or sciezka not in SCIEZKI_PRZEKAZYWANE:
        return None
    return podlaczenie(plik)


def przekaz(sciezka: str, cialo: bytes, sekret: str, limit_s: int = LIMIT_PRZEKAZANIA_S, url: str = STAGING_URL) -> tuple[int, dict]:
    """Zlecenie do staging; błąd połączenia wraca kontraktem engine."""
    zadanie = urllib.request.Request(
        f"{url}{sciezka}", data=cialo, method="POST",
        headers={"Content-Type": "application/json", NAGLOWEK_SEKRETU: sekret})
    try:
        with urllib.request.urlopen(zadanie, timeout=limit_s) as odp:
            kod, tresc = odp.status, odp.read()
    except urllib.error.HTTPError as blad:
        try:
            kod, tresc = blad.code, blad.read()
        except Exception:  # noqa: BLE001 — niepełne body nie może przerwać obsługi żądania
            return 502, {"ok": False, "kod": "zla_odpowiedz_staging"}
        finally:
            try:
                blad.close()
            except Exception:  # noqa: BLE001 — błąd zamknięcia odpowiedzi nie zmienia kontraktu
                pass
    except Exception as blad:  # noqa: BLE001 — każdy błąd ma wrócić kontraktem
        return 502, {"ok": False, "kod": "staging_nieosiagalny", "opis": str(blad)[:200]}
    try:
        ladunek = json.loads(tresc)
    except (json.JSONDecodeError, UnicodeDecodeError, TypeError):
        return 502, {"ok": False, "kod": "zla_odpowiedz_staging"}
    return kod, ladunek if isinstance(ladunek, dict) else {"ok": False, "kod": "zla_odpowiedz_staging"}


def release(katalog_kodu: str) -> dict | None:
    """Plik WYDANIE z katalogu wydania (rodzic katalogu engine): commit, wersja, data; None poza wydaniem."""
    sciezka = os.path.join(os.path.dirname(katalog_kodu), "WYDANIE")
    try:
        with open(sciezka, encoding="utf-8") as f:
            return dict(w.rstrip("\n").split("=", 1) for w in f if "=" in w)
    except OSError:
        return None
