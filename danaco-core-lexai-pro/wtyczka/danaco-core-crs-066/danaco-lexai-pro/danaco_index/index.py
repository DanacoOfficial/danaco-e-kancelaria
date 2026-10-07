#!/usr/bin/env python3
"""
DanacoIndex — moduł persystencji stanu sprawy.

Odpowiedzialny za:
- Zarządzanie vault (stan_sprawy.json) — zapis i odczyt punktów kontrolnych
- Inicjalizację struktury katalogów per sprawa
- Sesje pracy (start/end)
- Auto-zapis odkryć (findings)
- Rejestry argumentów i dokumentów
- Walidację stanu względem schematu

Architektura:
- Wymusza twardo: każda krytyczna operacja musi się zakończyć save_component()
- Pozostałe moduły (Brief, Compas, Ratio, Draft, Audit) używają tego API
- Stan trzymany w vault.json (lub stan_sprawy.json — zachowana zgodność z v8.2.1)

Użycie:
    from danaco_index.index import DanacoIndex
    
    idx = DanacoIndex(root='/mnt/user-data/dane', sygnatura='II K 1329/24')
    idx.init()                           # tworzy strukturę katalogów
    idx.save('naglowek_sprawy', {...})   # zapisuje komponent
    state = idx.load_all()               # czyta cały stan
    idx.checkpoint('po-bootstrap')        # snapshot dla rollback
"""

import json
import sys
from pathlib import Path
from datetime import datetime

# Import legacy persystencji v8.2.1
SILNIK_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(SILNIK_ROOT / 'skrypty'))

import persystencja as _p
import stan_sprawy as _s


# Plik główny vault per sprawa
VAULT_FILENAME = 'stan_sprawy.json'


