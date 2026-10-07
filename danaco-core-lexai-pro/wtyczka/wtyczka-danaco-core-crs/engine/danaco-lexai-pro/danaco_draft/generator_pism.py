#!/usr/bin/env python3
"""
DanacoDraft — generator pism z dwóch szablonów operatora (B3-Szablony).


Dwie klasy pism:
  - 'obszerne' (szablon_pism_obszerne.docx): A komparycja, B tytuł, C podstawa
    prawna/faktyczna, D wstęp, E petitum, F uzasadnienie (rozdziały), G konkluzja,
    Załączniki.
  - 'krotkie' (szablon_pism_krotkie.docx): A, B, E petitum, F uzasadnienie, Załączniki.

Generator: otwiera szablon → podstawia pola (w tym pozycyjne: rola/kod-miasto
nadawcy vs przeciwnej) → rozwija bloki powtarzalne (petitum 1,2,3; rozdziały F;
załączniki z filtrem status_zlozenia) → waliduje brak pozostałych [placeholderów]
→ zapisuje DOCX.

Tożsamość nadawcy jest wpisana w szablon (nie podstawiamy).
"""
from __future__ import annotations
from danaco_wspolne.log import get_logger
_log = get_logger(__name__)
import copy
import re
from datetime import date
from pathlib import Path
from typing import Optional

try:
    import docx
except ImportError:  # pragma: no cover
    docx = None

ASSETS = Path(__file__).resolve().parent / "assets"
SZABLON = {
    "obszerne": ASSETS / "szablon_pism_obszerne.docx",
    "krotkie": ASSETS / "szablon_pism_krotkie.docx",
}

KLASA_KROTKIE = "krotkie"
KLASA_OBSZERNE = "obszerne"

# Mapa profil → klasa (wg decyzji operatora).
PROFILE_KROTKIE = {
    "wniosek",  # produkcyjny profil DanacoDraft dla wszystkich wniosków
    "wniosek_o_uzasadnienie", "wniosek_o_doreczenie", "wniosek_o_informacje",
    "pismo_przewodnie", "wniosek_o_pelnomocnika", "wniosek_o_zwolnienie_z_kosztow",
    "wniosek_o_zwolnienie_od_kosztow", "wniosek_dowodowy", "wniosek_incydentalny",
}
# Profile obszerne (pisma inicjujące / pierwsze stanowiska procesowe).
PROFILE_OBSZERNE = {
    "pozew", "sprzeciw", "sprzeciw_od_nakazu", "akt_oskarzenia",
    "subsydiarny_akt_oskarzenia", "odpowiedz_na_akt_oskarzenia",
    "odpowiedz_na_pozew", "apelacja", "skarga_kasacyjna", "kasacja",
    "skarga_wsa", "skarga", "zazalenie",
}


def _norm(profil: str) -> str:
    return (profil or "").strip().lower().replace(" ", "_").replace("-", "_")


def klasa_dla_profilu(profil: str) -> str:
    """Zwraca 'krotkie' lub 'obszerne'. Domyślnie 'obszerne' (pismo procesowe)."""
    p = _norm(profil)
    if p in PROFILE_KROTKIE:
        return KLASA_KROTKIE
    if "incydentaln" in p:
        return KLASA_KROTKIE
    if p.startswith("wniosek") and any(k in p for k in (
            "uzasadnieni", "doreczeni", "informacj", "pelnomocnik",
            "zwolnieni", "dowodow", "przewodni")):
        return KLASA_KROTKIE
    return KLASA_OBSZERNE


_MIESIACE = ["", "stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca",
             "lipca", "sierpnia", "września", "października", "listopada", "grudnia"]


def _data_pl(d: Optional[date] = None) -> str:
    d = d or date.today()
    return f"{d.day} {_MIESIACE[d.month]} {d.year}"


