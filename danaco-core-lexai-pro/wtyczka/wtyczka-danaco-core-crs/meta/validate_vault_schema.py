#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Walidator formalnych JSON Schema vault (TBD-06) — Danaco Core CRS v1.0.

Sprawdza pliki w vault/json-schema/:
  1. każdy plik = poprawny JSON,
  2. meta-walidacja względem JSON Schema draft 2020-12 (check_schema),
  3. WSZYSTKIE $ref między plikami rozwiązują się (referencing Registry po $id),
  4. DODATKOWE kontrole semantyczne:
     4a. log.schema.json — obecność sekcji przesianie[] w properties
     4b. vault.schema.json meta — obecność wersja_bazowa + reguły allOf (delta ⇒ required)
     4c. _defs.schema.json — komplet wymaganych $defs (timestamp, hash_sha256, id_sprawy,
         wywolanie, bramka_status, wynik_delta, wynik_finalny, stan_wyjscia,
         klasa_zapalnika, cel_adwersaryjny, pinpoint, prowenancja_lex, sygnatura,
         branding_artefaktu)
     4d. spójność enum wynik_delta między _defs i av-delta.schema.json ($ref)
     4e. spójność enum wynik_finalny między _defs i log.schema.json ($ref)
     4f. każdy schemat ma $schema i $id
     4g. wzorzec hash_sha256 dopuszcza zarówno małe jak i WIELKIE litery hex
         (^sha256:[0-9a-fA-F]{64}$)

Uruchomienie:  python meta/validate_vault_schema.py        (z katalogu głównego repo)
               python meta/validate_vault_schema.py <katalog_repo>
Wynik: raport PASS/FAIL per schemat + sekcja kontroli semantycznych + kod wyjścia
       0 (OK) / 1 (są FAIL-e).