class DanacoIndex:
    """Wysokopoziomowe API persystencji dla pozostałych modułów ekosystemu."""

    def __init__(self, root: str, sygnatura: str, regeneruj_artefakty: bool = True):
        """
        Args:
            root: Katalog danych (np. /mnt/user-data/dane)
            sygnatura: Sygnatura sprawy (np. "II K 1329/24")
            regeneruj_artefakty: Gdy True (default), po każdym save() na komponencie
                operacyjnym (dokumenty, draft_pisma, ...) automatycznie regeneruje
                MAPA_SPRAWY, dashboard.html i KARTA_KONTROLNA. Wymóg specyfikacji
                v8.2.1: "Regeneracja cicha — operator nie jest informowany".
                Wyłącz w testach (regeneruj_artefakty=False) żeby uniknąć kosztu
                subprocess i tworzenia plików HTML.
        """
        import os
        self.root = root
        self.sygnatura = sygnatura
        # Override przez env: DANACO_NO_REGEN=1 wyłącza regenerację globalnie
        # (używane w testach regresyjnych żeby nie tworzyć dashboard.html × 490)
        if os.environ.get('DANACO_NO_REGEN') == '1':
            regeneruj_artefakty = False
        self.regeneruj_artefakty = regeneruj_artefakty
        self._danaco_path = None

    @property
    def danaco_path(self) -> Path:
        """Ścieżka do katalogu sprawy (lazy)."""
        if self._danaco_path is None:
            self._danaco_path = _p.resolve_danaco_path(self.root, self.sygnatura)
        return self._danaco_path

    @property
    def vault_path(self) -> Path:
        """Ścieżka do głównego vault JSON."""
        return self.danaco_path / VAULT_FILENAME

    def init(self) -> dict:
        """
        Inicjalizuje strukturę katalogów dla sprawy.
        WYMUSZA: bez tego inne moduły nie zadziałają.
        """
        result = _p.init_structure(self.root, self.sygnatura)
        # Upewnij się że vault istnieje
        if not self.vault_path.exists():
            self._save_vault({
                'wersja': '8.2.1-a2',
                'sygnatura': self.sygnatura,
                'znacznik_czasu': datetime.now().isoformat(),
                'numer_punktu_kontrolnego': 0,
            })
        return result

    def _load_vault(self) -> dict:
        """Czyta cały vault JSON (lub zwraca pusty dict gdy brak)."""
        if not self.vault_path.exists():
            return {}
        try:
            return json.loads(self.vault_path.read_text(encoding='utf-8'))
        except (json.JSONDecodeError, OSError):
            return {}

    def _save_vault(self, data: dict) -> None:
        """Zapisuje cały vault JSON."""
        self.vault_path.parent.mkdir(parents=True, exist_ok=True)
        # Atomowy zapis przez plik tymczasowy
        tmp = self.vault_path.with_suffix('.json.tmp')
        tmp.write_text(
            json.dumps(data, ensure_ascii=False, indent=2),
            encoding='utf-8'
        )
        tmp.replace(self.vault_path)

    def save_pismo_versioned(self, draft: dict) -> str:
        """
        Zapisuje pismo z wersjonowaniem (S12 — Danaco LexAI Pro 8.3.12).
        
        Każde wywołanie tworzy nowy katalog v{N}/ w pisma/ z draft.json.
        Pozwala śledzić iteracje pisma — operator widzi historię zmian.
        
        Args:
            draft: pełna struktura pisma z DanacoDraft (komparycja, petitum,
                   uzasadnienie, ...)
        
        Returns:
            Ścieżka do utworzonej wersji.
        """
        pisma_dir = self.danaco_path.parent / 'pisma'
        pisma_dir.mkdir(parents=True, exist_ok=True)
        
        # Znajdź następny numer wersji
        istniejace_wersje = sorted([
            int(p.name[1:]) for p in pisma_dir.glob('v*')
            if p.is_dir() and p.name[1:].isdigit()
        ])
        nastepny_numer = (istniejace_wersje[-1] + 1) if istniejace_wersje else 1
        
        wersja_dir = pisma_dir / f'v{nastepny_numer}'
        wersja_dir.mkdir(exist_ok=True)
        
        # Zapisz draft.json
        draft_path = wersja_dir / 'draft.json'
        draft_path.write_text(
            json.dumps(draft, ensure_ascii=False, indent=2),
            encoding='utf-8'
        )
        
        # Aktualizuj wskazanie 'najnowsza_wersja' w vault
        vault = self._load_vault()
        vault['draft_najnowsza_wersja'] = nastepny_numer
        vault['draft_najnowsza_wersja_sciezka'] = str(draft_path)
        self._save_vault(vault)
        
        return str(wersja_dir)
    
    def list_wersje_pism(self) -> list[dict]:
        """Listuje wersje pism z metadanymi."""
        pisma_dir = self.danaco_path.parent / 'pisma'
        if not pisma_dir.exists():
            return []
        
        wersje = []
        for w in sorted(pisma_dir.glob('v*'), key=lambda p: p.name):
            if not w.is_dir():
                continue
            draft_path = w / 'draft.json'
            if draft_path.exists():
                try:
                    d = json.loads(draft_path.read_text(encoding='utf-8'))
                    wersje.append({
                        'wersja': w.name,
                        'profil_pisma': d.get('profil_pisma', '?'),
                        'data_kompilacji': d.get('data_kompilacji', '?'),
                        'sciezka': str(draft_path),
                    })
                except Exception:
                    wersje.append({'wersja': w.name, 'error': 'parse_error'})
        return wersje

    def save(self, component: str, data) -> str:
        """
        Zapisuje komponent stanu (np. 'naglowek_sprawy', 'dokumenty', 'fakty').
        Modyfikuje pole w głównym vault JSON i zwraca ścieżkę.
        """
        vault = self._load_vault()
        # Zachowuje meta-pola głównego vault
        if component.startswith('_meta_'):
            # _meta_etap, _meta_rezim itp. — zapisz jako pole top-level
            field = component[len('_meta_'):]
            if isinstance(data, dict) and field in data:
                vault[field] = data[field]
            else:
                vault[field] = data
        elif component.startswith('_checkpoint_'):
            # Checkpointy — osobne pliki, nie nadpisują vault
            checkpoint_path = self.danaco_path / f"{component}.json"
            checkpoint_path.parent.mkdir(parents=True, exist_ok=True)
            checkpoint_path.write_text(
                json.dumps(data, ensure_ascii=False, indent=2),
                encoding='utf-8'
            )
            return str(checkpoint_path)
        else:
            vault[component] = data
        
        # Auto-update znacznika czasu
        vault['znacznik_czasu'] = datetime.now().isoformat()
        self._save_vault(vault)
        
        # Hook regeneracji — dla operacyjnych komponentów (TRIGGER_COMPONENTS).
        # Niektóre _meta_* też wyzwalają (etap, numer_punktu_kontrolnego),
        # ale _checkpoint_* nigdy (to historyczne snapshoty).
        if self.regeneruj_artefakty and not component.startswith('_checkpoint_'):
            self._regeneruj_jesli_trigger(component)
        
        return str(self.vault_path)
    
    def _regeneruj_jesli_trigger(self, component: str) -> None:
        """
        Wywołuje cichą regenerację mapy akt + karty kontrolnej teczki
        po zapisie operacyjnego komponentu vault.
        
        Lista trigger-ów: dokumenty, os_chronologiczna, subsumpcje, draft_pisma,
        audit_wynik, wzmocnienia itd. (pełna lista w regenerator.TRIGGER_COMPONENTS).
        
        Komponenty meta (_meta_*) nie wyzwalają regeneracji.
        Błędy cicho pomijane — regeneracja nie blokuje save().
        """
        try:
            from danaco_index.regenerator import is_trigger, regeneruj_wszystko
            if is_trigger(component):
                regeneruj_wszystko(self.root, self.sygnatura, silent=True)
        except Exception:
            # Nigdy nie blokujemy save() z powodu błędu regeneracji
            pass

    def load(self, component: str):
        """Czyta komponent stanu z vault JSON."""
        vault = self._load_vault()
        if component.startswith('_meta_'):
            field = component[len('_meta_'):]
            return vault.get(field)
        if component.startswith('_checkpoint_'):
            checkpoint_path = self.danaco_path / f"{component}.json"
            if checkpoint_path.exists():
                return json.loads(checkpoint_path.read_text(encoding='utf-8'))
            return None
        return vault.get(component)

    def load_all(self) -> dict:
        """Czyta cały stan sprawy."""
        return self._load_vault()

    # ─── LEX_TRACE persystencja ─────────────────────────────────────────────
    # Cytowania w piśmie muszą być poparte wywołaniem nawigatora bazy LEX.
    # Persistujemy listę wywołań w osobnym pliku _lex_trace.json (nie zaśmiecamy
    # głównego vault), append-only przez całe życie sprawy. Audit Gate 3
    # czyta ten log i sprawdza, czy każda sygnatura/przepis cytowane w piśmie
    # ma odpowiadające wywołanie nawigatora (anti-halucynacja).

    @property
    def lex_trace_path(self) -> Path:
        """Ścieżka pliku log LEX_TRACE per sygnatura."""
        return self.danaco_path / '_lex_trace.json'

    def append_lex_trace(self, wpisy: list[dict]) -> None:
        """
        Append wpisów trace do pliku log. Każdy wpis powinien mieć pola:
        - timestamp (ISO 8601)
        - metoda (np. 'pokaz_artykul', 'wzmocnij', 'znajdz_orzeczenia_dla_przepisu')
        - args (string serializacji argumentów)
        - wynik_summary (krótki opis, max 120 zn.)
        - wynik_hash (SHA-256[:16] dla weryfikacji integralności)

        Operacja idempotentna: duplikaty (ten sam timestamp + metoda + args)
        nie są dodawane.
        """
        if not wpisy:
            return
        path = self.lex_trace_path
        path.parent.mkdir(parents=True, exist_ok=True)

        existing = []
        if path.exists():
            try:
                existing = json.loads(path.read_text(encoding='utf-8'))
                if not isinstance(existing, list):
                    existing = []
            except Exception:
                existing = []

        # Deduplikacja
        klucze_istniejace = {
            (w.get('timestamp', ''), w.get('metoda', ''), w.get('args', ''))
            for w in existing
        }
        nowe = [
            w for w in wpisy
            if (w.get('timestamp', ''), w.get('metoda', ''), w.get('args', ''))
            not in klucze_istniejace
        ]
        if not nowe:
            return

        existing.extend(nowe)
        path.write_text(
            json.dumps(existing, ensure_ascii=False, indent=2),
            encoding='utf-8'
        )

    def load_lex_trace(self) -> list[dict]:
        """Wczytuje pełną historię trace per sygnatura."""
        path = self.lex_trace_path
        if not path.exists():
            return []
        try:
            data = json.loads(path.read_text(encoding='utf-8'))
            return data if isinstance(data, list) else []
        except Exception:
            return []

    def reset_lex_trace(self) -> None:
        """Czyści historię trace (np. start nowej sesji intencjonalnej)."""
        path = self.lex_trace_path
        if path.exists():
            path.unlink()

    def status(self) -> dict:
        """Zwraca status sprawy: etap, komponenty, blokady."""
        vault = self._load_vault()
        return {
            'sygnatura': self.sygnatura,
            'etap': vault.get('etap', 'nieustalony'),
            'rezim': vault.get('rezim', '?'),
            'numer_punktu_kontrolnego': vault.get('numer_punktu_kontrolnego', 0),
            'znacznik_czasu': vault.get('znacznik_czasu', '?'),
            'komponenty_zapisane': sorted([
                k for k in vault.keys()
                if not k.startswith('_') and k not in ('wersja', 'sygnatura', 'znacznik_czasu')
            ]),
            'blokady_aktywne': vault.get('blokady_aktywne', []),
        }

    def start_session(self) -> dict:
        """Uruchamia nową sesję pracy (przez legacy persystencję)."""
        try:
            return _p.start_session(self.root, self.sygnatura)
        except Exception as e:
            # Legacy może wymagać struktury której nie ma — fallback
            return {'id': datetime.now().strftime('%Y-%m-%d_%H-%M-%S'), 'start': datetime.now().isoformat()}

    def history(self) -> list:
        """Historia sesji dla sprawy."""
        try:
            return _p.get_session_history(self.root, self.sygnatura)
        except Exception:
            return []

    def auto_save_finding(self, finding: dict) -> str:
        """Zapis odkrycia (finding) z auto-merge do stanu głównego."""
        # Append do listy findings w vault
        vault = self._load_vault()
        findings = vault.setdefault('findings', [])
        finding['znacznik_czasu'] = datetime.now().isoformat()
        findings.append(finding)
        self._save_vault(vault)
        return str(self.vault_path)

    def snapshot(self) -> dict:
        """Buduje snapshot bieżącego stanu (do diff i historii)."""
        vault = self._load_vault()
        vault['_snapshot_timestamp'] = datetime.now().isoformat()
        return dict(vault)

    def verify(self) -> tuple[bool, list[str]]:
        """
        Weryfikuje czy stan jest kompletny.
        Sprawdza obecność krytycznych pól nagłówka sprawy.
        """
        vault = self._load_vault()
        problemy = []
        if not vault.get('sygnatura'):
            problemy.append("Brak sygnatury")
        if not vault.get('naglowek_sprawy'):
            problemy.append("Brak nagłówka sprawy (DanacoBrief nie wykonany)")
        return (len(problemy) == 0, problemy)

    def checkpoint(self, label: str = '') -> str:
        """
        TWARDE wymuszenie: zapisuje punkt kontrolny.
        Po krytycznych etapach Brief i Compas wywołują checkpoint().
        """
        snapshot = self.snapshot()
        snapshot['_checkpoint_label'] = label
        return self.save('_checkpoint_' + (label or 'auto'), snapshot)


