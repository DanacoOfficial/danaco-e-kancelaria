#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGenerujWarstwy — warstwy pochodne z jednego źródła prawdy (F2 / to-be §6.1–6.2)
=====================================================================================

ŹRÓDŁO PRAWDY: katalog `danaco-kontrakty/` (korzeń repo) — jeden plik YAML per
komponent (32) + `_wspolne.yaml` (rygory, reżimy, profile pism, klastry
operacyjne, kolejność). Wartości liczbowe progów NIE mieszkają w YAML — YAML
trzyma referencje symboliczne (np. `progi.LEX_PER_RYGOR`), a liczby pozostają
wyłącznie w `danaco_wspolne/progi.py`.

Z tego źródła generator wytwarza:
  1. `danaco_kontrakty/kontrakty.py` — słownik runtime dla walidatorów
     (funkcjonalnie identyczny: testy test_kontrakty*.py są wyrocznią);
  2. blok `danaco:` we frontmatterze YAML każdego `skills/danaco-*/SKILL.md`
     (komponent, agent, runner, narzedzia, bramki — wiązanie skill→agent→runner);
  3. sekcję kontraktową między `<!-- KONTRAKT:START -->` a `<!-- KONTRAKT:END -->`
     w tych samych SKILL.md (treść autorska poza znacznikami NIENARUSZONA);
  4. `agents/<komponent>.md` — tożsamości agentów (rendering współdzielony
     z `generuj_agentow.py`, by obie drogi dawały identyczny plik).

Walidacja krzyżowa: każde narzędzie z listy `narzedzia` musi istnieć w pakiecie
serwera `danaco_server/tools/*.py` (grep po definicjach `def <nazwa>`; pliki
czytane tylko do odczytu) — faza 3 przeniosła definicje z monolitu server.py.

Użycie:
    python3 skrypty/generuj_warstwy.py            # zapis warstw pochodnych
    python3 skrypty/generuj_warstwy.py --sprawdz  # raport spójności bez zapisu
                                                  # (kod wyjścia 1 przy rozjeździe — CI/pre-commit)
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import yaml

_TU = Path(__file__).resolve()
_LEXAI = _TU.parents[1]
_KORZEN = _TU.parents[2]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_TU.parent))

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

START = "<!-- KONTRAKT:START -->"
END = "<!-- KONTRAKT:END -->"

_NAGLOWEK_PY = ("# GENEROWANE przez skrypty/generuj_warstwy.py z danaco-kontrakty/*.yaml "
                "— nie edytuj ręcznie (źródło prawdy: YAML + danaco_wspolne/progi.py).")


# ── Wczytanie źródła prawdy ──────────────────────────────────────────────────

def wczytaj_zrodlo(korzen: Path | None = None) -> dict:
    """Czyta danaco-kontrakty/*.yaml; zwraca {'komponenty': {slug: doc}, 'wspolne': {...}}."""
    korzen = korzen or _KORZEN
    katalog = korzen / "danaco-kontrakty"
    komponenty: dict[str, dict] = {}
    for p in sorted(katalog.glob("*.yaml")):
        if p.name.startswith("_"):
            continue  # pliki konfiguracyjne (_wspolne.yaml, _bramki.yaml…) bez klucza `skill:`
        doc = yaml.safe_load(p.read_text(encoding="utf-8"))
        komponenty[doc["skill"]] = doc
    wspolne = yaml.safe_load((katalog / "_wspolne.yaml").read_text(encoding="utf-8"))
    return {"komponenty": komponenty, "wspolne": wspolne}


def _po_komponencie(zrodlo: dict) -> dict[str, dict]:
    return {d["komponent"]: d for d in zrodlo["komponenty"].values()}


# ── Emisja danaco_kontrakty/kontrakty.py ─────────────────────────────────────

def _wyr(v) -> str:
    """Wyrażenie pythonowe wartości; stringi `progi.X.y` to referencje symboliczne."""
    if isinstance(v, str) and v.startswith("progi."):
        cz = v.split(".")
        if len(cz) == 2:
            return f"progi.{cz[1]}"
        return "progi." + cz[1] + "".join(f'["{c}"]' for c in cz[2:])
    return repr(v)


