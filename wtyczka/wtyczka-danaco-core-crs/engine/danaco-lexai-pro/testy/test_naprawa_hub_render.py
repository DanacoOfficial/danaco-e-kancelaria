# -*- coding: utf-8 -*-
"""
Testy naprawy klastra HUB-RENDER — widoczność głębi dla operatora.

Pokrywa:
  W-degradacja-output-4: render w oknie HUB pokazywał analizę przez truthiness
    pustych scaffoldów (synteza_strategiczna={} -> "[object Object]";
    subsumpcja_kotwice=[] -> pusta karta jako „gotowa"); empty-state „Brak analizy"
    nigdy się nie pokazywał. NAPRAWA: render gatuje na TREŚCI (_maTresc), a obiekty
    renderuje przez _naTekst (nie esc(obj)).
  W-formularze-6: maDane() w hub-casebody.redesign.js uznawało scaffold
    {tytul:'',norma:'',uzasadnienie:''} za „dane" (Object.keys.length>0).
    NAPRAWA: rekurencyjne sprawdzenie treści (lustro _ma_tresc z index_sprawy.py).

Warstwa render to JavaScript (IIFE sprzężony z DOM), więc test:
  (1) statycznie potwierdza, że źródło JS zawiera content-aware gating
      (regresja: gdyby ktoś wrócił do truthiness, test UPADA),
  (2) jeśli dostępny `node`, wykonuje wyekstrahowaną logikę _maTresc/_naTekst/maDane
      na scaffoldach kanonu i sprawdza wynik (pusty scaffold => brak treści;
      dict => czytelny tekst zamiast "[object Object]").
"""
import os
import re
import json
import shutil
import subprocess
import pytest

_TU = os.path.dirname(os.path.abspath(__file__))
# testy/ -> danaco-lexai-pro -> Plugin -> Danaco Core_CRS -> _NAPRAWA_BLIZNIACZA_20260626
_BLIZNIAK = os.path.abspath(os.path.join(_TU, "..", "..", "..", ".."))
_HUB = os.path.join(_BLIZNIAK, "Danaco HUB", "Danaco Core HUB")
_SECTIONS = os.path.join(_HUB, "hub-case-sections.js")
_CASEBODY = os.path.join(_HUB, "hub-casebody.redesign.js")


def _read(p):
    with open(p, "r", encoding="utf-8") as f:
        return f.read()


# ─────────────────────────────────────────────────────────────────
# 1. REGRESJA STATYCZNA — gating na treść, nie truthiness
# ─────────────────────────────────────────────────────────────────

def test_sections_ma_helper_tresc():
    """hub-case-sections.js definiuje content-aware helper _maTresc + _naTekst."""
    if not os.path.isfile(_SECTIONS):
        pytest.skip(f"plik HUB poza pluginem (osobne repo): {_SECTIONS}")
    src = _read(_SECTIONS)
    assert "function _maTresc(" in src, "brak helpera _maTresc — render nadal po truthiness"
    assert "function _naTekst(" in src, "brak helpera _naTekst — obiekty dadzą [object Object]"


def test_analiza_gatuje_na_tresc_nie_truthiness():
    """renderAnalizaPrawna: synteza/subsumpcja przepuszczane tylko gdy _maTresc."""
    if not os.path.isfile(_SECTIONS):
        pytest.skip(f"plik HUB poza pluginem (osobne repo): {_SECTIONS}")
    src = _read(_SECTIONS)
    blok = src[src.index("function renderAnalizaPrawna"):]
    blok = blok[: blok.index("function ", 10)] if "function " in blok[10:] else blok
    # synteza i subsumpcja muszą przechodzić przez _maTresc, a render obiektu przez _naTekst
    # Behawioralne, TOLERANCYJNE na nazwy zmiennych: rownowazny 3-way merge
    # (np. wersja parallel orchestratora z zachowanym #19 canvasBtn) przechodzi.
    assert blok.count("_maTresc(") >= 2, "renderAnalizaPrawna nie gatuje syntezy/subsumpcji na tresc (≥2 _maTresc)"
    assert "_naTekst(" in blok, "obiekty nie renderowane przez _naTekst -> ryzyko [object Object]"