def _role_aktywna_pasywna(naglowek: dict, rezim: str) -> tuple[str, str]:
    """Rola procesowa nadawcy (aktywna) i przeciwnej (pasywna) wg reżimu."""
    try:
        from danaco_wspolne import role_stron as _rs
        for fn in ("role_dla_rezimu", "role_per_rezim", "pobierz_role"):
            if hasattr(_rs, fn):
                r = getattr(_rs, fn)(rezim)
                if isinstance(r, dict) and r.get("aktywna"):
                    return str(r["aktywna"]).upper(), str(r.get("pasywna", "")).upper()
    except Exception as exc:
        # Świadomy fallback: gdy role_stron nie zwróci ról, używamy MAPA poniżej.
        _log.debug("role_dla_rezimu: fallback do MAPA (%s)", exc)
    MAPA = {
        "cywilny": ("POWÓD", "POZWANY"),
        "karny": ("OSKARŻYCIEL", "OSKARŻONY"),
        "administracyjny": ("SKARŻĄCY", "ORGAN"),
        "podatkowy": ("SKARŻĄCY", "ORGAN"),
        "pracowniczy": ("POWÓD", "POZWANY"),
        "ubezpieczeniowy": ("ODWOŁUJĄCY SIĘ", "ORGAN RENTOWY"),
    }
    rola = (naglowek.get("rola_strony") or "").lower()
    akt, pas = MAPA.get((rezim or "").lower(), ("WNIOSKODAWCA", "UCZESTNIK"))
    # gdy operator jest stroną pasywną (np. pozwany/oskarżony) — odwróć
    if any(k in rola for k in ("pozwan", "oskarżon", "oskarzon", "organ", "uczestnik")):
        return pas, akt
    return akt, pas


def _parsuj_sad(naglowek: dict) -> dict:
    sad = naglowek.get("sad_organ") or naglowek.get("sad") or {}
    if isinstance(sad, str):
        try:
            from danaco_draft.docx_bridge import parsuj_sad
            sad = parsuj_sad(sad)
        except Exception:
            sad = {"nazwa": sad}
    return sad if isinstance(sad, dict) else {}


def filtr_zalacznikow(dokumenty: list, sprawa_zawisla: bool = True) -> tuple[list, list]:
    """Zwraca (zalaczniki, naruszenia). Do sekcji 'Załączniki' trafiają wyłącznie
    dokumenty status_zlozenia != 'w_aktach_sadu' (+ ewentualne stałe wnoszone osobno).
    Walidator DUPLIKAT_W_AKTACH: dokument w_aktach_sadu jawnie oznaczony do złożenia → naruszenie.
    Gdy sprawa_zawisla=False (pismo inicjujące) — filtr wyłączony (komplet dowodów)."""
    naruszenia = []
    out = []
    for d in dokumenty or []:
        nazwa = d.get("nazwa") or d.get("doc_id") or "dokument"
        status = (d.get("status_zlozenia") or "").lower()
        if not sprawa_zawisla:
            out.append(nazwa)
            continue
        if status == "w_aktach_sadu":
            if d.get("do_zalaczenia"):
                naruszenia.append(f"DUPLIKAT_W_AKTACH: '{nazwa}' jest już w aktach sądu — "
                                  f"nie załącza się, powołuje się przez k. NNN.")
            continue
        out.append(nazwa)
    return out, naruszenia


def _kotwica_na_tekst(k: dict) -> str:
    """Renderuje 5-elementową kotwicę subsumpcji (norma → próg → fakt → dowód →
    skutek) jako domknięty akapit subsumpcyjny. Pomija ogniwa puste, ale gdy
    obecne — zachowuje kolejność i jawnie nazywa ogniwa, aby pismo NIOSŁO
    strukturę rozumowania, nie tylko prozę. Brak ogniwa NIE jest maskowany."""
    norma = str(k.get("norma_prawna") or k.get("norma") or "").strip()
    prog = str(k.get("prog_uznania") or k.get("kryterium_orzecznicze") or "").strip()
    fakt = str(k.get("fakty") or k.get("fakt") or "").strip()
    skutek = str(k.get("skutek") or k.get("zadanie_procesowe") or k.get("wynik") or "").strip()
    zrodla = k.get("zrodla_dokumenty") or []
    if isinstance(zrodla, (list, tuple)):
        dowod = ", ".join(str(z) for z in zrodla if str(z).strip())
    else:
        dowod = str(zrodla).strip()
    czlony = []
    if norma:
        czlony.append(f"Zgodnie z {norma}")
    if prog:
        czlony.append(f"— przy czym przesłanką uznania jest {prog} —")
    if fakt:
        czlony.append(f"w stanie faktycznym sprawy {fakt}")
    if dowod:
        czlony.append(f"(dowód: {dowod})")
    if skutek:
        czlony.append(f"co uzasadnia, aby {skutek}")
    return " ".join(czlony).strip()


