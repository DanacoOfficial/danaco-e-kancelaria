#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoZarzuty — moduł zarządzania zarzutami zaskarżenia (R3).

Aktywuje się gdy `profil_pisma` jest w PROFILE_ZASKARZENIOWE — wówczas między
Ratio a Draftem operator buduje strukturę zarzutów zgodną z konwencjami
polskiego prawa procesowego (KPK / KPC / PPSA).

TYPY zarzutów per reżim:
- karny:           art. 438 KPK (5 rodzajów: 438 pkt 1–5)
- cywilny:         art. 368 § 1 KPC (4 rodzaje: pkt 1–4)
- administracyjny: art. 174 PPSA (2 rodzaje + 174a PPSA — naruszenie pp)

Wymuszenia (twarde):
- fragment_wyroku            ≥ 50 znaków (cytat z zaskarżonego wyroku/decyzji)
- przepis (KPK/KPC/PPSA)     niepusty, format zgodny z regex
- wplyw_na_wynik             ≥ 100 znaków (dla zarzutów procesowych)
- dowod_lub_argument         niepusty
- Brak duplikatów zarzutów (Levenshtein ≥ 80% → duplikat)

API:
    from danaco_zarzuty.zarzuty import uruchom_zarzuty
    wynik = uruchom_zarzuty(root='/path/to/vault', sygnatura='II K 9999/26')

Workflow w pipeline:
    Ratio → DanacoZarzuty (gdy profil w zaskarżeniowych) → Draft → Audit