def _blok(v, wciecie: int) -> str:
    if isinstance(v, dict):
        if not v:
            return "{}"
        linie = [f'{" " * (wciecie + 4)}{_wyr(k)}: {_blok(w, wciecie + 4)},'
                 for k, w in v.items()]
        return "{\n" + "\n".join(linie) + "\n" + " " * wciecie + "}"
    if isinstance(v, list):
        if not v:
            return "[]"
        if all(isinstance(x, (int, str)) for x in v) and sum(len(_wyr(x)) + 2 for x in v) < 76:
            return "[" + ", ".join(_wyr(x) for x in v) + "]"
        linie = [f'{" " * (wciecie + 4)}{_blok(x, wciecie + 4)},' for x in v]
        return "[\n" + "\n".join(linie) + "\n" + " " * wciecie + "]"
    return _wyr(v)


def _krotka(elementy: list) -> str:
    return "(" + ", ".join(repr(e) for e in elementy) + ("," if len(elementy) == 1 else "") + ")"


def zbuduj_kontrakty_py(zrodlo: dict) -> str:
    """Buduje pełny tekst danaco_kontrakty/kontrakty.py (funkcjonalnie identyczny)."""
    w = zrodlo["wspolne"]
    po_komp = _po_komponencie(zrodlo)

    kontrakty_linie = []
    for etap in w["kolejnosc_kontraktow"]:
        kontrakty_linie.append(f'    "{etap}": ' + _blok(po_komp[etap]["kontrakt"], 4) + ",")
    moduly_linie = []
    for modul in w["kolejnosc_modulow"]:
        moduly_linie.append(f'    "{modul}": ' + _blok(po_komp[modul]["kontrakt_modulu"], 4) + ",")
    klastry_linie = []
    for nazwa, d in w["klastry_operacyjne"].items():
        klastry_linie.append(f'    "{nazwa}": ' + _blok(d, 4) + ",")
    moduly_zb_linie = []
    for slug, d in (w.get("moduly_zbiorcze") or {}).items():
        moduly_zb_linie.append(f'    "{slug}": ' + _blok(d, 4) + ",")

    profile_zask = _krotka(w["profile_zaskarzeniowe"])
    profile_pierw = _krotka(w["profile_pierwszoinstancyjne"])

    return f'''#!/usr/bin/env python3
# -*- coding: utf-8 -*-
{_NAGLOWEK_PY}
"""
DanacoKontrakty — jedno źródło prawdy warunków pracy (Danaco Core CRS Pro)
=========================================================================

Każdy etap/moduł ma KONTRAKT: wymagane sekcje w .danaco-index, progi liczbowe
(także per rygor), reguły jakościowe i format artefaktu wynikowego. Ten sam
kontrakt napędza trzy rzeczy:
  1) WALIDATORY (kod wymuszający — danaco_audit/walidatory_etapow.py),
  2) INSTRUKCJE skilli (SKILL.md/INSTRUKCJA generowane z kontraktów),
  3) TESTY (każdy próg/reguła ma test).

Plik jest GENEROWANY z danaco-kontrakty/<komponent>.yaml (skrypty/generuj_warstwy.py).
Zmiana progu = zmiana w jednym miejscu (danaco_wspolne/progi.py albo YAML).
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from danaco_wspolne import progi  # noqa: E402

RYGORY = {_krotka(w["rygory"])}
REZIMY = {_krotka(w["rezimy"])}

# Profile pism per kategoria (zaskarżeniowe wymagają Gate 5)
PROFILE_ZASKARZENIOWE = {profile_zask}
PROFILE_PIERWSZOINSTANCYJNE = {profile_pierw}

# ── Kontrakty etapów (źródło: danaco-kontrakty/*.yaml + danaco_wspolne/progi.py) ──
KONTRAKTY: dict[str, dict] = {{
{chr(10).join(kontrakty_linie)}
}}

# Moduł-skille (artefakt = Analiza prawna; DanacoStyl ma artefakt własny — raport lintu)
MODUL_SKILLE = {{
{chr(10).join(moduly_linie)}
}}


# ── Klastry operacyjne — wykonywalne spięcie komponentów w ETAPY ANALIZY ──
# Kanon struktury z SKILL.md §5 / ARCHITEKTURA_AGENTOWA.md §6, przeniesiony do danych:
# klaster = uruchamialna jednostka pracy (sekwencja komponentów delegowanych agentom
# przez orkiestratora z oceną jakości po każdym kroku — funkcja `petla_klastra()`,
# narzędzie `orchestrator_deleguj` z `parametry.klaster`). Komponenty etapowe
# podlegają walidacji progowej (KONTRAKTY); usługi/moduły bez kontraktu są
# delegowane ze śladem w logu (BEZ_PROGOW). System RÓWNOLEGŁY do MODULY_ZBIORCZE
# niżej (10 klastrów tu vs 7 modułów tam — inny podział tych samych komponentów;
# oba żywe, porównywane testem parytetu `test_parytet_etapy.py`, faza F3) — nie
# ten sam byt. Klaster NIE ma własnego slug-a skilla (pole `skill_etapu` usunięte
# 2026-07-01 — wskazywało na skille `etap-*` skasowane w P-1, nieczytane przez
# żaden kod).
KLASTRY_OPERACYJNE = {{
{chr(10).join(klastry_linie)}
}}


# ── Moduły zbiorcze Case–Delta — „widoczne drzwi" (MASTER §2.2, §5, §4.3 P-1/P-2) ──
# 7 grubych wejść scenariuszowych. Za każdymi drzwiami orchestrator deleguje WPROST
# do komponentów `danaco-*` (Wzorzec 1, statyczny PLAN; bez warstwy pośredniej, bez
# rejestracji serwera — D-1). Pochłaniają 10 skilli `etap-*` (kasowane jako osobne
# pozycje; etap-audyt→bramki/Gate, etap-sterowanie→orchestrator NIE są drzwiami).
# `komponenty` = slugi `danaco-*` w kolejności delegacji (kontrakt C-1, pole
# `komponenty`); `sekcje_vault` = sekcje vault zasilane przez moduł.
# Slug SKILLA modułu = klucz mapy (skills/<slug>/ — generowany przez
# skrypty/generuj_etapy.py): jedne drzwi zamiast 33 komponentów.
MODULY_ZBIORCZE = {{
{chr(10).join(moduly_zb_linie)}
}}


def klaster(nazwa: str) -> dict:
    """Zwraca definicję klastra operacyjnego; KeyError gdy nieznany."""
    return KLASTRY_OPERACYJNE[nazwa]


def wszystkie_klastry() -> list[str]:
    return list(KLASTRY_OPERACYJNE)


def modul_zbiorczy(slug: str) -> dict:
    """Zwraca definicję modułu zbiorczego Case–Delta; KeyError gdy nieznany."""
    return MODULY_ZBIORCZE[slug]


def wszystkie_moduly_zbiorcze() -> list[str]:
    return list(MODULY_ZBIORCZE)


def kontrakt(etap: str) -> dict:
    """Zwraca kontrakt etapu; KeyError gdy nieznany."""
    return KONTRAKTY[etap]


def progi_lex(rygor: str) -> dict:
    """Progi wywołań nawigatora LEX per rygor."""
    if rygor not in progi.LEX_PER_RYGOR:
        raise ValueError(f"Nieznany rygor: {{rygor}}. Dozwolone: {{RYGORY}}")
    return progi.LEX_PER_RYGOR[rygor]


def min_propozycji_kreatywnych(rygor: str) -> int:
    """Min. propozycji argumentacji nieoczywistej per rygor."""
    k = KONTRAKTY["DanacoFlow"]["progi_per_rygor"]
    return k.get(rygor, k["rygor"])["min_propozycji_lacznie"]


def czy_zaskarzeniowy(profil: str) -> bool:
    return (profil or "").lower() in PROFILE_ZASKARZENIOWE


def wszystkie_etapy() -> list[str]:
    return list(KONTRAKTY)


if __name__ == "__main__":
    import json
    print("etapy:", wszystkie_etapy())
    print("LEX progi rygor:", progi_lex("rygor"))
    print("kreatywna sciezka_sn:", min_propozycji_kreatywnych("sciezka_sn"))
    print("DanacoDiagnostic progi:", json.dumps(KONTRAKTY["DanacoDiagnostic"]["progi"], ensure_ascii=False))
'''


