import re
from pathlib import Path
import pytest
from danaco_kontrakty import kontrakty as K
from danaco_kontrakty import etapy_runtime as ER

SKILLS = Path(__file__).resolve().parents[2] / "skills"
DIRS = sorted([d for d in SKILLS.iterdir() if d.is_dir()])
# Kanon po CUTOVERZE 34→7 (F5, spec danaco-core-crs_PRZEBUDOWA_SPEC.md §2/§4):
# powierzchnię pluginu stanowi JEDNA warstwa skilli na dysku —
#   • MODUŁY ZBIORCZE Case–Delta (7 „widocznych drzwi": case/akta/ratio/
#     strategia/sad/redakcja/delta): generowane z MODULY_ZBIORCZE, spinają
#     komponenty w pipeline delegacji; SKILL.md + INSTRUKCJA + runner.
# Skille KOMPONENTOWE (`danaco-*`, 34) zostały WYCIĘTE z powierzchni (przeniesione do
# _USUNIETE_CUTOVER/) — ich kontrakty YAML + 27 pakietów danaco_* żyją jako WEWNĘTRZNE
# biblioteki etapu (kontrakty.py, walidatory, rejestr), wołane przez runner etapu.
# Skille `etap-*` SKASOWANE wcześniej (P-1). Klastry operacyjne (10) ŻYJĄ jako struktura
# W KODZIE (KLASTRY_OPERACYJNE), nie jako foldery.
DIRS_ETAPOWE = sorted(d for d in DIRS if d.name.startswith("etap-"))
MODULY_ZBIORCZE = set(K.MODULY_ZBIORCZE)
DIRS_MODULOWE = sorted(d for d in DIRS if d.name in MODULY_ZBIORCZE)
DIRS_KOMPONENTOWE = sorted(d for d in DIRS
                           if not d.name.startswith("etap-") and d.name not in MODULY_ZBIORCZE)


def test_warstwy_skilli_komplet():
    """Po cutoverze 34→7: TYLKO 7 modułów zbiorczych = 7 folderów; zero komponentowych
    `danaco-*` (wycięte do _USUNIETE_CUTOVER/), zero `etap-*` (skasowane w P-1),
    zero folderów-sierot."""
    assert len(DIRS_KOMPONENTOWE) == 0
    assert len(DIRS_MODULOWE) == 7
    assert len(DIRS_ETAPOWE) == 0
    assert len(DIRS) == 7


def test_moduly_zbiorcze_1do1_z_kanonem():
    """Każdy moduł zbiorczy z MODULY_ZBIORCZE ma swój folder skilla i nic ponad to
    (7 „widocznych drzwi" Case–Delta)."""
    assert {d.name for d in DIRS_MODULOWE} == MODULY_ZBIORCZE


def test_klastry_operacyjne_zyja_w_kodzie_nie_jako_foldery():
    """Koncept 10 klastrów operacyjnych pozostaje strukturą w kodzie (KLASTRY_OPERACYJNE),
    RÓWNOLEGŁĄ do MODULY_ZBIORCZE (inny podział tych samych komponentów, oba żywe —
    zob. komentarz w `danaco-kontrakty/_wspolne.yaml`). Pole `skill_etapu` (dawny odsyłacz
    do skilli `etap-*`) zostało USUNIĘTE (2026-07-01) — było martwe (nieczytane przez
    `petla_klastra()`) i wskazywało na foldery skasowane w P-1; klaster dziś niesie
    wyłącznie `opis` + `komponenty`, bez własnego sluga skilla."""
    assert len(K.KLASTRY_OPERACYJNE) == 10
    for nazwa, d in K.KLASTRY_OPERACYJNE.items():
        assert "skill_etapu" not in d, f"{nazwa}: skill_etapu powinno być usunięte"
        assert d.get("komponenty"), f"{nazwa}: brak komponenty"
    obecne_foldery = {d.name for d in DIRS}
    assert obecne_foldery.isdisjoint({f"etap-{n}" for n in ("wejscie", "diagnostyka", "prawo",
                                                             "subsumpcja", "kontra", "strategia",
                                                             "redakcja", "audyt", "egzekucja",
                                                             "sterowanie")}), \
        "etap-* nie powinny istnieć jako foldery (skasowane w P-1)"


@pytest.mark.parametrize("modul", sorted(K.MODULY_ZBIORCZE), ids=lambda m: m)
def test_modul_spina_komponenty(modul):
    """Moduł zbiorczy („widoczne drzwi") wymienia KAŻDY swój komponent, odsyła do jego
    skilla składowego (`/danaco-*`) i deleguje ocenę jakości do orkiestratora. Komponenty
    `danaco-*` są wewnętrznymi bibliotekami etapu (slug ma realnego agenta w rejestrze)."""
    from danaco_agenci import rejestr_agentow as RA
    slugi_rejestru = {a["skill"] for a in RA.wszyscy()}
    d = K.MODULY_ZBIORCZE[modul]
    txt = (SKILLS / modul / "SKILL.md").read_text(encoding="utf-8")
    assert "orchestrator_deleguj" in txt or "orchestrator_etap" in txt, \
        f"{modul}: brak delegacji do orkiestratora"
    for slug_komp in d["komponenty"]:
        # `komponenty` w MODULY_ZBIORCZE to slugi `danaco-*` (kolejność delegacji)
        assert slug_komp in txt, f"{modul}: brak komponentu {slug_komp}"
        assert f"/{slug_komp}" in txt, f"{modul}: brak odsyłacza do skilla /{slug_komp}"
        # slug musi mieć realnego agenta w rejestrze (spójność warstwy delegacji)
        assert slug_komp in slugi_rejestru, \
            f"{modul}: komponent {slug_komp} bez agenta w rejestrze"


