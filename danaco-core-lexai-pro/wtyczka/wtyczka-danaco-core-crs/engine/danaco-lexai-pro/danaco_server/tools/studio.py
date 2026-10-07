# -*- coding: utf-8 -*-
"""DanacoStudio/Draft/Mowa/Render — generowanie artefaktów (studio_*)."""
from __future__ import annotations

from ..core.envelope import narzedzie


def _studio():
    import studio
    return studio


def register(mcp, ctx) -> None:
    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    @narz(tryb="RW")
    def studio_analiza_prawna(katalog_sprawy: str, sygnatura: str, analiza: dict) -> dict:
        """KEYSTONE: generuje brandowany dokument 'Danaco Core — Analiza prawna'
        (PDF do danaco-canvas/) z danych pojedynczego modulu. Uniwersalny artefakt
        wyniku dla DanacoZarzuty/Koszty/Egzekucja/Proof/Terminy/Orzecznictwo/...
        analiza: {streszczenie, lex, subsumpcja, dekonstrukcja, kreatywna, contra, wnioski, rekomendacja}."""
        return _studio().analiza_prawna(katalog_sprawy, sygnatura, analiza)

    @narz(tryb="RW")
    def studio_artefakt(dokument: str, katalog_sprawy: str, sygnatura: str, ctx: dict | None = None) -> dict:
        """Generuje brandowany artefakt Danaco: dokument in {analiza_prawna, mapa_sprawy,
        karta_kontrolna, memorandum, draft_pisma}. draft_pisma = TYPE 5 (Draft pisma) w
        układzie A–G + watermark, branding Danaco Core CRS (ctx.draft={profil?, sekcje{A..G}});
        NIE pismo procesowe operatora (TYPE 6 = osobny tor). PDF do danaco-canvas/, wersja+hash w .danaco-index."""
        # uwaga: parametr `ctx` (dane dokumentu) to część publicznego kontraktu narzędzia
        # — celowo przesłania ServerContext domknięcia (ciało go nie potrzebuje).
        return _studio().generuj(dokument, katalog_sprawy, sygnatura, ctx)

    @narz(tryb="RW")
    def studio_draft(katalog_sprawy: str, sygnatura: str, profil_pisma: str,
                     komparycja: dict, petitum: list, uzasadnienie: list,
                     zalaczniki: list | None = None, generuj_docx: bool = True,
                     force: bool = False) -> dict:
        """DanacoDraft: kompilacja pisma procesowego z wymuszeniem struktury.
        Waliduje komparycje, petitum, uzasadnienie (>=3 sekcje, >=100 znakow),
        brak placeholderow, bibliografie obowiazkowa (przepis + orzeczenie/linia)
        oraz narracyjnosc (Gate 4 wstepna). Zapisuje draft_pisma do .danaco-index.
        audyt v2 #18: generuj_docx domyslnie True — pismo materializowane do
        danaco-canvas/ i rejestrowane jako eksport, by trafilo do biblioteki
        artefaktow HUB (degradacja do .md gdy brak python-docx; rejestracja w
        try/except nie blokuje draftu).
        profil_pisma in {pozew, apelacja, zazalenie, skarga_kasacyjna, skarga_wsa,
        odpowiedz_na_pozew, sprzeciw, wniosek, odwolanie, subsydiarny_akt_oskarzenia, oswiadczenie}."""
        from danaco_draft import draft as _draft
        from danaco_draft.draft import DraftError
        from ..core.envelope import DanacoError
        try:
            return _draft.uruchom_draft(katalog_sprawy, sygnatura, profil_pisma,
                                        komparycja, petitum, uzasadnienie,
                                        zalaczniki=zalaczniki, generuj_docx=generuj_docx,
                                        force=force)
        except DraftError as e:
            raise DanacoError(
                "BLAD_DRAFT",
                str(e),
                {"typ": "DraftError", "katalog_sprawy": katalog_sprawy,
                 "sygnatura": sygnatura, "profil_pisma": profil_pisma},
            ) from e

    # ── DanacoMowa — wystapienia ustne ──
    @narz(tryb="RO")
    def studio_mowa_koncowa(rezim: str, rola_strony: str, teza_glowna: str,
                            zarzuty_glowne: list, dowody_kluczowe: list, petitum: list,
                            sila_zarzutow: dict | None = None) -> dict:
        """DanacoMowa: struktura mowy koncowej (rama, stan faktyczny, subsumpcja,
        rozprawa z przeciwnikiem, petitum) z budzetem czasu. rezim: cywilny/karny/..."""
        from danaco_mowa import mowa
        return mowa.generuj_mowe_koncowa(rezim, rola_strony, teza_glowna,
                                         zarzuty_glowne, dowody_kluczowe, petitum, sila_zarzutow)

    @narz(tryb="RO")
    def studio_plan_przesluchan(swiadkowie: list, rola_strony: str = "powod") -> list:
        """DanacoMowa: plan przesluchan dla listy swiadkow (cel, fakty kluczowe,
        punkty atakujace dla swiadkow obcych)."""
        from danaco_mowa import mowa
        return mowa.generuj_plan_przesluchan(swiadkowie, rola_strony)

    @narz(tryb="RO")
    def studio_anti_cross(swiadek_imie: str, fakty_swiadek_zna: list, luki_swiadka: list,
                          przewidywane_pytania_przeciwnika: list | None = None) -> dict:
        """DanacoMowa: przygotowanie wlasnego swiadka do pytan krzyzowych przeciwnika."""
        from danaco_mowa import mowa
        return mowa.generuj_anti_cross(swiadek_imie, fakty_swiadek_zna, luki_swiadka,
                                       przewidywane_pytania_przeciwnika)

    @narz(tryb="RO")
    def studio_memorandum_rozprawa(rezim: str, rola_strony: str, teza_glowna: str,
                                   zarzuty_glowne: list, dowody_kluczowe: list, petitum: list,
                                   swiadkowie: list | None = None,
                                   linia_przeciwnika: list | None = None,
                                   sila_zarzutow: dict | None = None) -> dict:
        """DanacoMowa (asystent rozprawy, F5): scala w jedno memorandum „na sale" mowe koncowa,
        plan przesluchan, bank ripost na linie przeciwnika, mape dowodow oraz liste przepisow do
        szybkiego `lex_pakiet`. linia_przeciwnika: lista argumentow (string lub {argument, riposta,
        oparcie}). Kompozycja generatorow DanacoMowa — material roboczy prowadzacego."""
        from danaco_mowa import mowa
        return mowa.memorandum_na_sale(rezim, rola_strony, teza_glowna, zarzuty_glowne,
                                       dowody_kluczowe, petitum, swiadkowie=swiadkowie,
                                       linia_przeciwnika=linia_przeciwnika,
                                       sila_zarzutow=sila_zarzutow)

    # ── DanacoRender — widok wg audytorium ──
    @narz(tryb="RO")
    def studio_render(raport: dict, audytorium: str = "kancelaria") -> dict:
        """DanacoRender: dostosowuje raport do audytorium. audytorium in
        {kancelaria (pelny), klient (bez zargonu i pewnosci %), sad (jezyk procesowy)}."""
        from danaco_render import render
        ren = {"kancelaria": render.render_dla_kancelarii,
               "klient": render.render_dla_klienta,
               "sad": render.render_dla_sadu}.get(audytorium, render.render_dla_kancelarii)
        return ren(raport)