def kotwice_jako_rozdzialy(material: dict) -> list:
    """Buduje rozdziały uzasadnienia ze STRUKTURY subsumpcji policzonej przez
    DanacoSubsumpcja (material_do_pisma.kotwice_subsumpcji). Każda kotwica staje się
    domkniętym akapitem subsumpcyjnym — most norma→fakt→dowód→skutek wędruje do
    pisma STRUKTURALNIE, nie jako freehand proza agenta.

    Zwraca listę {tytul, tresc, _zrodlo: 'subsumpcja'} (pusta gdy brak materiału)."""
    if not isinstance(material, dict):
        return []
    kotwice = material.get("kotwice_subsumpcji") or []
    if not isinstance(kotwice, list):
        return []
    rozdzialy = []
    for i, k in enumerate(kotwice, 1):
        if not isinstance(k, dict):
            continue
        tresc = _kotwica_na_tekst(k)
        if not tresc:
            continue
        przedmiot = str(k.get("przedmiot") or k.get("teza") or f"Subsumpcja #{i}").strip()
        rozdzialy.append({
            "tytul": f"Subsumpcja: {przedmiot}",
            "tresc": tresc,
            "_zrodlo": "subsumpcja",
        })
    return rozdzialy


def scal_uzasadnienie_z_glebia(rozdzialy: list, material: dict) -> list:
    """Łączy rozdziały uzasadnienia (proza z brief/draft) z rozdziałami
    wyprowadzonymi STRUKTURALNIE z subsumpcji (material_do_pisma). Kanon wymaga,
    by policzona głębia (kotwica 5-el.) miała kanał do pisma — gdy w rozdziałach
    NIE ma ani jednego oznaczenia subsumpcji, dokładamy rozdziały subsumpcyjne,
    żeby most rozumowania nie pozostał wyłącznie w artefakcie pomocniczym.

    Idempotentne: gdy rozdziały już niosą subsumpcję (_zrodlo=='subsumpcja' lub
    tytuł zawiera 'subsumpcj'), nie dubluje. Zachowawcze: prozy nie nadpisuje."""
    rozdzialy = list(rozdzialy or [])
    glebia = kotwice_jako_rozdzialy(material)
    if not glebia:
        return rozdzialy
    juz_niesie = any(
        (isinstance(r, dict) and (
            r.get("_zrodlo") == "subsumpcja"
            or "subsumpcj" in str(r.get("tytul", "")).lower()))
        for r in rozdzialy
    )
    if juz_niesie:
        return rozdzialy
    return rozdzialy + glebia


