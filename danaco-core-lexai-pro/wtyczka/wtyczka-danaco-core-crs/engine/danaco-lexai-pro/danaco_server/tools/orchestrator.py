# -*- coding: utf-8 -*-
"""DanacoOrchestrator/Agenci/Kontrakty — sterowanie tokiem i walidacja etapów
(orchestrator_*, kontrakt_*, etap_waliduj, profil_waliduj, role_waliduj, agent_rejestr)."""
from __future__ import annotations

from ..core.envelope import narzedzie


def register(mcp, ctx) -> None:
    from rejestr import DanacoRejestr

    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    # ── DanacoOrchestrator — router + armata ──
    @narz(tryb="RO")
    def orchestrator_router(katalog_sprawy: str, sygnatura: str) -> dict:
        """Router stanu wejscia: 1a (brak akt) / 1b (akta) / 1c (sprawa w toku) -> pipeline."""
        from danaco_orchestrator import orchestrator
        return orchestrator.router_wejscia(katalog_sprawy, sygnatura)

    @narz(tryb="RW")
    def orchestrator_armata(katalog_sprawy: str, sygnatura: str) -> dict:
        """Selekcja armaty glownej = najsilniejsza sciezka grafu sprawy. Zapis do sprawy.
        Sila sciezki: minimum (najslabsze ogniwo) + wartosc oczekiwana (pulap x sr.
        geometryczna), NIE srednia — wynik niesie jawne skladowe (min_ogniwa, pulap,
        wartosc_oczekiwana). Decyzja agenta Strateg (danaco_strategia.strateg)."""
        from danaco_orchestrator import orchestrator
        return orchestrator.selekcja_armaty(katalog_sprawy, sygnatura)

    @narz(tryb="RW")
    def orchestrator_checkpoint(katalog_sprawy: str, sygnatura: str, punkt: str,
                                decyzja: str = "", uzasadnienie: str = "") -> dict:
        """TWARDY checkpoint decyzji operatora — tok staje i czeka na czlowieka.
        punkt in {WIODACA_LINIA (zatwierdz wiodaca linie po DanacoTrigger),
        WERDYKT_SEDZIEGO (reakcja na werdykt probnego sadu po DanacoSedzia),
        BRIEF (zatwierdz brief przed redakcja pisma)}. Bez `decyzja` — zwraca, co
        zatwierdzasz, gdzie zajrzec i dozwolone decyzje (status OCZEKUJE). Z `decyzja`
        — rejestruje ja: akceptujaca otwiera bramke (orchestrator_petla rusza dalej),
        inne (ZMIEN_LINIE/ARMATA_ZAPASOWA/PRZEBUDUJ/POPRAW) zawracaja tok. Bez decyzji
        akceptujacej petla NIE przekroczy tego punktu."""
        from danaco_orchestrator import orchestrator
        return orchestrator.checkpoint(katalog_sprawy, sygnatura, punkt,
                                       decyzja or None, uzasadnienie)

    # ── DanacoAgenci — warstwa tozsamosci + petla delegacji (F1) ──
    @narz(tryb="RO")
    def agent_rejestr(komponent: str = "") -> dict:
        """Tozsamosc agenta zwiazana z komponentem (1:1 z kontraktem). Bez argumentu —
        pelny rejestr agentow (liczba w zwracanym polu `liczba`). komponent in
        {DanacoWszczecie, DanacoLex, DanacoTerminy, ...}."""
        from danaco_agenci import rejestr_agentow as RA
        if komponent:
            return RA.agent(komponent)
        return {"liczba": len(RA.wszyscy()), "agenci": RA.wszyscy(),
                "sekwencja_pelna": RA.sekwencja_pelna()}

    @narz(tryb="RW")
    def orchestrator_deleguj(katalog_sprawy: str, sygnatura: str, komponent: str,
                             rygor: str = "rygor") -> dict:
        """Deleguje JEDEN komponent jego agentowi i ocenia wynik wzgledem kontraktu
        (etap_waliduj). Zwraca {agent, etap, ocena, decyzja: DALEJ/ZAWROC/CZEKA}.
        Slad delegacji i oceny trafia do .danaco-log (AGENT_DELEGOWANY/AGENT_OCENA)."""
        from danaco_orchestrator import orchestrator
        return orchestrator.deleguj(katalog_sprawy, sygnatura, komponent, rygor)

    @narz(tryb="RW")
    def orchestrator_petla(katalog_sprawy: str, sygnatura: str,
                           sekwencja: list | None = None, rygor: str = "rygor") -> dict:
        """Pelna petla toku akta->pismo. CUTOVER F4: DOMYSLNIE sciezka PER-ETAP
        (7 agentow etapowych Start->Renewal przez orchestrator.pipeline) — kontrakt
        zlozony, bramki Orchestratora, probny sad po strategii. Wynik niesie ADAPTER
        KSZTAŁTU wstecz zgodny ('kroki' + 'decyzja_koncowa'/'stan') z 'tryb':'etapy'.
        Awaryjny rollback do starej petli per-komponent: env DANACO_PIPELINE=komponenty.
        Routing po jakosci — pierwszy ZAWROC/CZEKA/CZEKA_NA_DECYZJE zatrzymuje tok."""
        from danaco_orchestrator import orchestrator
        return orchestrator.pipeline(katalog_sprawy, sygnatura, sekwencja=sekwencja,
                                     rygor=rygor)

    @narz(tryb="RW")
    def orchestrator_wznow(katalog_sprawy: str, sygnatura: str) -> dict:
        """Wznowienie przerwanej petli: czyta pozycje z sekcji
        `orkiestracja` indexu, waliduje spojnosc komponentow ukonczonych (sekcje
        nadal spelniaja kontrakt etapu) i zwraca plan wznowienia od ostatniego
        SPOJNEGO punktu — {wznowienie, pozycja, od_komponentu, sekwencja_pozostala}
        do podania w orchestrator_petla(sekwencja=...). Petla ukonczona albo brak
        checkpointu -> czytelne {wznowienie: false, powod, opis}."""
        from danaco_orchestrator import orchestrator
        return orchestrator.wznow(katalog_sprawy, sygnatura)

    @narz(tryb="RW")
    def orchestrator_etap(katalog_sprawy: str, sygnatura: str, klaster: str = "",
                          rygor: str = "rygor") -> dict:
        """Uruchamia JEDEN ETAP ANALIZY jako jednostke: sekwencje komponentow klastra
        operacyjnego (kanon SKILL.md par.5 w kodzie — KLASTRY_OPERACYJNE), z delegacja
        agentowa i ocena jakosci po kazdym kroku. Pierwszy ZAWROC/CZEKA zatrzymuje etap
        i wskazuje braki do uzupelnienia. Bez argumentu `klaster` — zwraca slownik
        dostepnych klastrow (DanacoControl, DanacoIntake, DanacoDiagnostic, DanacoLex,
        DanacoSubsumpcja, DanacoContra, DanacoStrategia, DanacoStudio, DanacoGate,
        DanacoEgzekucja) z ich komponentami."""
        from danaco_kontrakty import kontrakty as K
        if not klaster:
            return {"klastry": K.KLASTRY_OPERACYJNE}
        from danaco_orchestrator import orchestrator
        return orchestrator.petla_klastra(katalog_sprawy, sygnatura, klaster, rygor)

    # ── DanacoKontrakty — warunki pracy + walidacja etapów ──
    @narz(tryb="RO")
    def kontrakt_etap(etap: str) -> dict:
        """Zwraca pelny kontrakt etapu: wymagane sekcje, progi (per rygor), reguly, zakazy.
        etap in {DanacoWszczecie, DanacoDiagnostic, DanacoLex, DanacoSubsumpcja, DanacoFlow,
        DanacoContra, DanacoTrigger, DanacoStudio, DanacoGate, DanacoReach}."""
        from danaco_kontrakty import kontrakty as K
        return K.KONTRAKTY.get(etap, {"_brak": True, "etap": etap, "dostepne": list(K.KONTRAKTY)})

    @narz(tryb="RO")
    def etap_waliduj(katalog_sprawy: str, sygnatura: str, etap: str, rygor: str = "rygor") -> dict:
        """Waliduje sprawe wzgledem kontraktu etapu (progi pelnego zakresu analiz).
        Zwraca 'wymagane vs faktyczne' dla kazdego niespelnionego progu."""
        from danaco_audit import walidatory_etapow as W
        idx = DanacoRejestr(katalog_sprawy, sygnatura)._wczytaj_index()
        return W.waliduj_etap(idx, etap, rygor)

    @narz(tryb="RO")
    def role_waliduj(rola: str, rezim: str) -> dict:
        """Czy rola procesowa jest dopuszczalna w rezimie (ROLE_PER_REZIM)."""
        from danaco_audit import walidatory_etapow as W
        return W.waliduj_role(rola, rezim)

    @narz(tryb="RO")
    def profil_waliduj(profil: str, rezim: str) -> dict:
        """Czy profil pisma jest dopuszczalny w rezimie."""
        from danaco_audit import walidatory_etapow as W
        return W.waliduj_profil(profil, rezim)
