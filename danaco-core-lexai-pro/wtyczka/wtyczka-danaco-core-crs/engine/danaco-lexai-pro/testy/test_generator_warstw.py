# -*- coding: utf-8 -*-
"""
Testy F2 — generator warstw z jednego źródła prawdy (danaco-kontrakty/*.yaml).

Gwarancje:
  1. wygenerowany kontrakty.py jest FUNKCJONALNIE identyczny z modułem runtime,
  2. każdy z 33 skilli komponentowych ma sekcję KONTRAKT:START/END,
  3. frontmatter każdego skilla komponentowego niesie blok `danaco:`,
  4. --sprawdz wykrywa sztuczny rozjazd (kod wyjścia 1),
  5. treść autorska poza znacznikami przeżywa regenerację,
  6. brak dryfu warstw pochodnych względem dysku (bramka CI).
"""
import re
import shutil
import sys
from pathlib import Path

import pytest

yaml = pytest.importorskip("yaml", reason="PyYAML wymagany przez generator warstw")

_LEXAI = Path(__file__).resolve().parents[1]
_KORZEN = _LEXAI.parent
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "skrypty"))

import generuj_warstwy as GW  # noqa: E402
from danaco_kontrakty import kontrakty as K  # noqa: E402

ZRODLO = GW.wczytaj_zrodlo()
SKILLS = _KORZEN / "skills"
# Po CUTOVERZE 34→7 (F5, spec §2/§4): skille KOMPONENTOWE `danaco-*` zostały WYCIĘTE z
# powierzchni pluginu (przeniesione do _USUNIETE_CUTOVER/). Kontrakty YAML w
# `danaco-kontrakty/` (34) pozostają WEWNĘTRZNYM źródłem silnika — generują kontrakty.py
# + walidatory + rejestr, NIE generują już powierzchniowych skilli komponentowych.
# `KOMPONENTOWE` = slugi komponentów ze ŹRÓDŁA YAML (nie z dysku); na dysku mogą one już
# nie istnieć — parametryzowane testy znaczników/frontmattera same to obsługują (skip),
# bo `_oczekiwane_pliki` odświeża wyłącznie istniejące SKILL.md.
_MODULY_ZBIORCZE = set(ZRODLO["wspolne"].get("moduly_zbiorcze") or {})
KOMPONENTOWE = sorted(ZRODLO["komponenty"])
# Te ze slugów, które MAJĄ jeszcze katalog skilla na dysku (po cutoverze zwykle puste):
KOMPONENTOWE_NA_DYSKU = sorted(s for s in KOMPONENTOWE if (SKILLS / s / "SKILL.md").exists())


# ── 1. kontrakty.py odtwarzane 1:1 (struktura, nie bajty) ────────────────────

def _wykonaj_wygenerowany():
    tekst = GW.zbuduj_kontrakty_py(ZRODLO)
    ns = {"__file__": str(_LEXAI / "danaco_kontrakty" / "kontrakty.py"), "__name__": "kontrakty_gen"}
    exec(compile(tekst, "kontrakty_gen", "exec"), ns)
    return ns


def test_kontrakty_py_struktura_1do1():
    ns = _wykonaj_wygenerowany()
    assert ns["KONTRAKTY"] == K.KONTRAKTY
    assert ns["MODUL_SKILLE"] == K.MODUL_SKILLE
    assert ns["KLASTRY_OPERACYJNE"] == K.KLASTRY_OPERACYJNE
    assert ns["RYGORY"] == K.RYGORY and ns["REZIMY"] == K.REZIMY
    assert ns["PROFILE_ZASKARZENIOWE"] == K.PROFILE_ZASKARZENIOWE
    assert ns["PROFILE_PIERWSZOINSTANCYJNE"] == K.PROFILE_PIERWSZOINSTANCYJNE
    # kolejność kluczy też musi przeżyć (iteracje po KONTRAKTY są częścią API)
    assert list(ns["KONTRAKTY"]) == list(K.KONTRAKTY)
    assert list(ns["MODUL_SKILLE"]) == list(K.MODUL_SKILLE)


def test_kontrakty_py_funkcje_1do1():
    ns = _wykonaj_wygenerowany()
    for rygor in ("liberalny", "rygor", "sciezka_sn"):
        assert ns["progi_lex"](rygor) == K.progi_lex(rygor)
        assert ns["min_propozycji_kreatywnych"](rygor) == K.min_propozycji_kreatywnych(rygor)
    with pytest.raises(ValueError):
        ns["progi_lex"]("ekstremalny")
    assert ns["czy_zaskarzeniowy"]("Apelacja") and not ns["czy_zaskarzeniowy"]("pozew")
    assert ns["wszystkie_etapy"]() == K.wszystkie_etapy()
    assert ns["wszystkie_klastry"]() == K.wszystkie_klastry()