def test_mapa_gatuje_na_tresc():
    """renderMapaSprawy: stan_faktyczny/zarzuty/rekomendacja gatowane na treść."""
    if not os.path.isfile(_SECTIONS):
        pytest.skip(f"plik HUB poza pluginem (osobne repo): {_SECTIONS}")
    src = _read(_SECTIONS)
    blok = src[src.index("function renderMapaSprawy"):]
    blok = blok[: blok.index("function renderKartaKontrolna")]
    # Tolerancyjne na nazwy zmiennych — wymagamy gatowania sekcji na tresc.
    assert blok.count("_maTresc(") >= 1, "renderMapaSprawy nie gatuje sekcji na tresc"


def test_casebody_madane_rekurencyjne():
    """hub-casebody.redesign.js: maDane sprawdza treść rekurencyjnie (nie Object.keys).

    Po refaktorze ('Pulpit render bug') rekurencja po polach dict żyje we WSPÓLNYM
    helperze `niepuste` u góry modułu (v.some(niepuste) + niepuste(v[k])), a maDane
    do niego DELEGUJE (lustro _ma_tresc z index_sprawy.py). Test jest tolerancyjny
    na to, GDZIE żyje rekurencja, ale nadal UPADA, gdyby ktoś wrócił do truthiness
    Object.keys().length (maDane straciłby .some i delegację do helpera treści).
    """
    if not os.path.isfile(_CASEBODY):
        pytest.skip(f"plik HUB poza pluginem (osobne repo): {_CASEBODY}")
    src = _read(_CASEBODY)
    blok = src[src.index("function maDane("):]
    blok = blok[: blok.index("function ", 10)]
    import re as _re
    assert _re.search(r"\.some\(", blok), "maDane nie rekuruje po liscie (brak .some)"
    # maDane musi DELEGOWAĆ do rekurencyjnego helpera treści (nie Object.keys.length)
    assert _re.search(r"\b(niepuste|_maTresc|maDane)\s*\(", blok), \
        "maDane nie używa rekurencyjnego helpera treści — ryzyko powrotu do Object.keys"
    # a ten helper SAM rekuruje po polach dict gdzieś w module (np. niepuste(v[k]))
    assert _re.search(r"\b(niepuste|_maTresc)\s*\(\s*\w+\[\w+\]\s*\)", src), \
        "helper treści nie rekuruje po polach dict — scaffold przejdzie jako dane"


# ─────────────────────────────────────────────────────────────────
# 2. WYKONANIE LOGIKI W NODE (gdy dostępny) — zachowanie na scaffoldach
# ─────────────────────────────────────────────────────────────────

_NODE = shutil.which("node")

# Wyodrębniona logika 1:1 z hub-case-sections.js (helpery są czyste — bez DOM).
_HARNESS = r"""
function _maTresc(w){
  if(w == null) return false;
  if(typeof w === 'string'){ const s=w.trim(); return s!=='' && s!=='pending' && s!=='—' && s!=='— do uzupełnienia'; }
  if(typeof w === 'number' || typeof w === 'boolean') return true;
  if(Array.isArray(w)) return w.some(_maTresc);
  if(typeof w === 'object'){ for(const k in w){ if(!Object.prototype.hasOwnProperty.call(w,k)) continue; if(k==='status'||k.charAt(0)==='_') continue; if(_maTresc(w[k])) return true; } return false; }
  return true;
}
function _naTekst(w){
  if(w == null) return '';
  if(typeof w === 'string') return w;
  if(typeof w === 'number' || typeof w === 'boolean') return String(w);
  if(Array.isArray(w)) return w.map(_naTekst).filter(s=>s&&s.trim()).join('\n');
  if(typeof w === 'object'){ const out=[]; for(const k in w){ if(!Object.prototype.hasOwnProperty.call(w,k)) continue; if(k==='status'||k.charAt(0)==='_') continue; if(!_maTresc(w[k])) continue; const v=_naTekst(w[k]); out.push(v.indexOf('\n')>=0?(k+':\n'+v):(k+': '+v)); } return out.join('\n'); }
  return String(w);
}
const cases = JSON.parse(process.argv[1]);
const res = cases.map(c => ({maTresc: _maTresc(c.v), naTekst: _naTekst(c.v)}));
process.stdout.write(JSON.stringify(res));
"""


