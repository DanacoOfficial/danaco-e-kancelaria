#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGenerujModuly — MODUŁY ZBIORCZE Case–Delta („widoczne drzwi") z jednego źródła
=====================================================================================

Generuje 7 modułów zbiorczych (`skills/<slug>/`: case, akta, ratio, strategia,
sad, redakcja, delta) wprost z `danaco_kontrakty.MODULY_ZBIORCZE` + rejestru
agentów. To realizacja P-1/P-2 (MASTER §4.3, §5): jedne „widoczne drzwi" zamiast
33 komponentów. Za każdymi drzwiami orchestrator deleguje WPROST do komponentów
`danaco-*` (Wzorzec 1, statyczny PLAN; bez warstwy pośredniej, bez rejestracji
serwera — D-1).

Każdy moduł dostaje TRZY pliki (jak komponenty `danaco-*`):
  • `SKILL.md`     — frontmatter (name = slug) + zakres sytuacyjny + pipeline delegacji
                     (komponenty w kolejności, z rolą/łaciną/bramkami/artefaktem) +
                     mapa zasilania vault;
  • `runner.py`    — Wzorzec 1: `plan()` zwraca STATYCZNY PLAN komponentów `danaco-*`
                     (kontrakt C-1: pole `komponenty`), BEZ merytoryki, BEZ importu
                     serwera (czyta tylko lekki `danaco_kontrakty`);
  • `INSTRUKCJA.md`— instrukcja operacyjna modułu (kiedy uruchomić, pipeline, zapis
                     do vault, zakazy, wynik).

P-1: kasuje 10 skilli `etap-*` (miały tylko `SKILL.md`, bez `runner.py`) — ich rola
wchodzi w moduły Case–Delta wg mapy MASTER §5 (etap-audyt→bramki/Gate,
etap-sterowanie→orchestrator NIE są drzwiami). Generowane — bez dryfu wobec kanonu.

Użycie:
    python skrypty/generuj_etapy.py            # zapis do skills/<slug>/ + kasacja etap-*
    python skrypty/generuj_etapy.py --sprawdz  # kontrola dryfu (bez zapisu/kasacji)
