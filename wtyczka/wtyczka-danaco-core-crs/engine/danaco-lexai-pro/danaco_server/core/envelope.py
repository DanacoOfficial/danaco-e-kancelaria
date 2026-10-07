# -*- coding: utf-8 -*-
"""
Koperta odpowiedzi i model błędu serwera danaco-core (faza 3)
========================================================================

Jednolity kontrakt zwrotki KAŻDEGO narzędzia, egzekwowany dekoratorem:

  sukces:  {"ok": true,  "dane": <wynik>, "wersja": "1.0", "ostrzezenia": [...]?}
  błąd:    {"ok": false, "blad": {"kod", "opis", "szczegoly"}, "wersja": "1.0"}

Moduł narzędzia sygnalizuje błąd domenowy wyjątkiem DanacoError(kod, opis,
szczegoly); każdy inny wyjątek jest mapowany na kod BLAD_WEWNETRZNY z typem
i komunikatem — koniec z różnymi kształtami {"_brak": True} / surowych dictów
/ tracebacków w treści odpowiedzi. Ostrzeżenia niesione w danych znacznikiem
`_ostrzezenie` (np. TRACE_NIEZAPISANY z warstwy LEX) są przenoszone do koperty
jako lista `ostrzezenia` — dane pozostają czyste.
"""
from __future__ import annotations

import concurrent.futures
import contextvars
import functools
import inspect
import os

from danaco_wspolne.log import get_logger

_log = get_logger(__name__)

KOD_BLAD_WEWNETRZNY = "BLAD_WEWNETRZNY"
KOD_BRAK_UPRAWNIEN_ZAPISU = "BRAK_UPRAWNIEN_ZAPISU"
KOD_PRZEKROCZONO_CZAS = "PRZEKROCZONO_CZAS"

# H1: kontekst uprawnień bieżącego wywołania. Domyślnie True (tryb stdio = lokalny
# operator oraz statyczny token Bearer = pełny dostęp). Transport HTTP zawęża go
# do False dla tokenów OAuth bez scope `danaco.write` (sam `danaco.read`),
# blokując narzędzia modyfikujące (RW). Wartość domyślna oznacza brak regresji:
# gdyby kontekst się nie zpropagował, zachowanie = dotychczasowe (pełny dostęp).
_DOSTEP_RW: "contextvars.ContextVar[bool]" = contextvars.ContextVar(
    "danaco_dostep_rw", default=True)


def ustaw_dostep_rw(rw: bool):
    """Ustawia kontekst dostępu RW dla bieżącego żądania; zwraca token resetu."""
    return _DOSTEP_RW.set(bool(rw))


def zresetuj_dostep_rw(token) -> None:
    """Przywraca poprzedni kontekst dostępu (po obsłudze żądania)."""
    try:
        _DOSTEP_RW.reset(token)
    except (ValueError, LookupError):
        pass


class DanacoError(Exception):
    """Błąd domenowy narzędzia: kod (stały, testowalny), opis (dla człowieka),
    szczegoly (dict kontekstu). Dekorator @narzedzie mapuje go na kopertę."""

    def __init__(self, kod: str, opis: str, szczegoly: dict | None = None):
        super().__init__(f"{kod}: {opis}")
        self.kod = kod
        self.opis = opis
        self.szczegoly = dict(szczegoly or {})


def _wyjmij_ostrzezenia(dane) -> list:
    """Wyciąga znaczniki `_ostrzezenie` z danych (dict: klucz; lista: ostatni
    element {'_ostrzezenie': ...}) — wracają w kopercie jako `ostrzezenia`."""
    if isinstance(dane, dict) and "_ostrzezenie" in dane:
        return [dane.pop("_ostrzezenie")]
    if (isinstance(dane, list) and dane
            and isinstance(dane[-1], dict) and set(dane[-1]) == {"_ostrzezenie"}):
        return [dane.pop()["_ostrzezenie"]]
    return []


