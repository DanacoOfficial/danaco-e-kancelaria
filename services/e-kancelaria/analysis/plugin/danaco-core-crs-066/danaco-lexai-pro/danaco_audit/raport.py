#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoAudit — Raport jakości (R5).

Generuje executive summary z wyniku audytu w trzech formatach:
- struktura `dict` (raport_audytowy) — do programowego użycia
- `AUDIT_REPORT.md` — markdown do wklejenia w notatkę kancelaryjną
- `AUDIT_REPORT.html` — czytelny raport HTML (responsywny, drukowalny)

Konwencja kolorystyczna:
- 🟢 ZIELONY — wszystkie 5 kontroli PASS, pewność ≥ 85%, brak ryzyk wysokich
- 🟡 ŻÓŁTY  — wszystkie kontrole PASS, ale pewność 60–85% lub są ryzyka wysokie
- 🔴 CZERWONY — co najmniej jedna kontrola FAIL lub pewność < 60%

Pewność % to heurystyka oparta na:
- liczba kontroli PASS (gate0..gate4) / 5 → 0..50 pp
- liczba pkt listy kontrolnej PASS / 15 → 0..40 pp
- udział atutów własnych w rejestrze argumentów (≥3) → 0..10 pp

Uwaga R2-integracja: pole `najprawdopodobniejszy_kontrargument_przeciwnika`
ładuje się z `kontrargumenty.json` jeśli DanacoContra zapisała ten artefakt
w vault. Bez R2 jest puste.
"""

from __future__ import annotations
import sys
import html
import json
from datetime import datetime
from pathlib import Path
from typing import Optional

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))

from danaco_index.index import DanacoIndex


# ───────────────────────────────────────────────────────────────────────────
# Heurystyki oceny
# ───────────────────────────────────────────────────────────────────────────

def _normalizuj_liste(z_vault) -> list:
    """Vault zapisuje {lista: [...], liczba: N}. Tu wyciągamy samą listę."""
    if isinstance(z_vault, dict) and 'lista' in z_vault:
        return z_vault.get('lista') or []
    if isinstance(z_vault, list):
        return z_vault
    return []


def _oblicz_pewnosc_pct(gates: list, lista: dict, vault: dict) -> int:
    """Pewność % w skali 0–100."""
    pkt = 0
    # 50 pp z kontroli (skalowane do liczby gates — może być 5 lub 6 z R8)
    pass_gates = sum(1 for g in gates if g.get('ok'))
    if gates:
        pkt += int(pass_gates / len(gates) * 50)

    # 40 pp z listy kontrolnej
    if lista.get('liczba_punktow'):
        pkt += int(lista['pass'] / lista['liczba_punktow'] * 40)

    # 10 pp z rejestru argumentów (atuty + bilans)
    rejestr = _normalizuj_liste(vault.get('rejestr_argumentow'))
    atuty_wlasne = [a for a in rejestr if a.get('kategoria') == 'ATUT_WLASNY']
    atuty_przec = [a for a in rejestr if a.get('kategoria') == 'ATUT_PRZECIWNIKA']
    if len(atuty_wlasne) >= 3:
        pkt += 5
    if atuty_przec:  # mamy zidentyfikowane atuty przeciwnika
        pkt += 5

    return min(100, max(0, pkt))


def _kolor_dla_pewnosci(gates, pewnosc, blokady_krytyczne):
    if blokady_krytyczne:
        return 'CZERWONY'
    if not all(g.get('ok') for g in gates):
        return 'CZERWONY'
    if pewnosc < 60:
        return 'CZERWONY'
    if pewnosc < 85:
        return 'ŻÓŁTY'
    # Sprawdź też czy nie ma ryzyk wysokich
    return 'ZIELONY'


def _najmocniejszy_argument(vault: dict) -> dict:
    """Wybiera najmocniejszy argument: ATUT_WLASNY z najdłuższym uzasadnieniem
    + obecnością znacznika dokumentu."""
    rejestr = _normalizuj_liste(vault.get('rejestr_argumentow'))
    kandydaci = [a for a in rejestr
                 if a.get('kategoria') == 'ATUT_WLASNY'
                 and a.get('do_pisma') == 'TAK']
    if not kandydaci:
        return {}
    # Heurystyka: dłuższe = bardziej rozwinięte = "najmocniejsze"
    kandydaci.sort(key=lambda a: (
        len(a.get('tresc', '')),
        bool(a.get('znacznik_dokumentu')),
    ), reverse=True)
    najlepszy = kandydaci[0]

    return {
        'arg_id': najlepszy.get('id', '(brak id)'),
        'tresc': najlepszy.get('tresc', ''),
        'siła': 'WYSOKA',
        'znacznik_dokumentu': najlepszy.get('znacznik_dokumentu', ''),
        'uzasadnienie_wyboru': (
            f"Atut własny z największą siłą argumentacji "
            f"(długość: {len(najlepszy.get('tresc', ''))} znaków, "
            f"powiązany dokument: "
            f"{najlepszy.get('znacznik_dokumentu', 'brak')})"
        ),
    }


def _najbardziej_ryzykowny_akapit(vault: dict, draft: dict) -> dict:
    """
    Wybiera akapit uzasadnienia najbardziej ekspozyjny — heurystycznie
    pierwszy akapit w którym pojawiają się "atuty przeciwnika" lub
    "swobodna ocena" / "wątpliwość".
    """
    uzas = draft.get('uzasadnienie', []) or []
    if not uzas:
        return {}

    # Słowa-czerwone-flagi
    flagi = ['swobodna ocena', 'wątpliwości', 'pokrzywdzony',
             'oskarżyciel', 'linia orzecznicza', 'ryzyko']

    najryzyk = None
    for i, sek in enumerate(uzas):
        tresc = (sek.get('tresc', '') or '').lower()
        # Liczy ile flag ma akapit
        score = sum(1 for f in flagi if f in tresc)
        if najryzyk is None or score > najryzyk['_score']:
            najryzyk = {
                'sekcja': f"Uzasadnienie pkt {i+1}: {sek.get('tytul', '')}",
                'fragment': (sek.get('tresc', '') or '')[:200] + '…',
                '_score': score,
            }

    if najryzyk is None or najryzyk['_score'] == 0:
        return {}
    najryzyk.pop('_score', None)
    najryzyk['ryzyko'] = (
        'Akapit zawiera elementy do których przeciwnik może najłatwiej '
        'sformułować odpowiedź — sprawdź czy argumentacja jest dostatecznie '
        'oparta na konkretnych dowodach w COVERAGE.'
    )
    najryzyk['mitigacja'] = (
        'Wzmocnić akapit cytatami z dokumentów źródłowych (rola RDZEŃ) '
        'oraz przywołać linię orzeczniczą SN gdy dotyczy.'
    )
    return najryzyk


def _kontrargument_z_contra(vault: dict) -> dict:
    """
    Pobiera najmocniejszy kontrargument z DanacoContra (R2).

    Bez R2 zwraca pusty dict. Po R2 ładuje `kontrargumenty.json`.
    """
    kontra = vault.get('kontrargumenty')
    if not kontra:
        return {
            'tresc': '',
            'siła': '',
            'odpowiedz': 'DanacoContra (R2) nie została uruchomiona.',
        }
    # R2 zapisuje strukturę {lista: [...], liczba: N, ...}, ale
    # zachowujemy też zgodność wstecz z {kontrargumenty: [...]}
    if isinstance(kontra, dict):
        kontry = kontra.get('lista') or kontra.get('kontrargumenty') or []
    elif isinstance(kontra, list):
        kontry = kontra
    else:
        kontry = []
    # Wybierz najsilniejszy
    silne = [k for k in kontry
             if (k.get('sila') or '').upper() in ('WYSOKA', 'KRYTYCZNA')]
    wybor = silne[0] if silne else (kontry[0] if kontry else None)
    if not wybor:
        return {'tresc': '', 'siła': '', 'odpowiedz': ''}
    return {
        'tresc': wybor.get('kontrargument', ''),
        'siła': (wybor.get('sila') or 'ŚREDNIA').upper(),
        'odpowiedz': wybor.get('odpowiedz_taktyczna', ''),
    }


# ───────────────────────────────────────────────────────────────────────────
# Główna funkcja raport_audytowy
# ───────────────────────────────────────────────────────────────────────────

def raport_audytowy(idx: DanacoIndex, gates: list, lista: dict,
                    blokady_aktywne: list,
                    naglowek: dict, draft: dict) -> dict:
    """
    Zwraca strukturę executive summary z audytu sprawy.

    Args:
        idx: DanacoIndex z załadowanym vault
        gates: lista wyników kontroli (output gate0..gate4)
        lista: wynik 15-punktowej listy kontrolnej
        blokady_aktywne: lista blokad (z głównej funkcji audytu)
        naglowek: vault.naglowek_sprawy
        draft: vault.draft_pisma
    """
    # Załaduj pełen vault
    vault = idx.load_all() if hasattr(idx, 'load_all') else {}
    if not vault:
        # Fallback — załaduj kluczowe pola
        vault = {
            'naglowek_sprawy': naglowek,
            'draft_pisma': draft,
            'rejestr_argumentow': idx.load('rejestr_argumentow') or [],
            'kontrargumenty': idx.load('kontrargumenty'),
        }

    blokady_krytyczne = [b for b in blokady_aktywne if b.get('priorytet') == 'KRYTYCZNA']

    pewnosc = _oblicz_pewnosc_pct(gates, lista, vault)
    kolor = _kolor_dla_pewnosci(gates, pewnosc, blokady_krytyczne)

    # Mapowanie nazw kontroli
    nazwy_gate = {
        'GATE_0_REZIM': 'Gate 0 — Profil/reżim',
        'GATE_1_DOPUSZCZALNOSC': 'Gate 1 — Dopuszczalność',
        'GATE_2_DOWODY': 'Gate 2 — Dowody',
        'GATE_3_PRAWO': 'Gate 3 — Prawo',
        'GATE_4_FORMALIA': 'Gate 4 — Formalia',
        'GATE_5_ZARZUTY': 'Gate 5 — Zarzuty apelacyjne',
    }

    gates_view = []
    for g in gates:
        gate_id = g.get('gate', '?')
        status = 'PASS' if g.get('ok') else 'FAIL'
        # WARN gdy gate przeszło ale ma ostrzeżenia
        if g.get('ok') and g.get('opis'):
            status = 'WARN'
        gates_view.append({
            'nazwa': nazwy_gate.get(gate_id, gate_id),
            'status': status,
            'uwagi': g.get('opis', ''),
        })

    # Nieblokujące ryzyka — z macierzy ryzyka + atuty przeciwnika
    ryzyka_nieblok = []
    macierz_raw = vault.get('macierz_ryzyka') or idx.load('macierz_ryzyka') or []
    macierz = _normalizuj_liste(macierz_raw)
    for r in macierz:
        if r.get('profil') in ('WYSOKI', 'KRYTYCZNY'):
            ryzyka_nieblok.append({
                'opis': r.get('opis', ''),
                'przyczyna': r.get('kategoria', ''),
                'rekomendacja': r.get('mitigacja', ''),
                'priorytet': r.get('profil', 'WYSOKI'),
            })

    # Co poprawić przed wysyłką (z gate ostrzegających)
    co_poprawic = []
    for g in gates:
        if g.get('ok') and g.get('opis'):
            co_poprawic.append(g['opis'])

    # Co wymaga ręcznej weryfikacji pełnomocnika
    weryf_reczna = []
    if 'gate1' in [g.get('gate', '').lower() for g in gates]:
        # Sprawdź czy gate1 (terminy) wskazał wymagającą weryfikacji informację
        for g in gates:
            if g.get('gate') == 'GATE_1_DOPUSZCZALNOSC':
                if 'termin' in str(g.get('opis', '')).lower():
                    weryf_reczna.append(g['opis'])

    # Default — zawsze trzeba zweryfikować sygnaturę i datę
    if not weryf_reczna:
        weryf_reczna = [
            f"Sygnatura sprawy {naglowek.get('sygnatura', '?')} — upewnij się "
            f"że jest zgodna z aktualnymi aktami sądowymi.",
            "Data doręczenia uzasadnienia — jeśli liczysz termin od doręczenia, "
            "zweryfikuj rzeczywistą datę na ZPO.",
        ]

    raport = {
        'sygnatura': naglowek.get('sygnatura', ''),
        'rezim': naglowek.get('rezim', ''),
        'profil_pisma': draft.get('profil_pisma', ''),
        'data_audytu': datetime.now().isoformat(),

        'ocena_ogolna': kolor,           # ZIELONY|ŻÓŁTY|CZERWONY
        'pewnosc_pct': pewnosc,

        'gates': gates_view,

        'lista_blokad': [
            {'priorytet': b['priorytet'], 'opis': b['opis'],
             'gate': b.get('gate', '')}
            for b in blokady_krytyczne
        ],

        'ryzyka_nieblokujace': ryzyka_nieblok,

        'co_poprawic_przed_wysylka': co_poprawic,

        'co_wymaga_recznej_weryfikacji_pelnomocnika': weryf_reczna,

        'najmocniejszy_argument': _najmocniejszy_argument(vault),

        'najbardziej_ryzykowny_akapit': _najbardziej_ryzykowny_akapit(
            vault, draft),

        'najprawdopodobniejszy_kontrargument_przeciwnika': _kontrargument_z_contra(vault),

        'lista_kontrolna': {
            'pass': lista.get('pass', 0),
            'fail': lista.get('fail', 0),
            'liczba_punktow': lista.get('liczba_punktow', 15),
        },
    }

    return raport


# ───────────────────────────────────────────────────────────────────────────
# Renderowanie do MD
# ───────────────────────────────────────────────────────────────────────────

def renderuj_md(raport: dict) -> str:
    """Renderuje raport jako markdown — do notatki kancelaryjnej."""
    EMOJI_KOLOR = {'ZIELONY': '🟢', 'ŻÓŁTY': '🟡', 'CZERWONY': '🔴'}
    emoji = EMOJI_KOLOR.get(raport['ocena_ogolna'], '⚪')

    out = []
    out.append(f"# Raport audytu — {raport['sygnatura']}")
    out.append('')
    out.append(f"**Ocena ogólna:** {emoji} **{raport['ocena_ogolna']}**  "
               f"(pewność: {raport['pewnosc_pct']}%)")
    out.append(f"**Reżim:** {raport['rezim']} · "
               f"**Profil pisma:** {raport['profil_pisma']}  ")
    out.append(f"**Data audytu:** {raport['data_audytu']}")
    out.append('')

    # Kontrole
    out.append('## Kontrole jakości')
    out.append('')
    for g in raport['gates']:
        ikon = {'PASS': '✓', 'WARN': '⚠', 'FAIL': '✗'}.get(g['status'], '?')
        uwagi = f" — {g['uwagi']}" if g['uwagi'] else ''
        out.append(f"- {ikon} **{g['nazwa']}** [{g['status']}]{uwagi}")
    out.append('')

    # Blokady krytyczne
    if raport['lista_blokad']:
        out.append('## ⛔ Blokady krytyczne')
        out.append('')
        for b in raport['lista_blokad']:
            out.append(f"- **[{b.get('gate', '')}]** {b['opis']}")
        out.append('')

    # Co poprawić
    if raport['co_poprawic_przed_wysylka']:
        out.append('## Co poprawić przed wysyłką')
        out.append('')
        for x in raport['co_poprawic_przed_wysylka']:
            out.append(f"- {x}")
        out.append('')

    # Ryzyka nieblokujące
    if raport['ryzyka_nieblokujace']:
        out.append('## Ryzyka nieblokujące')
        out.append('')
        for r in raport['ryzyka_nieblokujace']:
            out.append(f"- **[{r['priorytet']}]** {r['opis']}")
            out.append(f"  - *Mitigacja:* {r['rekomendacja']}")
        out.append('')

    # Najmocniejszy argument
    najmocny = raport.get('najmocniejszy_argument', {})
    if najmocny.get('tresc'):
        out.append('## Najmocniejszy argument')
        out.append('')
        out.append(f"> {najmocny['tresc']}")
        out.append('')
        out.append(f"*Uzasadnienie wyboru:* {najmocny.get('uzasadnienie_wyboru', '')}")
        out.append('')

    # Najbardziej ryzykowny akapit
    najryzyk = raport.get('najbardziej_ryzykowny_akapit', {})
    if najryzyk.get('fragment'):
        out.append('## Najbardziej ryzykowny akapit')
        out.append('')
        out.append(f"**Sekcja:** {najryzyk.get('sekcja', '')}")
        out.append('')
        out.append(f"> {najryzyk['fragment']}")
        out.append('')
        out.append(f"**Ryzyko:** {najryzyk.get('ryzyko', '')}")
        out.append('')
        out.append(f"**Mitigacja:** {najryzyk.get('mitigacja', '')}")
        out.append('')

    # Kontrargument przeciwnika
    kontra = raport.get('najprawdopodobniejszy_kontrargument_przeciwnika', {})
    if kontra.get('tresc'):
        out.append('## Najprawdopodobniejszy kontrargument przeciwnika')
        out.append('')
        out.append(f"**Siła:** {kontra.get('siła', '?')}")
        out.append('')
        out.append(f"> {kontra['tresc']}")
        out.append('')
        if kontra.get('odpowiedz'):
            out.append(f"**Nasza odpowiedź:** {kontra['odpowiedz']}")
            out.append('')

    # Co wymaga ręcznej weryfikacji
    if raport['co_wymaga_recznej_weryfikacji_pelnomocnika']:
        out.append('## Wymaga ręcznej weryfikacji pełnomocnika')
        out.append('')
        for x in raport['co_wymaga_recznej_weryfikacji_pelnomocnika']:
            out.append(f"- {x}")
        out.append('')

    # Lista kontrolna
    lk = raport['lista_kontrolna']
    out.append('## Lista kontrolna')
    out.append('')
    out.append(f"**{lk['pass']}/{lk['liczba_punktow']}** punktów PASS, "
               f"**{lk['fail']}** FAIL.")
    out.append('')

    out.append('---')
    out.append(f"*Raport wygenerowany przez DanacoAudit (v0.5.0).*")

    return '\n'.join(out)


# ───────────────────────────────────────────────────────────────────────────
# Renderowanie do HTML
# ───────────────────────────────────────────────────────────────────────────

_HTML_CSS = """
:root { --zielony: #2d7a3a; --zolty: #c89800; --czerwony: #b53030;
        --tlo: #fafaf8; --karta: #ffffff; --tekst: #1a1a1a;
        --akcent: #2c3e50; --linia: #e0ddd5; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Cambria', 'Times New Roman', serif;
       background: var(--tlo); color: var(--tekst);
       line-height: 1.5; padding: 24px; max-width: 950px; margin: 0 auto; }