"""
from __future__ import annotations

import sys
from pathlib import Path

_TU = Path(__file__).resolve()
_LEXAI = _TU.parents[1]
_KORZEN = _TU.parents[2]
_SKILLS = _KORZEN / "skills"
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_TU.parent))

import generuj_stopki as GS                        # noqa: E402 — JEDNO źródło prawdy stopki/kanonu
KANON = GS.KANON

from danaco_agenci import rejestr_agentow as RA   # noqa: E402
from danaco_kontrakty import kontrakty as K        # noqa: E402
from danaco_kontrakty.metodyka_komponentow import METODYKA_KOMPONENTU as _WORKFLOW_KOMPONENTU  # noqa: E402

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

# 10 skilli etap-* kasowanych jako osobne pozycje (P-1). Rolę przejmują moduły
# Case–Delta / orchestrator / bramki (mapowanie: MASTER §5, SŁOWNIK §D).
ETAP_DO_KASACJI = (
    "etap-wejscie", "etap-diagnostyka", "etap-prawo", "etap-subsumpcja",
    "etap-kontra", "etap-strategia", "etap-redakcja", "etap-audyt",
    "etap-egzekucja", "etap-sterowanie",
)

_NAGLOWEK = ("<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE "
             "i rejestru agentów — nie edytuj ręcznie -->")

# Reverse-map: slug skilla komponentu (danaco-*) -> nazwa komponentu (DanacoLex).
_SLUG_DO_KOMPONENTU = {RA.agent(k)["skill"]: k for k in RA.wszystkie_komponenty()}

# Synteza workflow prawniczego każdego komponentu (modułu) — z pełnych SKILL.md
# komponentów `danaco-*`. Cel: agent etapu ma nauczyć się CAŁEGO etapu z jednego
# skilla — co robi każdy moduł wgrany do etapu, jaką metodą prawniczą i czego
# pilnuje. Jedno zwięzłe ujęcie na komponent (1–5 zdań), spójne z ciałem
# komponentowego SKILL.md (do którego krok i tak odsyła pełną metodą). Treść
# przeniesiona do `danaco_kontrakty/metodyka_komponentow.py` — JEDNO źródło
# prawdy współdzielone z `generuj_agentow.py` (agenci etapowi), by opis tego
# samego komponentu nie rozjeżdżał się w dwóch generatorach. Import wyżej
# (`_WORKFLOW_KOMPONENTU`), nazwa lokalna zachowana dla zgodności wywołań
# poniżej. Generator wstawia treść deterministycznie, więc kontrola dryfu
# (test_brak_driftu_skilli_etapowych) pozostaje zielona.

_GRANICE = """> ### ⚠ Granice (przeczytaj najpierw)
> - **Tylko narzędzia `danaco-core`** (`lex_*`, `sprawa_*`, `studio_*`, `gate_*`,
>   `orchestrator_*`, …). **Zakaz** narzędzi systemu/powłoki: PowerShell, Bash,
>   terminala, Windows-MCP, Desktop Commander, menedżera procesów. **Nigdy** nie
>   listuj ani nie zabijaj procesów i nie diagnozuj środowiska.
> - To są **„widoczne drzwi"** — moduł nie robi merytoryki sam: prowadzi przez
>   komponenty `danaco-*` w stałej kolejności (PLAN z `runner.py`) i deleguje
>   ocenę jakości do orkiestratora. Decyzje merytoryczne pozostają u prowadzącego.
> - **Moduł pracuje na sprawie**: wymaga katalogu sprawy z rejestrem. SKILL główny,
>   jedyny punkt wejścia (`SKILL.md` w katalogu głównym wtyczki), już to zweryfikował
>   i — gdy rejestru brakowało — wywołał `sprawa_init` PRZED delegacją do tego
>   modułu; moduł tego sam nie robi."""


def _komponent_agent(slug: str) -> dict:
    """Tożsamość agenta komponentu po slugu skilla (danaco-*)."""
    komp = _SLUG_DO_KOMPONENTU.get(slug)
    return RA.agent(komp) if komp else {"_brak": True, "skill": slug}


def _krok_komponentu(i: int, slug: str) -> str:
    a = _komponent_agent(slug)
    rola = a.get("nazwa") or slug
    lacina = a.get("lacina") or ""
    naglowek = f"### Krok {i}. {rola}" + (f" ({lacina})" if lacina else "") + f" — `{slug}`"
    linie = [naglowek]
    # Workflow prawniczy komponentu (synteza z komponentowego SKILL.md) — by agent
    # etapu uczył się CAŁEGO etapu z jednego skilla, a nie tylko listy odsyłaczy.
    workflow = _WORKFLOW_KOMPONENTU.get(slug)
    if workflow:
        linie.append(f"**Co robi:** {workflow}")
    linie.append(f"Wykonaj pełną metodę skilla **`/{slug}`** (`skills/{slug}/SKILL.md`).")
    bramki = ", ".join(map(str, a.get("bramki") or [])) or "—"
    artefakt = a.get("artefakt") or ""
    komp = a.get("komponent") or ""
    if komp and not a.get("_brak"):
        szczegol = f"Bramki audytu: {bramki}" + (f" · artefakt **{artefakt}**" if artefakt else "")
        linie.append(szczegol + ".")
        linie.append(f"Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "
                     f"\"{komp}\", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków "
                     f"„wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.")
    else:
        linie.append("Komponent bez progowego kontraktu — wykonujesz zakres roli, "
                     "ślad delegacji zostaje w `.danaco-log` "
                     "(`orchestrator_deleguj` zwróci BEZ_PROGOW/DALEJ).")
    return "\n".join(linie)


def _lista_skilli(komponenty: list[str]) -> str:
    return " · ".join(f"`/{s}`" for s in komponenty)


def _lista_role(komponenty: list[str]) -> str:
    czesci = []
    for s in komponenty:
        a = _komponent_agent(s)
        nazwa = a.get("nazwa") or s
        lacina = a.get("lacina") or ""
        czesci.append(f"{nazwa}" + (f" ({lacina})" if lacina else ""))
    return "; ".join(czesci)


# ── SKILL.md ─────────────────────────────────────────────────────────────────

def _tresc_skill_md(slug: str, d: dict) -> str:
    nazwa = d["nazwa"]
    tytul = d["tytul"]
    opis = d["opis"]
    komponenty = d["komponenty"]
    sekcje_vault = d.get("sekcje_vault") or []
    wchlania = d.get("wchlania") or []

    kroki = "\n\n".join(_krok_komponentu(i + 1, s) for i, s in enumerate(komponenty))
    vault_lista = ", ".join(f"`{s}`" for s in sekcje_vault) or "—"
    if wchlania:
        wiersz_wchlania = ("**Przejmuje rolę dawnych, skasowanych skilli `etap-*`:** "
                           + ", ".join(f"`{e}`" for e in wchlania) + ".")
    else:
        wiersz_wchlania = "**Nie przejmuje roli żadnego skasowanego skilla `etap-*`.**"
    slug_pierwszy = komponenty[0] if komponenty else "danaco-wszczecie"

    # Standard produktowy 2026-07-01: description 400-500 zn., bez wyjatkow. Zbudowany
    # zachlannie: naglowek + zakres + lista komponentow (dopasowana do budzetu znakow,
    # z lacina jesli miesci sie w calosci, bez lacina jesli nie) + fallback (sekcje
    # vault / ogolna klauzula) gdy modul ma zbyt krotki zakres/liste by dobic do 400.
    sekcje_vault_fm = d.get("sekcje_vault") or []
    role_pelne_fm, role_krotkie_fm = [], []
    for _s in komponenty:
        _a = _komponent_agent(_s)
        _rn = _a.get("nazwa") or _s
        _lac = _a.get("lacina") or ""
        role_pelne_fm.append(_rn + (f" ({_lac})" if _lac else ""))
        role_krotkie_fm.append(_rn)

    prefiks_fm = (f"MODUŁ {nazwa} ({tytul}) — widoczne drzwi spinające komponenty "
                  f"danaco-* w jeden pipeline delegacji, którym orchestrator zarządza "
                  f"wprost (bez warstwy pośredniej). Zakres: {opis}.")
    sufiks_fm = f" Uruchom: {nazwa.lower()}."
    budzet_fm = 495 - len(prefiks_fm) - len(sufiks_fm) - len(" Komponenty: ") - 1

    def _dopasuj_fm(lista: list[str]) -> list[str]:
        wybrane: list[str] = []
        for r in lista:
            if len("; ".join(wybrane + [r])) <= budzet_fm:
                wybrane.append(r)
            else:
                break
        return wybrane

    wybrane_fm = _dopasuj_fm(role_pelne_fm)
    if len(wybrane_fm) < len(role_pelne_fm):
        wybrane_krotkie_fm = _dopasuj_fm(role_krotkie_fm)
        if len(wybrane_krotkie_fm) == len(role_krotkie_fm):
            wybrane_fm = wybrane_krotkie_fm
    srodek_fm = (" Komponenty: " + "; ".join(wybrane_fm) + ".") if wybrane_fm else ""
    opis_fm = prefiks_fm + srodek_fm + sufiks_fm
    if len(opis_fm) < 400 and sekcje_vault_fm:
        opis_fm += f" Zasila sekcje vault: {', '.join(sekcje_vault_fm)}."
    if len(opis_fm) < 400:
        opis_fm += " Skladowa modulowa pipeline Danaco Core CRS (widoczne drzwi Case-Delta)."
    if len(opis_fm) >= 500:
        opis_fm = opis_fm[:497].rstrip() + "..."

    return f"""---