# ── SKILL.md: frontmatter `danaco:` + sekcja KONTRAKT:START/END ──────────────

def _fm_danaco(doc: dict) -> str:
    bramki = _bramki(doc)
    narzedzia = ", ".join(doc.get("narzedzia") or [])
    return (
        "danaco:\n"
        f"  komponent: {doc['komponent']}\n"
        f"  agent: {doc['agent']}\n"
        f"  runner: {doc['runner']}\n"
        f"  narzedzia: [{narzedzia}]\n"
        f"  bramki: [{', '.join(map(str, bramki))}]\n"
    )


def _bramki(doc: dict) -> list:
    if "kontrakt" in doc:
        return doc["kontrakt"].get("bramki", [])
    if "kontrakt_modulu" in doc:
        return doc["kontrakt_modulu"].get("bramki", [])
    return []


def _blok_kontraktu_md(doc: dict) -> str:
    slug, komp = doc["skill"], doc["komponent"]
    bramki = ", ".join(map(str, _bramki(doc))) or "—"
    narzedzia = ", ".join(f"`{n}`" for n in doc.get("narzedzia") or []) or "—"
    czesci = [
        START,
        f"## Kontrakt wykonawczy komponentu (źródło: `danaco-kontrakty/{slug}.yaml`)",
        "",
        "> Sekcja generowana przez `skrypty/generuj_warstwy.py` — nie edytuj ręcznie."
        " Wartości liczbowe progów mieszkają wyłącznie w `danaco_wspolne/progi.py`"
        " (poniżej referencje symboliczne).",
        "",
        f"**Komponent:** {komp} · **Agent:** `{doc['agent']}` · "
        f"**Runner:** `{doc['runner']}` · **Bramki audytu:** {bramki}",
        "",
        f"**Narzędzia MCP:** {narzedzia}",
        "",
        "**Koperta zwrotki (faza 3):** każde narzędzie odpowiada kopertą "
        "`{ok, dane|blad{kod, opis, szczegoly}, wersja, ostrzezenia?}` — wynik "
        "merytoryczny czytaj z `dane`, błąd rozpoznawaj po `blad.kod`, a "
        "`ostrzezenia` (np. `TRACE_NIEZAPISANY`) traktuj jako sygnał korekty wywołania.",
    ]
    k = doc.get("kontrakt")
    m = doc.get("kontrakt_modulu")
    if k:
        if k.get("wymagane_sekcje"):
            czesci += ["", "**Wymagane sekcje `.danaco-index`:** " + ", ".join(k["wymagane_sekcje"])]
        if k.get("wymagane_pola_metryki"):
            czesci += ["", "**Wymagane pola metryki:** " + ", ".join(k["wymagane_pola_metryki"])]
        progi_linie = []
        for pk, pv in (k.get("progi") or {}).items():
            progi_linie.append(f"- `{pk}` ← `{_wyr(pv) if isinstance(pv, str) else pv}`")
        ppr = k.get("progi_per_rygor")
        if isinstance(ppr, str):
            progi_linie.append(f"- per rygor: `{_wyr(ppr)}`")
        elif isinstance(ppr, dict):
            for ryg, mapa in ppr.items():
                for pk, pv in mapa.items():
                    progi_linie.append(f"- per rygor `{ryg}`: `{pk}` ← `{_wyr(pv) if isinstance(pv, str) else pv}`")
        if progi_linie:
            czesci += ["", "### Progi kontraktu (symbolicznie)", ""] + progi_linie
        if k.get("reguly"):
            czesci += ["", "### Reguły kontraktu", ""] + [f"- {r}" for r in k["reguly"]]
        if k.get("zakazy"):
            czesci += ["", "### Zakazy kontraktu", ""] + [f"- {z}" for z in k["zakazy"]]
        czesci += ["", f"**Artefakt:** {k.get('artefakt', '')} · ocena progowa: "
                       f"`etap_waliduj(katalog_sprawy, sygnatura, \"{komp}\", rygor)`."]
    elif m:
        czesci += ["", f"**Zakres modułu:** {m.get('zakres', '')} · "
                       f"**Artefakt:** {m.get('artefakt', 'Analiza prawna')}"]
    else:
        czesci += ["", "Komponent sterowania/scenariusza — bez kontraktu progowego; "
                       "obowiązuje ślad delegacji w `.danaco-log` i zakres roli."]
    czesci.append(END)
    return "\n".join(czesci)


