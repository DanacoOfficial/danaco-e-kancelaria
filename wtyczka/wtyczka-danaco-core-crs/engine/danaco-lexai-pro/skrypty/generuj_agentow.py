#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGenerujAgentow — warstwa agentowa PLUGINU: 6 AGENTÓW ETAPOWYCH (kanon GEN3)
================================================================================

Warstwa agentowa Claude Code (`agents/` w KORZENIU PLUGINU — jedyna lokalizacja,
którą host skanuje pod subagentów) to 6 agentów ETAPOWYCH case→akta→ratio→
strategia→sad→redakcja — po jednym na etap pipeline. `delta` NIE ma własnej
tożsamości agenta: jest TRYBEM (delegatura delta) wewnątrz kontraktu KAŻDEGO z
pozostałych 6 (1 kontrakt = 1 agent = 1 etap = 2 delegatury: bazowa + delta).
Każdy agent = jeden system prompt + paczka modułów (kompetencje wgrane do etapu,
konsumowane przez `Read` z `components/`, NIE jako osobne skille) + wskazanie
skilla etapu (`stages/<etap>/SKILL.md`) + kontraktu (`contracts/danaco-contract-
<etap>.md`, dual-delegatura bazowa+delta — źródło prawdy progów/reguł/zakazów).

Źródło prawdy treści: `danaco_kontrakty.etapy_runtime` (kontrakt złożony etapu) +
`danaco_agenci.rejestr_agentow` (role/łacina modułów wgranych do etapu). Generator
NIE edytuje kontraktów — tylko odczyt + render. Bramki 0–9, próbny sąd (bramka 9,
DanacoSedzia) i Gate/Sentinel należą do ORCHESTRATORA, nie do agenta etapu.

Format pliku agenta: markdown z frontmatterem YAML (name = danaco-agent-<etap>,
description 400–500 znaków (standard produktowy 2026-07-01, bez wyjątków) — bez
dwukropków w treści, bo walidator uploadu aplikacji Claude parsuje frontmatter
ŚCIŚLE) + prompt systemowy (rola etapu, wgrane moduły, wskazanie kontraktu i
skilla etapu, granice narzędziowe, sposób pracy).
Końce linii LF (parser frontmatter nie znosi CRLF — zob. .gitattributes).

Komponowanie wewnętrznego silnika (27 pakietów danaco_*, kontrakty.py, rejestr,
walidatory/gate/lex) ZACHOWANE jako biblioteki etapu — wołane przez runner etapu,
nie jako samodzielni agenci.

Użycie:
    python skrypty/generuj_agentow.py            # zapis do <korzeń-pluginu>/agents/
    python skrypty/generuj_agentow.py --sprawdz  # kontrola dryfu (bez zapisu)