# ── warstwa agentowa PLUGINU (KORZEŃ agents/ — jedyna lokalizacja, którą Claude Code
# skanuje pod subagentów; 6 AGENTÓW ETAPOWYCH, generowana z etapy_runtime). `delta`
# celowo BEZ własnego agenta — jest trybem/delegaturą wewnątrz kontraktu pozostałych 6
# (1 kontrakt = 1 agent = 1 etap = 2 delegatury root+delta). ──
AGENTS = SKILLS.parent.parent / "agents"
ETAPY_AGENTOW = [e for e in ER.ETAPY_PIPELINE if e != "delta"]


def test_agents_komplet_1do1_z_etapami_agentowymi():
    """KAŻDY etap z ETAPY_AGENTOW (6 — bez delta) ma plik agenta
    `danaco-agent-<etap>.md` w KORZENIU pluginu — i nic ponad to."""
    oczekiwane = {f"danaco-agent-{e}.md" for e in ETAPY_AGENTOW}
    faktyczne = {p.name for p in AGENTS.glob("*.md")}
    assert faktyczne == oczekiwane
    assert len(faktyczne) == 6


@pytest.mark.parametrize("p", sorted(AGENTS.glob("*.md")), ids=lambda p: p.stem)
def test_agent_frontmatter_i_lf(p):
    """Frontmatter agenta etapowego: name == nazwa pliku (danaco-agent-<etap>), opis
    niepusty; końce linii LF (CRLF psuje parser frontmatter — agent traci opis w UI)."""
    surowe = p.read_bytes()
    assert b"\r" not in surowe, f"{p.name}: CRLF w pliku agenta"
    txt = surowe.decode("utf-8")
    m = re.search(r"^name:\s*(\S+)", txt, re.M)
    assert m and m.group(1) == p.stem
    assert p.stem.startswith("danaco-agent-"), f"{p.name}: agent spoza warstwy etapowej"
    md = re.search(r"^description:\s*(.+)$", txt, re.M)
    assert md and len(md.group(1).strip()) > 40


@pytest.mark.parametrize("p", sorted(AGENTS.glob("*.md")), ids=lambda p: p.stem)
def test_agent_etapowy_niesie_paczke_i_bramki_orchestratora(p):
    """Agent etapu syntetyzuje kontrakt złożony: nazwa etapu, odsyłacz do skilla etapu
    `stages/<etap>/`, bramki należące do Orchestratora (a nie do agenta), próbny sąd
    jako instrument Orchestratora. To rdzeń wierności kanonu GEN3 (case→delta)."""
    etap = p.stem[len("danaco-agent-"):]
    assert etap in ER.ETAPY_PIPELINE, f"{p.name}: etap spoza ETAPY_PIPELINE"
    txt = p.read_text(encoding="utf-8")
    k = ER.kontrakt_etapu(etap)
    assert k["nazwa"] in txt, f"{p.name}: brak nazwy etapu"
    assert f"stages/{etap}/" in txt, f"{p.name}: brak odsyłacza do skilla etapu"
    assert "ORCHESTRATORA" in txt or "Orchestrator" in txt, f"{p.name}: brak warstwy bramek Orchestratora"
    assert "próbny sąd" in txt.lower() or "DanacoSedzia" in txt, f"{p.name}: brak próbnego sądu"


def test_skille_frontmatter_bez_crlf():
    """Regresja 2026-06-10: cztery SKILL.md miały CRLF i traciły opis w UI pluginu."""
    for d in DIRS:
        assert b"\r" not in (d / "SKILL.md").read_bytes(), f"{d.name}: CRLF w SKILL.md"


@pytest.mark.parametrize("d", DIRS_MODULOWE, ids=[d.name for d in DIRS_MODULOWE])
def test_komplet_plikow_modulu(d):
    """Moduł zbiorczy („widoczne drzwi", generowany): SKILL.md + INSTRUKCJA + runner.
    README jest własnością (skasowanej) warstwy KOMPONENTOWEJ — moduł to drzwi delegacji."""
    for f in ("SKILL.md", "INSTRUKCJA.md", "runner.py"):
        assert (d / f).exists(), f"brak {f} w {d.name}"


@pytest.mark.parametrize("d", DIRS, ids=[d.name for d in DIRS])
def test_frontmatter_name(d):
    txt = (d / "SKILL.md").read_text(encoding="utf-8")
    m = re.search(r"^name:\s*(\S+)", txt, re.M)
    assert m and m.group(1) == d.name