"""

from __future__ import annotations
import sys
from pathlib import Path
from datetime import datetime
from typing import Optional

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))
sys.path.insert(0, str(ENGINE_ROOT / 'skrypty'))

from danaco_index.index import DanacoIndex


# ───────────────────────────────────────────────────────────────────────────
# Profile pism aktywujące Zarzuty
# ───────────────────────────────────────────────────────────────────────────

PROFILE_ZASKARZENIOWE = {
    'apelacja', 'kasacja', 'zazalenie',
    'skarga_kasacyjna', 'skarga_wsa',
    'sprzeciw',  # sprzeciw też wymaga zarzutów
}


# ───────────────────────────────────────────────────────────────────────────
# Typy zarzutów per reżim
# ───────────────────────────────────────────────────────────────────────────

TYPY_ZARZUTOW = {
    'karny': {
        'OBRAZA_PRAWA_MATERIALNEGO': {
            'podstawa': 'art. 438 pkt 1 KPK',
            'opis': 'Obraza prawa materialnego w zakresie kwalifikacji prawnej '
                    'czynu lub innej kwestii prawno-materialnej',
            'wymaga_wplywu': False,  # dla mat. wpływ na wynik się domniemywa
        },
        'OBRAZA_PRAWA_PROCESOWEGO': {
            'podstawa': 'art. 438 pkt 2 KPK',
            'opis': 'Obraza przepisów postępowania, jeżeli mogła mieć wpływ na '
                    'treść orzeczenia',
            'wymaga_wplywu': True,
        },
        'BLAD_W_USTALENIACH': {
            'podstawa': 'art. 438 pkt 3 KPK',
            'opis': 'Błąd w ustaleniach faktycznych przyjętych za podstawę '
                    'orzeczenia, jeżeli mógł mieć wpływ na treść tego orzeczenia',
            'wymaga_wplywu': True,
        },
        'RAZACA_NIEWSPOLMIERNOSC': {
            'podstawa': 'art. 438 pkt 4 KPK',
            'opis': 'Rażąca niewspółmierność kary, środka karnego lub środka '
                    'kompensacyjnego',
            'wymaga_wplywu': False,
        },
        'BEZWZGLEDNA_PRZYCZYNA': {
            'podstawa': 'art. 438 pkt 5 KPK + art. 439 KPK',
            'opis': 'Bezwzględna przyczyna odwoławcza (uchyla wyrok niezależnie '
                    'od granic zaskarżenia)',
            'wymaga_wplywu': False,
        },
    },
    'cywilny': {
        'NARUSZENIE_PRAWA_MATERIALNEGO': {
            'podstawa': 'art. 368 § 1 pkt 1 KPC',
            'opis': 'Naruszenie prawa materialnego przez błędną jego wykładnię '
                    'lub niewłaściwe zastosowanie',
            'wymaga_wplywu': False,
        },
        'NARUSZENIE_PRAWA_PROCESOWEGO': {
            'podstawa': 'art. 368 § 1 pkt 2 KPC',
            'opis': 'Naruszenie przepisów postępowania, jeżeli mogło mieć wpływ '
                    'na wynik sprawy',
            'wymaga_wplywu': True,
        },
        'BLAD_W_USTALENIACH': {
            'podstawa': 'art. 368 § 1 pkt 3 KPC',
            'opis': 'Sprzeczność istotnych ustaleń sądu z treścią zebranego '
                    'materiału dowodowego',
            'wymaga_wplywu': True,
        },
        'BLAD_OCENY_DOWODOW': {
            'podstawa': 'art. 368 § 1 pkt 4 KPC',
            'opis': 'Nowe fakty i dowody (gdy nie można było ich wskazać '
                    'w postępowaniu przed sądem I instancji)',
            'wymaga_wplywu': True,
        },
    },
    'administracyjny': {
        'NARUSZENIE_PRAWA_MATERIALNEGO': {
            'podstawa': 'art. 174 pkt 1 PPSA',
            'opis': 'Naruszenie prawa materialnego przez błędną jego wykładnię '
                    'lub niewłaściwe zastosowanie',
            'wymaga_wplywu': False,
        },
        'NARUSZENIE_PRZEPISOW_POSTEPOWANIA': {
            'podstawa': 'art. 174 pkt 2 PPSA',
            'opis': 'Naruszenie przepisów postępowania, jeżeli uchybienie to '
                    'mogło mieć istotny wpływ na wynik sprawy',
            'wymaga_wplywu': True,
        },
    },
    'pracowniczy': {
        'NARUSZENIE_PRAWA_MATERIALNEGO': {
            'podstawa': 'art. 368 § 1 pkt 1 KPC',
            'opis': 'Naruszenie prawa pracy materialnego (KP, ustawy szczególne)',
            'wymaga_wplywu': False,
        },
        'NARUSZENIE_PRAWA_PROCESOWEGO': {
            'podstawa': 'art. 368 § 1 pkt 2 KPC',
            'opis': 'Naruszenie przepisów postępowania w sprawach pracy',
            'wymaga_wplywu': True,
        },
    },
    'ubezpieczeniowy': {
        'NARUSZENIE_PRAWA_MATERIALNEGO': {
            'podstawa': 'art. 368 § 1 pkt 1 KPC',
            'opis': 'Naruszenie prawa ubezpieczeniowego materialnego',
            'wymaga_wplywu': False,
        },
        'NARUSZENIE_PRAWA_PROCESOWEGO': {
            'podstawa': 'art. 368 § 1 pkt 2 KPC',
            'opis': 'Naruszenie przepisów postępowania w sprawach ubezpieczeniowych',
            'wymaga_wplywu': True,
        },
    },
    'podatkowy': {
        'NARUSZENIE_PRAWA_MATERIALNEGO': {
            'podstawa': 'art. 174 pkt 1 PPSA',
            'opis': 'Naruszenie prawa materialnego (Ordynacja podatkowa, '
                    'ustawy podatkowe)',
            'wymaga_wplywu': False,
        },
        'NARUSZENIE_PRZEPISOW_POSTEPOWANIA': {
            'podstawa': 'art. 174 pkt 2 PPSA',
            'opis': 'Naruszenie przepisów postępowania podatkowego (Ordynacja, '
                    'KPA odpowiednio)',
            'wymaga_wplywu': True,
        },
    },
}


# Twarde minimalne długości (do walidacji)
MIN_FRAGMENT_WYROKU = 50
MIN_WPLYW_NA_WYNIK = 100
MIN_DOWOD_LUB_ARGUMENT = 30


class ZarzutyError(RuntimeError):
    """Błąd wymuszenia DanacoZarzuty."""
    pass


# ───────────────────────────────────────────────────────────────────────────
# Walidacja pojedynczego zarzutu
# ───────────────────────────────────────────────────────────────────────────

def _norm_typ(typ: str) -> str:
    """Normalizacja typu zarzutu — UPPER + spacje/myślniki na podkreślenia."""
    return (typ or '').strip().upper().replace(' ', '_').replace('-', '_')


def waliduj_zarzut(zarzut: dict, rezim: str, idx_zarzutu: int = 0) -> list[str]:
    """
    Waliduje pojedynczy zarzut. Zwraca listę błędów (pustą gdy OK).

    Wymagane pola zarzutu:
        - typ                  (np. OBRAZA_PRAWA_MATERIALNEGO)
        - przepis              (np. "art. 286 § 1 KK")
        - fragment_wyroku      (cytat ≥ 50 znaków)
        - wplyw_na_wynik       (≥ 100 znaków, jeśli typ procesowy)
        - dowod_lub_argument   (niepusty)
    """
    problemy = []
    prefiks = f"Zarzut #{idx_zarzutu}"

    typ_kanon = _norm_typ(zarzut.get('typ', ''))
    if not typ_kanon:
        problemy.append(f"{prefiks}: brak typu zarzutu")
        return problemy

    typy_dla_rezimu = TYPY_ZARZUTOW.get(rezim, {})
    if not typy_dla_rezimu:
        problemy.append(
            f"{prefiks}: reżim '{rezim}' nieobsługiwany przez DanacoZarzuty"
        )
        return problemy

    if typ_kanon not in typy_dla_rezimu:
        problemy.append(
            f"{prefiks}: typ '{typ_kanon}' niedopuszczalny w reżimie '{rezim}'. "
            f"Dozwolone: {sorted(typy_dla_rezimu.keys())}"
        )
        return problemy  # bez znanego typu nie da się dalej walidować

    typ_def = typy_dla_rezimu[typ_kanon]

    # Przepis
    przepis = (zarzut.get('przepis') or '').strip()
    if not przepis:
        problemy.append(f"{prefiks}: brak pola 'przepis'")
    elif not _waliduj_format_przepisu(przepis):
        problemy.append(
            f"{prefiks}: przepis '{przepis}' nie ma poprawnego formatu "
            f"(oczekiwane np. 'art. 286 § 1 KK', 'art. 410 KPK')"
        )

    # Fragment wyroku
    fragment = (zarzut.get('fragment_wyroku') or '').strip()
    if len(fragment) < MIN_FRAGMENT_WYROKU:
        problemy.append(
            f"{prefiks}: fragment_wyroku za krótki ({len(fragment)} znaków, "
            f"wymagane ≥ {MIN_FRAGMENT_WYROKU}). Wklej dokładny cytat z "
            f"zaskarżonego wyroku lub uzasadnienia."
        )

    # Wpływ na wynik (tylko dla typów procesowych)
    if typ_def['wymaga_wplywu']:
        wplyw = (zarzut.get('wplyw_na_wynik') or '').strip()
        if len(wplyw) < MIN_WPLYW_NA_WYNIK:
            problemy.append(
                f"{prefiks}: wplyw_na_wynik za krótki ({len(wplyw)} znaków, "
                f"wymagane ≥ {MIN_WPLYW_NA_WYNIK}). "
                f"{typ_def['podstawa']} wymaga wykazania związku przyczynowego "
                f"naruszenia z treścią zaskarżonego rozstrzygnięcia."
            )

    # Dowód lub argument
    dowod = (zarzut.get('dowod_lub_argument') or '').strip()
    if len(dowod) < MIN_DOWOD_LUB_ARGUMENT:
        problemy.append(
            f"{prefiks}: dowod_lub_argument za krótki/pusty ({len(dowod)} "
            f"znaków, wymagane ≥ {MIN_DOWOD_LUB_ARGUMENT}). Wskaż konkretny "
            f"dokument, fragment akt lub argument prawny."
        )

    return problemy


def _waliduj_format_przepisu(przepis: str) -> bool:
    """
    Sprawdza czy przepis ma format 'art. N [§ M] [pkt P] AKT'.

    Akceptowane akty: KK, KPK, KW, KPW, KC, KPC, KPA, OP, PPSA, KP, KRO, EKPC,
    Konstytucja RP, KSH, ustawa o ...
    """
    import re
    # Bardzo elastyczny regex — akceptuje skrót aktu lub pełną nazwę
    # 'art. 286 § 1 KK' / 'art. 410 KPK' / 'art. 438 pkt 2 KPK' /
    # 'art. 174 pkt 1 PPSA' / 'art. 23 KC' / itp.
    pattern = (
        r'^art\.\s*\d+'                # art. N
        r'(?:\s*ust\.\s*\d+\s*\w*)?'    # opcjonalnie ust. M
        r'(?:\s*§\s*\d+\s*\w*)?'        # opcjonalnie § M
        r'(?:\s*pkt\s*\d+\s*\w*)?'      # opcjonalnie pkt P
        r'(?:\s*lit\.\s*\w+)?'          # opcjonalnie lit. X
        r'\s+'                          # spacja
        r'(?:KK|KPK|KW|KPW|KC|KPC|KPA|OP|PPSA|KP|KRO|EKPC|KSH|TFUE|TUE'
        r'|Konstytucja|ustawy?|rozporządzenia)'  # akt
        r'(?:\s+RP)?'                   # opcjonalnie RP
        r'.*$'
    )
    return bool(re.match(pattern, przepis.strip(), re.IGNORECASE))


# ───────────────────────────────────────────────────────────────────────────
# Walidacja całej listy zarzutów
# ───────────────────────────────────────────────────────────────────────────

def _podobienstwo_ratio(a: str, b: str) -> float:
    """SequenceMatcher ratio jako proxy dla Levenshteina (0–1)."""
    import difflib
    return difflib.SequenceMatcher(None, a.lower(), b.lower()).ratio()


def waliduj_liste_zarzutow(zarzuty: list, rezim: str) -> list[str]:
    """Waliduje listę zarzutów + sprawdza duplikaty."""
    problemy = []
    if not zarzuty:
        problemy.append("Brak zarzutów — przy zaskarżeniu wymagany jest ≥1 zarzut.")
        return problemy

    # Walidacja poszczególnych
    for i, z in enumerate(zarzuty, 1):
        problemy.extend(waliduj_zarzut(z, rezim, i))

    # Duplikaty (próg 80% podobieństwa fragment_wyroku + typ)
    for i, z1 in enumerate(zarzuty):
        for j, z2 in enumerate(zarzuty[i+1:], start=i+1):
            if _norm_typ(z1.get('typ', '')) != _norm_typ(z2.get('typ', '')):
                continue  # różny typ = nie duplikat
            f1 = (z1.get('fragment_wyroku') or '').strip()
            f2 = (z2.get('fragment_wyroku') or '').strip()
            if f1 and f2 and _podobienstwo_ratio(f1, f2) >= 0.80:
                problemy.append(
                    f"Zarzuty #{i+1} i #{j+1} są niemal identyczne "
                    f"(>80% podobieństwa cytatu). Zlecz w jeden zarzut."
                )

    return problemy


# ───────────────────────────────────────────────────────────────────────────
# Główne API
# ───────────────────────────────────────────────────────────────────────────

def uruchom_zarzuty(root: str, sygnatura: str,
                     zarzuty: Optional[list] = None,
                     force: bool = False) -> dict:
    """
    Uruchamia walidację zarzutów dla sprawy z `sygnatura`.

    Args:
        root: Root vault.
        sygnatura: Sygnatura sprawy.
        zarzuty: Opcjonalnie lista zarzutów do walidacji. Gdy None — czytane
                 z vault (pole `zarzuty_apelacji`).
        force: Pomiń ostrzeżenia (nie pomaga przy KRYTYCZNYCH).

    Returns:
        dict {ok, znormalizowane_zarzuty, problemy, ...}
    """
    idx = DanacoIndex(root, sygnatura)

    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        raise ZarzutyError("DanacoZarzuty: brak nagłówka. Najpierw DanacoBrief.")

    rezim = (naglowek.get('rezim') or '').lower()

    draft = idx.load('draft_pisma') or {}
    profil = (draft.get('profil_pisma') or '').lower()

    # Sprawdź czy moduł jest aktywny dla tego profilu
    if profil and profil not in PROFILE_ZASKARZENIOWE:
        return {
            'ok': True,
            'aktywny': False,
            'profil': profil,
            'komunikat': (
                f"DanacoZarzuty nie aktywuje się dla profilu '{profil}'. "
                f"Aktywne profile: {sorted(PROFILE_ZASKARZENIOWE)}"
            ),
        }

    # Wczytaj zarzuty z vault gdy nie podane
    if zarzuty is None:
        z_vault = idx.load('zarzuty_apelacji')
        if isinstance(z_vault, dict):
            zarzuty = z_vault.get('lista', [])
        elif isinstance(z_vault, list):
            zarzuty = z_vault
        else:
            zarzuty = []

    problemy = waliduj_liste_zarzutow(zarzuty, rezim)

    # Znormalizuj typy w zarzutach (in-place)
    for z in zarzuty:
        if 'typ' in z:
            z['typ'] = _norm_typ(z['typ'])

    if problemy and not force:
        # Zarzuty z błędami nie zapisujemy (force pominie tę asercję)
        idx.save('zarzuty_apelacji', {
            'lista': zarzuty,
            'liczba': len(zarzuty),
            'problemy': problemy,
            'data_walidacji': datetime.now().isoformat(),
        })
        raise ZarzutyError(
            f"DanacoZarzuty: {len(problemy)} błędów walidacji:\n  - "
            + "\n  - ".join(problemy)
        )

    # Zapisz zwalidowaną listę do vault
    idx.save('zarzuty_apelacji', {
        'lista': zarzuty,
        'liczba': len(zarzuty),
        'data_walidacji': datetime.now().isoformat(),
        'rezim': rezim,
        'profil': profil,
    })

    # Klasyfikuj zarzuty (procesowe vs materialne) — przyda się R8
    typy_dla_rezimu = TYPY_ZARZUTOW.get(rezim, {})
    materialne = sum(1 for z in zarzuty
                     if not typy_dla_rezimu.get(_norm_typ(z.get('typ', '')), {}).get('wymaga_wplywu', False))
    procesowe = len(zarzuty) - materialne

    return {
        'ok': True,
        'aktywny': True,
        'sygnatura': sygnatura,
        'rezim': rezim,
        'profil': profil,
        'liczba_zarzutow': len(zarzuty),
        'liczba_materialnych': materialne,
        'liczba_procesowych': procesowe,
        'problemy': problemy if force else [],
        'force_uzyty': force,
        'komunikat': (
            f"DanacoZarzuty OK — {len(zarzuty)} zarzutów dla "
            f"{profil}+{rezim} ({materialne} mat. / {procesowe} proc.)"
        ),
    }


def cli():
    import argparse
    import json
    ap = argparse.ArgumentParser(description='DanacoZarzuty — walidator zarzutów')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    ap.add_argument('--zarzuty-json', help='Plik JSON z listą zarzutów')
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()

    zarzuty = None
    if args.zarzuty_json:
        zarzuty = json.loads(Path(args.zarzuty_json).read_text(encoding='utf-8'))

    try:
        wynik = uruchom_zarzuty(args.root, args.sygnatura, zarzuty=zarzuty,
                                  force=args.force)
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
    except ZarzutyError as e:
        print(f"BŁĄD: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    cli()
