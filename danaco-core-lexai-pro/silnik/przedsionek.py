"""Przedsionek Danaco Core LexAI Pro: etap instancji silnika i chwilowe podłączenie przedsionka do aplikacji.

Produkcja (SILNIK_ETAP=produkcja) czyta przy każdym zleceniu plik podłączenia. Gdy plik wskazuje czas
w przyszłości, zlecenia /analiza i /asystent idą do przedsionka (SILNIK_PRZEDSIONEK_URL); po tym czasie
produkcja obsługuje je sama, bez restartu. Przedsionek nie przekazuje dalej.
"""
import json
import math
import os
import time
import urllib.error
import urllib.request

ETAP = os.environ.get("SILNIK_ETAP", "produkcja")
PRZEDSIONEK_URL = os.environ.get("SILNIK_PRZEDSIONEK_URL", "http://127.0.0.1:8797")
PLIK_PODLACZENIA = os.environ.get(
    "SILNIK_PODLACZENIE", os.path.join(
        os.environ.get("SILNIK_KATALOG_DANYCH", "/danaco-server/danaco-projects/e-kancelaria-app/environments/production/data/silnik"), "podlaczenie-przedsionka.json"))
SCIEZKI_PRZEKAZYWANE = ("/analiza", "/asystent")


def podlaczenie(plik: str = PLIK_PODLACZENIA, teraz: float | None = None) -> dict | None:
    """Aktywne podłączenie przedsionka ({"od", "do", "wydanie"}) albo None (brak pliku, wygasłe, uszkodzone)."""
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
    return {"od": dane.get("od"), "do": do, "wydanie": dane.get("wydanie")}


def przekazac(sciezka: str, etap: str = ETAP, plik: str = PLIK_PODLACZENIA) -> dict | None:
    """Podłączenie, gdy to zlecenie produkcji ma obsłużyć przedsionek; inaczej None."""
    if etap == "przedsionek" or sciezka not in SCIEZKI_PRZEKAZYWANE:
        return None
    return podlaczenie(plik)


def przekaz(sciezka: str, cialo: bytes, sekret: str, limit_s: int, url: str = PRZEDSIONEK_URL) -> tuple[int, dict]:
    """Zlecenie do przedsionka; błąd połączenia wraca kontraktem silnika."""
    zadanie = urllib.request.Request(
        f"{url}{sciezka}", data=cialo, method="POST",
        headers={"Content-Type": "application/json", "X-Silnik-Sekret": sekret})
    try:
        with urllib.request.urlopen(zadanie, timeout=limit_s) as odp:
            kod, tresc = odp.status, odp.read()
    except urllib.error.HTTPError as blad:
        try:
            kod, tresc = blad.code, blad.read()
        except Exception:  # noqa: BLE001 — niepełne body nie może przerwać obsługi żądania
            return 502, {"ok": False, "kod": "zla_odpowiedz_przedsionka"}
        finally:
            try:
                blad.close()
            except Exception:  # noqa: BLE001 — błąd zamknięcia odpowiedzi nie zmienia kontraktu
                pass
    except Exception as blad:  # noqa: BLE001 — każdy błąd ma wrócić kontraktem
        return 502, {"ok": False, "kod": "przedsionek_nieosiagalny", "opis": str(blad)[:200]}
    try:
        ladunek = json.loads(tresc)
    except (json.JSONDecodeError, UnicodeDecodeError, TypeError):
        return 502, {"ok": False, "kod": "zla_odpowiedz_przedsionka"}
    return kod, ladunek if isinstance(ladunek, dict) else {"ok": False, "kod": "zla_odpowiedz_przedsionka"}


def wydanie(katalog_kodu: str) -> dict | None:
    """Plik WYDANIE z katalogu wydania (rodzic katalogu silnika): commit, wersja, data; None poza wydaniem."""
    sciezka = os.path.join(os.path.dirname(katalog_kodu), "WYDANIE")
    try:
        with open(sciezka, encoding="utf-8") as f:
            return dict(w.rstrip("\n").split("=", 1) for w in f if "=" in w)
    except OSError:
        return None