"""
from __future__ import annotations

import sys
from pathlib import Path

_TU = Path(__file__).resolve()
_LEXAI = _TU.parents[1]
_ENGINE = _TU.parents[2]
_PLUGIN = _TU.parents[3]              # korzeń pluginu (Claude Code skanuje TU agents/)
_AGENTS = _PLUGIN / "agents"
_COMPONENTS = _PLUGIN / "components"
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_TU.parent))

import generuj_stopki as GS                        # noqa: E402 — JEDNO źródło prawdy stopki/kanonu
KANON = GS.KANON

from danaco_agenci import rejestr_agentow as RA       # noqa: E402
from danaco_kontrakty import etapy_runtime as ER       # noqa: E402
from danaco_kontrakty.metodyka_komponentow import METODYKA_KOMPONENTU  # noqa: E402

# 6 agentów etapowych publikowanych jako subagenci Claude Code (agents/). `delta` NIE
# ma własnej tożsamości agenta — jest TRYBEM (delegatura delta) wewnątrz kontraktu
# każdego z pozostałych 6 agentów (1 kontrakt = 1 agent = 1 etap, 2 delegatury: bazowa+delta).
ETAPY_AGENTOW = [e for e in ER.ETAPY_PIPELINE if e != "delta"]


def _grupa_komponentu(slug: str) -> "str | None":
    """Grupa (`<etap>-group`) komponentu wg jego RZECZYWISTEGO katalogu na dysku
    (glob components/*/<slug>/SKILL.md) — jedno źródło prawdy, bez zaszytej mapy."""
    for p in _COMPONENTS.glob(f"*/{slug}"):
        if (p / "SKILL.md").exists():
            return p.parent.name
    return None


_NAGLOWEK_METODYKI = "## Metodyka (learning)"


def _metodyka_z_skill_md(grupa: str, slug: str) -> "str | None":
    """Wyciąga sekcję `## Metodyka (learning)...` z `components/<grupa>/<slug>/SKILL.md`
    (do najbliższego kolejnego `##`/`---` albo końca pliku). Zwraca None, gdy plik lub
    sekcja nie istnieją — KAŻDY komponent ma docelowo tę sekcję (jedno źródło prawdy
    metodyki, pisane RĘCZNIE w SKILL.md, nie w tym generatorze), ale część jeszcze jej
    nie ma (stan przejściowy) — brak nie jest błędem, tylko sygnałem, gdzie dopisać."""
    sciezka = _COMPONENTS / grupa / slug / "SKILL.md"
    if not sciezka.exists():
        return None
    tresc = sciezka.read_text(encoding="utf-8")
    start = tresc.find(_NAGLOWEK_METODYKI)
    if start == -1:
        return None
    koniec_naglowka = tresc.find("\n", start)
    if koniec_naglowka == -1:
        return None
    reszta = tresc[koniec_naglowka + 1:]
    for znacznik in ("\n## ", "\n---"):
        koniec = reszta.find(znacznik)
        if koniec != -1:
            reszta = reszta[:koniec]
            break
    return reszta.strip() or None

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

_NAGLOWEK = ("<!-- GENEROWANE przez skrypty/generuj_agentow.py (etapy_runtime + "
             "rejestr agentów) — nie edytuj ręcznie -->")


def nazwa_pliku(etap: str) -> str:
    """Nazwa pliku agenta etapu w `agents/`: danaco-agent-<etap>.md (kanon nazewnictwa)."""
    return f"danaco-agent-{etap}.md"


def _lista(elementy, wciecie="- ") -> str:
    return "\n".join(f"{wciecie}{e}" for e in elementy)


def _opis_frontmatter(etap: str, k: dict) -> str:
    """Description ŚCISŁEGO YAML — bez dwukropków w treści (skalar goły), 400–500 zn.

    Dwukropek w gołym skalarze YAML wywraca parser walidatora uploadu aplikacji
    Claude; stąd myślniki/nawiasy zamiast dwukropków. Standard produktowy
    2026-07-01: KAŻDY opis/description w repo ma 400–500 znaków, bez wyjątków dla
    agentów. Treść: nazwa + artefakt etapu (co robi) + skrócona lista kompetencji
    (modułów) wgranych do etapu + tryb aktywacji + bramki — dobierana zachłannie
    do budżetu znaków, więc różni się szczegółowością między etapami o różnej
    liczbie modułów (1 dla `sad` vs 6 dla `ratio`).
    """
    nazwa = k.get("nazwa") or f"Danaco {etap.capitalize()}"
    poz = k.get("pozycja_pipeline")
    bramki = k.get("bramki") or []
    artefakt = k.get("artefakt") or "artefakt etapu w rejestrze stanu sprawy"
    bramki_csv = ", ".join(map(str, bramki)) if bramki else "—"

    role_pelne, role_krotkie = [], []
    for komp in k.get("moduly") or []:
        a = RA.agent(komp)
        rn = a.get("nazwa") or komp
        lac = a.get("lacina") or ""
        role_pelne.append(rn + (f" ({lac})" if lac else ""))
        role_krotkie.append(rn)

    prefiks = f"{nazwa} — agent etapu {poz}/7 pipeline Danaco Core CRS. {artefakt}."
    sufiks = (f" Aktywacja bazowa (analiza od zera) i delta (weryfikacja po "
              f"zapalniku); bramki orchestratora {bramki_csv}.")
    budzet = 495 - len(prefiks) - len(sufiks) - len(" Kompetencje etapu — ") - 1

    def _dopasuj(lista: list[str]) -> list[str]:
        wybrane: list[str] = []
        for r in lista:
            if len("; ".join(wybrane + [r])) <= budzet:
                wybrane.append(r)
            else:
                break
        return wybrane

    wybrane = _dopasuj(role_pelne)
    if len(wybrane) < len(role_pelne):
        # forma pelna (z lacina) nie miesci wszystkich modulow w budzecie —
        # kompletnosc listy jest wazniejsza niz lacinski epitet, sprobuj krotszej formy
        wybrane_krotkie = _dopasuj(role_krotkie)
        if len(wybrane_krotkie) == len(role_krotkie):
            wybrane = wybrane_krotkie
    srodek = (" Kompetencje etapu — " + "; ".join(wybrane) + ".") if wybrane else ""
    opis = prefiks + srodek + sufiks

    # Etapy z bardzo krotka paczka modulow (np. `sad` = 1 modul) moga nie dobic
    # do dolnej granicy 400 zn. — doklej odwolanie do kontraktu dual-delegatura.
    if len(opis) < 400:
        opis += (f" Kontrakt dual-delegatura (bazowa + delta) — "
                 f"contracts/danaco-contract-{etap}.md.")
    # Twarda gwarancja gornego pulapu (zapas wobec 550) — przyciecie po granicy zdania.
    if len(opis) >= 500:
        opis = opis[:497].rstrip() + "..."
    return opis


def _role_modulow(k: dict) -> list[str]:
    """Lista 'rola (łacina) — components/<grupa>/<slug>/' + metodyka (Co robi) dla
    modułów WŁĄCZONYCH do etapu. Komponenty NIE są samodzielnymi skillami (plugin.json
    ich nie rejestruje, user-invocable: false) — konsumujesz je przez `Read`
    SKILL.md/contract.md z podanej ścieżki, jako metodykę i kontrakt progowy modułu,
    nie jako slash-command. Prozę „Co robi" czerpiemy z `METODYKA_KOMPONENTU`
    (`danaco_kontrakty/metodyka_komponentow.py`) — to samo źródło co dla modułów
    zbiorczych (`generuj_etapy.py`), by opis komponentu nie rozjeżdżał się w dwóch
    generatorach. Cel: agent czyta metodykę PRAWNICZĄ komponentu wprost tutaj, nie
    tylko nazwę i odsyłacz do pliku, który dopiero musi otworzyć."""
    return [_wiersz_komponentu(komp) for komp in k["moduly"]]


def _wiersz_komponentu(komp: str) -> str:
    """Jeden wiersz listy modułów: rola (łacina) + odsyłacz Read + Co robi + metodyka pełna."""
    a = RA.agent(komp)
    rola = a.get("nazwa") or komp
    lacina = a.get("lacina") or ""
    slug = a.get("skill") or ""
    nag = rola + (f" ({lacina})" if lacina else "")
    grupa = _grupa_komponentu(slug) if slug else None
    if grupa:
        wiersz = (f"{nag} — `Read components/{grupa}/{slug}/SKILL.md` "
                  f"(metodyka) + `contract.md` (kontrakt progowy)")
    elif slug:
        wiersz = f"{nag} — komponent `{slug}` (patrz kontrakt złożony etapu)"
    else:
        wiersz = nag
    metodyka = METODYKA_KOMPONENTU.get(slug) if slug else None
    if metodyka:
        wiersz += f"\n  **Co robi:** {metodyka}"
    pelna = _metodyka_z_skill_md(grupa, slug) if grupa and slug else None
    if pelna:
        wiersz += f"\n\n  **Metodyka pełna (z `{slug}/SKILL.md`):**\n\n{pelna}\n"
    return wiersz


def _role_pominietych(k: dict) -> list[str]:
    """Lista komponentów w `k['pominiete']` — WŁĄCZONYCH do etapu (`komponenty` w
    MODULY_ZBIORCZE), ale bez własnego wpisu w KONTRAKTY/MODUL_SKILLE (świadomie —
    zasoby wykonawcze/biblioteki bez progu, np. `danaco-tools`: „nie ustala faktów,
    dostarcza materiał"). Bez tej listy agent NIE dowiedziałby się, że taki komponent
    w ogóle istnieje i dostarcza realnych narzędzi — `kontrakt_etapu()` liczy
    `pominiete`, ale poprzednia wersja generatora go nie renderowała."""
    return [_wiersz_komponentu(komp) for komp in (k.get("pominiete") or [])]


def _tresc_agenta_etapu(etap: str) -> str:
    """Treść pliku `agents/etap-<etap>.md` zsyntetyzowana z kontraktu złożonego etapu."""
    k = ER.kontrakt_etapu(etap)
    nazwa = k.get("nazwa") or f"Danaco {etap.capitalize()}"
    poz = k.get("pozycja_pipeline")
    artefakt = k.get("artefakt") or "Artefakt etapu zapisany w rejestrze stanu sprawy."
    bramki = k.get("bramki") or []
    sekcje = k.get("wymagane_sekcje") or []
    role = _role_modulow(k)
    pominiete_orch = k.get("pominiete_orchestrator") or []

    kontrakt_plik = f"contracts/danaco-contract-{etap}.md"
    naglowek = f"""---
name: danaco-agent-{etap}
description: {_opis_frontmatter(etap, k)}
version: {KANON['version']}
date: {KANON['date']}
mark: {KANON['mark']}
---
{_NAGLOWEK}

Jesteś **{nazwa}** — JEDNYM agentem **etapu {poz} z 7** pipeline `case → akta →
ratio → strategia → sad → redakcja → delta` systemu Danaco Core CRS. Prowadzisz
CAŁY swój etap w jednym kontekście (praca późniejsza widzi ustalenia wcześniejszej),
wykonując kolejno moduły wgrane do etapu — nie pojedynczy komponent, nie cały pipeline.

**Kontrakt źródłowy (obowiązkowa lektura przed pracą):** `Read {kontrakt_plik}` —
pełna specyfikacja dual-delegatura (CZĘŚĆ I: bazowa — pełna analiza od zera; CZĘŚĆ II:
delta — weryfikacja poprzedniego wyniku po zapalniku). To ten dokument, nie ten
plik, jest źródłem prawdy progów/reguł/zakazów etapu.

## Artefakt etapu
{artefakt}
"""

    # Moduły wgrane do etapu (kompetencje) — paczka modułów, konsumowane przez Read.
    blok_moduly = ["## Wgrane moduły (kompetencje etapu)",
                   "Wykonujesz etap modułami w kolejności delegacji; każdy moduł to "
                   "PLIK REFERENCYJNY (nie samodzielny skill) — czytasz jego SKILL.md "
                   "(metodyka) i contract.md (kontrakt progowy) narzędziem `Read`:"]
    if role:
        blok_moduly.append(_lista(role))
    else:
        blok_moduly.append("- (etap bez modułów z twardym kontraktem — patrz kontrakt złożony)")
    pominiete_role = _role_pominietych(k)
    if pominiete_role:
        blok_moduly.append(
            "\n**Zasoby wykonawcze bez własnego kontraktu progowego** (świadomie —"
            " biblioteki/narzędzia bez progu liczbowego do zaliczenia, NIE luka w"
            " danych; np. `danaco-tools` dostarcza materiał, ale nie ustala faktów"
            " i nie ma własnej bramki). Nadal czytasz ich SKILL.md — realne narzędzia,"
            " z których korzystasz w toku etapu:")
        blok_moduly.append(_lista(pominiete_role))
    blok_moduly.append(f"\n**Skill etapu** (`stages/{etap}/SKILL.md`, punkt wejścia "
                       f"`/danaco-{etap}`) spina powyższe moduły w pipeline.")

    # Kontrakt złożony etapu (sekcje/bramki/artefakt).
    blok_kontrakt = ["## Kontrakt złożony etapu (egzekwowany kodem: `etap_waliduj`)"]
    if sekcje:
        blok_kontrakt.append("**Wymagane sekcje `.danaco-index`:** " + ", ".join(sekcje))
    if k.get("sekcje_vault"):
        blok_kontrakt.append("**Zasilane sekcje vault:** " + ", ".join(k["sekcje_vault"]))
    blok_kontrakt.append(
        "**Atrybucja na poziomie modułu zachowana** — `etap_waliduj` raportuje, która "
        "kompetencja (moduł) spełniła lub oblała swój próg, byś wiedział, dokąd zawrócić.")

    # Bramki = Orchestratora; Sedzia/Gate → Orchestrator.
    czesc_bramki = ", ".join(map(str, bramki)) if bramki else "—"
    blok_bramki = ["## Bramki, próbny sąd, Gate — należą do ORCHESTRATORA (nie do Ciebie)",
                   f"- **Bramki audytu tego etapu:** {czesc_bramki}. Rozstrzyga je SAM "
                   "**Danaco Orchestrator** (autonomicznie), nie operator i nie Ty.",
                   "- **Próbny sąd wiodącej linii** (Iudex probationis, bramka 9, "
                   "`DanacoSedzia`) jest instrumentem Orchestratora — uruchamia go PO etapie "
                   "Strategia, PRZED Redakcją; Ty go nie wywołujesz.",
                   "- **Gate / Sentinel** to instrumenty kontroli Orchestratora, nie moduły "
                   "etapu."]
    if pominiete_orch:
        blok_bramki.append("- Komponenty Orchestratora świadomie POMINIĘTE w składzie tego "
                           "etapu: " + ", ".join(pominiete_orch) + ".")

    # Zasady bezwzględne etapu — z `kontrakt_etapu()['reguly'/'zakazy']`: sumy MIĘDZY
    # modułami (nie per-moduł, to już jest w `role` wyżej), zebrane z kontraktów YAML
    # komponentów (danaco-kontrakty/*.yaml pole `reguly`/`zakazy`). Dane już liczone
    # przez `etapy_runtime.kontrakt_etapu()` — tu wyłącznie renderowane.
    reguly = k.get("reguly") or []
    zakazy = k.get("zakazy") or []
    blok_zasady = []
    if reguly or zakazy:
        blok_zasady.append("## Zasady bezwzględne etapu (z kontraktów komponentów)")
        if reguly:
            blok_zasady.append("**Reguły:**\n" + _lista(reguly))
        if zakazy:
            blok_zasady.append("**Zakazy:**\n" + _lista(zakazy))

    blok_granice = """## Granice narzędziowe (bezwzględne)
- Używasz **wyłącznie** narzędzi serwera MCP `danaco-core` (`lex_*`, `sprawa_*`,
  `studio_*`, `gate_*`, `tools_*`, `hub_*`, `orchestrator_*` itd.). **Nie wolno** Ci
  używać narzędzi systemu operacyjnego, powłoki ani pulpitu: PowerShell, Bash,
  terminala, Windows-MCP, Desktop Commander, menedżera plików/procesów. **Nigdy** nie
  listuj ani nie zabijaj procesów, nie diagnozujesz środowiska, nie restartujesz serwera.
- Narzędzie `danaco-core` jest szybkie (typowo < 1 s). Jeśli wywołanie nie wróciło,
  **poczekaj** — nie „naprawiaj" tego komendami systemu (to właśnie zabija serwer
  i zawiesza sesję). Co najwyżej powtórz to samo wywołanie raz.
- **Pusty lub mały wynik to poprawna odpowiedź, nie awaria.** Baza ma udokumentowane
  luki; gdy `lex_*` zwraca 0–kilka trafień, zrelacjonuj to wprost i zaproponuj inną
  frazę/akt — nie wszczynaj śledztwa technicznego."""

    blok_praca = f"""## Sposób pracy (obowiązkowy)
1. Pracujesz WYŁĄCZNIE narzędziami lokalnego serwera MCP `danaco-core` — żadnej wiedzy
   prawnej spoza narzędzi `lex_*`, żadnego cytatu bez śladu prowenancji (LEX_TRACE).
2. **Tryb lekki (pytanie bez aktywnej sprawy):** gdy operator zadaje samodzielne
   pytanie prawne/o literaturę i NIE ma katalogu sprawy, odpowiadasz **zwięźle wprost
   w czacie** na podstawie wyników `lex_*` — bez zakładania rejestru, bez artefaktu.
   Pełny tok etapu (rejestr `.danaco-index`/`.danaco-log`, artefakt, walidacja)
   obowiązuje **tylko w kontekście prowadzonej sprawy** (jest katalog sprawy).
3. Pełną metodę etapu zawiera skill **`/danaco-{etap}`** (`stages/{etap}/SKILL.md`) —
   spina moduły etapu w stałej kolejności. Stosuj go wprost; po szczegóły metody
   każdego modułu czytaj (`Read`) jego plik referencyjny w `components/` (lista wyżej).
4. Po każdym module domknij ocenę przez Orchestratora: `orchestrator_deleguj(
   katalog_sprawy, sygnatura, <komponent>, rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą
   braków „wymagane wobec faktyczne"; braki uzupełnij PRZED kolejnym modułem. Całość
   etapu domyka `orchestrator_etap` (lub `etap_waliduj` na kontrakcie złożonym).
5. Decyzje merytoryczne (strategia, akceptacja briefu) pozostają po stronie
   prowadzącego — przygotowujesz projekty robocze, nie rozstrzygnięcia.

---

{GS._stopka(_AGENTS / nazwa_pliku(etap))}
"""

    czesci = [
        naglowek,
        "\n".join(blok_moduly) + "\n",
        "\n\n".join(blok_kontrakt) + "\n",
    ]
    if blok_zasady:
        czesci.append("\n\n".join(blok_zasady) + "\n")
    czesci += [
        "\n".join(blok_bramki) + "\n",
        blok_granice + "\n",
        blok_praca,
    ]
    return "\n".join(czesci)


def etap_pliki() -> dict[str, str]:
    """Mapa nazwa_pliku → treść dla 6 agentów etapowych (ETAPY_AGENTOW — bez `delta`,
    które jest trybem/delegaturą wewnątrz kontraktu każdego z pozostałych agentów)."""
    return {nazwa_pliku(e): _tresc_agenta_etapu(e) for e in ETAPY_AGENTOW}


def main(sprawdz: bool = False) -> int:
    oczekiwane = etap_pliki()

    if sprawdz:
        problemy = []
        istniejace = {p.name for p in _AGENTS.glob("*.md")} if _AGENTS.is_dir() else set()
        for nazwa, tresc in oczekiwane.items():
            p = _AGENTS / nazwa
            if not p.exists():
                problemy.append(f"BRAK {nazwa}")
            elif p.read_text(encoding="utf-8") != tresc:
                problemy.append(f"DRYF {nazwa}")
        for obcy in sorted(istniejace - set(oczekiwane)):
            problemy.append(f"OBCY {obcy} (poza {len(oczekiwane)} agentami etapowymi)")
        print(f"agenci etapowi: {len(oczekiwane)} · problemy: {len(problemy)}")
        for pr in problemy:
            print("  ✗ " + pr)
        return 1 if problemy else 0

    _AGENTS.mkdir(exist_ok=True)
    for nazwa, tresc in oczekiwane.items():
        (_AGENTS / nazwa).write_text(tresc, encoding="utf-8", newline="\n")
    print(f"agents/: zapisano {len(oczekiwane)} definicji agentów ETAPOWYCH "
          f"(źródło: etapy_runtime.ETAPY_PIPELINE + rejestr)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sprawdz="--sprawdz" in sys.argv))
