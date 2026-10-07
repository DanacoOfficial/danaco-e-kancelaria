# -*- coding: utf-8 -*-
"""DanacoLex — baza prawna (lex_*; read-only, loguje LEX_TRACE per sprawa)."""
from __future__ import annotations

from ..core.envelope import narzedzie, DanacoError


def _czy_element_ostrzezenia(x) -> bool:
    """Czy element listy to znacznik ostrzezenia koperty (np. TRACE_NIEZAPISANY),
    a NIE wlasciwy wynik. Taki element dokleja lex_ze_sladem na koniec listy."""
    return isinstance(x, dict) and set(x) == {"_ostrzezenie"}


def _oznacz_pustke_listy(wynik: list, marker: dict) -> list:
    """Dla listowego wyniku (np. orzeczenia): gdy nie zawiera ZADNEGO wlasciwego
    elementu (jest pusta albo niesie wylacznie znacznik `_ostrzezenie` koperty),
    wstawia jawny marker pustki PRZED ewentualnym znacznikiem ostrzezenia — tak,
    by koperta dalej poprawnie zdjela `_ostrzezenie` z konca listy. Niepusty wynik
    zwracany bez zmian (struktura sukcesu nietknieta)."""
    if not isinstance(wynik, list):
        return wynik
    wlasciwe = [x for x in wynik if not _czy_element_ostrzezenia(x)]
    if wlasciwe:
        return wynik
    ostrz = [x for x in wynik if _czy_element_ostrzezenia(x)]
    return [marker, *ostrz]