name: {slug}
description: |
  {opis_fm}
version: {KANON['version']}
date: {KANON['date']}
mark: {KANON['mark']}
---
{_NAGLOWEK}

# {nazwa} — {tytul} (moduł zbiorczy „widocznych drzwi")

{_GRANICE}

## Cel i zakres modułu

**{nazwa}** to jedne z **siedmiu drzwi Case–Delta** — prowadzi sprawę przez
właściwy zespół komponentów `danaco-*` w stałej kolejności, bez konieczności
osobnej znajomości wszystkich 33 komponentów. Zakres modułu: {opis}.

**Komponenty za drzwiami** (kolejność delegacji z `runner.py` → `plan()`):
{_lista_skilli(komponenty)}.

**Zespół modułu:** {_lista_role(komponenty)}.

{wiersz_wchlania}

## Zakres kompetencyjny etapu

Ten skill obejmuje cały etap: opisuje komponenty (moduły) wgrane do etapu,
ich skille składowe i metodykę prawniczą każdego z nich, tak by agent etapu poznał
cały etap z jednego miejsca — bez wchodzenia osobno w 33 komponenty. Każdy
krok poniżej podaje, **co robi** dany moduł (synteza jego metody prawniczej) i odsyła
do jego pełnego skilla `/{slug_pierwszy}`–stylu (`skills/danaco-*/SKILL.md`) po szczegóły.
Kolejność kroków wynika z kontraktu złożonego etapu (`runner.py` → `plan()`); ocenę
jakości po każdym kroku rozstrzyga Orchestrator (`orchestrator_deleguj` → DALEJ/ZAWRÓĆ) —
bramki 0–9, próbny sąd i Gate/Sentinel należą do Orchestratora, nie do tego etapu.