def narzedzie(mcp, ctx, *, wersja: str = "1.0", tryb: str = "RO",
              limit_s: "float | None" = None):
    """Dekorator rejestrujący narzędzie w FastMCP i w rejestrze kontraktów.

    Zapewnia: kopertę odpowiedzi, przechwycenie wyjątków (DanacoError → kod
    własny; inne → BLAD_WEWNETRZNY), jawne adnotacje RO/RW oraz wpis
    {nazwa, wersja, tryb, rodzina, opis} do ctx.rejestr_narzedzi (capabilities).

    E-12: `limit_s` (opcjonalny budżet czasu w sekundach). DOMYŚLNIE None =
    brak zmiany zachowania (`fn` wywoływana wprost). Gdy ustawiony, `fn`
    wykonywana jest w osobnym wątku z twardym `result(timeout=limit_s)`; po
    przekroczeniu zwracana jest koperta błędu PRZEKROCZONO_CZAS (wątek roboczy
    może działać dalej w tle — limit jest kontraktem ODPOWIEDZI, nie ubiciem
    wątku; dlatego stosować tylko świadomie do wybranych narzędzi).
    """
    adnotacje = {"readOnlyHint": tryb == "RO", "openWorldHint": False}

    def dekorator(fn):
        @functools.wraps(fn)
        def koperta(*args, **kwargs):
            # H1: narzędzia modyfikujące (RW) wymagają kontekstu zapisu — token
            # OAuth `danaco.read` (bez `danaco.write`) ich nie autoryzuje.
            if tryb == "RW" and not _DOSTEP_RW.get():
                return {"ok": False, "wersja": wersja,
                        "blad": {"kod": KOD_BRAK_UPRAWNIEN_ZAPISU,
                                 "opis": ("Operacja modyfikująca (RW) wymaga "
                                          "uprawnienia zapisu; token tylko do "
                                          "odczytu (scope danaco.read) nie ma "
                                          "prawa modyfikować stanu sprawy."),
                                 "szczegoly": {"tryb": "RW",
                                               "wymagany_scope": "danaco.write"}}}
            try:
                if limit_s is None:
                    dane = fn(*args, **kwargs)
                else:
                    # E-12: wykonanie z twardym budżetem czasu odpowiedzi. Kontekst
                    # (contextvars, m.in. _DOSTEP_RW) propaguje się do wątku przez
                    # copy_context, by egzekucja scope obowiązywała także tam.
                    ctx_kopia = contextvars.copy_context()
                    with concurrent.futures.ThreadPoolExecutor(max_workers=1) as _exec:
                        future = _exec.submit(ctx_kopia.run, fn, *args, **kwargs)
                        try:
                            dane = future.result(timeout=limit_s)
                        except concurrent.futures.TimeoutError:
                            return {"ok": False, "wersja": wersja,
                                    "blad": {"kod": KOD_PRZEKROCZONO_CZAS,
                                             "opis": ("Przekroczono budżet czasu "
                                                      "narzędzia — operacja przerwana "
                                                      "po stronie odpowiedzi."),
                                             "szczegoly": {"limit_s": limit_s}}}
            except DanacoError as e:
                return {"ok": False, "wersja": wersja,
                        "blad": {"kod": e.kod, "opis": e.opis, "szczegoly": e.szczegoly}}
            except Exception as e:  # noqa: BLE001 — kontrakt: zero surowych tracebacków
                # W8: traceback NIE trafia do koperty (kontrakt), ale nie może
                # też ginąć — pełny ślad ląduje w logu serwera (diagnostyka).
                # Komunikat wyjątku również NIE wychodzi do klienta (mógłby nieść
                # ścieżki/fragmenty SQL) — klient dostaje sam typ, reszta w logu.
                _log.exception("BLAD_WEWNETRZNY w narzędziu %s", fn.__name__)
                return {"ok": False, "wersja": wersja,
                        "blad": {"kod": KOD_BLAD_WEWNETRZNY,
                                 "opis": ("Błąd wewnętrzny narzędzia — szczegóły "
                                          "w logu serwera."),
                                 "szczegoly": {"typ": type(e).__name__}}}
            wynik = {"ok": True, "dane": dane, "wersja": wersja}
            ostrzezenia = _wyjmij_ostrzezenia(dane)
            if ostrzezenia:
                wynik["ostrzezenia"] = ostrzezenia
            return wynik

        # Koperta zmienia typ zwrotki na dict — sygnatura wejścia pozostaje 1:1
        # (FastMCP buduje z niej schemat wejścia), adnotacja wyjścia → dict.
        koperta.__signature__ = inspect.signature(fn).replace(return_annotation=dict)
        koperta.__annotations__ = {**getattr(fn, "__annotations__", {}), "return": dict}

        ctx.rejestr_narzedzi.dodaj(
            nazwa=fn.__name__, wersja=wersja, tryb=tryb,
            opis=" ".join((fn.__doc__ or "").strip().split()))
        mcp.tool(annotations=adnotacje)(koperta)
        # Front A L3 (api_version:4, ADDYTYWNIE, BRAMKOWANE FLAGĄ): obok nazwy
        # domenowej (np. lex_szukaj) serwer MOŻE wystawić alias z prefiksem
        # `danaco_` (danaco_lex_szukaj). DOMYŚLNIE WYŁĄCZONE — alias jest dziś
        # NIEUŻYWANY (żaden skill/.mcp.json nie woła danaco_*), więc włączanie go
        # na stałe tylko DUBLOWAŁOBY listę narzędzi (95→190) w handshake MCP bez
        # korzyści i rozjeżdżało rejestr kontraktów (registry/kontrakty są
        # KANONICZNE: jeden wpis per narzędzie). Aktywacja = krok operacyjny:
        # po przemigrowaniu konsumentów na nazwy danaco_ ustaw w /etc/danaco/engine.env
        #   DANACO_FRONT_A_ALIASY=1
        # i zrestartuj danaco-engine. Alias jest TYLKO na poziomie FastMCP
        # (ekspozycja) — capabilities/rejestr pozostają kanoniczne (walidacja
        # rodzin w core/registry.py i tak odrzuca prefix danaco spoza kanonu).
        _nazwa = getattr(fn, "__name__", "")
        if (_nazwa and not _nazwa.startswith("danaco_")
                and os.environ.get("DANACO_FRONT_A_ALIASY", "0") == "1"):
            try:
                mcp.tool(name="danaco_" + _nazwa, annotations=adnotacje)(koperta)
            except Exception as _e:  # noqa: BLE001 — alias to dodatek, nie blokuje rejestracji
                _log.warning("Front A L3: nie zarejestrowano aliasu danaco_%s: %r", _nazwa, _e)
        return koperta

    return dekorator