def diagnoza_gestosci_uzasadnienia(rozdzialy: list) -> dict:
    """Ocena JAKOŚCI treści wstawianej w sekcję F (uzasadnienie), nie tylko
    układu A–G szablonu (W-jezyk-7). Szablon zapewnia ramę procesową, ale samo
    podstawienie pól NIE gwarantuje, że rozdziały NIOSĄ domknięty most
    argumentacyjny (teza→norma→autorytet→subsumpcja→skutek). Tu, na drodze
    szablon→treść, dokładamy bramkę gęstości: dla każdego rozdziału liczymy,
    czy jego treść domyka most (przez realny walidator DanacoStyl).

    Zwraca {ocenialne, domkniete, braki_per_rozdzial, plaskie}:
      - ocenialne — rozdziały o treści >=100 znaków (krótsze pomijamy: POMINIĘTA,
        nie pozorny FAIL ani PASS — zgodnie z kanonem uczciwości pomiaru);
      - domkniete — ile z ocenialnych ma domknięty most;
      - braki_per_rozdzial — [{tytul, brakujace_elementy}] dla niedomkniętych;
      - plaskie — True gdy istnieją rozdziały ocenialne, lecz ŻADEN nie domyka
        mostu (pismo 'opisujące prawo' zamiast 'działającego prawem').

    Łagodna degradacja: brak modułu stylu → {'dostepne': False} (nie blokujemy
    produkcji pisma samym brakiem warstwy stylu)."""
    try:
        from danaco_styl import styl as _styl
    except Exception as _exc:  # noqa: BLE001 — styl opcjonalny dla samego złożenia DOCX
        _log.debug("generator_pism: walidator mostu niedostępny (%s)", _exc)
        return {"dostepne": False, "ocenialne": 0, "domkniete": 0,
                "braki_per_rozdzial": [], "plaskie": False}
    ocenialne = 0
    domkniete = 0
    braki = []
    for r in (rozdzialy or []):
        if not isinstance(r, dict):
            continue
        tresc = str(r.get("tresc", "") or "")
        if len(tresc) < 100:
            continue  # zbyt krótki by oceniać most — POMINIĘTY (nie FAIL)
        ocenialne += 1
        wynik = _styl.waliduj_most_argumentacyjny(tresc)
        if wynik.get("ok"):
            domkniete += 1
        else:
            braki.append({
                "tytul": str(r.get("tytul", "") or "?"),
                "brakujace_elementy": list(wynik.get("brakujace_elementy", [])),
            })
    return {
        "dostepne": True,
        "ocenialne": ocenialne,
        "domkniete": domkniete,
        "braki_per_rozdzial": braki,
        "plaskie": ocenialne > 0 and domkniete == 0,
    }


def zbuduj_pola(brief: dict, vault: dict) -> dict:
    """Buduje wartości pól prostych z briefu + vault. Pola pozycyjne (rola, kod+miasto)
    zwracane jako listy [nadawca, przeciwna]."""
    brief = brief or {}
    naglowek = vault.get("naglowek_sprawy", {}) or {}
    draft = vault.get("draft_pisma", {}) or {}
    rezim = (naglowek.get("rezim") or naglowek.get("rezim_prawny") or "cywilny")
    sad = _parsuj_sad(naglowek)
    sprawa_zawisla = bool(naglowek.get("sprawa_zawisla", True))
    sygn = (naglowek.get("sygnatura") or draft.get("komparycja", {}).get("sygnatura") or "")
    if not sprawa_zawisla or not sygn:
        sygn = sygn or "(do nadania)"

    przeciwna = {}
    try:
        from danaco_draft.docx_bridge import parsuj_strony
        przeciwna = parsuj_strony(draft.get("komparycja", {}).get("strony", ""), rezim) or {}
    except Exception as _exc:
        _log.debug("Świadome wyciszenie wyjątku w %s: %r", __name__, _exc)
        pass

    rola_akt, rola_pas = _role_aktywna_pasywna(naglowek, rezim)
    sad_nazwa = sad.get("nazwa", "")
    sad_wydzial = sad.get("wydzial", "")

    proste = {
        "[DD miesiąc RRRR]": _data_pl(),
        "[DANE ODBIORCY]": sad_nazwa,
        "[WYDZIAŁ]": sad_wydzial,
        "[adres]": sad.get("adres_ulica", sad.get("adres", "")),
        "[sygnatura akt]": sygn,
        "[sąd i wydział]": (f"{sad_nazwa} {sad_wydzial}").strip(),
        "[IMIĘ I NAZWISKO]": przeciwna.get("imie_nazwisko", ""),
        "[adres korespondencyjny]": przeciwna.get("adres", ""),
        "[nr pesel lub inne dane identyfikacyjne]": przeciwna.get("dane_id", ""),
        "[TYTUŁ - RODZAJ PISMA PROCESOWEGO]": (
            brief.get("tytul_pisma") or draft.get("tytul_pisma")
            or (draft.get("profil_pisma") or naglowek.get("profil_pisma") or "").upper()),
        "[PODTYTUŁ I ZAKRES PROCESOWY PISMA]": (
            brief.get("podtytul_zakres") or draft.get("podtytul_zakres") or ""),
        "[pełna metryka przepisów]": brief.get("podstawa_prawna") or draft.get("podstawa_prawna", ""),
        "[zwięzłe podanie podstawy faktycznej]": brief.get("podstawa_faktyczna") or draft.get("podstawa_faktyczna", ""),
        "[zwięzły wstęp i przywołanie głównych argumentów]": brief.get("wstep") or draft.get("wstep", ""),
        "[treść konkluzji]": brief.get("konkluzja") or draft.get("konkluzja", ""),
    }
    pozycyjne = {
        "[ROLA PROCESOWA]": [rola_akt, rola_pas],
        "[kod pocztowy i miasto]": [sad.get("adres_kod_miasto", ""), przeciwna.get("kod_miasto", "")],
    }
    return {"proste": proste, "pozycyjne": pozycyjne}


