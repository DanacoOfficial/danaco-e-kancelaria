#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoRegenerator — auto-regeneracja artefaktów ubocznych po każdej zmianie vault.

Wymóg specyfikacji v8.2.1 (`_legacy_v8.2.1/moduly/persystencja-dyskowa.md`):
> Regeneracja cicha — operator nie jest informowany.

Po każdym `idx.save()` na komponencie operacyjnym (dokumenty, os_chronologiczna,
subsumpcje, draft_pisma, audit_wynik, ...) DanacoIndex automatycznie wywołuje
ten moduł, który silently regeneruje cztery artefakty:

  1. **dashboard.html** — interaktywna mapa sprawy (HTML w przeglądarce)
     Generator: skrypty/generator_dashboard.py (legacy v8.2.1, działa na A2)
  
  2. **MAPA_AKT.md** — mapa akt (markdown, esencja sprawy)
     Generator: natywny A2 (ta funkcja niżej)
  
  3. **KARTA_KONTROLNA.md** — karta kontrolna teczki
     Generator: natywny A2 (ta funkcja niżej)

Komponenty meta (znacznik_czasu, etap, numer_punktu_kontrolnego) NIE wyzwalają
regeneracji — to tylko bookkeeping.
"""

import json
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from typing import Optional

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'skrypty'))
from persystencja import build_folder_name  # noqa: E402


# Komponenty vault które wyzwalają regenerację mapy akt + karty kontrolnej.
# Każda z nich oznacza operacyjną zmianę w stanie sprawy.
TRIGGER_COMPONENTS = frozenset({
    # DanacoBrief — zmiana parametrów sprawy
    'naglowek_sprawy',
    
    # DanacoCompas — nowy/zmieniony dokument lub czynność procesowa
    'dokumenty',
    'os_chronologiczna',
    'rejestr_niespojnosci',
    'macierz_twardych_danych',
    
    # DanacoRatio — analiza prawna
    'subsumpcje',
    'rejestr_argumentow',
    'macierz_ryzyka',
    'sciezki_wygrywajace',
    'rekomendacja_strategiczna',
    'strategia_zatwierdzona',
    'wzmocnienia',
    'material_do_pisma',
    
    # DanacoDraft — nowe pismo
    'draft_pisma',
    
    # DanacoAudit — wynik audytu
    'audit_wynik',
    'lista_kontrolna',
    
    # META etapu — zmiana etapu/punktu kontrolnego jest operacyjnie znacząca
    # (np. po Audit-cie etap przechodzi na AUDIT_OK → GOTOWE — karta musi to odzwierciedlić)
    '_meta_etap',
    '_meta_numer_punktu_kontrolnego',
})

# Komponenty NIE wyzwalające regeneracji (metadane techniczne).
# Lista dla dokumentacji — domyślnie wszystko spoza TRIGGER_COMPONENTS jest pomijane.
META_COMPONENTS = frozenset({
    '_meta_etap',
    '_meta_numer_punktu_kontrolnego',
    '_meta_znacznik_czasu',
    '_meta_blokady_aktywne',
    'kontrola4_wstepna',
    'profil_pisma_uzyty',
    'sciezka_docx',
})


def is_trigger(component: str) -> bool:
    """Czy zapis tego komponentu wyzwala regenerację artefaktów."""
    return component in TRIGGER_COMPONENTS


def _znajdz_skrypty() -> Optional[Path]:
    """Lokalizuje katalog ze skryptami legacy generatorów — ścieżki względne (portable)."""
    kandydaci = [
        # Pierwszy: względna ścieżka (portable, działa po unzip do dowolnego katalogu)
        Path(__file__).resolve().parent.parent / 'skrypty',
        # Fallback: instalacja standardowa Anthropic
        Path('/mnt/skills/user/danaco-core-crs/danaco-lexai-pro/skrypty'),
    ]
    for k in kandydaci:
        if k.exists() and (k / 'generator_dashboard.py').exists():
            return k
    return None


def _vault_path(root: str, sygnatura: str) -> Optional[Path]:
    """Lokalizacja pliku stan_sprawy.json dla danej sygnatury."""
    sciezka = Path(root) / build_folder_name(sygnatura) / 'stan_sprawy.json'
    return sciezka if sciezka.exists() else None


def _wczytaj_vault(root: str, sygnatura: str) -> Optional[dict]:
    p = _vault_path(root, sygnatura)
    if p is None:
        return None
    try:
        return json.loads(p.read_text(encoding='utf-8'))
    except Exception:
        return None


def regeneruj_mape_akt(root: str, sygnatura: str, silent: bool = True) -> bool:
    """
    Wywołuje generator_dashboard.py — produkuje dashboard.html (interaktywna
    mapa sprawy z pełną substancją prawną) oraz MAPA_AKT.md (markdown).
    """
    skrypty = _znajdz_skrypty()
    if skrypty is None:
        return False
    
    # 1. dashboard.html przez legacy generator (działa)
    try:
        kwargs = {'capture_output': True} if silent else {}
        wynik = subprocess.run(
            [sys.executable, str(skrypty / 'generator_dashboard.py'),
             '--root', str(root), '--sygnatura', sygnatura],
            timeout=10,
            **kwargs,
        )
        dashboard_ok = (wynik.returncode == 0)
    except Exception:
        dashboard_ok = False
    
    # 2. MAPA_AKT.md — natywny generator A2
    md_ok = _generuj_mape_akt_md(root, sygnatura)
    
    return dashboard_ok or md_ok


def _tekst_faktow(fakty) -> str:
    """kluczowe_fakty jako tekst: Intake i Compas zapisują listę, starsze wpisy napis."""
    if isinstance(fakty, (list, tuple)):
        return '; '.join(str(f) for f in fakty if f)
    return str(fakty or '')


def _generuj_mape_akt_md(root: str, sygnatura: str) -> bool:
    """
    Natywny generator MAPA_AKT.md — esencja stanu akt sprawy w markdownie.
    Zapisywany w katalogu sprawy obok stan_sprawy.json.
    """
    vault = _wczytaj_vault(root, sygnatura)
    if vault is None:
        return False
    
    sciezka = Path(root) / build_folder_name(sygnatura) / 'MAPA_AKT.md'
    
    naglowek = vault.get('naglowek_sprawy', {})
    dok = vault.get('dokumenty', {})
    chrono = vault.get('os_chronologiczna', {})
    nspj = vault.get('rejestr_niespojnosci', {})
    
    lines = [
        f"# MAPA AKT SPRAWY {sygnatura}",
        "",
        f"_Wygenerowano automatycznie przez DanacoRegenerator: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}_",
        "",
        "## Nagłówek sprawy",
        "",
        f"- **Sygnatura:** {naglowek.get('sygnatura', sygnatura)}",
        f"- **Reżim:** {naglowek.get('rezim', vault.get('rezim', 'NIEUSTALONE'))}",
        f"- **Rola strony:** {naglowek.get('rola_strony', 'NIEUSTALONE')}",
        f"- **Cel procesowy:** {naglowek.get('cel_procesowy', 'NIEUSTALONE')}",
        f"- **Sąd / organ:** {naglowek.get('sad_organ', 'NIEUSTALONE')}",
        f"- **Tryb pracy:** {naglowek.get('tryb_pracy', 'NIEUSTALONE')}",
        f"- **Akt / czyn:** {naglowek.get('akt_czyn', 'NIEUSTALONE')}",
        f"- **Etap:** {vault.get('etap', 'NIEUSTALONE')}",
        "",
        f"## Dokumenty w aktach ({dok.get('liczba', 0)} pozycji)",
        "",
    ]
    
    if dok.get('lista'):
        lines.append("| ID | Nazwa | Rola | Kluczowe fakty |")
        lines.append("|---|---|---|---|")
        for d in dok['lista']:
            fakty = _tekst_faktow(d.get('kluczowe_fakty'))[:120].replace('|', '\\|').replace('\n', ' ')
            lines.append(
                f"| {d.get('doc_id', '?')} | {d.get('nazwa', '?')} | "
                f"{d.get('rola', '?')} | {fakty} |"
            )
        lines.append("")
        lines.append(
            f"_Statystyki: RDZEŃ {dok.get('liczba_rdzen', 0)}, "
            f"TŁO {dok.get('liczba_tlo', 0)}_"
        )
    else:
        lines.append("_Brak dokumentów w aktach._")
    
    lines.append("")
    lines.append("## Oś chronologiczna")
    lines.append("")
    if chrono.get('zdarzenia'):
        for z in chrono['zdarzenia']:
            data = z.get('data', '?')
            zdarzenie = z.get('zdarzenie', z.get('opis', '?'))
            lines.append(f"- **{data}** — {zdarzenie}")
    else:
        lines.append("_Oś chronologiczna nie została zbudowana._")
    
    lines.append("")
    lines.append("## Rejestr niespójności")
    lines.append("")
    if nspj.get('lista'):
        for n in nspj['lista']:
            opis = n.get('opis', '?')
            lines.append(f"- {opis}")
    else:
        lines.append("_Brak zarejestrowanych niespójności._")
    
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append(
        f"_Plik regenerowany automatycznie po każdej zmianie operacyjnej "
        f"(nowy dokument, czynność procesowa, pismo). "
        f"Punkt kontrolny: {vault.get('numer_punktu_kontrolnego', '?')}._"
    )
    
    try:
        sciezka.write_text('\n'.join(lines), encoding='utf-8')
        return True
    except Exception:
        return False


def regeneruj_karte_kontrolna(root: str, sygnatura: str, silent: bool = True) -> bool:
    """
    Natywny generator KARTA_KONTROLNA.md — checklist stanu teczki sprawy.
    
    Sprawdza kompletność: dokumenty, subsumpcje, argumenty, ryzyka, PVP,
    rekomendacja, draft pisma, audyt. Zapisuje markdown obok stan_sprawy.json.
    """
    vault = _wczytaj_vault(root, sygnatura)
    if vault is None:
        return False
    
    sciezka = Path(root) / build_folder_name(sygnatura) / 'KARTA_KONTROLNA.md'
    
    # Punkty checklisty — co musi być w teczce sprawy gotowej
    naglowek = vault.get('naglowek_sprawy', {})
    dok = vault.get('dokumenty', {})
    sub = vault.get('subsumpcje', {})
    arg = vault.get('rejestr_argumentow', {})
    ryz = vault.get('macierz_ryzyka', {})
    pvp = vault.get('sciezki_wygrywajace', {})
    rek = vault.get('rekomendacja_strategiczna', {})
    wzm = vault.get('wzmocnienia', {})
    draft = vault.get('draft_pisma', {})
    audit = vault.get('audit_wynik', {})
    
    def check(warunek: bool, opis: str) -> str:
        return f"- [{'x' if warunek else ' '}] {opis}"
    
    lines = [
        f"# KARTA KONTROLNA TECZKI {sygnatura}",
        "",
        f"_Wygenerowano: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}_",
        f"_Etap: {vault.get('etap', 'NIEUSTALONE')} (punkt kontrolny {vault.get('numer_punktu_kontrolnego', '?')}/5)_",
        "",
        "## 1. Brief — wywiad o sprawie",
        check(bool(naglowek.get('sygnatura')), "Sygnatura zapisana"),
        check(bool(naglowek.get('rezim')), f"Reżim określony ({naglowek.get('rezim', '?')})"),
        check(bool(naglowek.get('rola_strony')), f"Rola strony ({naglowek.get('rola_strony', '?')})"),
        check(len(naglowek.get('cel_procesowy', '') or '') >= 15, "Cel procesowy szczegółowy"),
        check(bool(naglowek.get('tryb_pracy')), f"Tryb pracy ({naglowek.get('tryb_pracy', '?')})"),
        "",
        "## 2. Compas — mapowanie akt",
        check(dok.get('liczba', 0) >= 1, f"Dokumenty zinwentaryzowane ({dok.get('liczba', 0)})"),
        check(dok.get('liczba_rdzen', 0) >= 1, f"Co najmniej 1 dokument RDZEŃ ({dok.get('liczba_rdzen', 0)})"),
        check(dok.get('liczba', 0) >= 2, "Co najmniej 2 dokumenty (zaleca się więcej dla pełnej analizy)"),
        "",
        "## 3. Ratio — analiza prawna",
        check(sub.get('liczba', 0) >= 1, f"Subsumpcje przeprowadzone ({sub.get('liczba', 0)})"),
        check(arg.get('liczba', 0) >= 3, f"Rejestr argumentów min. 3 ({arg.get('liczba', 0)})"),
        check(ryz.get('liczba', 0) >= 3, f"Macierz ryzyka min. 3 ({ryz.get('liczba', 0)})"),
        check(bool(pvp.get('warianty')), "PVP A/B/C wypracowane"),
        check(bool(rek.get('wybrany_wariant')), f"Rekomendacja strategiczna ({rek.get('wybrany_wariant', '?')})"),
        check(wzm.get('liczba', 0) >= 1, f"Wzmocnienia LEX ({wzm.get('liczba', 0)} - w tym auto: {wzm.get('auto_z_lex', 0)})"),
        "",
        "## 4. Draft — pismo procesowe",
        check(bool(draft.get('profil_pisma')), f"Profil pisma ustalony ({draft.get('profil_pisma', '?')})"),
        check(bool(draft.get('komparycja')), "Komparycja kompletna"),
        check(bool(draft.get('petitum')), f"Petitum sformułowane ({len(draft.get('petitum', []) or [])} pozycji)"),
        check(len(draft.get('uzasadnienie', []) or []) >= 3, f"Uzasadnienie ≥ 3 sekcje ({len(draft.get('uzasadnienie', []) or [])})"),
        "",
        "## 5. Audit — kontrole jakości",
    ]
    
    if audit:
        # Struktura: audit_wynik = {gate0: {ok, gate}, gate1: {ok, gate, uwaga}, ..., lista_kontrolna: {wyniki, pass, fail, liczba_punktow}, ostateczna_zgodnosc: bool}
        for nazwa in ['gate0', 'gate1', 'gate2', 'gate3', 'gate4', 'gate5']:
            opis_gate = {
                'gate0': 'Gate 0 — REŻIM (KRYTYCZNA)',
                'gate1': 'Gate 1 — DOPUSZCZALNOŚĆ (KRYTYCZNA)',
                'gate2': 'Gate 2 — KOMPLETNOŚĆ',
                'gate3': 'Gate 3 — JAKOŚĆ MERYTORYCZNA',
                'gate4': 'Gate 4 — STANDARDY PISMA',
                'gate5': 'Gate 5 — ZARZUTY APELACYJNE',
            }[nazwa]
            gate_dict = audit.get(nazwa, {})
            # Gate 5 może w ogóle nie istnieć (gdy operator pominął R3 dla
            # niezaskarżeniowego profilu) — wtedy traktujemy jako OK (nieaktywne)
            if not gate_dict and nazwa == 'gate5':
                continue
            gate_ok = gate_dict.get('ok', False) if isinstance(gate_dict, dict) else bool(gate_dict)
            lines.append(check(gate_ok, opis_gate))
        # Lista kontrolna: pass/15
        lk = audit.get('lista_kontrolna', {})
        liczba_pass = lk.get('pass', 0) if isinstance(lk, dict) else 0
        liczba_pkt = lk.get('liczba_punktow', 15) if isinstance(lk, dict) else 15
        lines.append(check(liczba_pass >= liczba_pkt, f"Lista kontrolna {liczba_pass}/{liczba_pkt}"))
        aktualny = audit.get('aktualny', True) is not False
        lines.append(check(bool(audit.get('ostateczna_zgodnosc', False)) and aktualny,
                            "**Ostateczna zgodność — pismo gotowe do złożenia**"))
        if not aktualny:
            lines.append(f"- [ ] Audyt nieaktualny: po audycie zmieniono "
                         f"`{audit.get('uniewazniony_przez', '?')}` — wymagany ponowny DanacoAudit")
    else:
        lines.append("- [ ] Audit nie został przeprowadzony")
    
    # Liczbowe podsumowanie
    lines.extend([
        "",
        "## Stan ogólny teczki",
        "",
        f"- Punkt kontrolny: **{vault.get('numer_punktu_kontrolnego', 0)}/5**",
        f"- Etap: **{vault.get('etap', 'NIEUSTALONE')}**",
        f"- Ostatnia zmiana: {vault.get('znacznik_czasu', '?')[:19]}",
        "",
        "---",
        "",
        "_Karta kontrolna regenerowana automatycznie po każdej zmianie operacyjnej w teczce sprawy._",
    ])
    
    try:
        sciezka.write_text('\n'.join(lines), encoding='utf-8')
        return True
    except Exception:
        return False


def regeneruj_wszystko(root: str, sygnatura: str, silent: bool = True) -> dict:
    """
    Cicha regeneracja obu artefaktów: mapy akt + karty kontrolnej.
    
    Wywołana po każdym save() trigger-komponentu w DanacoIndex.
    
    Returns:
        Dict {mapa: bool, karta: bool} — status każdego z generatorów.
    """
    wynik = {}
    for nazwa, generator in (('mapa', regeneruj_mape_akt), ('karta', regeneruj_karte_kontrolna)):
        try:
            wynik[nazwa] = generator(root, sygnatura, silent)
        except Exception as e:
            # Błąd jednego artefaktu nie zatrzymuje drugiego; ślad w stderr.
            print(f"[DanacoIndex] regeneracja {nazwa} nieudana: {type(e).__name__}: {e}", file=sys.stderr)
            wynik[nazwa] = False
    return wynik


if __name__ == '__main__':
    # CLI do testowania
    import argparse
    ap = argparse.ArgumentParser(description='DanacoRegenerator — ręczne uruchomienie')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    ap.add_argument('--co', choices=['mapa', 'karta', 'wszystko'], default='wszystko')
    ap.add_argument('--verbose', action='store_true')
    args = ap.parse_args()
    
    silent = not args.verbose
    if args.co == 'mapa':
        ok = regeneruj_mape_akt(args.root, args.sygnatura, silent)
        print(f"{'✓' if ok else '✗'} Mapa akt")
    elif args.co == 'karta':
        ok = regeneruj_karte_kontrolna(args.root, args.sygnatura, silent)
        print(f"{'✓' if ok else '✗'} Karta kontrolna")
    else:
        wynik = regeneruj_wszystko(args.root, args.sygnatura, silent)
        print(f"{'✓' if wynik['mapa'] else '✗'} Mapa akt")
        print(f"{'✓' if wynik['karta'] else '✗'} Karta kontrolna")