## Kolejność wykonania (obowiązkowa)

{kroki}

## Zasilanie vault (sekcje pisane przez moduł)

Moduł zasila sekcje vault: **{vault_lista}** (sync-back nadpisuje
wyłącznie `POLA_SYNC`). Zapis przez `sprawa_zapisz_sekcje` w obrębie komponentu;
projekcja do pulpitu i sync-back do HUB idą most→`POLA_SYNC`, nie z modułu.

## Domknięcie modułu (obowiązkowe)

1. **Walidacja całości kodem:** po przejściu wszystkich kroków `orchestrator_etap`
   (lub seria `orchestrator_deleguj`) zwraca `{{kroki, zatrzymano_na, decyzja_koncowa}}`.
   `ZAWRÓĆ`/`CZEKA` wskazuje komponent i braki — wróć do właściwego kroku, uzupełnij,
   powtórz walidację.
2. **Artefakt modułu:** komplet ustaleń w `.danaco-index` (sekcje komponentów) +
   wpisy `.danaco-log`; dokument zbiorczy przez `studio_artefakt`/`studio_analiza_prawna`,
   gdy moduł kończy się materiałem dla prowadzącego.
3. **Raport dla operatora:** zwięźle — co ustalono per komponent, decyzje
   DALEJ/ZAWRÓĆ, otwarte braki, zasilone sekcje vault.

## Zasady wspólne

- Decyzje merytoryczne (wybór wariantu strategii, akceptacja briefu) pozostają po
  stronie prowadzącego.
- Prowenancja: każde stanowisko prawne poprzedzone wywołaniem `lex_*` (LEX_TRACE).
- Pełen tok wszystkich drzwi opisuje ŚCIEŻKA 1 (nowa sprawa) w SKILL-u głównym,
  jedynym punkcie wejścia (`SKILL.md` w katalogu głównym wtyczki) — nie osobny
  skill. Z aplikacji DanacoHUB ten moduł
  uruchamia preset zbiorczy `{slug}` (parametr `parametry.modul = "{slug}"`,
  `komponenty` = lista z PLAN-u).

---