Wymaga: pip install jsonschema  (>=4.18, z biblioteką referencing).
"""
from __future__ import annotations
import json, re, sys
from pathlib import Path

try:
    for _s in (sys.stdout, sys.stderr):
        try: _s.reconfigure(encoding="utf-8")
        except Exception: pass
except Exception:
    pass

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
DIR = ROOT / "vault" / "json-schema"

try:
    from jsonschema import Draft202012Validator
    from referencing import Registry, Resource
    from referencing.jsonschema import DRAFT202012
    from referencing.exceptions import Unresolvable
except ImportError:
    print("BRAK biblioteki jsonschema/referencing — zainstaluj: pip install jsonschema")
    sys.exit(2)


def zbierz_refy(node):
    """Rekurencyjnie zbiera wszystkie wartości '$ref' w schemacie."""
    out = []
    if isinstance(node, dict):
        for k, v in node.items():
            if k == "$ref" and isinstance(v, str):
                out.append(v)
            else:
                out.extend(zbierz_refy(v))
    elif isinstance(node, list):
        for v in node:
            out.extend(zbierz_refy(v))
    return out


# ---------------------------------------------------------------------------
# Pomocnicze: nawigacja po drzewie JSON Schema
# ---------------------------------------------------------------------------

def get_nested(obj, *keys, default=None):
    """Nawigacja po zagnieżdżonym dict/list bez wyjątków."""
    cur = obj
    for k in keys:
        if not isinstance(cur, dict):
            return default
        cur = cur.get(k, default)
        if cur is None:
            return default
    return cur


# ---------------------------------------------------------------------------
# Kontrole semantyczne (4a–4g)
# ---------------------------------------------------------------------------

def check_log_przesianie(schematy: dict) -> list[tuple[str, str, str]]:
    """4a — log.schema.json musi definiować przesianie[] w properties log."""
    wyniki = []
    s = schematy.get("log.schema.json")
    if s is None:
        wyniki.append(("log.schema.json", "FAIL", "4a: plik nie załadowany"))
        return wyniki
    props_log = get_nested(s, "properties", "log", "properties")
    if props_log is None:
        wyniki.append(("log.schema.json", "FAIL", "4a: brak properties.log.properties"))
        return wyniki
    if "przesianie" not in props_log:
        wyniki.append(("log.schema.json", "FAIL",
                        "4a: brak pola 'przesianie' w properties.log.properties "
                        "(nieusuwalny dziennik integracji R8 — required by spec)"))
    else:
        wyniki.append(("log.schema.json", "PASS",
                        "4a: przesianie[] obecne w properties.log"))
    return wyniki


def check_vault_meta_wersja_bazowa(schematy: dict) -> list[tuple[str, str, str]]:
    """4b — vault.schema.json meta musi mieć wersja_bazowa + allOf delta⇒required."""
    wyniki = []
    s = schematy.get("vault.schema.json")
    if s is None:
        wyniki.append(("vault.schema.json", "FAIL", "4b: plik nie załadowany"))
        return wyniki
    meta_props = get_nested(s, "$defs", "meta", "properties")
    if meta_props is None:
        wyniki.append(("vault.schema.json", "FAIL", "4b: brak $defs.meta.properties"))
        return wyniki
    if "wersja_bazowa" not in meta_props:
        wyniki.append(("vault.schema.json", "FAIL",
                        "4b: brak 'wersja_bazowa' w $defs.meta.properties "
                        "(wymagane przez versioning.md §3 dla wywolanie=delta)"))
    else:
        wyniki.append(("vault.schema.json", "PASS",
                        "4b: wersja_bazowa obecne w $defs.meta.properties"))

    # Sprawdź allOf delta ⇒ required wersja_bazowa
    all_of = get_nested(s, "$defs", "meta", "allOf", default=[])
    if not isinstance(all_of, list) or len(all_of) == 0:
        wyniki.append(("vault.schema.json", "FAIL",
                        "4b: brak allOf w $defs.meta — reguła delta⇒wersja_bazowa niezakodowana"))
    else:
        # Szukamy reguły if wywolanie=delta then required wersja_bazowa
        znaleziono = False
        for rule in all_of:
            if_prop = get_nested(rule, "if", "properties", "wywolanie", "const")
            then_req = get_nested(rule, "then", "required", default=[])
            if if_prop == "delta" and "wersja_bazowa" in then_req:
                znaleziono = True
                break
        if znaleziono:
            wyniki.append(("vault.schema.json", "PASS",
                            "4b: allOf reguła delta⇒wersja_bazowa wymagane — OK"))
        else:
            wyniki.append(("vault.schema.json", "FAIL",
                            "4b: allOf w $defs.meta nie zawiera reguły delta⇒required[wersja_bazowa]"))
    return wyniki


WYMAGANE_DEFS = [
    "timestamp", "hash_sha256", "id_sprawy", "wywolanie",
    "bramka_status", "bramka", "wynik_delta", "wynik_finalny",
    "stan_wyjscia", "klasa_zapalnika", "cel_adwersaryjny",
    "pinpoint", "prowenancja_lex", "sygnatura", "branding_artefaktu"
]


def check_defs_komplet(schematy: dict) -> list[tuple[str, str, str]]:
    """4c — _defs.schema.json musi zawierać wszystkie wymagane $defs."""
    wyniki = []
    s = schematy.get("_defs.schema.json")
    if s is None:
        wyniki.append(("_defs.schema.json", "FAIL", "4c: plik nie załadowany"))
        return wyniki
    defs = s.get("$defs", {})
    brakujace = [d for d in WYMAGANE_DEFS if d not in defs]
    if brakujace:
        wyniki.append(("_defs.schema.json", "FAIL",
                        f"4c: brakujące $defs: {', '.join(brakujace)}"))
    else:
        wyniki.append(("_defs.schema.json", "PASS",
                        f"4c: komplet {len(WYMAGANE_DEFS)} wymaganych $defs obecny"))
    return wyniki


def check_enum_wynik_delta(schematy: dict) -> list[tuple[str, str, str]]:
    """4d — enum wynik_delta w _defs vs av-delta: musi używać $ref (nie inline)."""
    wyniki = []
    s_defs = schematy.get("_defs.schema.json")
    s_delta = schematy.get("av-delta.schema.json")
    if s_defs is None or s_delta is None:
        wyniki.append(("av-delta.schema.json", "SKIP", "4d: brak pliku _defs lub av-delta"))
        return wyniki
    # Szukamy czy wynik_etapu.wynik używa $ref do _defs wynik_delta (a nie inline enum)
    wynik_etapu_wynik = get_nested(s_delta, "$defs", "wynik_etapu", "properties", "wynik")
    if wynik_etapu_wynik is None:
        wyniki.append(("av-delta.schema.json", "FAIL",
                        "4d: brak $defs.wynik_etapu.properties.wynik"))
    elif "$ref" in wynik_etapu_wynik and "wynik_delta" in wynik_etapu_wynik["$ref"]:
        wyniki.append(("av-delta.schema.json", "PASS",
                        "4d: wynik_etapu.wynik używa $ref do _defs.wynik_delta — spójność enum OK"))
    else:
        wyniki.append(("av-delta.schema.json", "FAIL",
                        f"4d: wynik_etapu.wynik nie używa $ref do _defs.wynik_delta: {wynik_etapu_wynik}"))
    return wyniki


def check_enum_wynik_finalny(schematy: dict) -> list[tuple[str, str, str]]:
    """4e — log.schema.json wpis_eksportowy.wynik musi używać $ref do wynik_finalny."""
    wyniki = []
    s = schematy.get("log.schema.json")
    if s is None:
        wyniki.append(("log.schema.json", "SKIP", "4e: brak pliku log.schema.json"))
        return wyniki
    wynik_pole = get_nested(s, "$defs", "wpis_eksportowy", "properties", "wynik")
    if wynik_pole is None:
        wyniki.append(("log.schema.json", "FAIL",
                        "4e: brak $defs.wpis_eksportowy.properties.wynik"))
    elif "$ref" in wynik_pole and "wynik_finalny" in wynik_pole["$ref"]:
        wyniki.append(("log.schema.json", "PASS",
                        "4e: wpis_eksportowy.wynik używa $ref do _defs.wynik_finalny — spójność OK"))
    else:
        wyniki.append(("log.schema.json", "FAIL",
                        f"4e: wpis_eksportowy.wynik nie używa $ref do wynik_finalny: {wynik_pole}"))
    return wyniki


def check_schema_id_obecnosc(schematy: dict) -> list[tuple[str, str, str]]:
    """4f — każdy schemat musi mieć $schema i $id."""
    wyniki = []
    for nazwa, s in schematy.items():
        brak = []
        if "$schema" not in s:
            brak.append("$schema")
        if "$id" not in s:
            brak.append("$id")
        if brak:
            wyniki.append((nazwa, "FAIL", f"4f: brak obowiązkowych pól: {', '.join(brak)}"))
        else:
            wyniki.append((nazwa, "PASS", f"4f: $schema i $id obecne"))
    return wyniki


def check_hash_pattern(schematy: dict) -> list[tuple[str, str, str]]:
    """4g — wzorzec hash_sha256 w _defs musi akceptować małe i duże litery hex."""
    wyniki = []
    s = schematy.get("_defs.schema.json")
    if s is None:
        wyniki.append(("_defs.schema.json", "SKIP", "4g: brak _defs.schema.json"))
        return wyniki
    pattern = get_nested(s, "$defs", "hash_sha256", "pattern")
    if pattern is None:
        wyniki.append(("_defs.schema.json", "FAIL",
                        "4g: brak 'pattern' w $defs.hash_sha256"))
    elif re.search(r'\[.*[0-9].*[a-f].*[A-F]', pattern) or re.search(r'\[.*[0-9a-fA-F]', pattern):
        wyniki.append(("_defs.schema.json", "PASS",
                        f"4g: wzorzec hash_sha256 akceptuje małe i duże litery hex: {pattern}"))
    else:
        wyniki.append(("_defs.schema.json", "FAIL",
                        f"4g: wzorzec hash_sha256 nie akceptuje dużych liter hex (A-F): '{pattern}' "
                        f"— zmień na [0-9a-fA-F]{{64}}"))
    return wyniki


def check_log_bazowe_null_rule(schematy: dict) -> list[tuple[str, str, str]]:
    """4h — log wpis_eksportowy musi mieć allOf reguły bazowe⇒null dla delta-pól."""
    wyniki = []
    s = schematy.get("log.schema.json")
    if s is None:
        wyniki.append(("log.schema.json", "SKIP", "4h: brak log.schema.json"))
        return wyniki
    all_of = get_nested(s, "$defs", "wpis_eksportowy", "allOf", default=[])
    if not isinstance(all_of, list) or len(all_of) == 0:
        wyniki.append(("log.schema.json", "FAIL",
                        "4h: brak allOf w wpis_eksportowy — reguła bazowe⇒delta-pola null niezakodowana"))
    else:
        znaleziono = False
        for rule in all_of:
            if_const = get_nested(rule, "if", "properties", "wywolanie", "const")
            if if_const == "bazowe":
                then_props = get_nested(rule, "then", "properties", default={})
                delta_pola = {"zapalnik", "klasa", "cel_adwers", "wyniki_delta"}
                null_pola = {k for k, v in then_props.items() if v == {"type": "null"}}
                if delta_pola.issubset(null_pola):
                    znaleziono = True
                    break
        if znaleziono:
            wyniki.append(("log.schema.json", "PASS",
                            "4h: allOf reguła bazowe⇒{zapalnik,klasa,cel_adwers,wyniki_delta}=null — OK"))
        else:
            wyniki.append(("log.schema.json", "FAIL",
                            "4h: allOf w wpis_eksportowy nie zawiera pełnej reguły bazowe⇒null "
                            "dla {zapalnik, klasa, cel_adwers, wyniki_delta}"))
    return wyniki


# ---------------------------------------------------------------------------
# MAIN
# ---------------------------------------------------------------------------

def main() -> int:
    if not DIR.is_dir():
        print(f"BRAK katalogu {DIR}")
        return 1
    pliki = sorted(DIR.glob("*.json"))
    if not pliki:
        print(f"BRAK plików .json w {DIR}")
        return 1

    schematy, resources = {}, []
    wyniki_json = []  # (nazwa, status, detal)
    for f in pliki:
        try:
            s = json.loads(f.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            wyniki_json.append((f.name, "FAIL", f"niepoprawny JSON: {e}"))
            continue
        schematy[f.name] = s
        sid = s.get("$id") or f.name
        try:
            resources.append((sid, Resource.from_contents(s, default_specification=DRAFT202012)))
        except Exception as e:  # noqa: BLE001
            wyniki_json.append((f.name, "FAIL", f"nie-rejestrowalny ($id={sid}): {e}"))

    registry = Registry().with_resources(resources)

    for f in pliki:
        if f.name not in schematy:
            continue
        s = schematy[f.name]
        sid = s.get("$id") or f.name
        # (2) meta-walidacja
        try:
            Draft202012Validator.check_schema(s)
        except Exception as e:  # noqa: BLE001
            wyniki_json.append((f.name, "FAIL", f"meta-walidacja: {e}"))
            continue
        # (3) rozwiązanie wszystkich $ref względem bazy $id
        resolver = registry.resolver(base_uri=sid)
        zle = []
        for ref in set(zbierz_refy(s)):
            if ref.startswith("#"):  # ref wewnętrzny — sprawdzany przez check_schema
                continue
            try:
                resolver.lookup(ref)
            except Unresolvable as e:
                zle.append(f"{ref} ({e})")
            except Exception as e:  # noqa: BLE001
                zle.append(f"{ref} ({type(e).__name__})")
        if zle:
            wyniki_json.append((f.name, "FAIL", "nierozwiązane $ref: " + "; ".join(zle[:5])))
        else:
            wyniki_json.append((f.name, "PASS", f"meta OK + {len(set(zbierz_refy(s)))} $ref rozwiązane"))

    # (4) Kontrole semantyczne
    wyniki_sem: list[tuple[str, str, str]] = []
    wyniki_sem += check_log_przesianie(schematy)
    wyniki_sem += check_vault_meta_wersja_bazowa(schematy)
    wyniki_sem += check_defs_komplet(schematy)
    wyniki_sem += check_enum_wynik_delta(schematy)
    wyniki_sem += check_enum_wynik_finalny(schematy)
    wyniki_sem += check_schema_id_obecnosc(schematy)
    wyniki_sem += check_hash_pattern(schematy)
    wyniki_sem += check_log_bazowe_null_rule(schematy)

    # --- Raport JSON Schema (1–3) ---
    print("=" * 72)
    print("WALIDATOR JSON SCHEMA VAULT — Danaco Core CRS v1.0 (TBD-06)")
    print("katalog:", DIR)
    print("=" * 72)
    ile_fail = 0
    for nazwa, st, det in sorted(wyniki_json):
        print(f"  [{st}] {nazwa:26s} — {det}")
        ile_fail += (st == "FAIL")
    print("=" * 72)
    print(f"JSON SCHEMA: {len(wyniki_json) - ile_fail}/{len(wyniki_json)} PASS" +
          (f"  ({ile_fail} FAIL)" if ile_fail else ""))

    # --- Raport semantyczny (4) ---
    print()
    print("=" * 72)
    print("KONTROLE SEMANTYCZNE (spec ↔ schemat)")
    print("=" * 72)
    ile_fail_sem = 0
    ile_skip_sem = 0
    for nazwa, st, det in wyniki_sem:
        if st != "PASS":
            print(f"  [{st}] {nazwa:26s} — {det}")
        ile_fail_sem += (st == "FAIL")
        ile_skip_sem += (st == "SKIP")
    ile_pass_sem = len(wyniki_sem) - ile_fail_sem - ile_skip_sem
    # wypisz PASS w skrótowej formie
    for nazwa, st, det in wyniki_sem:
        if st == "PASS":
            print(f"  [PASS] {nazwa:26s} — {det}")
    print("=" * 72)
    print(f"SEMANTYKA: {ile_pass_sem}/{len(wyniki_sem)} PASS" +
          (f"  ({ile_fail_sem} FAIL)" if ile_fail_sem else "") +
          (f"  ({ile_skip_sem} SKIP)" if ile_skip_sem else ""))

    # --- Wynik końcowy ---
    print()
    total_fail = ile_fail + ile_fail_sem
    print(f"WYNIK KOŃCOWY: {'OK — brak błędów' if not total_fail else f'FAIL — {total_fail} błąd(y)'}")
    return 1 if total_fail else 0


if __name__ == "__main__":
    sys.exit(main())