def aktualizuj_skill_md(tekst: str, doc: dict) -> str:
    """Idempotentnie odświeża frontmatter (blok danaco:) i sekcję KONTRAKT.
    Treść autorska poza znacznikami pozostaje nienaruszona."""
    m = re.match(r"\A---\n(.*?\n)---\n", tekst, re.S)
    if not m:
        raise ValueError(f"{doc['skill']}: SKILL.md bez frontmattera YAML")
    cialo = re.sub(r"(?m)^danaco:\n(?:[ \t]+.*\n)*", "", m.group(1))
    nowy_fm = cialo.rstrip("\n") + "\n" + _fm_danaco(doc)
    tekst = "---\n" + nowy_fm + "---\n" + tekst[m.end():]

    blok = _blok_kontraktu_md(doc)
    if START in tekst and END in tekst:
        i = tekst.index(START)
        j = tekst.index(END) + len(END)
        tekst = tekst[:i] + blok + tekst[j:]
    else:
        tekst = tekst.rstrip("\n") + "\n\n" + blok + "\n"
    return tekst


# ── Walidacja krzyżowa (spójność źródła z repo) ──────────────────────────────

def narzedzia_serwera(korzen: Path | None = None) -> set[str]:
    """Nazwy narzędzi z definicji `def <nazwa>` w modułach rodzin
    danaco_server/tools/*.py (faza 3: dekompozycja monolitu server.py);
    server.py czytany dodatkowo dla zgodności z kopiami sprzed dekompozycji.
    Tylko odczyt; `register` to punkt wejścia modułu, nie narzędzie."""
    lexai = (korzen or _KORZEN) / "danaco-lexai-pro"
    zrodla = sorted((lexai / "danaco_server" / "tools").glob("*.py"))
    plik_serwera = lexai / "server.py"
    if plik_serwera.exists():
        zrodla.append(plik_serwera)
    nazwy: set[str] = set()
    for p in zrodla:
        src = p.read_text(encoding="utf-8")
        nazwy |= {n for n in re.findall(r"\bdef\s+(\w+)\(", src)
                  if not n.startswith("_") and n != "register"}
    return nazwy


