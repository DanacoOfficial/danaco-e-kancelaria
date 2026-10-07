# -*- coding: utf-8 -*-
"""DanacoKorelacje — silnik korelacji krzyżowej faktów (korelacje_*).

Rdzeń hipotezy obalającej WIARYGODNOŚĆ przeciwnika (P1, cross-fact). Z własnych,
wzajemnie sprzecznych oświadczeń i dokumentów strony przeciwnej buduje
falsyfikowalne hipotezy niewiarygodności. RO: czysta analiza; zapis wyniku do
danaco-agent-vault realizuje agent przez sprawa_zapisz. Spec: TBD-07 /
tools/specjalistyczne/danaco-tool-korelacje.md."""
from __future__ import annotations

from ..core.envelope import DanacoError, narzedzie


def register(mcp, ctx) -> None:
    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    @narz(tryb="RO")
    def korelacje_silnik(pinpointy: list | None = None,
                         chronologia: list | None = None,
                         mapa_dowodowa: list | None = None,
                         rygor: str = "rygor") -> dict:
        """Silnik 4-krokowy (KORELACJA→WZORZEC→HIPOTEZA→DOWODZENIE) obalania
        wiarygodności przeciwnika z korelacji faktów.

        WEJŚCIE: `pinpointy` = twierdzenia przeciwnika 1:1
        [{podmiot, twierdzenie, przedmiot?, wartosc?, data?, dokument, strona?, akapit?, status?}];
        `chronologia` = oś W1 [{data, zdarzenie, przedmiot?}]; `mapa_dowodowa` = W2
        [{dowod_id?, przedmiot?, podmiot?, wartosc?, data?, wspiera?, dokument, strona?, akapit?}].

        WYJŚCIE: `hipotezy_niewiarygodnosci[]` (teza + warunek_obalenia + dowody pinpoint
        + siła prosta|kluczowa|druzgocaca) + `sprzecznosci[]` (3 typy) + `bramka`
        (progi P2: ≥3 sprzeczności, ≥2 dowody/hipoteza, falsyfikowalność).
        Domniemanie: brak sprzeczności, póki dane nie wykażą; brak pinpointów → bramka 2 POMINIĘTA."""
        if pinpointy is not None and not isinstance(pinpointy, list):
            raise DanacoError("KORELACJE_WEJSCIE_NIEPOPRAWNE",
                              "`pinpointy` musi być listą obiektów (twierdzeń przeciwnika 1:1).")
        from danaco_korelacje import korelacje
        try:
            return korelacje.silnik(pinpointy=pinpointy, chronologia=chronologia,
                                    mapa_dowodowa=mapa_dowodowa, rygor=rygor)
        except (TypeError, ValueError, KeyError) as e:
            raise DanacoError("KORELACJE_SILNIK_BLAD", f"{type(e).__name__}: {e}")