{GS._stopka(_SKILLS / slug / "SKILL.md")}
"""


# ── runner.py (Wzorzec 1 — statyczny PLAN komponentów danaco-*) ──────────────

def _tresc_runner_py(slug: str, d: dict) -> str:
    nazwa = d["nazwa"]
    komponenty = d["komponenty"]
    sekcje_vault = d.get("sekcje_vault") or []
    wchlania = d.get("wchlania") or []
    komp_lit = "[" + ", ".join(f'"{s}"' for s in komponenty) + "]"
    sekcje_lit = "[" + ", ".join(f'"{s}"' for s in sekcje_vault) + "]"
    wchl_lit = "[" + ", ".join(f'"{s}"' for s in wchlania) + "]"
    return f'''#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""{nazwa} — runner modułu zbiorczego „widocznych drzwi" (statyczny PLAN, Wzorzec 1).

GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE — nie edytuj ręcznie.
`plan()` zwraca STATYCZNY PLAN komponentów `danaco-*` (kontrakt C-1: pole
`komponenty`) — BEZ merytoryki, BEZ importu serwera (czyta tylko lekki
`danaco_kontrakty`). Orchestrator deleguje wprost do tych komponentów."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "danaco-lexai-pro"))

MODUL = "{slug}"

def plan():
    from danaco_kontrakty import kontrakty as K
    d = K.MODULY_ZBIORCZE[MODUL]
    return {{"modul": MODUL, "nazwa": d["nazwa"], "tytul": d["tytul"],
            "tryb": "pelny",
            "komponenty": {komp_lit},
            "sekcje_vault": {sekcje_lit},
            "wchlania": {wchl_lit}}}

if __name__ == "__main__":
    import sys as _sys; _sys.stdout.reconfigure(encoding='utf-8'); import json as _j; print(_j.dumps(plan(), ensure_ascii=False, indent=1))
'''


# ── INSTRUKCJA.md ────────────────────────────────────────────────────────────

def _tresc_instrukcja_md(slug: str, d: dict) -> str:
    nazwa = d["nazwa"]
    tytul = d["tytul"]
    opis = d["opis"]
    komponenty = d["komponenty"]
    sekcje_vault = d.get("sekcje_vault") or []
    kroki = "\n".join(
        f"{i + 1}. `/{s}` — {(_komponent_agent(s).get('nazwa') or s)}."
        for i, s in enumerate(komponenty))
    vault_lista = ", ".join(f"`{s}`" for s in sekcje_vault) or "—"

    opis_fm = (f"Instrukcja operacyjna modułu zbiorczego {nazwa} ({tytul}): {opis}. "
               f"Metoda — pipeline delegacji do komponentów danaco-* w kolejności "
               f"ustalonej przez runner.py -> plan(); zapis do sekcji vault "
               f"{vault_lista}; zakazy i wynik operacyjny w treści. Pełny zakres "
               f"roli i zespołu modułu — patrz SKILL.md tego samego katalogu.")
    if len(opis_fm) >= 500:
        opis_fm = opis_fm[:497].rstrip() + "..."

    return f"""---
name: {slug}-instrukcja
description: |
  {opis_fm}
version: {KANON['version']}
date: {KANON['date']}
mark: {KANON['mark']}
---

# Instrukcja operacyjna — {nazwa} ({tytul})
{_NAGLOWEK}

## Kiedy uruchomić
Gdy sprawa wchodzi w fazę: {opis}. To jedne z siedmiu „widocznych drzwi"
Case–Delta — wchodzisz raz, a moduł prowadzi przez właściwy zespół komponentów.

## Metoda — pipeline delegacji (kolejność z `runner.py` → `plan()`)
{kroki}

Po każdym kroku deleguj ocenę: `orchestrator_deleguj(katalog_sprawy, sygnatura,
<komponent>, rygor)` → **DALEJ** albo **ZAWRÓĆ** (uzupełnij braki przed następnym krokiem).

## Zasilanie vault
Moduł zasila sekcje: {vault_lista}. Zapis przez `sprawa_zapisz_sekcje`
w obrębie komponentu; sync-back do HUB nadpisuje wyłącznie `POLA_SYNC`.

