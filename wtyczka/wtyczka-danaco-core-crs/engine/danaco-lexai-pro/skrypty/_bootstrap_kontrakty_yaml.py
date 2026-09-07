#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Bootstrap (JEDNORAZOWY, wykonany w fazie F2 — HISTORYCZNY, nie uruchamiaj ponownie
====================================================================================
przeciwko żywemu repo): danaco-kontrakty/*.yaml z żywych modułów, stan na F2.

Wytwarzał źródło prawdy kontraktów (katalog `danaco-kontrakty/` — dziś pod
`engine/danaco-kontrakty/`) z ówczesnych `danaco_kontrakty.kontrakty` +
`danaco_agenci.rejestr_agentow` + sekcji narzędziowych SKILL.md. Wartości progów
NIE były kopiowane — zapisywana była referencja symboliczna do
`danaco_wspolne/progi.py` (jedyne źródło liczb).

Po bootstrapie źródłem prawdy są pliki YAML (`engine/danaco-kontrakty/*.yaml`),
a `skrypty/generuj_warstwy.py` odtwarza z nich warstwy pochodne. Skrypt zostaje
w repo jako zapis pochodzenia danych (audytowalność), nie jest częścią pipeline'u.

⚠ DWIE PRZYCZYNY, dla których PONOWNE URUCHOMIENIE dziś jest NIEBEZPIECZNE:
1. **Ścieżka skilli jest stara.** `main()` czyta `KORZEN / "skills" / slug /
   "SKILL.md"` — w fazie F2 to była realna lokalizacja skilli komponentowych.
   Od reorganizacji na `components/<grupa>-group/danaco-*/` (i od uruchomienia
   `skrypty/generuj_etapy.py`, które PRZEJĘŁO katalog `engine/skills/` na
   siedem modułów zbiorczych Case–Delta) ta ścieżka wskazuje na CUDZE pliki:
   dziś pod `engine/skills/<slug>/` leżą moduły zbiorcze (case, akta, ratio,
   strategia, sad, redakcja, delta), NIE pojedyncze komponenty `danaco-*`.
   Uruchomienie `main()` bez poprawki ścieżki kończy się `FileNotFoundError`
   dla każdego agenta komponentowego (np. `danaco-wszczecie`).
2. **Nadpisałoby ręcznie utrzymywane pliki.** `engine/danaco-kontrakty/*.yaml`
   od bootstrapu F2 zyskało komentarze wyjaśniające (rozgraniczenie bramek
   DanacoGate 0–9 od wewnętrznych inwariantów R1–R10/P1–P9, notatki o
   rozjazdach `bramki:`/dokumentacji), których `dump()` poniżej NIE zachowuje —
   regeneracja nadpisałaby je bez śladu. Jeśli kiedyś potrzebny będzie realny
   ponowny bootstrap, napraw najpierw ścieżkę (patrz niżej) i uruchom
   WYŁĄCZNIE do katalogu tymczasowego, porównaj diff ręcznie, nie nadpisuj
   `engine/danaco-kontrakty/` bezpośrednio.
"""
import re
import sys
from pathlib import Path

import yaml

_TU = Path(__file__).resolve()
LEXAI = _TU.parents[1]
KORZEN = _TU.parents[2]
sys.path.insert(0, str(LEXAI))

from danaco_kontrakty import kontrakty as K       # noqa: E402
from danaco_agenci import rejestr_agentow as RA   # noqa: E402
from danaco_wspolne import progi                  # noqa: E402

# Mapa referencji symbolicznych: klucz progu -> ścieżka w danaco_wspolne/progi.py
REFS = {
    "DanacoDiagnostic": {"progi": {
        "min_faktow": "progi.KONSTRUKCJA.min_faktow_zidentyfikowanych",
        "min_dowodow": "progi.KONSTRUKCJA.min_dowodow_powiazanych",
        "min_korelacji_krossdok": "progi.KONSTRUKCJA.min_korelacji_krossdok",
        "min_znalezisk_dekonstrukcji": "progi.DEKONSTRUKCJA.min_znalezisk_lacznie",
        "min_znalezisk_per_wymiar": "progi.DEKONSTRUKCJA.min_znalezisk_per_wymiar",
        "liczba_wymiarow_dekonstrukcji": "progi.DEKONSTRUKCJA.liczba_wymiarow"}},
    "DanacoLex": {"progi_per_rygor": "progi.LEX_PER_RYGOR"},
    "DanacoSubsumpcja": {"progi": {
        "min_elementow_kotwicy": "progi.SUBSUMPCJA_KLASYCZNA.min_elementow_kotwicy",
        "min_wariantow_pvp": "progi.SUBSUMPCJA_KLASYCZNA.min_wariantow_pvp",
        "min_kandydatow_armaty": "progi.SUBSUMPCJA_KLASYCZNA.min_kandydatow_armaty",
        "min_norm_oczywistych_per_teza": "progi.RATIO_DIAGNOSTYKA.min_norm_oczywistych_per_teza",
        "min_norm_nieoczywistych_per_teza": "progi.RATIO_DIAGNOSTYKA.min_norm_nieoczywistych_per_teza",
        "min_kontrargumentow_per_teza": "progi.RATIO_DIAGNOSTYKA.min_kontrargumentow_per_teza",
        "max_kandydatow_armaty_glownej": "progi.RATIO_DIAGNOSTYKA.max_kandydatow_armaty_glownej"}},
    "DanacoFlow": {"progi_per_rygor": {
        "liberalny": {"min_propozycji_lacznie": "progi.SUBSUMPCJA_KREATYWNA.min_propozycji_lacznie"},
        "rygor": {"min_propozycji_lacznie": "progi.SUBSUMPCJA_KREATYWNA.min_propozycji_lacznie"},
        "sciezka_sn": {"min_propozycji_lacznie": "progi.SUBSUMPCJA_KREATYWNA.min_propozycji_sciezka_sn"}},
        "progi": {
        "min_propozycji_per_wymiar": "progi.SUBSUMPCJA_KREATYWNA.min_propozycji_per_wymiar",
        "liczba_wymiarow": "progi.SUBSUMPCJA_KREATYWNA.liczba_wymiarow"}},
    "DanacoContra": {"progi": {
        "min_kontrargumentow": "progi.CONTRA.min_kontrargumentow",
        "min_pozycji_macierzy_ryzyka": "progi.CONTRA.min_pozycji_macierzy_ryzyka",
        "min_kontrargumentow_per_teza": "progi.RATIO_DIAGNOSTYKA.min_kontrargumentow_per_teza"}},
    "DanacoTrigger": {"progi": {
        "min_kandydatow_armaty_glownej": "progi.RATIO_DIAGNOSTYKA.min_kandydatow_armaty_glownej",
        "max_kandydatow_armaty_glownej": "progi.RATIO_DIAGNOSTYKA.max_kandydatow_armaty_glownej"}},
    "DanacoStudio": {"progi": {
        "liczba_elementow_briefu": "progi.KONSPEKT.liczba_elementow_konstytutywnych",
        "min_linii_pisma": "progi.PISMO_LINT.min_linii_pisma",
        "min_odwolan_do_rol_stron": "progi.PISMO_LINT.min_odwolan_do_rol_stron",
        "max_zdan_warunkowych": "progi.PISMO_LINT.max_zdan_warunkowych",
        "max_linii_wypunktowanych": "progi.PISMO_LINT.max_linii_wypunktowanych"}},
    "DanacoGate": {"progi": {
        "wymagane_pass": "progi.AUDYT.wymagane_pass_dla_dopuszczenia"}},
}


def rozwiaz(ref: str):
    czesci = ref.split(".")[1:]
    obj = getattr(progi, czesci[0])
    for c in czesci[1:]:
        obj = obj[c]
    return obj


def main() -> int:
    # Weryfikacja referencji względem żywych wartości — bootstrap nie może kłamać.
    for komp, refs in REFS.items():
        k = K.KONTRAKTY[komp]
        for pk, ref in refs.get("progi", {}).items():
            assert rozwiaz(ref) == k["progi"][pk], (komp, pk)
        ppr = refs.get("progi_per_rygor")
        if isinstance(ppr, str):
            assert rozwiaz(ppr) == k["progi_per_rygor"], komp
        elif isinstance(ppr, dict):
            for ryg, m in ppr.items():
                for pk, ref in m.items():
                    assert rozwiaz(ref) == k["progi_per_rygor"][ryg][pk], (komp, ryg, pk)
    print("referencje symboliczne: OK")

    # Narzędzia per skill — z sekcji narzędziowych SKILL.md, ograniczone do definicji
    # narzędzi serwera (faza 3: pakiet danaco_server/tools/, dawniej monolit server.py)
    zrodla = sorted((LEXAI / "danaco_server" / "tools").glob("*.py")) + [LEXAI / "server.py"]
    src = "\n".join(p.read_text(encoding="utf-8") for p in zrodla if p.exists())
    narzedzia_serwera = [n for n in re.findall(r"\bdef\s+(\w+)\(", src)
                         if not n.startswith("_") and n != "register"]

    out = KORZEN / "danaco-kontrakty"
    out.mkdir(exist_ok=True)

    def dump(p: Path, doc: dict) -> None:
        txt = yaml.safe_dump(doc, sort_keys=False, allow_unicode=True, width=100,
                             default_flow_style=False)
        p.write_text(txt, encoding="utf-8", newline="\n")

    # Lokalizacja realna dziś: components/<grupa>-group/<slug>/SKILL.md (repo root).
    # `KORZEN / "skills"` jest z fazy F2 i dziś wskazuje na CUDZE pliki — od
    # generuj_etapy.py katalog engine/skills/ trzyma 7 modułów zbiorczych
    # Case-Delta, nie pojedyncze komponenty. Szukamy po slugu, nie zakładamy
    # układu podkatalogów grup (mogą się zmieniać niezależnie od tego skryptu).
    _WSZYSTKIE_SKILL_MD = {
        p.parent.name: p for p in (KORZEN.parent / "components").glob("*/*/SKILL.md")
    }
    for a in RA.wszyscy():
        komp, slug = a["komponent"], a["skill"]
        skill_md_path = _WSZYSTKIE_SKILL_MD.get(slug)
        if skill_md_path is None:
            # np. danaco-orchestrator: folder components/infra-group/danaco-orchestrator/
            # jest celowo pusty (spec żyje w orchestrator/ najwyższego poziomu) — brak
            # SKILL.md tu nie jest błędem bootstrapu, tylko udokumentowaną luką.
            print(f"  [pominięto] {slug}: brak components/*/{slug}/SKILL.md "
                  f"(sprawdź, czy to znany, udokumentowany wyjątek)")
            narzedzia = []
        else:
            skill_md = skill_md_path.read_text(encoding="utf-8")
            narzedzia = [n for n in narzedzia_serwera if re.search(r"`%s\b" % n, skill_md)]
        doc = {"komponent": komp, "warstwa": a["warstwa"], "agent": a["id"],
               "skill": slug, "runner": "runner.py", "narzedzia": narzedzia}
        if komp in K.KONTRAKTY:
            kon = {}
            refs = REFS.get(komp, {})
            for klucz, w in K.KONTRAKTY[komp].items():
                if klucz == "progi":
                    kon[klucz] = {pk: refs.get("progi", {}).get(pk, pv) for pk, pv in w.items()}
                elif klucz == "progi_per_rygor":
                    kon[klucz] = refs["progi_per_rygor"]
                else:
                    kon[klucz] = w
            doc["kontrakt"] = kon
        elif komp in K.MODUL_SKILLE:
            doc["kontrakt_modulu"] = dict(K.MODUL_SKILLE[komp])
        dump(out / f"{slug}.yaml", doc)

    dump(out / "_wspolne.yaml", {
        "rygory": list(K.RYGORY),
        "rezimy": list(K.REZIMY),
        "profile_zaskarzeniowe": list(K.PROFILE_ZASKARZENIOWE),
        "profile_pierwszoinstancyjne": list(K.PROFILE_PIERWSZOINSTANCYJNE),
        "kolejnosc_kontraktow": list(K.KONTRAKTY),
        "kolejnosc_modulow": list(K.MODUL_SKILLE),
        "klastry_operacyjne": {k: dict(v) for k, v in K.KLASTRY_OPERACYJNE.items()},
    })
    print("zapisano:", len(list(out.glob("*.yaml"))), "plików YAML w danaco-kontrakty/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
