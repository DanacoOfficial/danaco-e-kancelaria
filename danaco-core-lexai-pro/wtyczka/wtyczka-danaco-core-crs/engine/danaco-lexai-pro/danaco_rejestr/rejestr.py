#!/usr/bin/env python3
"""
DanacoRejestr — model plików sprawy (Danaco Core CRS Pro)
=========================================================

Jedyne źródło prawdy sprawy. Zastępuje rozproszony vault v9 (`stan_sprawy.json`
+ osobne pliki) jednym, konsolidowanym modelem:

Katalog sprawy:
    <katalog sprawy>/
    ├── (akta — nietknięte)
    ├── .danaco-rejestr/
    │   ├── .danaco-index        ← plik główny (JSON, sekcje) — 1/sprawę
    │   ├── .danaco-log          ← changelog procesu (JSONL, append-only)
    │   └── watki/<watek>/.danaco-index (+ .danaco-log)   ← podsprawy
    └── danaco-canvas/           ← eksporty dla operatora (PDF/DOCX)

Zasady:
- `.danaco-index` jest żywym, konsolidowanym stanem: metryka, sekcje artefaktów
  każdego modułu/agenta, graf sprawy, LEX_TRACE, cień przeciwnika, scoring,
  wskaźniki wersji eksportów.
- `.danaco-log` jest niepodważalną historią czynności (append-only, nigdy
  nie nadpisywany) — changelog procesu sprawy.
- Eksporty (PDF/DOCX) renderowane są z sekcji i lądują w `danaco-canvas/`;
  ich wersja + hash zapisywane są w indexie (nie są „plikami operacyjnymi").
- Każde wejście do sprawy: czytaj index, licz deltę (diff logu), dopisuj
  sekcje do indexu i czynności do logu — nigdy od zera, nigdy nie kasując historii.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Optional

import sys as _sys
_sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from danaco_graf import integralnosc as _graf_integralnosc
from danaco_wspolne import progi as _progi
from danaco_wspolne.blokada import BlokadaPliku
from danaco_wspolne.log import get_logger

try:  # rejestr bywa importowany i jako pakiet, i płasko (sys.path wskazuje katalog)
    from danaco_rejestr import migracje as _migracje
    from danaco_rejestr import persystencja as _persystencja
except ImportError:  # pragma: no cover — wariant płaskiego importu
    import migracje as _migracje
    import persystencja as _persystencja

_log = get_logger(__name__)

# Bieżąca wersja schematu — starsze indexy są podnoszone ŁAŃCUCHEM migracji
# przy otwarciu (danaco_rejestr/migracje.py); kod poza migracjami czyta
# wyłącznie ten schemat.
SCHEMAT_INDEX = f"{_migracje.SCHEMAT_PREFIKS}{_migracje.WERSJA_BIEZACA}"
KAT_REJESTR = ".danaco-rejestr"
PLIK_INDEX = ".danaco-index"
PLIK_INDEX_BAK = ".danaco-index.bak"
PLIK_LOG = ".danaco-log"
KAT_WATKI = "watki"
KAT_CANVAS = "danaco-canvas"

# Czyste I/O `.danaco-index` (zapis atomowy z retry + fsync, surowy odczyt)
# mieszka w danaco_rejestr/persystencja.py — tu pozostaje semantyka rejestru
# (blokady, odzysk z .bak, migracje schematu, sekcje).


def _teraz() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _bezpieczna_nazwa(s: str) -> str:
    """Sygnatura/wątek → bezpieczny fragment ścieżki (np. 'II K 1329/24' → 'II_K_1329-24')."""
    s = (s or "").strip()
    s = s.replace("/", "-").replace("\\", "-")
    s = re.sub(r"\s+", "_", s)
    s = re.sub(r"[^\w\-.]", "", s, flags=re.UNICODE)
    return s or "sprawa"


class RejestrError(Exception):
    """Błąd warstwy rejestru sprawy.

    Opcjonalne `kod`/`szczegoly` (B-04) pozwalają warstwie serwera zmapować błąd
    na kontraktową kopertę (jak BladGrafu→DanacoError). Wywołanie pozycyjne
    `RejestrError("opis")` pozostaje w pełni zgodne — `kod` jest wtedy None."""

    def __init__(self, opis: str, *, kod: str | None = None,
                 szczegoly: dict | None = None):
        super().__init__(opis)
        self.kod = kod
        self.opis = opis
        self.szczegoly = dict(szczegoly or {})


class DanacoRejestr:
    """
    Prowadzi jeden plik sprawy `.danaco-index` + changelog `.danaco-log`
    w folderze `.danaco-rejestr/` katalogu sprawy. Obsługuje wątki (podsprawy)
    z dziedziczeniem kontekstu (read-only) sprawy głównej.
    """

    def __init__(self, katalog_sprawy: str | Path, sygnatura: str,
                 watek: Optional[str] = None):
        self.katalog_sprawy = Path(katalog_sprawy)
        self.sygnatura = sygnatura
        self.watek = watek
        self._index: Optional[dict] = None
        self._index_mtime: Optional[int] = None  # H9: inwalidacja cache po mtime

    # ── ścieżki ──
    @property
    def kat_rejestr(self) -> Path:
        return self.katalog_sprawy / KAT_REJESTR

    @property
    def _baza(self) -> Path:
        """Katalog bazowy indexu: główny rejestr albo podkatalog wątku."""
        if self.watek:
            return self.kat_rejestr / KAT_WATKI / _bezpieczna_nazwa(self.watek)
        return self.kat_rejestr

    @property
    def sciezka_index(self) -> Path:
        return self._baza / PLIK_INDEX

    @property
    def sciezka_bak(self) -> Path:
        """Kopia bezpieczeństwa indexu (aktualizowana przed każdym os.replace)."""
        return self._baza / PLIK_INDEX_BAK

    @property
    def sciezka_log(self) -> Path:
        return self._baza / PLIK_LOG

    @property
    def kat_canvas(self) -> Path:
        return self.katalog_sprawy / KAT_CANVAS

    # ── inicjalizacja ──
    def init(self, metryka: Optional[dict] = None) -> dict:
        """Tworzy strukturę katalogów i pusty index, jeśli nie istnieje."""
        self._baza.mkdir(parents=True, exist_ok=True)
        self.kat_canvas.mkdir(parents=True, exist_ok=True)
        if not self.sciezka_index.exists():
            idx = {
                "schemat": SCHEMAT_INDEX,
                "sygnatura": self.sygnatura,
                "watek": self.watek,
                "utworzono": _teraz(),
                "zaktualizowano": _teraz(),
                "metryka": metryka or {},
                "sekcje": {},
                "wersja_sekcji": {},
                "orkiestracja": {},
                "graf": {"wezly": [], "krawedzie": []},
                "lex_trace": [],
                "cien_przeciwnika": {"macierz": [], "zaktualizowano": None},
                "scoring": {},
                "eksporty": [],
            }
            self._index = idx
            self._zapisz_index()
            self.dopisz_log("SPRAWA_OTWARTA", etap="DanacoRejestr",
                            szczegoly={"watek": self.watek})
        else:
            self._wczytaj_index()
        return self._index  # type: ignore[return-value]

    def istnieje(self) -> bool:
        return self.sciezka_index.exists()

    # ── I/O indexu (blokada `.danaco-index.lock` + atomowy zapis + kopia .bak) ──
    def _blokada(self) -> BlokadaPliku:
        """Blokada międzyprocesowa indexu (`.danaco-index.lock` obok pliku) —
        ten sam protokół co vault na moście (wspólna danaco_wspolne/blokada.py)."""
        self._baza.mkdir(parents=True, exist_ok=True)
        return BlokadaPliku(self.sciezka_index)

    def _czytaj_albo_odzyskaj(self) -> tuple[dict, bool]:
        """Surowy odczyt indexu z dysku; uszkodzony JSON → odzysk z kopii `.bak`
        (+ zdarzenie INDEX_ODZYSKANY w logu). Zwraca (index, czy_odzyskany)."""
        try:
            return _persystencja.wczytaj_index(self.sciezka_index), False
        except (json.JSONDecodeError, UnicodeDecodeError) as e:
            try:
                idx = _persystencja.wczytaj_index(self.sciezka_bak)
            except Exception:
                raise RejestrError(
                    f"Uszkodzony .danaco-index sprawy {self.sygnatura} "
                    f"i brak użytecznej kopii {PLIK_INDEX_BAK}: {e}") from e
            _log.warning("uszkodzony %s — odzysk z %s", self.sciezka_index, PLIK_INDEX_BAK)
            self.dopisz_log("INDEX_ODZYSKANY", etap="DanacoRejestr",
                            szczegoly={"z": PLIK_INDEX_BAK, "blad": str(e)[:200]},
                            bez_archiwizacji=True)   # W2: jesteśmy pod blokadą indexu
            return idx, True

    def _migruj_pod_blokada(self, idx: dict, *, odzyskany: bool = False) -> dict:
        """Łańcuch migracji starszego schematu: kopia
        `.danaco-index.v<N>.bak` → migracje → zapis → wpis SCHEMAT_ZMIGROWANY.
        Wywoływać wyłącznie POD blokadą indexu.

        Poprawka B3 (`odzyskany=True` — index główny uszkodzony, `idx` pochodzi
        z kopii `.bak`): kopię migracyjną `.v<N>.bak` zapisujemy z TREŚCI `idx`
        (nie copy2 uszkodzonego pliku głównego), a zapis NIE aktualizuje `.bak`
        — zdrowa kopia jest naszym jedynym źródłem odzysku."""
        stary = idx.get("schemat") or f"{_migracje.SCHEMAT_PREFIKS}1"
        kopia = self._baza / f"{PLIK_INDEX}.v{_migracje.wersja_schematu(stary)}.bak"
        if odzyskany:
            kopia.write_text(json.dumps(idx, ensure_ascii=False, indent=2),
                             encoding="utf-8")
        elif self.sciezka_index.exists():
            shutil.copy2(self.sciezka_index, kopia)
        idx, kroki = _migracje.migruj(idx)
        self._zapisz_na_dysk(idx, aktualizuj_bak=not odzyskany)
        self.dopisz_log("SCHEMAT_ZMIGROWANY", etap="DanacoRejestr",
                        szczegoly={"z": stary, "do": SCHEMAT_INDEX,
                                   "kroki": kroki, "kopia": kopia.name},
                        bez_archiwizacji=True)   # W2: jesteśmy pod blokadą indexu
        return idx

    def _otworz_pod_blokada(self) -> dict:
        """Świeży odczyt indexu POD blokadą: odzysk z .bak i migracja schematu
        domknięte zapisem — wołający dostaje zawsze schemat bieżący."""
        if not self.sciezka_index.exists():
            raise RejestrError(
                f"Brak .danaco-index dla sprawy {self.sygnatura}"
                f"{' / wątek ' + self.watek if self.watek else ''}. "
                f"Wywołaj init() najpierw."
            )
        idx, odzyskany = self._czytaj_albo_odzyskaj()
        if idx.get("schemat") != SCHEMAT_INDEX:
            idx = self._migruj_pod_blokada(idx, odzyskany=odzyskany)
        elif odzyskany:
            # utrwal odzyskany stan (bez nadpisywania .bak — to nasze źródło odzysku)
            self._zapisz_na_dysk(idx, aktualizuj_bak=False)
        return idx

    def _stat_mtime(self) -> Optional[int]:
        """mtime (ns) pliku indexu albo None gdy niedostępny — znacznik ważności
        cache pamięciowego (H9)."""
        try:
            return self.sciezka_index.stat().st_mtime_ns
        except OSError:
            return None

    def _wczytaj_index(self) -> dict:
        # H9: cache pamięciowy ważny TYLKO gdy plik na dysku się nie zmienił
        # (inny proces/wątek mógł go nadpisać) — inaczej przeładuj świeży stan.
        if (self._index is not None and self._index_mtime is not None
                and self._stat_mtime() == self._index_mtime):
            return self._index
        self._index = None
        if not self.sciezka_index.exists():
            raise RejestrError(
                f"Brak .danaco-index dla sprawy {self.sygnatura}"
                f"{' / wątek ' + self.watek if self.watek else ''}. "
                f"Wywołaj init() najpierw."
            )
        # szybka ścieżka bez blokady: zdrowy plik w bieżącym schemacie
        try:
            idx = _persystencja.wczytaj_index(self.sciezka_index)
        except (json.JSONDecodeError, UnicodeDecodeError):
            idx = None
        if isinstance(idx, dict) and idx.get("schemat") == SCHEMAT_INDEX:
            self._index = idx
            self._index_mtime = self._stat_mtime()
            return self._index
        # odzysk/migracja wymagają zapisu — pod blokadą, na świeżym odczycie
        with self._blokada():
            self._index = self._otworz_pod_blokada()
            self._index_mtime = self._stat_mtime()
        return self._index

    def _zapisz_na_dysk(self, idx: dict, *, aktualizuj_bak: bool = True) -> None:
        """Atomowy zapis indexu (wołać POD blokadą). Klasa ustala stan (pole
        `zaktualizowano`); bajty pisze warstwa persystencji: tmp → kopia `.bak`
        z dotychczasowego pliku → os.replace (retry na PermissionError —
        OneDrive) → fsync katalogu."""
        idx["zaktualizowano"] = _teraz()
        _persystencja.zapisz_index(self.sciezka_index, idx,
                                   sciezka_bak=self.sciezka_bak,
                                   aktualizuj_bak=aktualizuj_bak)
        # H9: zapamiętaj mtime własnego zapisu, by kolejny odczyt nie przeładowywał
        self._index_mtime = self._stat_mtime()

    def _zapisz_index(self) -> None:
        """Zapis bieżącego stanu pamięciowego (`self._index`) pod blokadą.
        Do sekwencji read-modify-write używaj `_zmodyfikuj` — tam świeży odczyt
        następuje już POD blokadą (brak okna lost update)."""
        assert self._index is not None
        with self._blokada():
            self._zapisz_na_dysk(self._index)

    def _zmodyfikuj(self, mutacja: Callable[[dict], Any],
                    *, log_po: Optional[Callable[[Any], dict]] = None) -> Any:
        """Sekwencja integralności zapisu: blokada → świeży odczyt →
        modyfikacja → zapis tmp → os.replace (retry) → fsync katalogu →
        (opcjonalnie) wpis do dziennika POD TĄ SAMĄ BLOKADĄ → zwolnienie.
        Świeży odczyt pod blokadą chroni przed lost update dwóch pisarzy.

        K3: gdy `log_po(wynik)` zwróci specyfikację wpisu, stan i dziennik są
        utrwalane w JEDNEJ sekcji krytycznej — znika okno, w którym index
        zapisano, a dziennika jeszcze nie (lub odwrotnie)."""
        with self._blokada():
            idx = self._otworz_pod_blokada()
            wynik = mutacja(idx)
            self._index = idx
            self._zapisz_na_dysk(idx)
            if log_po is not None:
                spec = log_po(wynik)
                if spec:
                    self._append_log_entry(self._wpis_bazowy(**spec))
        return wynik

    # ── sekcje (artefakty modułów/agentów) ──
    def zapisz_sekcje(self, nazwa: str, dane: Any, *, etap: str = "?",
                      wersja_oczekiwana: int = -1) -> None:
        """Zapisuje/aktualizuje sekcję indexu (np. 'fakty', 'subsumpcje', 'lex').

        B-04: optymistyczna kontrola wersji. Gdy `wersja_oczekiwana >= 0` i różni
        się od bieżącej wersji sekcji (świeży odczyt POD blokadą), zapis jest
        odrzucany przez RejestrError(kod='KONFLIKT_WERSJI') PRZED jakąkolwiek
        mutacją — wywołujący nadpisywał nieaktualny stan. `wersja_oczekiwana < 0`
        (domyślnie) = zachowanie bez zmian."""
        def _mut(idx: dict) -> int:
            biezaca = int(idx["wersja_sekcji"].get(nazwa, 0))
            if wersja_oczekiwana >= 0 and wersja_oczekiwana != biezaca:
                raise RejestrError(
                    f"Konflikt wersji sekcji '{nazwa}': oczekiwano "
                    f"{wersja_oczekiwana}, w rejestrze {biezaca} — odśwież stan "
                    f"i ponów zapis (utracone aktualizacje).",
                    kod="KONFLIKT_WERSJI",
                    szczegoly={"sekcja": nazwa, "wersja_oczekiwana": wersja_oczekiwana,
                               "wersja_biezaca": biezaca})
            idx["sekcje"][nazwa] = {
                "dane": dane,
                "etap": etap,
                "zaktualizowano": _teraz(),
            }
            # monotoniczny licznik wersji sekcji (schemat /2) — tania detekcja
            # konfliktu zapisu: utracona inkrementacja = utracony zapis
            idx["wersja_sekcji"][nazwa] = biezaca + 1
            return idx["wersja_sekcji"][nazwa]
        # K3: zapis sekcji i wpis SEKCJA_ZAPISANA utrwalane atomowo pod jedną blokadą
        self._zmodyfikuj(_mut, log_po=lambda wersja: {
            "zdarzenie": "SEKCJA_ZAPISANA", "etap": etap,
            "szczegoly": {"sekcja": nazwa, "wersja_sekcji": wersja}})

    def odczytaj_sekcje(self, nazwa: str) -> Any:
        idx = self._wczytaj_index()
        s = idx["sekcje"].get(nazwa)
        return s["dane"] if s else None

    def aktualizuj_metryke(self, metryka: dict, *, etap: str = "DanacoWszczecie") -> None:
        self._zmodyfikuj(
            lambda idx: idx["metryka"].update(metryka or {}),
            log_po=lambda _w: {"zdarzenie": "METRYKA_AKTUALIZACJA", "etap": etap,
                               "szczegoly": {"pola": sorted((metryka or {}).keys())}})

    # ── dziennik: budowa wpisu + łańcuch integralności (K2/H7) ──
    @staticmethod
    def _wpis_bazowy(zdarzenie: str, etap: str = "?",
                     szczegoly: Optional[dict] = None,
                     bramki: Optional[dict] = None) -> dict:
        """Bazowy wpis dziennika (bez pól łańcucha seq/prev_hash/hash —
        dodaje je `_append_log_entry`)."""
        wpis = {"ts": _teraz(), "etap": etap, "zdarzenie": zdarzenie,
                "szczegoly": szczegoly or {}}
        if bramki is not None:
            wpis["bramki"] = bramki
        return wpis

    @staticmethod
    def _hash_wpisu(wpis: dict) -> str:
        """SHA-256 kanonicznej postaci wpisu BEZ pola 'hash' (ogniwo łańcucha K2)."""
        bez = {k: v for k, v in wpis.items() if k != "hash"}
        return hashlib.sha256(
            json.dumps(bez, ensure_ascii=False, sort_keys=True).encode("utf-8")
        ).hexdigest()

    def _ostatni_wpis(self) -> Optional[dict]:
        """Ostatni POPRAWNY wpis bieżącego dziennika (źródło prev_hash/seq).
        Toleruje urwany ostatni wiersz po awarii — cofa się do ostatniej
        poprawnej linii zamiast zrywać łańcuch."""
        try:
            tekst = self.sciezka_log.read_text(encoding="utf-8")
        except OSError:
            return None
        for linia in reversed(tekst.splitlines()):
            linia = linia.strip()
            if not linia:
                continue
            try:
                return json.loads(linia)
            except (json.JSONDecodeError, UnicodeDecodeError):
                continue
        return None

    def _append_log_entry(self, wpis: dict, *, prev: Optional[dict] = None) -> None:
        """Dopisuje wpis do `.danaco-log` z łańcuchem integralności i trwałością:
        seq monotoniczny, prev_hash poprzednika, hash wpisu; zapis bajtowy w
        trybie append + flush + fsync (H7). WOŁAĆ POD BLOKADĄ INDEXU — odczyt
        ostatniego wpisu i append są wtedy serializowane (brak przeplotu bajtów
        między procesami, spójny łańcuch)."""
        if prev is None:
            prev = self._ostatni_wpis()
        wpis = dict(wpis)
        wpis["seq"] = (int(prev.get("seq", 0)) + 1) if prev else 1
        wpis["prev_hash"] = prev.get("hash", "") if prev else ""
        wpis["hash"] = self._hash_wpisu(wpis)
        dane = (json.dumps(wpis, ensure_ascii=False) + "\n").encode("utf-8")
        with self.sciezka_log.open("ab") as f:
            f.write(dane)
            f.flush()
            os.fsync(f.fileno())

    def weryfikuj_lancuch_logu(self) -> dict:
        """Weryfikuje łańcuch hash dziennika (seq + prev_hash + hash) przez
        archiwa i plik bieżący. Wpisy legacy bez pola 'hash' (sprzed wdrożenia
        łańcucha) są POMIJANE — kompatybilność wsteczna; weryfikacja obejmuje
        ciągły odcinek wpisów z hashem. Zwraca {ok, zweryfikowane,
        pominiete_legacy, problemy}."""
        problemy: list[dict] = []
        zweryfikowane = 0
        pominiete = 0
        poprzedni: Optional[dict] = None
        for w in self.odczytaj_log():
            if "hash" not in w:
                pominiete += 1
                poprzedni = None  # wpis legacy przerywa ciągłość łańcucha
                continue
            if self._hash_wpisu(w) != w.get("hash"):
                problemy.append({"seq": w.get("seq"), "powod": "ZLY_HASH"})
            elif poprzedni is not None and w.get("prev_hash") != poprzedni.get("hash"):
                problemy.append({"seq": w.get("seq"), "powod": "ZERWANY_LANCUCH"})
            elif poprzedni is not None and \
                    w.get("seq") != int(poprzedni.get("seq", 0)) + 1:
                problemy.append({"seq": w.get("seq"), "powod": "LUKA_SEQ"})
            zweryfikowane += 1
            poprzedni = w
        return {"ok": not problemy, "zweryfikowane": zweryfikowane,
                "pominiete_legacy": pominiete, "problemy": problemy}

    # ── changelog procesu (append-only, z rotacją archiwizacyjną) ──
    def _archiwizuj_log_jesli_trzeba(self) -> None:
        """Rotacja dziennika zgodna z doktryną nieusuwalności (faza 3): gdy
        `.danaco-log` przekroczy próg progi.DZIENNIK_PROG_ARCHIWIZACJI_BAJTOW,
        bieżący plik jest przemianowywany na `.danaco-log.archiwum-NNN` — ŻADEN
        wpis nie jest usuwany — a świeży dziennik otwiera wpis
        DZIENNIK_ZARCHIWIZOWANY z nazwą archiwum i jego sumą SHA-256 (łańcuch
        ciągłości). Odczyt (odczytaj_log) skleja archiwa i plik bieżący."""
        try:
            rozmiar = self.sciezka_log.stat().st_size
        except OSError:
            return
        if rozmiar <= _progi.DZIENNIK_PROG_ARCHIWIZACJI_BAJTOW:
            return
        with self._blokada():
            try:
                rozmiar = self.sciezka_log.stat().st_size
            except OSError:
                return
            if rozmiar <= _progi.DZIENNIK_PROG_ARCHIWIZACJI_BAJTOW:
                return  # równoległy pisarz zdążył zarchiwizować pod blokadą
            zajete = [int(a.name.rsplit("-", 1)[-1])
                      for a in self._baza.glob(f"{PLIK_LOG}.archiwum-*")]
            archiwum = self._baza / f"{PLIK_LOG}.archiwum-{max(zajete or [0]) + 1:03d}"
            os.replace(self.sciezka_log, archiwum)
            suma = hashlib.sha256(archiwum.read_bytes()).hexdigest()
            # Ciągłość łańcucha przez granicę rotacji: prev = ostatni wpis
            # zarchiwizowanego pliku; seam niesie też jego sha256 (łańcuch plików).
            prev = None
            for linia in reversed(archiwum.read_text(encoding="utf-8").splitlines()):
                if not linia.strip():
                    continue
                try:
                    prev = json.loads(linia)
                except (json.JSONDecodeError, UnicodeDecodeError):
                    prev = None
                break
            wpis = self._wpis_bazowy("DZIENNIK_ZARCHIWIZOWANY", "DanacoRejestr",
                                     {"archiwum": archiwum.name, "sha256": suma})
            self._append_log_entry(wpis, prev=prev)

    def dopisz_log(self, zdarzenie: str, *, etap: str = "?",
                   szczegoly: Optional[dict] = None,
                   bramki: Optional[dict] = None,
                   bez_archiwizacji: bool = False) -> None:
        """Dopisuje wpis do `.danaco-log` z łańcuchem integralności i fsync
        (`_append_log_entry`). `bez_archiwizacji=True` (W2) dla wywołań JUŻ
        POD blokadą indexu — wtedy nie archiwizujemy (rotacja sama bierze tę
        niereentrancką blokadę) ani nie pobieramy jej ponownie; append jest
        serializowany trzymaną blokadą. W przeciwnym razie: archiwizacja (z
        własną blokadą), a następnie append pod świeżo wziętą blokadą indexu."""
        self._baza.mkdir(parents=True, exist_ok=True)
        wpis = self._wpis_bazowy(zdarzenie, etap, szczegoly, bramki)
        if bez_archiwizacji:
            self._append_log_entry(wpis)
            return
        self._archiwizuj_log_jesli_trzeba()
        with self._blokada():
            self._append_log_entry(wpis)

    def _pliki_logu(self) -> list[Path]:
        """Strumień dziennika w porządku chronologicznym: archiwa rotacji
        (rosnąco po numerze NNN) + plik bieżący."""
        return [*sorted(self._baza.glob(f"{PLIK_LOG}.archiwum-*")),
                self.sciezka_log]

    def odczytaj_log(self, *, od: Optional[str] = None) -> list[dict]:
        """Wpisy logu (archiwa rotacji + plik bieżący, w kolejności zapisu);
        opcjonalnie tylko od znacznika czasu `od` (ISO)."""
        wpisy: list[dict] = []
        for plik in self._pliki_logu():
            if not plik.exists():
                continue
            wpisy += [json.loads(l) for l in
                      plik.read_text(encoding="utf-8").splitlines() if l.strip()]
        if od:
            wpisy = [w for w in wpisy if w.get("ts", "") > od]
        return wpisy

    # ── graf sprawy (sekcja indexu) — mutacje przez warstwę integralności ──
    # Logika walidacji (zamknięte słowniki typów/relacji, unikalność, końce
    # krawędzi, atomowy podgraf) mieszka w danaco_graf/integralnosc.py — rejestr woła ją wewnątrz mutacji pod blokadą indexu.
    def dodaj_wezel(self, wid: str, typ: str, **atrybuty) -> dict:
        """Dodaje węzeł grafu (walidacja: typ ze słownika, unikalność id;
        duplikat z identyczną treścią = idempotentne OK, z inną treścią =
        BladGrafu GRAF_DUPLIKAT_WEZLA — użyj aktualizuj_wezel)."""
        return self._zmodyfikuj(
            lambda idx: _graf_integralnosc.dodaj_wezel(idx["graf"], wid, typ, **atrybuty))

    def aktualizuj_wezel(self, wid: str, typ: Optional[str] = None,
                         **atrybuty) -> dict:
        """Jawna aktualizacja istniejącego węzła grafu (scala atrybuty)."""
        return self._zmodyfikuj(
            lambda idx: _graf_integralnosc.aktualizuj_wezel(idx["graf"], wid, typ, **atrybuty))

    def dodaj_krawedz(self, od: str, do: str, relacja: str, **atrybuty) -> dict:
        """Dodaje krawędź grafu (walidacja: oba końce istnieją, relacja ze
        słownika, zakaz duplikatu (od, do, relacja))."""
        return self._zmodyfikuj(
            lambda idx: _graf_integralnosc.dodaj_krawedz(idx["graf"], od, do, relacja, **atrybuty))

    def dodaj_podgraf(self, wezly: list, krawedzie: Optional[list] = None) -> dict:
        """Operacja ATOMOWA „teza + dowody + krawędzie": walidacja
        całości przed zapisem, zapis JEDNĄ mutacją rejestru — błąd w środku nie
        zostawia częściowego stanu grafu."""
        wynik = self._zmodyfikuj(
            lambda idx: _graf_integralnosc.dodaj_podgraf(
                idx["graf"], wezly or [], krawedzie or []),
            log_po=lambda w: {"zdarzenie": "PODGRAF_DODANY",
                              "etap": "DanacoRejestr", "szczegoly": w})
        return wynik

    def graf_waliduj(self) -> dict:
        """Pełny przebieg integralności grafu sprawy (sieroce krawędzie,
        duplikaty, cykle wynika_z, węzły bez pewności): {ok, problemy}."""
        idx = self._wczytaj_index()
        return _graf_integralnosc.graf_waliduj(idx.get("graf", {}))

    # ── orkiestracja (punkty kontrolne pętli —) ──
    def zapisz_orkiestracje(self, klucz: str, dane: Any) -> None:
        """Zapisuje wpis sekcji najwyższego poziomu `orkiestracja` (schemat /2):
        pozycja pętli, maszyna stanów briefu itp. — pod blokadą indexu."""
        def _mut(idx: dict) -> None:
            idx.setdefault("orkiestracja", {})[klucz] = dane
        self._zmodyfikuj(_mut)

    def odczytaj_orkiestracje(self, klucz: Optional[str] = None) -> Any:
        """Odczyt sekcji `orkiestracja` ZAWSZE świeży (z dysku): punkty kontrolne
        pętli pisze inna instancja/proces — pamięciowy cache byłby nieaktualny."""
        self._index = None
        idx = self._wczytaj_index()
        ork = idx.get("orkiestracja", {}) or {}
        return ork if klucz is None else ork.get(klucz)

    # ── LEX_TRACE (prowenancja, wejście Gate 3/8) ──
    def dopisz_lex_trace(self, wpisy: list[dict]) -> None:
        """Dopisuje wpisy z DEDUPLIKACJĄ: wpis identyczny z już zapisanym (poza
        polem czasu `ms`) nie jest dopisywany drugi raz. Nawigator LEX jest
        singletonem procesu serwera — ponowny zrzut jego trace do tej samej
        sprawy duplikowałby ślad, a Gate 3 liczyłby pokrycie z powtórek.
        Po fazie 1 ślad jest izolowany per sprawa (LexTrace w server.py),
        ale deduplikacja ZOSTAJE — obrona w głębi."""
        def _klucz(w: Any) -> str:
            if isinstance(w, dict):
                return json.dumps({k: v for k, v in w.items() if k != "ms"},
                                  ensure_ascii=False, sort_keys=True)
            return json.dumps(w, ensure_ascii=False)

        def _mut(idx: dict) -> None:
            obecne = {_klucz(w) for w in idx["lex_trace"]}
            for w in (wpisy or []):
                k = _klucz(w)
                if k not in obecne:
                    idx["lex_trace"].append(w)
                    obecne.add(k)
        self._zmodyfikuj(_mut)

    # ── eksporty (danaco-canvas) ──
    def zarejestruj_eksport(self, dokument: str, sciezka: str | Path,
                            *, wersja: int, etap: str = "DanacoStudio",
                            plik_md: str | Path | None = None) -> dict:
        """Zapisuje wskaźnik wersji + hash wyeksportowanego dokumentu.
        `plik_md` (opcjonalnie) — bliźniacza wersja .md artefaktu dla okna HUB
        (pulpit renderuje treść z tego pliku); zapisywana w eksporcie jako pole
        `plik_md`, którego oczekuje warstwa odczytu HUB (domyka R-4)."""
        sciezka = Path(sciezka)
        h = ""
        if sciezka.exists():
            h = hashlib.sha256(sciezka.read_bytes()).hexdigest()
        wpis = {
            "dokument": dokument,
            "wersja": wersja,
            "sciezka": str(sciezka),
            "sha256": h,
            "data": _teraz(),
        }
        if plik_md:
            wpis["plik_md"] = str(plik_md)
        self._zmodyfikuj(
            lambda idx: idx["eksporty"].append(wpis),
            log_po=lambda _w: {"zdarzenie": "EKSPORT_ZAPISANY", "etap": etap,
                               "szczegoly": {"dokument": dokument, "wersja": wersja}})
        return wpis

    def nastepna_wersja(self, dokument: str) -> int:
        idx = self._wczytaj_index()
        wersje = [e["wersja"] for e in idx["eksporty"] if e["dokument"] == dokument]
        return (max(wersje) + 1) if wersje else 1

    # ── projekcja i diff ──
    def projekcja(self) -> dict:
        """Zwraca skrót stanu sprawy (mapa stanu) z indexu."""
        idx = self._wczytaj_index()
        return {
            "sygnatura": idx["sygnatura"],
            "watek": idx.get("watek"),
            "metryka": idx["metryka"],
            "sekcje": sorted(idx["sekcje"].keys()),
            "graf": {"wezly": len(idx["graf"]["wezly"]),
                     "krawedzie": len(idx["graf"]["krawedzie"])},
            "lex_trace": len(idx["lex_trace"]),
            "eksporty": idx["eksporty"],
            "zaktualizowano": idx["zaktualizowano"],
        }

    def diff(self, od: str) -> dict:
        """Co się wydarzyło od znacznika `od` (dla pipeline DanacoUpdate/Entry 1c)."""
        nowe = self.odczytaj_log(od=od)
        return {
            "od": od,
            "liczba_zdarzen": len(nowe),
            "zdarzenia": nowe,
        }

    # ── wątki (podsprawy, dziedziczenie kontekstu read-only) ──
    def utworz_watek(self, watek: str) -> "DanacoRejestr":
        """
        Tworzy podsprawę (wątek równoległy/incydentalny) dziedziczącą metrykę
        i graf sprawy głównej w trybie read-only (kopia-migawka), z własnym
        strumieniem index/log. Izolacja od pliku głównego.
        """
        glowny = self._wczytaj_index()
        sub = DanacoRejestr(self.katalog_sprawy, self.sygnatura, watek=watek)
        # Detekcja kolizji sanityzowanej nazwy wątku: jeśli katalog wątku już
        # istnieje, ale zapisany surowy `watek` jest inny, dwie różne podsprawy
        # mapują się na ten sam katalog — odmawiamy, by nie nadpisać cudzego stanu.
        if sub.istnieje():
            try:
                istn = _persystencja.wczytaj_index(sub.sciezka_index)
            except (json.JSONDecodeError, UnicodeDecodeError, OSError):
                istn = {}
            if istn and (istn.get("watek") or "") != (watek or ""):
                raise RejestrError(
                    f"Kolizja nazwy wątku: '{watek}' oraz '{istn.get('watek')}' "
                    f"mapują się na ten sam katalog '{_bezpieczna_nazwa(watek)}'. "
                    f"Użyj odróżnialnej nazwy wątku.")
        sub.init(metryka=dict(glowny.get("metryka", {})))
        # dziedziczenie kontekstu (read-only snapshot)
        def _mut(idx: dict) -> None:
            idx["dziedziczony_graf"] = json.loads(json.dumps(glowny.get("graf", {})))
            idx["sprawa_glowna"] = self.sygnatura
        sub._zmodyfikuj(_mut)
        sub.dopisz_log("WATEK_UTWORZONY", etap="DanacoEvent",
                       szczegoly={"watek": watek, "sprawa_glowna": self.sygnatura})
        self.dopisz_log("WATEK_DODANY", etap="DanacoEvent",
                        szczegoly={"watek": watek})
        return sub


# ── szybki self-test ──
if __name__ == "__main__":
    import shutil
    tmp = Path(tempfile.mkdtemp(prefix="danaco_sprawa_"))
    try:
        r = DanacoRejestr(tmp, "II K 1329/24")
        r.init(metryka={"rezim": "karny", "rola": "obronca", "forum": "SO Bielsko-Biała"})
        r.zapisz_sekcje("fakty", [{"id": "F1", "tresc": "..."}], etap="DanacoDiagnostic")
        r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
        r.dodaj_wezel("N1", "norma", akt="KK", numer="286")
        r.dodaj_krawedz("F1", "N1", "wynika_z")
        r.dopisz_lex_trace([{"metoda": "pakiet", "argument": "KK:286"}])
        eksp = tmp / KAT_CANVAS / "analiza_prawna_v1.pdf"
        eksp.write_bytes(b"PDF-DEMO")
        r.zarejestruj_eksport("analiza_prawna", eksp, wersja=r.nastepna_wersja("analiza_prawna"))
        w = r.utworz_watek("zazalenie")
        w.zapisz_sekcje("zarzuty", ["zarzut 1"], etap="DanacoZarzuty")
        print("PROJEKCJA:", json.dumps(r.projekcja(), ensure_ascii=False, indent=1))
        print("LOG (główny):", len(r.odczytaj_log()), "wpisów")
        print("WĄTEK projekcja:", json.dumps(w.projekcja(), ensure_ascii=False))
        print("GRAF waliduj:", json.dumps(r.graf_waliduj(), ensure_ascii=False))
        print("self-test OK")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