## Zakazy
- Pomijanie kolejności komponentów z PLAN-u (`plan()` jest kontraktem C-1 modułu).
- Merytoryka w module poza delegacją — moduł to „drzwi", nie agent.
- Stanowisko prawne bez wcześniejszego `lex_*` (LEX_TRACE).
- Zakończenie bez zapisu sekcji do `.danaco-index` i wpisu do `.danaco-log`.

## Wymuszenie
- Każdy krok domknięty `orchestrator_deleguj` (DALEJ); całość — `orchestrator_etap`.
- Audyt jakości bramek właściwych dla komponentów (`gate_audyt`).

## Wynik
Komplet ustaleń modułu w `.danaco-index` (sekcje komponentów) + wpisy `.danaco-log`;
zasilone sekcje vault {vault_lista}; raport DALEJ/ZAWRÓĆ per komponent dla prowadzącego.

---

{GS._stopka(_SKILLS / slug / "INSTRUKCJA.md")}
"""


# ── Przebieg ─────────────────────────────────────────────────────────────────

def _oczekiwane() -> dict[Path, str]:
    """Mapa plik → oczekiwana treść dla 7 modułów (×3 pliki)."""
    oczekiwane: dict[Path, str] = {}
    for slug, d in K.MODULY_ZBIORCZE.items():
        kat = _SKILLS / slug
        oczekiwane[kat / "SKILL.md"] = _tresc_skill_md(slug, d)
        oczekiwane[kat / "runner.py"] = _tresc_runner_py(slug, d)
        oczekiwane[kat / "INSTRUKCJA.md"] = _tresc_instrukcja_md(slug, d)
    return oczekiwane


def main(sprawdz: bool = False) -> int:
    oczekiwane = _oczekiwane()
    moduly = set(K.MODULY_ZBIORCZE)

    if sprawdz:
        problemy = []
        for p, tresc in oczekiwane.items():
            if not p.exists():
                problemy.append(f"BRAK {p.relative_to(_KORZEN)}")
            elif p.read_text(encoding="utf-8") != tresc:
                problemy.append(f"DRYF {p.relative_to(_KORZEN)}")
        # etap-* muszą być skasowane (P-1) — pozostały folder to dryf struktury
        for nazwa in ETAP_DO_KASACJI:
            if (_SKILLS / nazwa).exists():
                problemy.append(f"NIESKASOWANY etap-*: {nazwa} (P-1)")
        # żaden obcy folder „drzwi" spoza MODULY_ZBIORCZE
        print(f"moduły zbiorcze: {len(moduly)} · plików: {len(oczekiwane)} · "
              f"problemy: {len(problemy)}")
        for pr in problemy:
            print("  ✗ " + pr)
        return 1 if problemy else 0

    # zapis modułów
    for p, tresc in oczekiwane.items():
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(tresc, encoding="utf-8", newline="\n")
    # kasacja 10 skilli etap-* (P-1) — wyłącznie lokalne repo
    import shutil
    skasowane = 0
    for nazwa in ETAP_DO_KASACJI:
        kat = _SKILLS / nazwa
        if not kat.exists():
            continue
        # shutil.rmtree z retry: OneDrive/Windows potrafią chwilowo blokować rmdir
        # świeżo opróżnionego katalogu (WinError 5) — ponawiamy zamiast przerywać.
        bledy: list[str] = []

        def _on_error(_func, _sciezka, _exc):
            bledy.append(_sciezka)
        for _ in range(5):
            bledy.clear()
            shutil.rmtree(kat, onerror=_on_error)
            if not kat.exists():
                break
        if kat.exists():
            print(f"  [UWAGA] nie udało się skasować {kat.relative_to(_KORZEN)} "
                  f"(zablokowane: {bledy}) — usuń ręcznie")
        else:
            skasowane += 1
    print(f"skills/: zapisano {len(moduly)} modułów zbiorczych "
          f"({len(oczekiwane)} plików) · skasowano {skasowane} skilli etap-* "
          f"(źródło: MODULY_ZBIORCZE + rejestr agentów)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sprawdz="--sprawdz" in sys.argv))