def register(mcp, ctx) -> None:
    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    @narz(tryb="RO")
    def lex_stan() -> dict:
        """Stan bazy LEX liczony na zywo — jedno zrodlo prawdy dla statystyk."""
        return ctx.nav().stan_bazy()

    # Kazde narzedzie lex_* przyjmuje opcjonalne katalog_sprawy+sygnatura i wpina
    # do sprawy DELTE swojego LEX_TRACE (Gate 3). Bez nich slad zyje tylko w pamieci
    # procesu — w trybie sprawy ZAWSZE przekazuj oba (inaczej cytat nie ma pokrycia).
    @narz(tryb="RO")
    def lex_artykul(akt: str, numer: str,
                    katalog_sprawy: str = "", sygnatura: str = "") -> dict:
        """Brzmienie artykulu (np. akt='KK', numer='286'). Warstwa dokladna.
        Z katalog_sprawy+sygnatura wpina LEX_TRACE do sprawy (Gate 3)."""
        return ctx.lex_ze_sladem(
            katalog_sprawy, sygnatura,
            lambda nav: nav.pokaz_artykul(akt, numer)
            or {"_brak": True, "akt": akt, "numer": numer})

    @narz(tryb="RO")
    def lex_wzmocnij(akt: str, numer: str, limit: int = 20,
                     katalog_sprawy: str = "", sygnatura: str = "",
                     paragraf: str = "") -> list:
        """Orzeczenia powolujace dany przepis (cross-ref). Opcjonalny `paragraf`
        zaweza wynik do orzeczen powolujacych konkretny § przepisu (audyt v2 #50).
        Z katalog_sprawy+sygnatura wpina LEX_TRACE do sprawy (Gate 3)."""
        wynik = ctx.lex_ze_sladem(
            katalog_sprawy, sygnatura,
            lambda nav: nav.wzmocnij(akt, str(numer), limit, paragraf or None))
        # Pusty wynik = baza nie ma orzecznictwa dla przepisu. Bez markera model
        # nie odroznia tego od „nic nie zwrocono" (spojnie z lex_artykul _brak).
        return _oznacz_pustke_listy(
            wynik, {"_brak_orzecznictwa": True, "akt": akt, "numer": str(numer)})

    @narz(tryb="RO")
    def lex_komentarz(akt: str, numer: str,
                      katalog_sprawy: str = "", sygnatura: str = "") -> list:
        """Komentarze doktrynalne do artykulu.
        Z katalog_sprawy+sygnatura wpina LEX_TRACE do sprawy (Gate 3)."""
        return ctx.lex_ze_sladem(katalog_sprawy, sygnatura,
                                 lambda nav: nav.pokaz_komentarz(akt, str(numer)))

    @narz(tryb="RO")
    def lex_szukaj(fraza: str, typ: str = "orzeczenie", limit: int = 10,
                   katalog_sprawy: str = "", sygnatura: str = "") -> dict:
        """Hybryda: tekstowo (dokladne+morfo) + pojeciowo (LSA). typ: orzeczenie/artykul/komentarz.
        Z katalog_sprawy+sygnatura wpina LEX_TRACE do sprawy (Gate 3)."""
        wynik = ctx.lex_ze_sladem(katalog_sprawy, sygnatura,
                                  lambda nav: nav.szukaj(fraza, typ, limit))
        # Brak trafien w obu warstwach = pusty wynik wyszukiwania. Doklejamy jawny
        # marker pustki (model odroznia „nic nie pasuje" od „nic nie zwrocono").
        if (isinstance(wynik, dict) and "_blad" not in wynik
                and not wynik.get("tekstowo") and not wynik.get("pojeciowo")):
            wynik["_pusty"] = True
        return wynik

    @narz(tryb="RO")
    def lex_pakiet(akt: str, numer: str, katalog_sprawy: str = "", sygnatura: str = "") -> dict:
        """Przepis + orzecznictwo + komentarze + linie. Z katalog_sprawy+sygnatura wpina LEX_TRACE (Gate 3)."""
        wynik = ctx.lex_ze_sladem(katalog_sprawy, sygnatura,
                                  lambda nav: nav.pakiet(akt, str(numer)))
        # Nieistniejacy przepis = pusty pakiet bez markera. Doklejamy `_brak_przepisu`
        # (spojnie z lex_artykul _brak i z pakiet() z lex_query) — model nie traktuje
        # pustego pakietu jak potwierdzonego braku regulacji.
        if isinstance(wynik, dict) and wynik.get("przepis") is None:
            wynik["_brak_przepisu"] = True
        return wynik

    @narz(tryb="RO")
    def lex_wiernosc_cytatu(teza_pisma: str, sygnatura: str = "",
                            katalog_sprawy: str = "", sygnatura_sprawy: str = "",
                            sygnatura_orzeczenia: str = "") -> dict:
        """Wiernosc cytatu (Gate 8): cosine(teza_pisma, teza_orzeczenia) w LSA. Wykrywa 'cytat naciagany'.

        UWAGA (audyt v2 #30): `sygnatura_orzeczenia` (alias wsteczny: `sygnatura`)
        to sygnatura ORZECZENIA, nie sprawy — inaczej niż w pozostalych narzedziach,
        gdzie `sygnatura` = sprawa. LEX_TRACE wpina sie przez katalog_sprawy+
        sygnatura_sprawy. Podanie sygnatury SPRAWY tutaj liczy wiernosc dla
        nieistniejacego orzeczenia (NIE_ZNALEZIONO)."""
        syg_orz = sygnatura_orzeczenia or sygnatura
        if not syg_orz:
            raise DanacoError("lex_wiernosc_cytatu: podaj sygnatura_orzeczenia "
                              "(sygnatura ORZECZENIA, nie sprawy).")
        return ctx.lex_ze_sladem(katalog_sprawy, sygnatura_sprawy,
                                 lambda nav: nav.wiernosc_cytatu(teza_pisma, syg_orz))

    # ── pipeline aktualnosci i prowenancji bazy (blueprint §3.6) ──
    @narz(tryb="RO")
    def lex_aktualnosc(prog_przeglad_dni: int = 180, prog_przestarzaly_dni: int = 365,
                       dzis: str = "") -> dict:
        """Znacznik aktualnosci bazy LEX per akt: wiek snapshotu (wersja_od) wzgledem dzis i
        status AKTUALNY / DO_PRZEGLADU / PRZESTARZALY / NIEUSTALONY. Tylko odczyt — raport
        nadzoru, nie zastepuje weryfikacji stanu prawnego przez prowadzacego."""
        import lex_aktualnosc as LA
        return LA.raport_aktualnosci(str(ctx.lex_db), dzis or None,
                                     prog_przeglad_dni, prog_przestarzaly_dni)

    @narz(tryb="RO")
    def lex_manifest(znacznik: str = "") -> dict:
        """Odcisk stanu bazy LEX (sync-marker do zapisania przez hosta): per-akt wersja_od +
        liczba jednostek, liczby zbiorcze i deterministyczny `odcisk` (sha256). `znacznik` —
        etykieta ISO nadawana z zewnatrz."""
        import lex_aktualnosc as LA
        return LA.manifest_bazy(str(ctx.lex_db), znacznik or None)

    @narz(tryb="RO")
    def lex_synchronizacja_diff(manifest_poprzedni: dict) -> dict:
        """„Co sie zmienilo od ostatniej synchronizacji": porownuje zapisany wczesniej manifest
        z biezacym stanem bazy. Zwraca akty dodane/usuniete/zmienione (wersja_od) i delty liczb."""
        import lex_aktualnosc as LA
        return LA.diff_manifestow(manifest_poprzedni, LA.manifest_bazy(str(ctx.lex_db)))

    @narz(tryb="RO")
    def lex_prowenancja_orzeczenia(orzeczenie: dict) -> dict:
        """Bramka ingestu (antyhalucynacja): orzeczenie nie wchodzi do bazy bez sladu prowenancji
        — wymaga sygnatury, sadu, daty wyroku, zrodla i tezy. Zwraca {przyjete, braki}. Nie
        dociaga ani nie zapisuje — to KONTRAKT zasilania, ktory kazda przyszla sciezka musi przejsc."""
        import lex_aktualnosc as LA
        return LA.waliduj_prowenancje_orzeczenia(orzeczenie)