# ── Operacje na DOCX ─────────────────────────────────────────────────────────

_PH = re.compile(r"\[[^\]\[]{1,80}\]")


def _ustaw_tekst(p, nowy: str) -> None:
    if p.runs:
        p.runs[0].text = nowy
        for r in p.runs[1:]:
            r.text = ""
    else:
        p.add_run(nowy)


def _wstaw_po(paragraf, tekst: str, styl: Optional[str] = None):
    """Wstawia nowy paragraf (kopia stylu danego) zaraz po nim; zwraca nowy paragraf."""
    from docx.text.paragraph import Paragraph
    nowy_el = copy.deepcopy(paragraf._p)
    paragraf._p.addnext(nowy_el)
    nowy = Paragraph(nowy_el, paragraf._parent)
    _ustaw_tekst(nowy, tekst)
    if styl is not None:
        try:
            nowy.style = styl
        except Exception as _exc:
            _log.debug("Świadome wyciszenie wyjątku w %s: %r", __name__, _exc)
            pass
    return nowy


def _naglowek(doc, *frazy):
    """Pierwszy nagłówek (styl Heading*), którego tekst (uppercase, znormalizowane
    spacje) zawiera którąkolwiek z fraz. Zwraca paragraf albo None."""
    fu = [f.upper() for f in frazy]
    for p in doc.paragraphs:
        if not p.style.name.startswith("Heading"):
            continue
        t = " ".join(p.text.upper().split())
        if any(f in t for f in fu):
            return p
    return None


def _wstaw_pod_naglowkiem(doc, frazy, tresc: str, styl: str = "Normal") -> bool:
    """Wstawia paragraf z treścią zaraz po nagłówku sekcji. True gdy wstawiono."""
    h = _naglowek(doc, *frazy)
    if h is None:
        return False
    _wstaw_po(h, tresc, styl=styl)
    return True


def _podstaw_pola(doc, pola: dict) -> None:
    proste = pola["proste"]
    poz_kolejki = {k: list(v) for k, v in pola["pozycyjne"].items()}
    for p in doc.paragraphs:
        if "[" not in p.text:
            continue
        if "[formatowanie" in p.text:
            _ustaw_tekst(p, "")           # instrukcja formatowania z szablonu — usuń
            continue
        if "[miejsce na pieczęć sądu]" in p.text:
            _ustaw_tekst(p, p.text.replace("[miejsce na pieczęć sądu]",
                                           "(miejsce na pieczęć sądu)"))
            continue
        t = p.text

        def repl(m):
            tok = m.group(0)
            if tok in poz_kolejki and poz_kolejki[tok]:
                return poz_kolejki[tok].pop(0)
            if tok in proste:
                return proste[tok]
            return tok  # nieznany — zostaw (zostanie wychwycony przez walidator)
        nowy = _PH.sub(repl, t)
        if nowy != t:
            _ustaw_tekst(p, nowy)