@pytest.mark.parametrize("d", DIRS, ids=[d.name for d in DIRS])
def test_description_niepusty(d):
    txt = (d / "SKILL.md").read_text(encoding="utf-8")
    assert "description:" in txt and len(txt) > 200


@pytest.mark.parametrize("etap", list(ER.ETAPY_PIPELINE), ids=lambda e: e)
def test_etap_skill_zawiera_artefakt_i_wymuszenie(etap):
    """Moduł zbiorczy etapu niesie artefakt etapu (z kontraktu złożonego) i wymuszenie
    przez Orchestratora — paczka uczy CAŁEGO etapu z jednego miejsca."""
    txt = (SKILLS / etap / "SKILL.md").read_text(encoding="utf-8")
    k = ER.kontrakt_etapu(etap)
    # tytuł etapu (z MODULY_ZBIORCZE) jest jawny w SKILL.md modułu
    assert K.MODULY_ZBIORCZE[etap]["tytul"] in txt
    assert "orchestrator_deleguj" in txt or "orchestrator_etap" in txt


@pytest.mark.parametrize("etap", list(ER.ETAPY_PIPELINE), ids=lambda e: e)
def test_etap_skill_ma_granice_i_pipeline(etap):
    """Moduł zbiorczy ma blok granic narzędziowych i kolejność wykonania komponentów."""
    txt = (SKILLS / etap / "SKILL.md").read_text(encoding="utf-8")
    assert "Granice" in txt
    assert "Kolejność wykonania" in txt


@pytest.mark.parametrize("d", DIRS_MODULOWE,
                         ids=[d.name for d in DIRS_MODULOWE])
def test_runner_kompiluje(d):
    """Runner każdego modułu zbiorczego (7) musi się kompilować."""
    import py_compile
    py_compile.compile(str(d / "runner.py"), doraise=True)

# ── ŚCISŁY YAML frontmatterów (lekcja 0.1.0: walidator uploadu w aplikacjach Claude
# parsuje frontmatter ściśle; goły skalar description z dwukropkiem w treści wywracał
# CAŁY plugin „Plugin validation failed"; Claude Code czyta liberalnie, więc lokalnie
# wszystko działało; 10 skilli etap-* miało dokładnie tę wadę). Po cutoverze 34→7
# obejmuje 7 modułów zbiorczych + 7 agentów etapowych. ──
yaml = pytest.importorskip("yaml", reason="PyYAML wymagany do ścisłej walidacji frontmatterów")

_WSZYSTKIE_FRONTMATTERY = sorted(
    list(SKILLS.glob("*/SKILL.md")) + list(AGENTS.glob("*.md")))


@pytest.mark.parametrize("p", _WSZYSTKIE_FRONTMATTERY,
                         ids=lambda p: f"{p.parent.name}/{p.name}")
def test_frontmatter_scisly_yaml(p):
    """Frontmatter musi być poprawnym YAML wg ŚCISŁEGO parsera (jak walidator aplikacji),
    z polami name/description typu str — nie wystarczy, że regex Claude Code go łyka."""
    txt = p.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n", txt, re.S)
    assert m, f"{p}: brak frontmattera"
    d = yaml.safe_load(m.group(1))
    assert isinstance(d, dict), f"{p}: frontmatter nie jest mapą"
    assert isinstance(d.get("name"), str) and d["name"], f"{p}: name"
    assert isinstance(d.get("description"), str) and len(d["description"]) > 20, f"{p}: description"


# ── LIMIT DŁUGOŚCI description (decyzja produktowa 2026-07-01: standard 400–500 zn.
# dla KAŻDEGO pliku frontmattera, bez wyjątków dla agentów/engine/skills. Wcześniejszy
# twardy limit 250 zn. — z ery, gdy walidator uploadu aplikacji Claude odrzucał dłuższe
# opisy — zastąpiony górnym pułapem z zapasem nad 500, by test łapał realny dryf, nie
# blokował ustalonej długości opisu) ──
_FRONTMATTERY_PLUS = sorted(set(_WSZYSTKIE_FRONTMATTERY)
                            | set(SKILLS.parent.glob("SKILL.md"))
                            | set((SKILLS.parent / "danaco-tools").glob("*/SKILL.md")))
_LIMIT_DESCRIPTION = 550


@pytest.mark.parametrize("p", _FRONTMATTERY_PLUS,
                         ids=lambda p: f"{p.parent.name}/{p.name}")
def test_description_pod_limitem_aplikacji(p):
    """`description` < 550 znaków — pułap nad ustalonym standardem 400–500 zn./opis.
    Pełna treść należy do CIAŁA pliku, nie do frontmattera."""
    m = re.match(r"^---\n(.*?)\n---\n", p.read_text(encoding="utf-8"), re.S)
    d = yaml.safe_load(m.group(1))
    n = len(str(d.get("description", "")))
    assert n < _LIMIT_DESCRIPTION, f"{p}: description {n} zn. ≥ {_LIMIT_DESCRIPTION}"
