#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGenerujInstrukcje — blok kontraktu zbiorczego w contracts/danaco-contract-*.md
=====================================================================================

PRZEPISANY 01.07.2026 (patrz „Historia” niżej). Wstawia w KAŻDY
`contracts/danaco-contract-<etap>.md` (6 plików: case, akta, ratio, strategia, sad,
redakcja — NIE orchestrator/vault-pulpit, bo to nie są etapy z `MODULY_ZBIORCZE`)
wyodrębniony, oznaczony blok ze zagregowanymi danymi z
`etapy_runtime.kontrakt_etapu(etap)`: bramki, reguły, zakazy i progi liczbowe (też
per rygor, z zachowaną atrybucją per komponent) — źródło ostateczne:
`danaco-kontrakty/*.yaml` + `danaco_wspolne/progi.py`.

Cel: te same liczby/reguły co w kodzie widoczne WPROST w dokumencie, który agent
etapu czyta jako „źródło prawdy progów/reguł/zakazów etapu" (cytat z
`agents/danaco-agent-<etap>.md`) — bez ręcznego przepisywania przy każdej zmianie
progu w kodzie. Sekcja jest UZUPEŁNIENIEM mandatowej struktury z `contracts/_schema.md`
(NAGŁÓWEK / CZĘŚĆ I / CZĘŚĆ II / STOPKA) — nie zastępuje żadnego z jej bloków, tylko
dokłada maszynowo-weryfikowalny cross-check zaraz po tabeli NAGŁÓWKA.

Mechanika: blok wstawiany między `<!-- DANACO:KONTRAKT:START -->` /
`<!-- DANACO:KONTRAKT:END -->`. Przy pierwszym uruchomieniu na pliku bez znaczników —
wstawiany tuż PRZED `## CZĘŚĆ I — DELEGATURA BAZOWA ETAPU` (kotwica: `\n---\n\n## CZĘŚĆ I`,
zweryfikowana jako identyczna we wszystkich 6 plikach). Przy kolejnych uruchomieniach —
podmieniana jest WYŁĄCZNIE treść między znacznikami (idempotentnie). Reszta pliku
(CZĘŚĆ I/II, metodyka, powiązania, stopka) pozostaje nietknięta.

Historia: poprzednia wersja tego skryptu (do 01.07.2026) wstawiała analogiczny blok
do POJEDYNCZYCH komponentów pod starym `engine/skills/<komponent>/SKILL.md` — ta
ścieżka nie istnieje od przebudowy 34→7 (komponenty żyją dziś pod
`components/<grupa>/<slug>/`, a `engine/skills/` przejęły moduły zbiorcze
Case–Delta generowane przez `generuj_etapy.py`). Mechanizm był od tamtej pory
całkowicie martwy (0 sprawdzonych plików, 0 zmian przy każdym uruchomieniu — sam
`--sprawdz` zawsze zwracał "brak dryfu", bo nic nie sprawdzał). Przepisany na
`contracts/` — jedyne miejsce dziś, gdzie ten sam rodzaj drift-guardu (kod →
dokument źródła prawdy) ma realną wartość; ten sam wzorzec agregacji danych
(`kontrakt_etapu()`) już zasila sekcję „Zasady bezwzględne etapu" w
`generuj_agentow.py` — trzy miejsca (kod, kontrakt agenta, kontrakt etapu) czerpią
teraz z jednego źródła.

Uzycie:
    python3 skrypty/generuj_instrukcje.py            # zapis do contracts/
    python3 skrypty/generuj_instrukcje.py --sprawdz  # tryb kontroli (bez zapisu)