def _rozwin_blok(doc, znacznik_fragment: str, elementy: list, formatuj,
                 naglowek_frazy=None) -> None:
    """Rozwija blok w listę elementów. Najpierw szuka tokena-znacznika (stare szablony);
    gdy brak, a podano naglowek_frazy — wstawia elementy po nagłówku sekcji (nowe szablony).
    formatuj(i, el) -> str."""
    for p in list(doc.paragraphs):
        if znacznik_fragment in p.text:
            if not elementy:
                _ustaw_tekst(p, "")
                return
            _ustaw_tekst(p, formatuj(0, elementy[0]))
            kotwica = p
            for i, el in enumerate(elementy[1:], start=1):
                kotwica = _wstaw_po(kotwica, formatuj(i, el))
            return
    # Fallback nagłówkowy: szablon bez tokena-znacznika
    if naglowek_frazy and elementy:
        h = _naglowek(doc, *naglowek_frazy)
        if h is not None:
            kotwica = h
            for i, el in enumerate(elementy):
                kotwica = _wstaw_po(kotwica, formatuj(i, el), styl="Normal")


def _rozwin_uzasadnienie(doc, rozdzialy: list) -> None:
    """F: pary (tytuł rozdziału / treść). Stare szablony: tokeny [TYTUŁ ROZDZIAŁU]/[treść
    uzasadnienia]. Nowe szablony bez tokenów: wstawia rozdziały po nagłówku 'UZASADNIENIE'."""
    if not rozdzialy:
        return
    idx_tyt = idx_tresc = None
    paras = doc.paragraphs
    for i, p in enumerate(paras):
        if "[TYTUŁ ROZDZIAŁU" in p.text:
            idx_tyt = i
        if "[treść uzasadnienia]" in p.text and idx_tyt is not None:
            idx_tresc = i
            break
    if idx_tyt is not None and idx_tresc is not None:
        p_tyt, p_tresc = paras[idx_tyt], paras[idx_tresc]
        _ustaw_tekst(p_tyt, f"1. {rozdzialy[0].get('tytul', 'ROZDZIAŁ')}")
        _ustaw_tekst(p_tresc, rozdzialy[0].get("tresc", ""))
        kotwica = p_tresc
        for i, r in enumerate(rozdzialy[1:], start=2):
            h = _wstaw_po(kotwica, f"{i}. {r.get('tytul', 'ROZDZIAŁ')}")
            h.style = p_tyt.style
            kotwica = _wstaw_po(h, r.get("tresc", ""))
        return
    # Fallback nagłówkowy: szablon bez tokenów [TYTUŁ ROZDZIAŁU]/[treść uzasadnienia]
    h = _naglowek(doc, "UZASADNIENIE")
    if h is None:
        return
    kotwica = h
    for i, r in enumerate(rozdzialy, start=1):
        t = _wstaw_po(kotwica, f"{i}. {r.get('tytul', 'ROZDZIAŁ')}", styl="Heading 2")
        kotwica = _wstaw_po(t, r.get("tresc", ""), styl="Normal")


def _rozwin_zalaczniki(doc, zalaczniki: list) -> None:
    """Dopisuje listę załączników POD nagłówkiem 'Załączniki' (styl Normal),
    nie nadpisując nagłówka. Dodaje 'Łączna liczba załączników: N'."""
    for p in doc.paragraphs:
        if p.text.strip().lower().startswith("załączniki") and p.style.name.startswith("Heading"):
            kotwica = p
            if not zalaczniki:
                kotwica = _wstaw_po(kotwica, "Brak załączników.", styl="Normal")
                return
            for i, z in enumerate(zalaczniki, 1):
                kotwica = _wstaw_po(kotwica, f"{i}. {z}", styl="Normal")
            _wstaw_po(kotwica, f"Łączna liczba załączników: {len(zalaczniki)}", styl="Normal")
            return


def waliduj_brak_placeholderow(doc) -> list:
    """Zwraca listę pozostałych [placeholderów] w dokumencie (powinna być pusta)."""
    poz = []
    for p in doc.paragraphs:
        for m in _PH.finditer(p.text):
            poz.append(m.group(0))
    return sorted(set(poz))