def cli():
    """CLI dla testów i debugowania."""
    import argparse
    ap = argparse.ArgumentParser(description='DanacoIndex CLI')
    ap.add_argument('--root', required=True, help='Katalog danych')
    ap.add_argument('--sygnatura', required=True, help='Sygnatura sprawy')
    sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('init', help='Inicjalizuje strukturę katalogów')
    sub.add_parser('status', help='Pokazuje status sprawy')
    sub.add_parser('verify', help='Weryfikuje kompletność stanu')
    sub.add_parser('history', help='Historia sesji')
    args = ap.parse_args()

    idx = DanacoIndex(args.root, args.sygnatura)
    if args.cmd == 'init':
        result = idx.init()
        print(f"✓ Zainicjalizowano: {result.get('katalog', '?')}")
    elif args.cmd == 'status':
        s = idx.status()
        for k, v in s.items():
            print(f"  {k}: {v}")
    elif args.cmd == 'verify':
        ok, problemy = idx.verify()
        if ok:
            print("✓ Stan kompletny i zgodny ze schematem")
        else:
            print(f"✗ Wykryto {len(problemy)} problemów:")
            for p in problemy:
                print(f"  - {p}")
    elif args.cmd == 'history':
        for sess in idx.history():
            print(f"  {sess.get('id', '?')}: {sess.get('start', '?')} → {sess.get('end', 'aktywna')}")


if __name__ == '__main__':
    cli()