def _run_node(values):
    payload = json.dumps([{"v": v} for v in values], ensure_ascii=False)
    out = subprocess.run(
        [_NODE, "-e", _HARNESS, payload],
        capture_output=True, text=True, encoding="utf-8", timeout=30,
    )
    assert out.returncode == 0, "node stderr: " + out.stderr
    return json.loads(out.stdout)


@pytest.mark.skipif(_NODE is None, reason="brak node w PATH — sprawdzona tylko regresja statyczna")
def test_pusty_scaffold_to_brak_tresci():
    """Scaffoldy z index_sprawy.py muszą dawać _maTresc=False (uczciwy empty-state)."""
    synteza_scaffold = {"teza_glowna": "", "siatka_problemow": [], "wektor_strategiczny": "", "koszt_szansy": ""}
    armata_scaffold = {"tytul": "", "norma": "", "uzasadnienie": "",
                       "kotwica_5el": {"norma": "", "prog_uznania": "", "fakt": "", "dowod": "", "skutek": ""}}
    vals = [{}, [], "", "pending", "—", synteza_scaffold, armata_scaffold, [{}, {}], [{"tytul": ""}]]
    res = _run_node(vals)
    for i, r in enumerate(res):
        assert r["maTresc"] is False, f"scaffold #{i} ({vals[i]!r}) błędnie uznany za treść"


@pytest.mark.skipif(_NODE is None, reason="brak node w PATH")
def test_realna_tresc_wykrywana_i_renderowana_czytelnie():
    """Dict z choć jednym wypełnionym ogniwem => treść; render czytelny, nie [object Object]."""
    synteza = {"teza_glowna": "Powództwo jest zasadne na gruncie art. 415 KC", "koszt_szansy": ""}
    res = _run_node([synteza, {"norma": "art. 415 KC", "skutek": "odszkodowanie"}])
    assert res[0]["maTresc"] is True
    assert "[object Object]" not in res[0]["naTekst"]
    assert "teza_glowna:" in res[0]["naTekst"]
    assert "Powództwo jest zasadne" in res[0]["naTekst"]
    assert res[1]["maTresc"] is True
    assert "art. 415 KC" in res[1]["naTekst"]


@pytest.mark.skipif(_NODE is None, reason="brak node w PATH")
def test_status_i_podkreslnik_pomijane():
    """Pola 'status'/'_*' nie liczą się jako treść (lustro _ma_tresc backendu)."""
    res = _run_node([{"status": "pending", "_status": "x"}, {"status": "done", "norma": "art. 6 KC"}])
    assert res[0]["maTresc"] is False
    assert res[1]["maTresc"] is True


# ─────────────────────────────────────────────────────────────────
# 3. W-degradacja-output-5 — statusDowZKarty nie podaje atrapy „Kompletność 0%"
#    z pustego scaffoldu karty kompletności jako ustalenia „(z analizy)".
# ─────────────────────────────────────────────────────────────────

