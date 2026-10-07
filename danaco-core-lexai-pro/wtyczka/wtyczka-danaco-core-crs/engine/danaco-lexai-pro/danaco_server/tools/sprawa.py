# -*- coding: utf-8 -*-
"""DanacoRejestr — rejestr stanu sprawy (sprawa_*)."""
from __future__ import annotations

from ..core.envelope import DanacoError, narzedzie


def register(mcp, ctx) -> None:
    from danaco_graf.integralnosc import BladGrafu
    from rejestr import DanacoRejestr, RejestrError

    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    @narz(tryb="RW")
    def sprawa_init(katalog_sprawy: str, sygnatura: str, metryka: dict | None = None) -> dict:
        """Inicjalizuje sprawe: .danaco-rejestr/ z .danaco-index + .danaco-log."""
        r = DanacoRejestr(katalog_sprawy, sygnatura)
        r.init(metryka=metryka)
        return r.projekcja()

    @narz(tryb="RO")
    def sprawa_projekcja(katalog_sprawy: str, sygnatura: str) -> dict:
        """Mapa stanu sprawy (projekcja .danaco-index)."""
        return DanacoRejestr(katalog_sprawy, sygnatura).projekcja()

    @narz(tryb="RW")
    def sprawa_zapisz_sekcje(katalog_sprawy: str, sygnatura: str,
                             nazwa: str, dane: object, etap: str = "?",
                             wersja_oczekiwana: int = -1) -> dict:
        """Zapisuje sekcje artefaktu modulu/agenta do .danaco-index (z etapem).
        B-04: `wersja_oczekiwana >= 0` wlacza optymistyczna kontrole wersji —
        zapis odrzucony kodem KONFLIKT_WERSJI, gdy sekcja zostala w miedzyczasie
        zmieniona (ochrona przed utracona aktualizacja). Domyslnie (-1) bez zmian."""
        r = DanacoRejestr(katalog_sprawy, sygnatura)
        try:
            r.zapisz_sekcje(nazwa, dane, etap=etap,
                            wersja_oczekiwana=wersja_oczekiwana)
        except RejestrError as e:
            if getattr(e, "kod", None) == "KONFLIKT_WERSJI":
                raise DanacoError(e.kod, e.opis, e.szczegoly)
            raise
        return {"sekcja": nazwa, "etap": etap}

    @narz(tryb="RO")
    def sprawa_odczytaj_sekcje(katalog_sprawy: str, sygnatura: str, nazwa: str) -> dict:
        """Odczyt sekcji z .danaco-index sprawy."""
        dane = DanacoRejestr(katalog_sprawy, sygnatura).odczytaj_sekcje(nazwa)
        return {"sekcja": nazwa, "dane": dane}

    @narz(tryb="RW")
    def sprawa_dopisz_log(katalog_sprawy: str, sygnatura: str, zdarzenie: str,
                          etap: str = "?", szczegoly: dict | None = None) -> dict:
        """Dopisuje wpis do .danaco-log (append-only, niemodyfikowalny)."""
        DanacoRejestr(katalog_sprawy, sygnatura).dopisz_log(
            zdarzenie, etap=etap, szczegoly=szczegoly)
        return {"zdarzenie": zdarzenie, "etap": etap}

    @narz(tryb="RO")
    def sprawa_diff(katalog_sprawy: str, sygnatura: str, od: str) -> dict:
        """Delta zdarzen od znacznika `od` (ISO) — dla DanacoUpdate/DanacoEntry (sprawa w toku)."""
        return DanacoRejestr(katalog_sprawy, sygnatura).diff(od)

    @narz(tryb="RW")
    def sprawa_watek(katalog_sprawy: str, sygnatura: str, watek: str) -> dict:
        """Tworzy watek (podsprawe) dziedziczacy metryke i graf glowny w trybie read-only."""
        w = DanacoRejestr(katalog_sprawy, sygnatura).utworz_watek(watek)
        return w.projekcja()

    @narz(tryb="RW")
    def sprawa_dodaj_podgraf(katalog_sprawy: str, sygnatura: str,
                             wezly: list, krawedzie: list | None = None) -> dict:
        """Atomowo dodaje podgraf sprawy (wzorzec teza + dowody + krawedzie):
        walidacja CALOSCI przed zapisem (zamkniete slowniki typow/relacji, konce
        krawedzi, zakaz duplikatow), zapis jedna mutacja rejestru — blad w srodku
        nie zostawia czesciowego stanu grafu. wezly: [{id, typ, pewnosc?, ...}],
        krawedzie: [{od, do, relacja, ...}]."""
        r = DanacoRejestr(katalog_sprawy, sygnatura)
        try:
            return r.dodaj_podgraf(wezly, krawedzie or [])
        except BladGrafu as e:
            raise DanacoError(e.kod, e.opis, e.szczegoly)

    @narz(tryb="RO")
    def sprawa_graf_waliduj(katalog_sprawy: str, sygnatura: str) -> dict:
        """Pelny przebieg integralnosci grafu sprawy: sieroce
        krawedzie, duplikaty wezlow/krawedzi, zle typy/relacje, cykle w relacjach
        wynika_z, wezly bez pewnosci. Zwraca {ok, problemy: [{kod, waga, opis}]} —
        ok=False tylko przy problemach wagi 'blad' (ostrzezenia nie blokuja)."""
        return DanacoRejestr(katalog_sprawy, sygnatura).graf_waliduj()