"""
from __future__ import annotations

import sys
from pathlib import Path

_TU = Path(__file__).resolve()
_LEXAI = _TU.parents[1]
_ENGINE = _TU.parents[2]
_PLUGIN = _TU.parents[3]              # korzeń pluginu — tu leży contracts/
_CONTRACTS = _PLUGIN / "contracts"
sys.path.insert(0, str(_LEXAI))

from danaco_kontrakty import etapy_runtime as ER   # noqa: E402

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

START = "<!-- DANACO:KONTRAKT:START — generowane z danaco_kontrakty; nie edytuj recznie -->"
END = "<!-- DANACO:KONTRAKT:END -->"
KOTWICA = "\n---\n\n## CZĘŚĆ I"

# 6 kontraktów etapowych realnych w MODULY_ZBIORCZE — bez `delta` (tryb, nie
# osobny agent/kontrakt; brak pliku danaco-contract-delta.md).
ETAPY_KONTRAKTOW = [e for e in ER.ETAPY_PIPELINE if e != "delta"]


def _tab(naglowki, wiersze):
    sep = "|" + "|".join("---" for _ in naglowki) + "|"
    head = "| " + " | ".join(naglowki) + " |"
    body = "\n".join("| " + " | ".join(str(c) for c in w) + " |" for w in wiersze)
    return f"{head}\n{sep}\n{body}"


def _wiersze_progow(progi: dict) -> list:
    """Spłaszcza `kontrakt_etapu()['progi']` (dict per komponent, każdy z kluczami
    płaskimi i/lub zagnieżdżonym `per_rygor`) do wierszy tabeli z atrybucją."""
    wiersze = []
    for komp, p in progi.items():
        for klucz, wartosc in p.items():
            if klucz == "per_rygor":
                for rygor, metryki in wartosc.items():
                    for k2, w2 in metryki.items():
                        wiersze.append([komp, f"{k2} ({rygor})", w2])
            else:
                wiersze.append([komp, klucz, wartosc])
    return wiersze


def _blok_etap(etap: str) -> str:
    k = ER.kontrakt_etapu(etap)
    bramki = ", ".join(str(b) for b in k.get("bramki") or []) or "—"
    reguly = "\n".join(f"- {r}" for r in k.get("reguly") or []) or "_Brak — kontrakt bez reguł ponad kontrakty komponentów._"
    zakazy = "\n".join(f"- {z}" for z in k.get("zakazy") or []) or "_Brak — kontrakt bez zakazów ponad kontrakty komponentów._"
    wiersze = _wiersze_progow(k.get("progi") or {})
    tab_progi = (_tab(["Komponent", "Próg", "Wartość (min.)"], wiersze)
                 if wiersze else "_Brak progów liczbowych stałych — kontrakty komponentów tego etapu są jakościowe (reguły/zakazy powyżej)._")
    return f"""{START}
### 0a. Kontrakt agregowany etapu (źródło: `danaco_kontrakty`, auto-generowane)

> Sekcja generowana z `etapy_runtime.kontrakt_etapu('{etap}')` — suma kontraktów
> wszystkich komponentów wgranych do tego etapu. Nie edytuj ręcznie: zmiana progu w
> `danaco_wspolne/progi.py` lub reguły/zakazu w `danaco-kontrakty/*.yaml` propaguje
> się tu przez `skrypty/generuj_instrukcje.py`. Uzupełnia (nie zastępuje) mandatową
> strukturę `_schema.md` — atrybucja per komponent zachowana w tabeli progów.

**Bramki (suma z komponentów etapu):** {bramki}

#### Reguły jakościowe (suma kontraktów komponentów)
{reguly}

#### Zakazy (suma kontraktów komponentów)
{zakazy}

#### Progi liczbowe (wymuszane, z atrybucją per komponent)
{tab_progi}
{END}"""


def _wstaw(tekst: str, blok: str, etap: str) -> "str | None":
    if START in tekst and END in tekst:
        i = tekst.index(START)
        j = tekst.index(END) + len(END)
        return tekst[:i] + blok + tekst[j:]
    if KOTWICA in tekst:
        i = tekst.index(KOTWICA)
        return tekst[:i] + "\n" + blok + "\n" + tekst[i:]
    print(f"  [POMINIĘTO] {etap}: brak znaczników i brak kotwicy '{KOTWICA!r}' — "
          f"sprawdź ręcznie strukturę pliku wobec _schema.md", file=sys.stderr)
    return None


def main(sprawdz: bool = False) -> int:
    zmienione, sprawdzone, pominiete = [], 0, []
    for etap in ETAPY_KONTRAKTOW:
        plik = _CONTRACTS / f"danaco-contract-{etap}.md"
        if not plik.exists():
            pominiete.append(etap)
            continue
        blok = _blok_etap(etap)
        tekst = plik.read_text(encoding="utf-8")
        nowy = _wstaw(tekst, blok, etap)
        if nowy is None:
            pominiete.append(etap)
            continue
        sprawdzone += 1
        if nowy != tekst:
            if not sprawdz:
                plik.write_text(nowy, encoding="utf-8", newline="\n")
            zmienione.append(etap)
    print(f"kontrakty etapowe: {sprawdzone} · zmienione: {len(zmienione)} · "
          f"pominięte: {len(pominiete)}")
    if zmienione:
        print("  ->", ", ".join(zmienione))
    if pominiete:
        print("  pominięte:", ", ".join(pominiete))
    if sprawdz and zmienione:
        print("TRYB KONTROLI: powyższe wymagają regeneracji (dryf).")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sprawdz="--sprawdz" in sys.argv))