def test_wartosci_progow_nie_sa_kopiowane_do_yaml():
    """YAML trzyma referencje symboliczne — liczby zostają w progi.py."""
    lex = ZRODLO["komponenty"]["danaco-lex"]
    assert lex["kontrakt"]["progi_per_rygor"] == "progi.LEX_PER_RYGOR"
    diag = ZRODLO["komponenty"]["danaco-diagnostic"]
    assert all(isinstance(v, str) and v.startswith("progi.")
               for v in diag["kontrakt"]["progi"].values())


# ── 2–3. SKILL.md: znaczniki + frontmatter danaco: ───────────────────────────

def test_zrodlo_pokrywa_37_komponentow():
    """Kanon WEWNĘTRZNEGO źródła GEN3 (v1.2.0): 37 komponentów `danaco-*`, każdy z
    własnym YAML-kontraktem i tożsamością w rejestrze agentów. Po cutoverze 34→7 NIE
    muszą już mieć katalogu skilla na dysku (są bibliotekami etapu)."""
    from danaco_agenci import rejestr_agentow as RA
    assert len(ZRODLO["komponenty"]) == 37
    assert sorted(ZRODLO["komponenty"]) == sorted({a["skill"] for a in RA.wszyscy()})


@pytest.mark.parametrize("slug", KOMPONENTOWE_NA_DYSKU)
def test_skill_ma_znaczniki_kontraktu(slug):
    t = (SKILLS / slug / "SKILL.md").read_text(encoding="utf-8")
    assert t.count(GW.START) == 1 and t.count(GW.END) == 1
    assert t.index(GW.START) < t.index(GW.END)


@pytest.mark.parametrize("slug", KOMPONENTOWE_NA_DYSKU)
def test_frontmatter_ma_blok_danaco(slug):
    t = (SKILLS / slug / "SKILL.md").read_text(encoding="utf-8")
    m = re.match(r"\A---\n(.*?\n)---\n", t, re.S)
    fm = yaml.safe_load(m.group(1))
    d = fm.get("danaco")
    assert isinstance(d, dict), f"{slug}: brak bloku danaco: we frontmatterze"
    doc = ZRODLO["komponenty"][slug]
    assert d["komponent"] == doc["komponent"]
    assert d["agent"] == doc["agent"]
    assert d["runner"] == "runner.py"
    assert d["narzedzia"] == (doc.get("narzedzia") or [])
    assert d["bramki"] == GW._bramki(doc)


def test_narzedzia_istnieja_w_serwerze():
    dostepne = GW.narzedzia_serwera()
    for slug, doc in ZRODLO["komponenty"].items():
        for n in doc.get("narzedzia") or []:
            assert n in dostepne, (f"{slug}: narzędzie `{n}` bez definicji "
                                   f"w danaco_server/tools/")  # koperta faza 3


# ── 4–5. tryb --sprawdz i nienaruszalność treści autorskiej ──────────────────

# Reprezentatywny komponent użyty w testach regeneracji per-SKILL.md. Po cutoverze 34→7
# komponentowe skille nie istnieją już na powierzchni, ale generator `aktualizuj_skill_md`
# nadal działa na ISTNIEJĄCYCH SKILL.md (odświeżenie bloku danaco: + sekcji KONTRAKT).
# Testy 4–5 weryfikują tę mechanikę, więc materializujemy w kopii repo jeden minimalny
# składowy SKILL.md (z YAML-kontraktu), na którym generator ma co odświeżać.
_KOMP_REPR = "danaco-lex"


def _szkielet_skill_md(slug: str) -> str:
    """Minimalny, ważny SKILL.md komponentu (frontmatter + kotwica `## Zasady wspólne`),
    bez bloku danaco: ani sekcji KONTRAKT — generator dopisze je przy regeneracji."""
    return (f"---\nname: {slug}\ndescription: szkielet testowy komponentu {slug}\n---\n"
            f"# {slug}\n\nTreść wstępna.\n\n## Zasady wspólne\nKoniec.\n")