def waliduj(zrodlo: dict, korzen: Path | None = None) -> list[str]:
    korzen = korzen or _KORZEN
    problemy: list[str] = []
    from danaco_agenci import rejestr_agentow as RA
    komponenty_yaml = {d["komponent"] for d in zrodlo["komponenty"].values()}
    komponenty_rejestru = set(RA.wszystkie_komponenty())

    # komponenty bez agenta / agenci bez kontraktu YAML
    for komp in sorted(komponenty_yaml - komponenty_rejestru):
        problemy.append(f"KOMPONENT BEZ AGENTA: {komp} (YAML poza rejestrem agentów)")
    for komp in sorted(komponenty_rejestru - komponenty_yaml):
        problemy.append(f"AGENT BEZ KONTRAKTU: {komp} (brak pliku w danaco-kontrakty/)")

    # CUTOVER 34→7 (F5): komponentowe `skills/danaco-*/` zostały WYCIĘTE z powierzchni
    # pluginu (są teraz wewnętrznymi bibliotekami etapu, wołanymi przez runner etapu).
    # Powierzchnię skillową stanowi 7 modułów zbiorczych Case–Delta + 6 agentów
    # etapowych. Dlatego NIE wymagamy już katalogu `skills/<slug>/` dla każdego
    # komponentu YAML (brak skilla komponentowego ≠ rozjazd). YAML `danaco-kontrakty/`
    # pozostaje WEWNĘTRZNYM źródłem (kontrakty.py, walidatory, rejestr) — jego spójność
    # z rejestrem agentów nadal sprawdzamy wyżej (KOMPONENT BEZ AGENTA / AGENT BEZ
    # KONTRAKTU) oraz niżej (ROZJAZD AGENTA / narzędzia). Wszelki SKILL.md komponentu,
    # gdyby pozostał na dysku, jest tylko odświeżany (patrz _oczekiwane_pliki), nie wymagany.

    # zgodność tożsamości agenta i bramek z rejestrem
    for slug, doc in zrodlo["komponenty"].items():
        a = RA.agent(doc["komponent"])
        if not a.get("_brak"):
            if a["id"] != doc["agent"]:
                problemy.append(f"ROZJAZD AGENTA: {slug}: YAML={doc['agent']} rejestr={a['id']}")
            if a["skill"] != slug:
                problemy.append(f"ROZJAZD SKILLA: {doc['komponent']}: YAML={slug} rejestr={a['skill']}")

    # narzędzia z kontraktu muszą istnieć w pakiecie serwera (def <nazwa>)
    dostepne = narzedzia_serwera(korzen)
    for slug, doc in sorted(zrodlo["komponenty"].items()):
        for n in doc.get("narzedzia") or []:
            if n not in dostepne:
                problemy.append(f"NARZĘDZIE NIEZNANE: {slug}: `{n}` bez definicji "
                                f"w danaco_server/tools/")
    return problemy


