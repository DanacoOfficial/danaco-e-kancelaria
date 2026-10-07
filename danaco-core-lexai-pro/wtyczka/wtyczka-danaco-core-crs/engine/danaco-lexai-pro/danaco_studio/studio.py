#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoStudio — filar generowania dokumentów (Danaco Core CRS Pro)
================================================================

Spina brandowane generatory artefaktow (mapa sprawy, karta kontrolna,
analiza prawna, memorandum) z plikiem sprawy: buduje ctx z `.danaco-index`,
generuje PDF do `danaco-canvas/`, rejestruje wersje+hash w `.danaco-index`.

Moduly: DanacoArtefakty (artefakty brandowane), DanacoDraft (brief+pismo),
DanacoRender (sklad), DanacoMowa (memorandum). Tu: warstwa Artefakty + glue.

KEYSTONE: `analiza_prawna(...)` — uniwersalny artefakt wyniku KAZDEGO
pojedynczego modulu (DanacoZarzuty/Koszty/Egzekucja/Proof/Terminy/...).
"""
from __future__ import annotations

import logging
import sys
from pathlib import Path

_log = logging.getLogger("danaco.studio")

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))
sys.path.insert(0, str(_TU.parent))

import generatory_artefaktow as G  # noqa: E402
from rejestr import DanacoRejestr   # noqa: E402
from walidator_artefaktow import przygotuj_ctx, BladWalidacjiArtefaktu  # noqa: E402,F401

# dokument -> (funkcja generatora, klucz sekcji ctx)
_GENERATORY = {
    # Re-wire 29.06: generatory konsumują NOWY vault (case/akta/ratio/strategia) i produkują
    # NOWE sekcje; branding Danaco (_setup_doc/logo) zachowany. Klucz sekcji ctx = nazwa sekcji vault.
    "analiza_prawna": (G.generuj_analize_prawna, "ratio"),
    "mapa_sprawy": (G.generuj_mape_sprawy, "akta"),
    "karta_kontrolna": (G.generuj_karte_kontrolna, "case"),   # backward-compat
    "karta_sprawy": (G.generuj_karte_kontrolna, "case"),       # nazwa kanoniczna nowego modelu (TYPE 1)
    "memorandum": (G.generuj_dossier_sprawy, "strategia"),
    # TYPE 5 — Draft pisma: artefakt DANACO (branding Danaco Core CRS, A–G, watermark).
    # Decyzja właściciela 29.06 — draft NIE na szablonie operatora (to TYPE 6, osobno).
    # Dwa klucze (alias): kanoniczny `draft_pisma` oraz `draft` (zgodny z enumem dokumentacji narzędzia).
    "draft_pisma": (G.generuj_draft_pisma, "draft"),
    "draft": (G.generuj_draft_pisma, "draft"),
}

# NOWY MODEL (29.06): artefakt = OPRACOWANIE orchestratora (bloki), silnik tylko renderuje
# (G.renderuj_artefakt). Domyslne tytuly, gdy orchestrator nie poda 'tytul' w ctx.
_TYTULY = {
    "karta_sprawy": "KARTA SPRAWY", "karta_kontrolna": "KARTA SPRAWY",
    "mapa_sprawy": "MAPA SPRAWY", "analiza_prawna": "ANALIZA PRAWNA",
    "memorandum": "MEMORANDUM NA ROZPRAWĘ",
    "draft_pisma": "DRAFT PISMA", "draft": "DRAFT PISMA",
}


def _meta(rej: DanacoRejestr) -> dict:
    from datetime import date
    idx = rej._wczytaj_index()
    return {"sygnatura": idx.get("sygnatura") or "—",
            "data_gen": date.today().isoformat()}


# ════════ WIDOK KANONICZNY ══════════════════════════════════════════════════
# Adapter pre-existing N schematów indeksu (klasyczny/nowy/PVP/minimum) do
# jednolitego dict, z którego buduje się ctx (state/register/ledger) dla
# generatorów. Pozwala generuj_mape_sprawy/karte_kontrolna/analize_prawna
# czytać te same pola NIEZALEZNIE od historycznego schematu sprawy.
def _widok_kanoniczny(idx: dict) -> dict:
    sek = idx.get("sekcje", {}) or {}
    def g(name):
        s = sek.get(name)
        return s.get("dane") if isinstance(s, dict) else None
    def _first(*c, fallback="—"):
        for x in c:
            if x is None: continue
            if isinstance(x, str) and x.strip(): return x
            if isinstance(x, (int, float)): return str(x)
        return fallback
    def _dict(x): return x if isinstance(x, dict) else {}
    state = _dict(g("state"))
    case_header = _dict(g("case_header"))
    opis_pulpit = _dict(g("opis_pulpit"))
    metryka = _dict(idx.get("metryka") or g("metryka"))
    diagnostyka = _dict(g("diagnostyka"))
    strategia = _dict(g("strategia"))
    analiza = _dict(g("analiza"))
    ch_ramo = _dict(case_header.get("ramowanie"))
    ch_stan = _dict(case_header.get("stan_procesowy"))
    # TOŻSAMOŚĆ z opis_pulpit, gdy analiza nie zapisała structured case_header/state
    # (intake operatora nie dociera do indeksu silnika). opis_pulpit.tytul niesie
    # strony + cel + WPS w prozie ("X ⁄ Y — o zapłatę 3198 zł"); stan_faktyczny niesie
    # sąd. Wyciągamy je jako WIARYGODNY fallback, by artefakty nie miały pustego "—".
    import re as _re_id
    _op_tytul = str(opis_pulpit.get("tytul") or "").strip()
    _op_parts = _re_id.split(r"\s+[—–-]\s+", _op_tytul, 1) if _op_tytul else []
    _op_strony = _op_parts[0].strip() if _op_parts else ""
    _op_cel = _op_parts[1].strip() if len(_op_parts) > 1 else ""
    _mw = _re_id.search(r"([0-9][0-9\s]{1,}(?:[.,][0-9]{2})?\s*z[łl])", _op_tytul)
    _op_wps = _mw.group(1).strip() if _mw else ""
    _op_stan = str(opis_pulpit.get("stan_faktyczny") or "")
    _ms = _re_id.search(r"((?:Sąd\s+\w+|S[ROA])\s+w\s+[A-ZŁŚĆŻ][\wąćęłńóśźż-]+)", _op_stan)
    _op_sad = _ms.group(1).strip() if _ms else ""
    _subs0 = g("subsumpcje")
    _op_os = (str(_subs0[0].get("teza") or "").strip()
              if isinstance(_subs0, list) and _subs0 and isinstance(_subs0[0], dict) else "")
    naglowek = {
        "sygnatura": _first(state.get("sygnatura"), idx.get("sygnatura"),
            ch_ramo.get("sygnatura"), metryka.get("sygnatura"), opis_pulpit.get("sygnatura")),
        "rezim": _first(state.get("rezim"), ch_ramo.get("rezim"),
            metryka.get("rezim"), opis_pulpit.get("rezim")),
        "etap": _first(state.get("etap"), ch_stan.get("etap"),
            opis_pulpit.get("etap"), metryka.get("etap")),
        "strony": _first(state.get("strony"), opis_pulpit.get("klient"),
            metryka.get("strony"), _op_strony),
        "strona_przeciwna": _first(opis_pulpit.get("strona_przeciwna"),
            metryka.get("strona_przeciwna"), fallback=""),
        "sad_organ": _first(state.get("sad_organ"), ch_ramo.get("sad_i"),
            opis_pulpit.get("organ_prokuratura"), opis_pulpit.get("sad"), metryka.get("sad"),
            _op_sad),
        "cel_procesowy": _first(state.get("cel_procesowy"), ch_ramo.get("zadanie"),
            strategia.get("uzasadnienie_wyboru"), _op_cel),
        "os_sporu": _first(state.get("os_sporu"), diagnostyka.get("luka_krytyczna"),
            ch_stan.get("wyrok"), _op_os, fallback=""),
        "wartosc_sporu": _first(state.get("wps"), ch_ramo.get("wps"),
            metryka.get("wartosc_przedmiotu_sporu"), metryka.get("wps"), _op_wps, fallback=""),
    }
    # TEZY
    tezy = []
    tp = state.get("tezy_procesowe")
    if isinstance(tp, list):
        for i, t in enumerate(tp, 1):
            if isinstance(t, str) and t.strip():
                tezy.append({"id": f"T-{i:02d}", "tresc": t.strip()})
            elif isinstance(t, dict):
                tezy.append({"id": t.get("id") or f"T-{i:02d}",
                    "tresc": _first(t.get("teza"), t.get("tresc"), t.get("tytul"))})
    if not tezy:
        sub = g("subsumpcja") or g("subsumpcje") or {}
        if isinstance(sub, dict):
            for k, v in sub.items():
                if isinstance(v, dict):
                    tezy.append({"id": k.replace("_", " "),
                        "tresc": _first(v.get("teza"), v.get("norma"), v.get("fakt"), v.get("opis"))})
                elif isinstance(v, str) and v.strip():
                    tezy.append({"id": k.replace("_", " "), "tresc": v.strip()})
    if not tezy:
        for w in idx.get("graf", {}).get("wezly", []):
            if isinstance(w, dict) and w.get("typ") == "teza":
                tezy.append({"id": w.get("id") or "T",
                    "tresc": _first(w.get("tytul"), w.get("tresc"))})
    # DOWODY
    dow_raw = g("dowody")
    if isinstance(dow_raw, dict):
        dow_raw = dow_raw.get("lista") or list(dow_raw.values())
    if not isinstance(dow_raw, list): dow_raw = []
    dowody = []
    for i, d in enumerate(dow_raw, 1):
        if not isinstance(d, dict): continue
        rola_raw = str(d.get("rola") or d.get("rola_dowodowa") or "").upper()
        if any(k in rola_raw for k in ("RDZE", "GŁÓWN", "GLOWN", "KLUCZOW", "NOSN", "NOŚN")):
            typ_dok = "główny"
        elif any(k in rola_raw for k in ("WSPIER", "POMOCNI")):
            typ_dok = "wspierający"
        else:
            typ_dok = d.get("typ") or "dowód"
        nazwa = _first(d.get("dowod"), d.get("nazwa"), d.get("tytul"),
            d.get("opis"), d.get("znaczenie"), d.get("tresc"),
            d.get("dowodzi"), d.get("zrodlo"), d.get("id"))
        if isinstance(nazwa, str) and len(nazwa) > 140:
            nazwa = nazwa[:137] + "..."
        zrodlo = d.get("zrodlo") or d.get("plik") or ""
        pinpoint = d.get("pinpoint") or ""
        doc_id = f"{zrodlo} · {pinpoint}" if zrodlo and pinpoint else (zrodlo or pinpoint or "BRAK")
        dowody.append({
            "id": d.get("id") or d.get("dl_id") or f"D-{i:02d}",
            "nazwa": nazwa, "doc_id": doc_id, "pinpoint": pinpoint,
            "rola": rola_raw or "—", "typ": typ_dok,
            "znaczenie": _first(d.get("znaczenie"), d.get("dowodzi"), fallback=""),
            "status": d.get("status") or "zaladowany",
        })
    # FAKTY
    fakty_raw = g("fakty") or []
    fakty = []
    if isinstance(fakty_raw, dict) and fakty_raw:
        wpis = " · ".join(f"{k.replace('_',' ')}: {v}"
            for k, v in list(fakty_raw.items())[:10]
            if v and isinstance(v, (str, int, float)))
        if wpis: fakty.append({"id": "F-01", "fakt": wpis, "data": "", "zrodlo": "", "pinpoint": ""})
    elif isinstance(fakty_raw, list):
        for i, f in enumerate(fakty_raw, 1):
            if isinstance(f, dict):
                fakty.append({
                    "id": f.get("id") or f.get("nr") or f"F-{i:02d}",
                    "fakt": _first(f.get("fakt"), f.get("tresc"), f.get("opis")),
                    "data": _first(f.get("data"), fallback=""),
                    "zrodlo": _first(f.get("zrodlo"), f.get("dowod"), fallback=""),
                    "pinpoint": _first(f.get("pinpoint"), fallback=""),
                })
            elif isinstance(f, str):
                fakty.append({"id": f"F-{i:02d}", "fakt": f, "data": "", "zrodlo": "", "pinpoint": ""})
    # SCIEZKI
    # placeholder_jako_fakt: NIE syntetyzujemy "PATH A" z numeru porządkowego ani
    # ze ślepego fallbacku. Realny wybór wariantu silnik zapisuje OSOBNO
    # (ratio.py: rekomendacja_strategiczna.wybrany_wariant / strategia_zatwierdzona.wariant).
    # Etykietę priorytetu nadajemy TYLKO z tego potwierdzonego wyboru; gdy go brak —
    # etykieta neutralna "—" + flaga wariant_potwierdzony=False, by generator nie
    # renderował "Linia dominująca: PATH A" jako faktu sprzecznego z kartą.
    _rekom = _dict(g("rekomendacja_strategiczna"))
    _strat_zatw = _dict(g("strategia_zatwierdzona"))
    _wariant_real = None
    for _kand_w in (_rekom.get("wybrany_wariant"), _strat_zatw.get("wariant")):
        if isinstance(_kand_w, str) and _kand_w.strip() in {"A", "B", "C"}:
            _wariant_real = _kand_w.strip()
            break
    _label_prio = _wariant_real if _wariant_real else "—"
    sw_raw = state.get("sciezki_wygrywajace") or strategia.get("wiodaca_linia_etapu") or strategia.get("linia_wiodaca") or []
    # Fallback osi głównej: gdy strateg/state nie zapisał sciezki_wygrywajace,
    # budujemy ją z SUBSUMPCJI (teza + norma kotwicy) — to czytelna oś sporu,
    # którą analiza realnie produkuje (armata.armata_glowna to tylko ścieżka grafu
    # F5→F4 bez tekstu). Inaczej "Oś główna sporu" w mapie/artefaktach jest pusta.
    if not sw_raw:
        _subs = g("subsumpcje") or []
        if isinstance(_subs, list):
            _osie = []
            for _s in _subs[:3]:
                if not isinstance(_s, dict):
                    continue
                _teza = str(_s.get("teza") or _s.get("tytul") or "").strip()
                _kotw = _s.get("kotwica") if isinstance(_s.get("kotwica"), dict) else {}
                _norma = str(_kotw.get("norma") or "").strip()
                if _teza:
                    _osie.append(_teza + (" — " + _norma if _norma else ""))
            if _osie:
                sw_raw = _osie
    sciezki = []
    if isinstance(sw_raw, str) and sw_raw.strip():
        sciezki.append({"path_priority": _label_prio,
                        "wariant_potwierdzony": bool(_wariant_real),
                        "decision": sw_raw[:300]})
    elif isinstance(sw_raw, list):
        for i, x in enumerate(sw_raw[:3], 1):
            # priorytet bierzemy z realnego wyboru tylko dla pozycji odpowiadającej
            # wariantowi; pozostałe linie etykietujemy neutralnie ("linia N").
            _pp = _label_prio if (_wariant_real and i == 1) else f"linia {i}"
            sciezki.append({"path_priority": _pp,
                            "wariant_potwierdzony": bool(_wariant_real and i == 1),
                            "decision": str(x)[:300]})
    elif isinstance(sw_raw, dict):
        # gałąź dict (pvp z ratio.py) — pvp nie ma top-level path_priority, więc
        # zamiast fallbacku "A" używamy potwierdzonego wariantu lub neutralnego "—".
        _pp = _first(sw_raw.get("path_priority"), fallback="") or _label_prio
        sciezki.append({
            "path_priority": _pp,
            "wariant_potwierdzony": bool(_wariant_real) or bool(sw_raw.get("path_priority")),
            "decision": _first(sw_raw.get("decision"), sw_raw.get("uzasadnienie")),
        })
    # RYZYKA
    r_raw = state.get("ryzyka")
    if r_raw is None:
        r_raw = case_header.get("ostrzezenia") if isinstance(case_header.get("ostrzezenia"), dict) else None
    ryzyka = []
    if isinstance(r_raw, list):
        for i, x in enumerate(r_raw, 1):
            ryzyka.append({"id": f"R-{i:02d}", "tresc": str(x)[:300]})
    elif isinstance(r_raw, dict):
        for k, v in r_raw.items():
            ryzyka.append({"id": k, "tresc": str(v)[:300]})
    # KILLER PATH
    kp_raw = state.get("killer_path")
    if isinstance(kp_raw, dict):
        killer = kp_raw
    elif isinstance(kp_raw, str) and kp_raw.strip():
        killer = {"opis": kp_raw}
    else:
        killer = {}
    return {
        "naglowek": naglowek, "tezy": tezy, "dowody": dowody, "fakty": fakty,
        "sciezki_wygrywajace": sciezki, "ryzyka": ryzyka,
        "killer_path": killer,
    }


def _wyprowadz_state(rej: DanacoRejestr) -> dict:
    """Buduje state z widoku kanonicznego — wystarczy dla mapa_sprawy/karta_kontrolna."""
    try:
        idx = rej._wczytaj_index()
    except Exception:  # noqa: BLE001 — D-03: nie połykamy cicho błędu odczytu indeksu
        _log.warning("DanacoStudio: blad odczytu indeksu w _wyprowadz_state — "
                     "generacja na pustym state", exc_info=True)
        return {}
    v = _widok_kanoniczny(idx)
    n = v["naglowek"]
    # sciezki_wygrywajace jako PIERWSZA ścieżka (generator chce dict z path_priority/decision)
    sw = v["sciezki_wygrywajace"][0] if v["sciezki_wygrywajace"] else {}
    # killer_path: zachowaj string z opisu albo cały dict
    kp = v["killer_path"] or {}
    # blokady_aktywne: minimalny placeholder dla karty
    state = {
        "sygnatura": n["sygnatura"],
        "rezim": n["rezim"],
        "etap": n["etap"],
        "strony": n["strony"],
        "sad_lub_organ": n["sad_organ"],
        "cel_procesowy": n["cel_procesowy"],
        "os_sporu": n["os_sporu"],
        "tezy_procesowe": [t["tresc"] for t in v["tezy"]],
        "ryzyka": [r["tresc"] for r in v["ryzyka"]],
        "sciezki_wygrywajace": sw,
        "killer_path": kp,
        "blokady_aktywne": {},
        # A-02: bez audytu NIE zaliczamy bramek — brak kluczy gate_*_passed →
        # generator czyta bool(None)=False (karta: bramki NIEZALICZONE), nie fałszywy
        # zielony. PONIŻEJ: gdy indeks MA realny audyt, przenosimy jego werdykt bramek.
    }
    # Przeniesienie werdyktu bramek z REALNEJ sekcji audytu (gdy istnieje) — to NIE
    # łamie A-02 ("sprawa BEZ audytu"): tu audyt jest policzony (status per bramka).
    # Locki (FINAL_OPINION_LOCK itd.) zostają nieodblokowane — to protokół studia,
    # nie audyt; ich zaliczenie z werdyktu audytu byłoby fałszem.
    _aud = (idx.get("sekcje") or {}).get("audyt") or {}
    _aud = _aud.get("dane", _aud) if isinstance(_aud, dict) else _aud
    if isinstance(_aud, dict) and _aud.get("bramki"):
        for _b in _aud["bramki"]:
            if isinstance(_b, dict) and _b.get("gate") is not None:
                # Bramka „przechodzi konsolidację", gdy NIE jest blokującą porażką.
                # POMINIETY (np. gate 0 bez reżimu w metryce) NIE blokuje — audyt
                # sam tak liczy werdykt (fail=0 → DOPUSZCZONE); ✗ stawiamy tylko dla
                # realnej porażki, by karta nie przeczyła własnemu werdyktowi audytu.
                state[f"gate_{_b['gate']}_passed"] = (
                    str(_b.get("status", "")).upper() not in
                    ("FAIL", "NIEZALICZONY", "DO_POPRAWY", "BLAD", "BLOK", "ODRZUCONY"))
        if _aud.get("werdykt"):
            state["audyt_werdykt"] = _aud["werdykt"]
    return state


# ── Opcja B (BUGFIX 2b): wyprowadzenie register/ledger z danych JUŻ w indeksie ──
# Gdy orchestracja nie utrwaliła dedykowanych sekcji 'register'/'ledger', budujemy
# je z tego, co JEST: tezy z graf.wezly → register.argumenty; sekcja 'dowody' →
# ledger.dokumenty. Zasada (jak w walidatory_etapow): nie udajemy PASS — pola
# treściowe (id/nazwa/treść/pinpoint/rola) bierzemy z realnych danych; pola
# semantyczne gating-check (status/sila/typ/do_pisma) przepuszczamy tylko gdy
# realnie istnieją, brak → neutralny default, który NIE zalicza warunku karty.
def _wyprowadz_register(rej: DanacoRejestr) -> list:
    """Argumenty (tezy + fakty) z widoku kanonicznego."""
    try:
        idx = rej._wczytaj_index()
    except Exception:  # noqa: BLE001 — D-03: nie połykamy cicho błędu odczytu indeksu
        _log.warning("DanacoStudio: blad odczytu indeksu w _wyprowadz_register — "
                     "generacja na pustym register", exc_info=True)
        return []
    sek = idx.get("sekcje") or {}
    def _dane(k):
        s = sek.get(k)
        return s.get("dane", s) if isinstance(s, dict) else s
    arg = []
    # ── Argumenty z REALNYCH sekcji analitycznych (subsumpcje.tezy + oceny z
    # kandydaci_armaty/armata/kreatywna). To NIE łamie A-02: silnik te oceny
    # FAKTYCZNIE policzył (sila kandydata armaty, wybór armaty głównej) — surowo
    # je przenosimy, nie zmyślamy. Wcześniej karta czytała węzły grafu + fakty,
    # więc tabela argumentów pokazywała 'pvp'/'F-01' z '?' zamiast realnych tez.
    _ocena = {}  # teza_id → {sila, weryfikacja, decyduje}
    _kand = _dane("kandydaci_armaty")
    if isinstance(_kand, dict):
        for it in (_kand.get("decydujace") or []):
            if isinstance(it, dict):
                rid = it.get("teza") or it.get("id")
                if rid:
                    _ocena.setdefault(rid, {}).update({
                        "sila": it.get("sila"), "decyduje": True,
                        "weryfikacja": it.get("uzasadnienie") or "decydujący"})
    _glowne = set()
    _arm = _dane("armata")
    if isinstance(_arm, dict):
        for it in (_arm.get("glowna") or []):
            if isinstance(it, dict):
                rid = it.get("teza") or it.get("id")
                if rid:
                    _glowne.add(rid)
                    o = _ocena.setdefault(rid, {})
                    o["decyduje"] = True
                    o.setdefault("weryfikacja", it.get("nazwa") or "armata główna")
    _subs = _dane("subsumpcje")
    _tezy = (_subs.get("tezy") if isinstance(_subs, dict) else None) or []
    for t in _tezy:
        if not isinstance(t, dict):
            continue
        tid = t.get("id") or ""
        o = _ocena.get(tid, {})
        arg.append({
            "ar_id": tid, "tresc": t.get("teza") or t.get("tresc") or "",
            "sila": o.get("sila") or ("hard" if tid in _glowne else "?"),
            "funkcja": "główny" if tid in _glowne else "wspierający",
            "status": "aktywny" if o.get("decyduje") else "do_weryfikacji",
            "do_pisma": "TAK" if o.get("decyduje") else "?",
            "weryfikacja": o.get("weryfikacja") or "—",
        })
    # Argumenty kreatywne (KR-xx) jako dodatkowe wpisy wspierające
    _krea = _dane("kreatywna")
    if isinstance(_krea, dict):
        for k, val in _krea.items():
            if isinstance(k, str) and k.startswith("KR-") and isinstance(val, dict):
                arg.append({
                    "ar_id": k,
                    "tresc": (val.get("propozycja") or val.get("tresc")
                              or val.get("teza") or val.get("opis") or ""),
                    "sila": "mixed", "funkcja": "wspierający",
                    "status": "do_weryfikacji", "do_pisma": "?", "weryfikacja": "—",
                })
    # Fallback (brak sekcji argumentowych) — minimalna ekstrakcja z grafu jak dotąd.
    if not arg:
        v = _widok_kanoniczny(idx)
        for t in v["tezy"]:
            arg.append({
                "ar_id": t["id"], "tresc": t["tresc"],
                "sila": "?", "funkcja": "główny",
                "status": "do_weryfikacji", "do_pisma": "?",
                "weryfikacja": "—",
            })
    return arg



def _wyprowadz_ledger(rej: DanacoRejestr) -> list:
    """Dokumenty z widoku kanonicznego (rola → typ, dowod → nazwa)."""
    try:
        idx = rej._wczytaj_index()
    except Exception:  # noqa: BLE001 — D-03: nie połykamy cicho błędu odczytu indeksu
        _log.warning("DanacoStudio: blad odczytu indeksu w _wyprowadz_ledger — "
                     "generacja na pustym ledger", exc_info=True)
        return []
    v = _widok_kanoniczny(idx)
    dok = []
    for d in v["dowody"]:
        dok.append({
            "dl_id": d["id"], "nazwa": d["nazwa"], "doc_id": d["doc_id"],
            "status": d["status"], "typ": d["typ"],
            "rola_w_pismie": d["rola"],
        })
    return dok



# ── W-jezyk-7: bramka jakości treści na drodze SZABLON → TREŚĆ ───────────────
# Szablony artefaktów (układ A–G) gwarantują RAMĘ procesową, ale samo podstawienie
# pól nie wymusza JAKOŚCI merytoryczno-językowej wstawianej treści — a wg kanonu
# (Legal Style: „miara jakości to skuteczność procesowa; pismo jedynie poprawne
# przegrywa z funkcjonalnym”) to tam rozstrzyga się dokument działający prawem vs
# opisujący prawo. Bliźniacza fala domknęła tę kontrolę dla pisma A–I
# (`danaco_draft.generator_pism.diagnoza_gestosci_uzasadnienia`); tutaj — wiernie
# tym samym wzorcem — dokładamy ją na drodze szablon→treść artefaktów Studio.
#
# Pola prozatorskie artefaktu, w których rozgrywa się gęstość mostu argumentacyjnego
# (teza→norma→autorytet→subsumpcja→skutek). Dla każdego dokumentu wskazujemy
# ścieżkę w ctx do tekstu, który MA nieść argument (nie metryka, nie tabela).
_POLA_TRESCI_JAKOSC: dict[str, tuple[str, ...]] = {
    "analiza_prawna": ("analiza.streszczenie", "analiza.wnioski"),
    "memorandum": ("dossier.streszczenie", "analiza.streszczenie", "analiza.wnioski"),
}


def _tekst_z_ctx(ctx: dict, sciezka: str):
    """Wyłuskuje wartość ze ścieżki 'a.b.c' i sprowadza do str (lista → akapity).
    Zwraca None, gdy sekcja nieobecna/niesprowadzalna do tekstu — by pomiar mógł
    uczciwie POMINĄĆ brak warstwy zamiast pozorować FAIL."""
    cel = ctx
    for czesc in sciezka.split("."):
        if not isinstance(cel, dict):
            return None
        cel = cel.get(czesc)
    if cel is None:
        return None
    if isinstance(cel, str):
        return cel
    if isinstance(cel, (list, tuple)):
        czesci = [str(x) for x in cel if isinstance(x, (str, int, float)) and str(x).strip()]
        return "\n".join(czesci) if czesci else None
    return None


def diagnoza_jakosci_tresci(dokument: str, ctx: dict) -> dict:
    """Ocena JAKOŚCI treści wstawianej w sekcje prozatorskie artefaktu (W-jezyk-7),
    nie tylko obecności sekcji układu A–G. Mierzy, czy treść niesie domknięty most
    argumentacyjny (teza→norma→autorytet→subsumpcja→skutek) przez KANONICZNY
    walidator DanacoStyl — to samo ogniwo, którym fala bliźniacza domknęła pismo.

    Zwraca {dostepne, ocenialne, domkniete, braki_per_pole, plaskie}:
      - ocenialne — pola o treści ≥100 znaków (krótsze POMIJAMY: nie pozorny FAIL
        ani PASS — kanon uczciwości pomiaru, jak w generator_pism);
      - domkniete — ile z ocenialnych domyka most;
      - braki_per_pole — [{pole, brakujace_elementy}] dla niedomkniętych;
      - plaskie — True, gdy są pola ocenialne, lecz ŻADNE nie domyka mostu
        (artefakt 'opisujący prawo' zamiast 'działającego prawem').

    Łagodna degradacja: brak modułu stylu → {'dostepne': False} (nie blokujemy
    produkcji artefaktu samym brakiem warstwy stylu — A-02: nie udajemy ani PASS,
    ani FAIL). Dokumenty bez warstwy prozatorskiej (mapa/karta) → 'dostepne': False
    z 'powod', bo to syntezy tabelaryczne, nie nośniki mostu."""
    pola = _POLA_TRESCI_JAKOSC.get(dokument)
    if not pola:
        return {"dostepne": False, "powod": "dokument_bez_warstwy_prozatorskiej",
                "ocenialne": 0, "domkniete": 0, "braki_per_pole": [], "plaskie": False}
    try:
        sys.path.insert(0, str(_TU.parent))
        from danaco_styl import styl as _styl  # noqa: PLC0415 — opcjonalny, lazy
    except Exception as _exc:  # noqa: BLE001 — styl opcjonalny dla samego składu artefaktu
        _log.debug("DanacoStudio: walidator mostu niedostępny (%r) — pomiar jakości pominięty", _exc)
        return {"dostepne": False, "powod": "brak_modulu_stylu",
                "ocenialne": 0, "domkniete": 0, "braki_per_pole": [], "plaskie": False}
    ctx = ctx or {}
    ocenialne = 0
    domkniete = 0
    braki = []
    for pole in pola:
        tresc = _tekst_z_ctx(ctx, pole)
        if not tresc or len(tresc) < 100:
            continue  # zbyt krótki/nieobecny by oceniać most — POMINIĘTY (nie FAIL)
        ocenialne += 1
        wynik = _styl.waliduj_most_argumentacyjny(tresc)
        if wynik.get("ok"):
            domkniete += 1
        else:
            braki.append({"pole": pole,
                          "brakujace_elementy": list(wynik.get("brakujace_elementy", []))})
    return {"dostepne": True, "ocenialne": ocenialne, "domkniete": domkniete,
            "braki_per_pole": braki, "plaskie": ocenialne > 0 and domkniete == 0}


def generuj(dokument: str, katalog_sprawy: str, sygnatura: str,
            ctx: dict | None = None, *, etap: str = "DanacoStudio") -> dict:
    """
    Generuje brandowany artefakt do danaco-canvas/ i rejestruje eksport.
    `dokument` in {analiza_prawna, mapa_sprawy, karta_kontrolna, memorandum}.
    `ctx` — dane artefaktu (gdy None, brane z sekcji `.danaco-index`).
    """
    if dokument not in _GENERATORY:
        raise ValueError(f"Nieznany dokument: {dokument}. Dostepne: {list(_GENERATORY)}")
    fn, _ = _GENERATORY[dokument]
    # Auto-resolve: jesli katalog_sprawy to root spraw, znajdz podfolder z
    # kanonicznym slugiem sygnatury (zgoda HUB<->silnik przez hub_folder_kanoniczny).
    try:
        from danaco_most import skrzynka as _S
        _slug = _S.kanoniczny_folder(sygnatura)
        _kand = Path(katalog_sprawy) / _slug
        if (Path(katalog_sprawy).name != _slug
                and _kand.is_dir()):
            # Redirect do kanonicznego podfolderu sprawy — dotyczy zarówno spraw
            # świeżych (folder istnieje, .danaco-index jeszcze nie) jak i istniejących.
            katalog_sprawy = str(_kand)
    except Exception:
        pass
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    if not rej.istnieje():
        rej.init()

    # Kontrakt sekcji (walidator_artefaktow): twarde braki przerywaja generacje
    # ZANIM zarezerwujemy wersje; miekkie i normalizacje trafiaja do raportu,
    # ktory zwracamy i logujemy w .danaco-index — zadna luka nie jest cicha.
    pelny_ctx = {"meta": _meta(rej)}
    if ctx:
        pelny_ctx.update(ctx)

    # ── NOWY MODEL ARTEFAKTU: opracowanie orchestratora (bloki) ──────────────
    # Gdy ctx zawiera 'bloki' (synteza+analiza autorstwa orchestratora), silnik
    # TYLKO renderuje je na brandingu Danaco (renderuj_artefakt), pomijajac
    # ekstrakcje/walidacje starych sekcji vault. Wstecznie zgodne: bez 'bloki'
    # — ponizej klasyczna sciezka generatorow (selftest/most niezmienione).
    if pelny_ctx.get("bloki"):
        pelny_ctx.setdefault("tytul", _TYTULY.get(dokument, dokument.replace("_", " ").upper()))
        if dokument in ("draft_pisma", "draft"):
            pelny_ctx.setdefault(
                "watermark", "DRAFT — DO ZATWIERDZENIA · podgląd wewnętrzny Danaco Core CRS")
        wersja = rej.nastepna_wersja(dokument)
        out = Path(rej.kat_canvas) / f"{dokument}_v{wersja}.pdf"
        out.parent.mkdir(parents=True, exist_ok=True)
        pdf = G.renderuj_artefakt(pelny_ctx, str(out))
        md = G.zapisz_md(pelny_ctx, str(out))   # bliźniacza .md dla okna HUB (domyka R-4)
        _suffix = Path(pdf).suffix.lower(); _fmt = _suffix.lstrip("."); _degr = (_suffix != ".pdf")
        wpis = rej.zarejestruj_eksport(dokument, pdf, wersja=wersja, etap=etap, plik_md=md)
        rej.dopisz_log("ARTEFAKT_WYGENEROWANY", etap=etap,
                       szczegoly={"dokument": dokument, "wersja": wersja, "sciezka": str(pdf),
                                  "plik_md": str(md), "format": _fmt, "model": "opracowanie/bloki"})
        wynik = {"dokument": dokument, "wersja": wersja, "sciezka": str(pdf), "format": _fmt,
                 "plik_md": str(md),
                 "degradacja_pdf": _degr, "pdf": str(pdf), "sha256": wpis["sha256"],
                 "walidacja": {"model": "bloki", "braki_miekkie": [], "znormalizowano": []}}
        if _degr:
            wynik["ostrzezenie"] = ("sklad PDF niewykonany (brak LibreOffice/Word) — artefakt to "
                                    f"{_fmt.upper()}; uzyj tools_docx_na_pdf")
        return wynik

    # Auto-doczytanie sekcji z .danaco-index, gdy nie przekazano ich w ctx
    # (realizacja kontraktu z docstringa; BUGFIX 2b — warstwa studio). Strikte
    # addytywne: uzupełnia tylko sekcje brakujące/puste, nie nadpisuje danych z ctx.
    # UWAGA: sekcje żyją pod idx["sekcje"][nazwa]["dane"] — czytamy przez
    # rej.odczytaj_sekcje(), nie z top-levelu indeksu.
    # Stare sekcje (klasyczne generatory) + NOWE sekcje modelu (case/akta/ratio/
    # strategia/draft) — domyka R-2: nowe generatory dostają dane z .danaco-index,
    # gdy orchestrator nie poda ich (ani 'bloki') wprost w ctx. Addytywne.
    for _sek in ("state", "register", "ledger", "analiza", "dossier",
                 "case", "akta", "ratio", "strategia", "draft"):
        if not pelny_ctx.get(_sek):
            _z_idx = rej.odczytaj_sekcje(_sek)
            if _z_idx:
                pelny_ctx[_sek] = _z_idx
    # Opcja B (BUGFIX 2b): gdy dedykowane sekcje register/ledger nie istnieją,
    # wyprowadź je z danych już obecnych w indeksie (graf.wezly + sekcja dowody),
    # żeby karta_kontrolna/mapa_sprawy nie były puste. Mapowanie pól pod kontrakt
    # generatora (_lista_kontrolna / generuj_mape_sprawy) — patrz _wyprowadz_*.
    # BUGFIX 2c: state z widoku kanonicznego (dla spraw bez sekcji "state" w indeksie)
    # Karta kontrolna i mapa sprawy to SYNTEZA całego indeksu — ich register/
    # ledger/state wywodzimy KANONICZNIE z indeksu Z PIERWSZEŃSTWEM przed ctx.
    # Autonomiczny agent (preset 'karta'/'mapa') bywa, że przekazuje register
    # zbudowany z węzłów grafu/faktów (ar_id='pvp'/'F-01', sila='?') — tabela
    # argumentów pokazywała wtedy '?'. Dla analiza_prawna/memorandum zachowujemy
    # dotychczasowe „uzupełnij tylko gdy brak" (ich ctx pochodzi z modułu).
    _synteza_idx = dokument in ("karta_kontrolna", "mapa_sprawy")
    if _synteza_idx or not pelny_ctx.get("state"):
        _st = _wyprowadz_state(rej)
        if _st:
            pelny_ctx["state"] = _st
    if _synteza_idx or not (pelny_ctx.get("register") or {}).get("argumenty"):
        _arg = _wyprowadz_register(rej)
        if _arg:
            pelny_ctx["register"] = {"argumenty": _arg}
    if _synteza_idx or not (pelny_ctx.get("ledger") or {}).get("dokumenty"):
        _dok = _wyprowadz_ledger(rej)
        if _dok:
            pelny_ctx["ledger"] = {"dokumenty": _dok}
    # Fallback sekcji 'analiza' (streszczenie zarządcze + wnioski Agent-0) dla
    # analiza_prawna/memorandum: gdy moduł nie zapisał dedykowanej sekcji 'analiza',
    # syntetyzujemy ją z danych REALNIE obecnych w indeksie (opis_pulpit → streszczenie,
    # dekonstrukcja + subsumpcje → wnioski). Inaczej artefakt wyniku pada na twardym
    # kontrakcie 'analiza.streszczenie' mimo że analiza realnie powstała.
    if dokument in ("analiza_prawna", "memorandum"):
        _an = dict(pelny_ctx.get("analiza") or {})
        if not str(_an.get("streszczenie") or "").strip():
            _op = rej.odczytaj_sekcje("opis_pulpit") or {}
            if isinstance(_op, dict):
                _cz = [_op.get("tytul"), _op.get("stan_faktyczny")]
                _rk = _op.get("rekomendowane_kroki")
                if isinstance(_rk, list) and _rk:
                    _cz.append("Rekomendowane kroki: " + "; ".join(str(x) for x in _rk[:5]))
                elif isinstance(_rk, str):
                    _cz.append(_rk)
                _strez = "  ".join(str(x).strip() for x in _cz if x and str(x).strip())
                if _strez:
                    _an["streszczenie"] = _strez
        if not str(_an.get("wnioski") or "").strip():
            _wn = []
            _dek = rej.odczytaj_sekcje("dekonstrukcja")
            if isinstance(_dek, list):
                for _d in _dek[:4]:
                    if isinstance(_d, dict):
                        _zn = _d.get("znaleziska")
                        if isinstance(_zn, list) and _zn:
                            _wn.append(f"{_d.get('wymiar') or ''}: {_zn[0]}".strip(": "))
            _subs = rej.odczytaj_sekcje("subsumpcje")
            if isinstance(_subs, list):
                for _s in _subs[:3]:
                    if isinstance(_s, dict) and _s.get("teza"):
                        _wn.append(str(_s.get("teza")))
            if _wn:
                _an["wnioski"] = "\n".join("• " + w for w in _wn)
        if _an.get("streszczenie") or _an.get("wnioski"):
            pelny_ctx["analiza"] = _an
    pelny_ctx, walidacja = przygotuj_ctx(dokument, pelny_ctx)

    # W-jezyk-7: bramka jakości treści (most argumentacyjny) na drodze szablon→treść.
    # RAPORTOWANA, nie blokująca (produkcja artefaktu pozostaje) — kontrakt 'ok'
    # walidatora sekcji bez zmian; sygnał trafia do raportu i .danaco-index, więc
    # „poprawna skorupa wokół płaskiej argumentacji” nie przechodzi już cicho.
    jakosc = diagnoza_jakosci_tresci(dokument, pelny_ctx)
    walidacja["jakosc_tresci"] = jakosc
    if jakosc.get("dostepne"):
        if jakosc.get("plaskie"):
            walidacja.setdefault("braki_miekkie", []).append(
                "tresc plaska — zaden z ocenialnych akapitow nie domyka mostu "
                "argumentacyjnego (teza→norma→autorytet→subsumpcja→skutek); "
                "artefakt opisuje prawo zamiast nim dzialac (W-jezyk-7)")
        elif jakosc.get("braki_per_pole"):
            for _b in jakosc["braki_per_pole"]:
                walidacja.setdefault("braki_miekkie", []).append(
                    f"most niedomkniety w '{_b.get('pole')}' — brak: "
                    f"{', '.join(_b.get('brakujace_elementy', [])) or '—'} (W-jezyk-7)")

    wersja = rej.nastepna_wersja(dokument)
    out = Path(rej.kat_canvas) / f"{dokument}_v{wersja}.pdf"
    out.parent.mkdir(parents=True, exist_ok=True)
    pdf = fn(pelny_ctx, str(out))

    # B/eksport_luka: _zapisz_pdf łagodnie degraduje do DOCX, gdy brak
    # LibreOffice/Word — wówczas `pdf` wskazuje plik .docx. Klucz/kontrakt nie
    # może asertować "PDF gotowy" dla pliku, który nim nie jest. Liczymy format
    # z faktycznej ścieżki i jawnie sygnalizujemy degradację.
    _suffix = Path(pdf).suffix.lower()
    _fmt = _suffix.lstrip(".")
    _degradacja = (_suffix != ".pdf")
    wpis = rej.zarejestruj_eksport(dokument, pdf, wersja=wersja, etap=etap)
    rej.dopisz_log("ARTEFAKT_WYGENEROWANY", etap=etap,
                   szczegoly={"dokument": dokument, "wersja": wersja,
                              "sciezka": str(pdf), "format": _fmt})
    if _degradacja:
        # dorzuć sygnał degradacji do raportu walidacji, żeby utrwalił się w
        # .danaco-index przez gałąź WALIDACJA_ARTEFAKTU poniżej.
        if isinstance(walidacja.get("braki_miekkie"), list):
            walidacja["braki_miekkie"].append(
                "sklad PDF niewykonany (brak LibreOffice/Word) — artefakt to "
                f"{_fmt.upper()}; uzyj tools_docx_na_pdf")
    if walidacja["braki_miekkie"] or walidacja["znormalizowano"]:
        rej.dopisz_log("WALIDACJA_ARTEFAKTU", etap=etap, szczegoly={
            "dokument": dokument, "wersja": wersja,
            "braki_miekkie": walidacja["braki_miekkie"],
            "znormalizowano": walidacja["znormalizowano"],
            # W-jezyk-7: pomiar gęstości mostu utrwalany w dzienniku (też gdy 'domkniete'),
            # by ślad jakości był jawny, nie tylko sygnał braku.
            "jakosc_tresci": walidacja.get("jakosc_tresci")})
    wynik = {"dokument": dokument, "wersja": wersja,
             # neutralny, świadomy formatu kontrakt:
             "sciezka": str(pdf), "format": _fmt, "degradacja_pdf": _degradacja,
             # wsteczna zgodność (testy/most/danaco_server czytają w["pdf"]):
             "pdf": str(pdf),
             "sha256": wpis["sha256"], "walidacja": walidacja}
    if _degradacja:
        wynik["ostrzezenie"] = (
            "sklad PDF niewykonany (brak LibreOffice/Word) — artefakt to "
            f"{_fmt.upper()}; uzyj tools_docx_na_pdf")
    return wynik


def analiza_prawna(katalog_sprawy: str, sygnatura: str, analiza: dict,
                   *, etap: str = "DanacoStudio") -> dict:
    """
    KEYSTONE — uniwersalny artefakt wyniku pojedynczego modulu.
    `analiza` to slownik wg kontraktu generatora (streszczenie, lex, subsumpcja,
    dekonstrukcja, kreatywna, contra, wnioski, rekomendacja). Modul wypelnia
    tylko swoje pola; reszta jest pomijana.
    """
    return generuj("analiza_prawna", katalog_sprawy, sygnatura,
                   {"analiza": analiza or {}}, etap=etap)


def capabilities() -> dict:
    import importlib.util as u
    import shutil
    return {"python_docx": u.find_spec("docx") is not None,
            "libreoffice": bool(shutil.which("libreoffice") or shutil.which("soffice")),
            "logo": Path(G.LOGO).exists(),
            "dokumenty": list(_GENERATORY)}


if __name__ == "__main__":
    pass