def generuj_pismo(brief: dict, vault: dict, klasa: Optional[str] = None,
                  out_path: Optional[str] = None) -> dict:
    """Generuje pismo DOCX z odpowiedniego szablonu.
    Zwraca {ok, klasa, sciezka, pozostale_placeholdery, naruszenia_zalacznikow,
    puste_pola_obowiazkowe}. `ok` jest True tylko gdy nie pozostały placeholdery,
    nie ma naruszeń załączników ORAZ żadne pole obowiązkowe komparycji nie zostało
    podstawione pustym stringiem (sąd, sygnatura, sąd+wydział; dla klasy 'obszerne'
    także strona przeciwna i jej rola procesowa)."""
    if docx is None:
        raise RuntimeError("python-docx niedostępny — zainstaluj 'python-docx'.")
    naglowek = vault.get("naglowek_sprawy", {}) or {}
    draft = vault.get("draft_pisma", {}) or {}
    profil = (draft.get("profil_pisma") or naglowek.get("profil_pisma") or "")
    klasa = klasa or klasa_dla_profilu(profil)
    szab = SZABLON[klasa]
    # Szablony docx usuniete z wydania e-kancelaria.app (zawieraly dane osobowe
    # Operatora jako strone pisma). Brak szablonu nie jest bledem: wywolujacy
    # (draft.py) lapie wyjatek i schodzi na wbudowany generator python-docx,
    # ktory sklada pismo od zera, bez cudzych danych w komparycji.
    if not szab.is_file():
        raise FileNotFoundError(
            "Brak szablonu %s — wydanie e-kancelaria.app nie zawiera szablonow docx; "
            "pismo powstanie na wbudowanym generatorze." % szab.name)
    doc = docx.Document(str(szab))
    tokeny_obecne = set()
    for _p in doc.paragraphs:
        tokeny_obecne.update(_PH.findall(_p.text))

    pola = zbuduj_pola(brief, vault)
    # placeholder_jako_fakt: pola obowiązkowe komparycji podstawione PUSTYM stringiem
    # nie zostawiają tokenu [X], więc waliduj_brak_placeholderow ich nie wykryje, a
    # pismo wygląda na kompletne mimo braku oznaczenia sądu/sygnatury/strony.
    # Liczymy puste pola obowiązkowe ze WARTOŚCI (przed podstawieniem), nie z DOCX.
    def _puste(v):
        s = str(v or "").strip()
        return (not s) or (s == "(do nadania)")
    _obowiazkowe = {
        "[DANE ODBIORCY] (sąd / organ)": pola["proste"].get("[DANE ODBIORCY]", ""),
        "[sygnatura akt]": pola["proste"].get("[sygnatura akt]", ""),
        "[sąd i wydział]": pola["proste"].get("[sąd i wydział]", ""),
    }
    if klasa == KLASA_OBSZERNE:
        # pismo procesowe (inicjujące/obszerne) wymaga oznaczenia strony przeciwnej
        _obowiazkowe["[IMIĘ I NAZWISKO] (strona przeciwna)"] = \
            pola["proste"].get("[IMIĘ I NAZWISKO]", "")
        _rola_pas = (pola.get("pozycyjne", {}).get("[ROLA PROCESOWA]", ["", ""]) or ["", ""])
        _obowiazkowe["[ROLA PROCESOWA] (rola pasywna)"] = \
            _rola_pas[1] if len(_rola_pas) > 1 else ""
    puste_pola_obowiazkowe = sorted(k for k, v in _obowiazkowe.items() if _puste(v))
    _podstaw_pola(doc, pola)
    # Szablony bez tokenów-kotwic treści (nowy układ operatora) — wstaw treść po nagłówku sekcji.
    for _tok, _frazy in (
        ("[pełna metryka przepisów]", ("PODSTAWA PRAWA",)),
        ("[zwięzłe podanie podstawy faktycznej]", ("PODSTAWA FAKTYCZNA",)),
        ("[zwięzły wstęp i przywołanie głównych argumentów]", ("WSTĘP",)),
        ("[treść konkluzji]", ("KONKLUZJA",)),
    ):
        if _tok not in tokeny_obecne:
            _wart = pola["proste"].get(_tok, "")
            if _wart:
                _wstaw_pod_naglowkiem(doc, _frazy, _wart, styl="Normal")

    # E — petitum (token-marker lub nagłówek 'PETITUM')
    petitum = [w.get("tresc", "") if isinstance(w, dict) else str(w)
               for w in (brief.get("petitum") or draft.get("petitum") or [])]
    _rozwin_blok(doc, "[precyzyjne określenie petitum", petitum,
                 lambda i, t: f"{i+1}. {t}", naglowek_frazy=("PETITUM",))
    # F — uzasadnienie (rozdziały)
    rozdzialy = (brief.get("plan_uzasadnienia") or draft.get("uzasadnienie") or [])
    rozdzialy = [r if isinstance(r, dict) else {"tytul": "", "tresc": str(r)} for r in rozdzialy]
    # STRUKTURALNY transfer głębi: gdy DanacoSubsumpcja policzyło kotwice subsumpcji
    # (material_do_pisma.kotwice_subsumpcji), a uzasadnienie ich nie niesie, dokładamy
    # rozdziały subsumpcyjne — most norma→fakt→dowód→skutek trafia do pisma, nie tylko
    # do artefaktu pomocniczego (W-degradacja-output-1).
    rozdzialy = scal_uzasadnienie_z_glebia(rozdzialy, vault.get("material_do_pisma") or {})
    # BRAMKA GĘSTOŚCI (W-jezyk-7): zanim szablon zamknie się na pure substitution,
    # mierzymy JAKOŚĆ treści sekcji F (czy rozdziały domykają most argumentacyjny),
    # nie tylko poprawność układu A–G. Diagnoza jest RAPORTOWANA (nie blokuje samego
    # zapisu DOCX — produkcja pisma jako artefaktu pozostaje), ale 'plaskie' niesie
    # do operatora/HUB sygnał 'pismo opisuje prawo zamiast nim działać'.
    most_diag = diagnoza_gestosci_uzasadnienia(rozdzialy)
    _rozwin_uzasadnienie(doc, rozdzialy)
    # Załączniki
    sprawa_zawisla = bool(naglowek.get("sprawa_zawisla", True))
    zal, naruszenia = filtr_zalacznikow(draft.get("zalaczniki") or draft.get("dokumenty") or [],
                                        sprawa_zawisla)
    _rozwin_zalaczniki(doc, zal)

    pozostale = waliduj_brak_placeholderow(doc)
    if not out_path:
        import os as _os, tempfile as _tf
        _baza = _os.environ.get("DANACO_ARTEFAKTY_DIR") or _tf.gettempdir()
        out_path = _os.path.join(_baza, f"pismo_{klasa}.docx")
    doc.save(out_path)
    return {
        "ok": not pozostale and not naruszenia and not puste_pola_obowiazkowe,
        "klasa": klasa,
        "sciezka": out_path,
        "pozostale_placeholdery": pozostale,
        "naruszenia_zalacznikow": naruszenia,
        "puste_pola_obowiazkowe": puste_pola_obowiazkowe,
        # W-jezyk-7: sygnał jakości treści (most argumentacyjny w sekcji F), obok
        # kontroli układu/placeholderów. Additive — nie zmienia kontraktu 'ok'.
        "most_diagnoza": most_diag,
    }


def _main(argv=None):
    """CLI: generacja pisma z vault sprawy.
    python3 generator_pism.py --root DIR --sygnatura "II K 1/26" [--klasa krotkie|obszerne] [--out plik.docx]
    """
    import argparse, json as _json
    ap = argparse.ArgumentParser(description="Danaco — generator pism z dwóch szablonów (B3)")
    ap.add_argument("--root", default="/mnt/user-data/dane", help="Katalog vault")
    ap.add_argument("--sygnatura", required=True)
    ap.add_argument("--klasa", choices=["krotkie", "obszerne"], default=None)
    ap.add_argument("--out", default=None, help="Ścieżka wyjściowego DOCX")
    a = ap.parse_args(argv)
    from danaco_index.index import DanacoIndex
    idx = DanacoIndex(a.root, a.sygnatura)
    vault = idx.load_all()
    wynik = generuj_pismo(vault.get("brief_pisma") or {}, vault, klasa=a.klasa, out_path=a.out)
    print(_json.dumps(wynik, ensure_ascii=False, indent=2))
    return 0 if wynik["ok"] else 1


if __name__ == "__main__":
    import sys as _sys
    _sys.exit(_main())