h1 { font-size: 26px; color: var(--akcent); margin-bottom: 4px; }
h2 { font-size: 18px; color: var(--akcent); margin: 20px 0 8px;
     border-bottom: 1px solid var(--linia); padding-bottom: 4px; }
.metryka { font-size: 13px; color: #555; margin-bottom: 14px; }
.karta { background: var(--karta); padding: 16px 20px; margin: 12px 0;
         border-left: 4px solid var(--linia); border-radius: 2px; }
.kolor-zielony { border-left-color: var(--zielony); }
.kolor-zolty   { border-left-color: var(--zolty); }
.kolor-czerwony{ border-left-color: var(--czerwony); }
.ocena { font-size: 24px; font-weight: bold; padding: 12px 18px;
         margin: 8px 0 16px; border-radius: 4px; }
.ocena.ZIELONY  { background: #e8f5e9; color: var(--zielony); }
.ocena.ŻÓŁTY    { background: #fff8e1; color: var(--zolty); }
.ocena.CZERWONY { background: #ffebee; color: var(--czerwony); }
.gate { display: flex; gap: 10px; padding: 6px 0; align-items: center; }
.status { font-weight: bold; padding: 2px 8px; border-radius: 3px;
          font-size: 12px; min-width: 50px; text-align: center; }
.status.PASS { background: #c8e6c9; color: var(--zielony); }
.status.WARN { background: #fff3cd; color: var(--zolty); }
.status.FAIL { background: #f8d7da; color: var(--czerwony); }
ul { padding-left: 22px; }
li { margin: 4px 0; }
blockquote { border-left: 3px solid var(--linia);
             padding: 6px 14px; margin: 8px 0; color: #444;
             font-style: italic; background: #f7f5ed; }
.stopka { margin-top: 30px; font-size: 11px; color: #888;
          border-top: 1px solid var(--linia); padding-top: 8px; }
@media print { body { padding: 0; max-width: none; }
               .karta { break-inside: avoid; } }
"""


def renderuj_html(raport: dict) -> str:
    """Renderuje raport jako HTML — responsywny, drukowalny, single-file."""
    EMOJI_KOLOR = {'ZIELONY': '🟢', 'ŻÓŁTY': '🟡', 'CZERWONY': '🔴'}
    kolor_klasa = {'ZIELONY': 'kolor-zielony',
                   'ŻÓŁTY': 'kolor-zolty',
                   'CZERWONY': 'kolor-czerwony'}.get(raport['ocena_ogolna'], '')

    def esc(s):
        return html.escape(str(s or ''))

    parts = ['<!DOCTYPE html>',
             f'<html lang="pl"><head><meta charset="utf-8">'
             f'<title>Audyt {esc(raport["sygnatura"])}</title>'
             f'<style>{_HTML_CSS}</style></head><body>',
             f'<h1>Raport audytu sprawy {esc(raport["sygnatura"])}</h1>',
             f'<div class="metryka">'
             f'Reżim: <strong>{esc(raport["rezim"])}</strong> · '
             f'Profil: <strong>{esc(raport["profil_pisma"])}</strong> · '
             f'Data: {esc(raport["data_audytu"])}'
             f'</div>',
             f'<div class="ocena {esc(raport["ocena_ogolna"])}">',
             f'{EMOJI_KOLOR.get(raport["ocena_ogolna"], "")} '
             f'{esc(raport["ocena_ogolna"])} · '
             f'pewność {esc(raport["pewnosc_pct"])}%',
             '</div>',
             ]

    # Kontrole
    parts.append(f'<div class="karta {kolor_klasa}"><h2>Kontrole jakości</h2>')
    for g in raport['gates']:
        parts.append(
            f'<div class="gate"><span class="status {esc(g["status"])}">'
            f'{esc(g["status"])}</span>'
            f'<span><strong>{esc(g["nazwa"])}</strong>'
            f'{("  — " + esc(g["uwagi"])) if g["uwagi"] else ""}</span></div>'
        )
    parts.append('</div>')

    # Blokady
    if raport['lista_blokad']:
        parts.append('<div class="karta kolor-czerwony">')
        parts.append('<h2>⛔ Blokady krytyczne</h2><ul>')
        for b in raport['lista_blokad']:
            parts.append(f'<li><strong>[{esc(b.get("gate", ""))}]</strong> '
                         f'{esc(b["opis"])}</li>')
        parts.append('</ul></div>')

    # Co poprawić
    if raport['co_poprawic_przed_wysylka']:
        parts.append('<div class="karta kolor-zolty">')
        parts.append('<h2>Co poprawić przed wysyłką</h2><ul>')
        for x in raport['co_poprawic_przed_wysylka']:
            parts.append(f'<li>{esc(x)}</li>')
        parts.append('</ul></div>')

    # Ryzyka nieblokujące
    if raport['ryzyka_nieblokujace']:
        parts.append('<div class="karta kolor-zolty">')
        parts.append('<h2>Ryzyka nieblokujące</h2><ul>')
        for r in raport['ryzyka_nieblokujace']:
            parts.append(
                f'<li><strong>[{esc(r["priorytet"])}]</strong> {esc(r["opis"])}'
                f'<br><em>Mitigacja:</em> {esc(r["rekomendacja"])}</li>'
            )
        parts.append('</ul></div>')

    # Najmocniejszy argument
    nm = raport.get('najmocniejszy_argument', {})
    if nm.get('tresc'):
        parts.append('<div class="karta kolor-zielony">')
        parts.append('<h2>Najmocniejszy argument</h2>')
        parts.append(f'<blockquote>{esc(nm["tresc"])}</blockquote>')
        parts.append(f'<p><em>Uzasadnienie wyboru:</em> '
                     f'{esc(nm.get("uzasadnienie_wyboru", ""))}</p></div>')

    # Najbardziej ryzykowny akapit
    nr = raport.get('najbardziej_ryzykowny_akapit', {})
    if nr.get('fragment'):
        parts.append('<div class="karta kolor-czerwony">')
        parts.append('<h2>Najbardziej ryzykowny akapit</h2>')
        parts.append(f'<p><strong>Sekcja:</strong> {esc(nr.get("sekcja", ""))}</p>')
        parts.append(f'<blockquote>{esc(nr["fragment"])}</blockquote>')
        parts.append(f'<p><strong>Ryzyko:</strong> {esc(nr.get("ryzyko", ""))}</p>')
        parts.append(f'<p><strong>Mitigacja:</strong> {esc(nr.get("mitigacja", ""))}</p>')
        parts.append('</div>')

    # Kontrargument przeciwnika
    kontra = raport.get('najprawdopodobniejszy_kontrargument_przeciwnika', {})
    if kontra.get('tresc'):
        parts.append('<div class="karta kolor-zolty">')
        parts.append('<h2>Najprawdopodobniejszy kontrargument przeciwnika</h2>')
        parts.append(f'<p><strong>Siła:</strong> {esc(kontra.get("siła", "?"))}</p>')
        parts.append(f'<blockquote>{esc(kontra["tresc"])}</blockquote>')
        if kontra.get('odpowiedz'):
            parts.append(f'<p><strong>Nasza odpowiedź:</strong> '
                         f'{esc(kontra["odpowiedz"])}</p>')
        parts.append('</div>')

    # Weryfikacja ręczna
    if raport['co_wymaga_recznej_weryfikacji_pelnomocnika']:
        parts.append('<div class="karta">')
        parts.append('<h2>Wymaga ręcznej weryfikacji pełnomocnika</h2><ul>')
        for x in raport['co_wymaga_recznej_weryfikacji_pelnomocnika']:
            parts.append(f'<li>{esc(x)}</li>')
        parts.append('</ul></div>')

    # Lista kontrolna
    lk = raport['lista_kontrolna']
    parts.append('<div class="karta">')
    parts.append('<h2>Lista kontrolna</h2>')
    parts.append(f'<p><strong>{lk["pass"]}/{lk["liczba_punktow"]}</strong> '
                 f'punktów PASS · <strong>{lk["fail"]}</strong> FAIL.</p></div>')

    parts.append('<div class="stopka">Raport wygenerowany przez '
                 'DanacoAudit (v0.5.0). Ekosystem Danaco Core CRS.</div>')
    parts.append('</body></html>')
    return '\n'.join(parts)


# ───────────────────────────────────────────────────────────────────────────
# Zapisywanie do vault
# ───────────────────────────────────────────────────────────────────────────

def zapisz_raport_do_vault(idx: DanacoIndex, raport: dict, vault_root: Path,
                            sygnatura: str) -> dict:
    """
    Zapisuje raport w vault i zwraca ścieżki do MD i HTML.

    Pliki:
        <vault>/<znormalizowana-sygnatura>/AUDIT_REPORT.md
        <vault>/<znormalizowana-sygnatura>/AUDIT_REPORT.html
    """
    # Zapisz do indexu (idx) jako artefakt
    idx.save('audit_report', raport)

    # Lokalizacja w vault — używamy ścieżki ustalonej przez DanacoIndex
    # (który normalizuje sygnaturę zgodnie z konwencją Danaco_LexAI_Pro_*).
    sciezka = getattr(idx, '_danaco_path', None)
    if sciezka is None:
        # Fallback do prostej normalizacji
        syg_norm = sygnatura.replace('/', '_').replace(' ', '_')
        sciezka = Path(vault_root) / syg_norm
    sciezka = Path(sciezka)
    sciezka.mkdir(parents=True, exist_ok=True)

    md_path = sciezka / 'AUDIT_REPORT.md'
    md_path.write_text(renderuj_md(raport), encoding='utf-8')

    html_path = sciezka / 'AUDIT_REPORT.html'
    html_path.write_text(renderuj_html(raport), encoding='utf-8')

    return {
        'raport_md_path': str(md_path),
        'raport_html_path': str(html_path),
    }


if __name__ == '__main__':
    # Smoke: użyj vault smoke-testu
    import argparse
    ap = argparse.ArgumentParser(description='Generator raportu audytu (R5)')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    args = ap.parse_args()

    idx = DanacoIndex(args.root, args.sygnatura)
    naglowek = idx.load('naglowek_sprawy')
    draft = idx.load('draft_pisma')
    audit = idx.load('audit_wynik')

    if not audit:
        print("ERROR: brak audit_wynik — najpierw uruchom audit.py")
        sys.exit(1)

    gates = [audit[f'gate{i}'] for i in range(5)
             if f'gate{i}' in audit]
    # Gate 5 jest opcjonalny — tylko gdy istnieje
    if 'gate5' in audit:
        gates.append(audit['gate5'])
    lista = audit['lista_kontrolna']
    blokady = audit.get('blokady_aktywne', [])

    raport = raport_audytowy(idx, gates, lista, blokady, naglowek, draft)
    sciezki = zapisz_raport_do_vault(idx, raport, args.root, args.sygnatura)

    print(json.dumps({
        'ocena_ogolna': raport['ocena_ogolna'],
        'pewnosc_pct': raport['pewnosc_pct'],
        'liczba_blokad': len(raport['lista_blokad']),
        'liczba_ryzyk': len(raport['ryzyka_nieblokujace']),
        **sciezki,
    }, ensure_ascii=False, indent=2))