def _kopia_repo(tmp_path: Path) -> Path:
    """Minimalna kopia repo wystarczająca generatorowi (źródło + warstwy pochodne).

    Kopiuje 7 modułów zbiorczych z dysku ORAZ materializuje jeden składowy skill
    (`_KOMP_REPR`) ze szkieletu, by testy regeneracji per-SKILL.md miały na czym działać
    po cutoverze (komponentowe skille nie są już na powierzchni)."""
    korzen = tmp_path / "repo"
    shutil.copytree(_KORZEN / "danaco-kontrakty", korzen / "danaco-kontrakty")
    # agents/ NIE jest już kopiowane do fikcyjnego korzenia: _oczekiwane_pliki pisze
    # agentów zawsze do PRAWDZIWEGO korzenia pluginu (GA._AGENTS), niezależnie od
    # przekazanego `korzen` — treść i tak pochodzi z realnych danaco_kontrakty/
    # danaco_agenci (nie z tej fikcyjnej kopii), więc kopia tutaj byłaby martwa.
    (korzen / "danaco-lexai-pro" / "danaco_kontrakty").mkdir(parents=True)
    shutil.copy(_LEXAI / "server.py", korzen / "danaco-lexai-pro" / "server.py")
    # koperta faza 3: definicje narzędzi mieszkają w pakiecie danaco_server/tools/
    shutil.copytree(_LEXAI / "danaco_server" / "tools",
                    korzen / "danaco-lexai-pro" / "danaco_server" / "tools",
                    ignore=shutil.ignore_patterns("__pycache__"))
    shutil.copy(_LEXAI / "danaco_kontrakty" / "kontrakty.py",
                korzen / "danaco-lexai-pro" / "danaco_kontrakty" / "kontrakty.py")
    for d in SKILLS.iterdir():
        if d.is_dir():
            cel = korzen / "skills" / d.name
            cel.mkdir(parents=True)
            shutil.copy(d / "SKILL.md", cel / "SKILL.md")
    # składowy skill reprezentatywny (materializacja szkieletu + jednorazowa regeneracja,
    # by w kopii istniał spójny SKILL.md z blokiem danaco: i sekcją KONTRAKT)
    cel = korzen / "skills" / _KOMP_REPR
    cel.mkdir(parents=True, exist_ok=True)
    (cel / "SKILL.md").write_text(_szkielet_skill_md(_KOMP_REPR), encoding="utf-8", newline="\n")
    GW.main(sprawdz=False, korzen=korzen)
    return korzen


def test_sprawdz_czysty_na_repo():
    """Bramka CI: warstwy pochodne zgodne ze źródłem (0 = brak dryfu)."""
    assert GW.main(sprawdz=True) == 0, "drift: uruchom skrypty/generuj_warstwy.py"


def test_sprawdz_wykrywa_sztuczny_rozjazd(tmp_path):
    korzen = _kopia_repo(tmp_path)
    assert GW.main(sprawdz=True, korzen=korzen) == 0
    p = korzen / "skills" / "danaco-lex" / "SKILL.md"
    t = p.read_text(encoding="utf-8")
    t = t.replace(GW.START, GW.START + "\nPRZEMYT W SEKCJI GENEROWANEJ\n", 1)
    p.write_text(t, encoding="utf-8", newline="\n")
    assert GW.main(sprawdz=True, korzen=korzen) == 1


def test_sprawdz_wykrywa_rozjazd_kontraktow_py(tmp_path):
    korzen = _kopia_repo(tmp_path)
    p = korzen / "danaco-lexai-pro" / "danaco_kontrakty" / "kontrakty.py"
    p.write_text(p.read_text(encoding="utf-8") + "\n# dryf\n", encoding="utf-8", newline="\n")
    assert GW.main(sprawdz=True, korzen=korzen) == 1


def test_tresc_autorska_przezywa_regeneracje(tmp_path):
    korzen = _kopia_repo(tmp_path)
    p = korzen / "skills" / "danaco-lex" / "SKILL.md"
    sentinel = "ZDANIE-AUTORSKIE-STRAŻNIK-7531 — nie wolno mnie zgubić."
    t = p.read_text(encoding="utf-8")
    t = t.replace("## Zasady wspólne", sentinel + "\n\n## Zasady wspólne", 1)
    p.write_text(t, encoding="utf-8", newline="\n")
    assert GW.main(sprawdz=False, korzen=korzen) == 0
    po = p.read_text(encoding="utf-8")
    assert sentinel in po, "regeneracja zgubiła treść autorską spoza znaczników"
    assert po.count(GW.START) == 1  # sekcja generowana nie zdublowana


def test_regeneracja_idempotentna(tmp_path):
    korzen = _kopia_repo(tmp_path)
    assert GW.main(sprawdz=False, korzen=korzen) == 0
    stan = {p: p.read_text(encoding="utf-8")
            for p in (korzen / "skills").glob("*/SKILL.md")}
    assert GW.main(sprawdz=False, korzen=korzen) == 0
    for p, przed in stan.items():
        assert p.read_text(encoding="utf-8") == przed, f"{p.parent.name}: drugi przebieg zmienił plik"