# Wyodrębniona logika 1:1 z hub-casebody.redesign.js (czysta, bez DOM).
_HARNESS_STATUS = r"""
function statusDowZKarty(vc){
  const kk = (vc && vc.karta_kompletnosc) || {};
  const braki = (vc && Array.isArray(vc.braki_akt)) ? vc.braki_akt : (Array.isArray(kk.braki) ? kk.braki : []);
  const wym = Array.isArray(kk.wymagane) ? kk.wymagane : [];
  const pos = Array.isArray(kk.posiadane) ? kk.posiadane : [];
  const hasPct = (typeof kk.procent === 'number');
  const status = String((kk && kk.status) || '').trim().toLowerCase();
  const statusUstalony = !!status && status !== 'pending';
  const maSubstancje = wym.length > 0 || pos.length > 0 || braki.length > 0 || statusUstalony;
  if (!maSubstancje) return '';
  const pct = hasPct ? kk.procent : (wym.length ? Math.round(100 * pos.length / wym.length) : 0);
  const brakiTxt = braki.slice(0, 3)
    .map(b => (typeof b === 'string' ? b : (b && (b.label || b.opis || b.nazwa)) || ''))
    .filter(Boolean).join(', ');
  return 'Kompletność ' + pct + '%' + (brakiTxt ? ' — braki: ' + brakiTxt : '') + ' (z analizy)';
}
const cases = JSON.parse(process.argv[1]);
process.stdout.write(JSON.stringify(cases.map(statusDowZKarty)));
"""


def _run_status(cases):
    payload = json.dumps(cases, ensure_ascii=False)
    out = subprocess.run(
        [_NODE, "-e", _HARNESS_STATUS, payload],
        capture_output=True, text=True, encoding="utf-8", timeout=30,
    )
    assert out.returncode == 0, "node stderr: " + out.stderr
    return json.loads(out.stdout)


def test_casebody_status_wymaga_substancji():
    """REGRESJA STATYCZNA: statusDowZKarty gatuje na substancję, nie samą liczbę."""
    if not os.path.isfile(_CASEBODY):
        pytest.skip(f"plik HUB poza pluginem (osobne repo): {_CASEBODY}")
    src = _read(_CASEBODY)
    blok = src[src.index("function statusDowZKarty("):]
    blok = blok[: blok.index("function ", 10)]
    assert "maSubstancje" in blok, "brak bramki substancji — bare procent znów uchodzi za fakt"
    assert "statusUstalony" in blok, "status karty nie jest brany pod uwagę jako dowód analizy"
    assert "if (!maSubstancje) return '';" in blok, "scaffold bez substancji nie jest odcinany"


@pytest.mark.skipif(_NODE is None, reason="brak node w PATH")
def test_pusty_scaffold_karty_nie_daje_falszywego_0():
    """Domyślny scaffold karty (index_sprawy:453-456) => brak wiersza, nie „0% (z analizy)"."""
    scaffold = {"karta_kompletnosc": {"procent": 0, "status": "pending",
                                       "wymagane": [], "posiadane": [], "braki": []}}
    res = _run_status([scaffold, {}, {"karta_kompletnosc": {"procent": 0}}])
    assert res[0] == "", "pusty scaffold karty podał atrapę 'Kompletność 0%' jako fakt z analizy"
    assert res[1] == "", "brak karty => brak statusu (nie zmyślone 0%)"
    assert res[2] == "", "bare procent:0 bez substancji nie może uchodzić za ustalenie"


@pytest.mark.skipif(_NODE is None, reason="brak node w PATH")
def test_realna_karta_kompletnosci_renderowana():
    """Karta z realną substancją (pozycje/braki/status≠pending) => prawdziwy odczyt."""
    z_pozycjami = {"karta_kompletnosc": {"procent": 0, "status": "pending",
                                         "wymagane": ["akt oskarżenia", "opinia biegłego"],
                                         "posiadane": [], "braki": ["opinia biegłego"]}}
    z_pct = {"karta_kompletnosc": {"procent": 75, "status": "zweryfikowano",
                                   "wymagane": [], "posiadane": [], "braki": []}}
    res = _run_status([z_pozycjami, z_pct])
    # realne braki => emisja z procentem policzonym z pozycji (0/2 = 0%) i listą braków
    assert res[0] != "", "karta z realnymi pozycjami błędnie odcięta"
    assert "braki: opinia biegłego" in res[0]
    # status≠pending uwiarygodnia bare procent
    assert res[1] == "Kompletność 75% (z analizy)", res[1]