# ── Przebieg główny ──────────────────────────────────────────────────────────

def _oczekiwane_pliki(zrodlo: dict, korzen: Path) -> dict[Path, str]:
    """Mapa plik → oczekiwana treść (kontrakty.py + agents/etap-*.md).

    Po cutoverze 34→7 (F5): warstwa agentowa pluginu to 7 agentów ETAPOWYCH
    (`agents/etap-<etap>.md`), generowanych z `etapy_runtime` — rendering współdzielony
    z `generuj_agentow.etap_pliki()` (identyczna treść obu dróg). Komponentowe
    `skills/danaco-*/` zostały wycięte z powierzchni pluginu; YAML w `danaco-kontrakty/`
    pozostaje WEWNĘTRZNYM źródłem silnika (kontrakty.py + walidatory), nie generuje już
    powierzchniowych skilli komponentowych. Jeśli składowy SKILL.md mimo to istnieje na
    dysku (np. starsza instalacja), odświeżamy go zgodnie z YAML — ale jego BRAK nie
    jest rozjazdem (komponent to biblioteka etapu, nie osobny skill)."""
    oczekiwane: dict[Path, str] = {}
    oczekiwane[korzen / "danaco-lexai-pro" / "danaco_kontrakty" / "kontrakty.py"] = \
        zbuduj_kontrakty_py(zrodlo)
    for slug, doc in sorted(zrodlo["komponenty"].items()):
        p = korzen / "skills" / slug / "SKILL.md"
        if p.exists():  # tylko odświeżenie istniejących — BRAK nie jest dryfem (cutover)
            oczekiwane[p] = aktualizuj_skill_md(p.read_text(encoding="utf-8"), doc)
    # agents/ — 6 agentów ETAPOWYCH w KORZENIU PLUGINU (jedyna lokalizacja, którą
    # Claude Code skanuje pod subagentów) — NIEZALEŻNA od parametru `korzen` (ten
    # bywa fikcyjnym katalogiem testowym); rendering współdzielony z
    # generuj_agentow.etap_pliki(). `delta` celowo bez agenta (tryb w kontrakcie).
    import generuj_agentow as GA
    for nazwa, tresc in GA.etap_pliki().items():
        oczekiwane[GA._AGENTS / nazwa] = tresc
    return oczekiwane


def _wzgledna(p: Path, korzen: Path) -> str:
    """Ścieżka względem korzenia; pliki spoza korzenia (agents/ w korzeniu
    PLUGINU, nie silnika) pokazujemy pełną ścieżką zamiast wywracać raport."""
    try:
        return str(p.relative_to(korzen))
    except ValueError:
        return str(p)


def main(sprawdz: bool = False, korzen: Path | None = None) -> int:
    korzen = korzen or _KORZEN
    zrodlo = wczytaj_zrodlo(korzen)
    problemy = waliduj(zrodlo, korzen)
    oczekiwane = _oczekiwane_pliki(zrodlo, korzen)

    rozjazdy = []
    for p, tresc in oczekiwane.items():
        if not p.exists():
            rozjazdy.append(f"BRAK {_wzgledna(p, korzen)}")
        elif p.read_text(encoding="utf-8") != tresc:
            rozjazdy.append(f"DRYF {_wzgledna(p, korzen)}")

    print(f"źródło: {len(zrodlo['komponenty'])} komponentów · "
          f"pliki pochodne: {len(oczekiwane)} · spójność: {len(problemy)} problemów"
          + (f" · rozjazd z dyskiem: {len(rozjazdy)}" if sprawdz else ""))
    for pr in problemy:
        print("  ✗ " + pr)

    if sprawdz:
        for r in rozjazdy:
            print("  ✗ " + r)
        if not problemy and not rozjazdy:
            print("SPÓJNE ✓ (warstwy zgodne ze źródłem danaco-kontrakty/)")
        return 1 if (problemy or rozjazdy) else 0

    if problemy:
        print("ZAPIS WSTRZYMANY — najpierw napraw spójność źródła.")
        return 1
    zapisane = 0
    for p, tresc in oczekiwane.items():
        p.parent.mkdir(parents=True, exist_ok=True)
        if not p.exists() or p.read_text(encoding="utf-8") != tresc:
            p.write_text(tresc, encoding="utf-8", newline="\n")
            zapisane += 1
    print(f"zapisano/odświeżono: {zapisane} plików (reszta bez zmian)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sprawdz="--sprawdz" in sys.argv))
