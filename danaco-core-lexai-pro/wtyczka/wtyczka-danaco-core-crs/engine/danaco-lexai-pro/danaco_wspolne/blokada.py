#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
danaco_wspolne/blokada.py — wspólna blokada plikowa (Danaco Core CRS Pro)
=========================================================================

Jedna implementacja blokady międzyprocesowej dla wszystkich plików
współdzielonych silnika (`vault.json` mostu, `.danaco-index` rejestru).
Wcześniej logika żyła wyłącznie w `danaco_most/skrzynka.py` — wyniesiona
tutaj wg projektu docelowego (obszary 7.1 i 8.1), ROZSZERZONA o retry
z wykładniczym backoffem i jitterem.

Protokół (identyczny po obu stronach mostu — serwer_hub.py implementuje go
po stronie HUB):
  - plik `<chroniony>.lock` tworzony O_CREAT|O_EXCL (atomowy test-and-set
    na poziomie systemu plików; działa też na OneDrive),
  - do pliku blokady wpisywany jest `pid + token + znacznik czasu`
    (diagnostyka + dowód własności przy zwalnianiu),
  - blokada osierocona (mtime starszy niż `stale_s`) jest przejmowana
    ATOMOWO przez os.replace na unikalną nazwę `.przejecie-<pid>-<los>` —
    wygrywa wyłącznie proces, któremu rename się powiódł (poprawka B1:
    sekwencja stat→unlink→O_EXCL pozwalała dwóm procesom wejść naraz,
    bo drugi unlink kasował świeżą blokadę pierwszego); zwycięzca kasuje
    przejęty plik i wraca do zwykłej próby O_CREAT|O_EXCL,
  - `zwolnij()` kasuje plik blokady TYLKO gdy nadal zawiera nasz token
    (W1-lite) — blokada przejęta po osieroceniu nie jest kasowana cudzemu
    właścicielowi,
  - oczekiwanie na zwolnienie: `proby` rund z wykładniczym backoffem
    (`backoff_start_s` → 2x → 4x…, sufit `backoff_max_s`) + jitter,
    żeby konkurenci nie budzili się w tych samych chwilach (thundering herd).

Użycie (preferowane — context manager):
    from danaco_wspolne.blokada import BlokadaPliku, BlokadaZajeta
    try:
        with BlokadaPliku(sciezka_indexu):
            ...  # sekcja read-modify-write
    except BlokadaZajeta:
        ...  # po wyczerpaniu prób — zaplanuj ponowienie, nie maskuj

Konfiguracja środowiskowa:
    DANACO_LOCK_TIMEOUT_S — limit oczekiwania jednej rundy (jak w skrzynka.py).
"""
from __future__ import annotations

import os
import random
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from danaco_wspolne.log import get_logger

_log = get_logger(__name__)

# Domyślne parametry protokołu — zgodne z dotychczasowymi w skrzynka.py
# (timeout 3 s/runda, osierocenie po 30 s); retry wg projektu:
# 5 prób, backoff 0,5 s → 8 s, jitter.
_TIMEOUT_S = 3.0
_STALE_S = 30.0
_PROBY = 5
_BACKOFF_START_S = 0.5
_BACKOFF_MAX_S = 8.0
_INTERWAL_SONDY_S = 0.1   # krok pętli oczekiwania wewnątrz jednej rundy


def _teraz() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def lock_timeout_s(domyslny: float = _TIMEOUT_S) -> float:
    """Limit oczekiwania jednej rundy na blokadę. Konfigurowalny env
    DANACO_LOCK_TIMEOUT_S — na instalacjach z synchronizacją chmurową
    (OneDrive) zapis pliku współdzielonego potrafi trwać dłużej niż domyślne
    sekundy i kończyć się fałszywym «zablokowane»."""
    surowa = os.environ.get("DANACO_LOCK_TIMEOUT_S", "").strip()
    if surowa:
        try:
            v = float(surowa)
            if v > 0:
                return v
        except ValueError:
            pass
    return domyslny


def sciezka_blokady(chroniony: "str | Path") -> Path:
    """Ścieżka pliku blokady dla pliku chronionego (`<plik>.lock`)."""
    return Path(str(chroniony) + ".lock")


class BlokadaZajeta(TimeoutError):
    """Blokada nie została zdobyta po wyczerpaniu wszystkich prób (z backoffem).

    Celowo dziedziczy po TimeoutError — wołający może traktować ją jak zwykły
    timeout, ale dostaje też ścieżkę blokady do komunikatu diagnostycznego."""

    def __init__(self, lock: Path, proby: int):
        super().__init__(f"blokada {lock} zajęta po {proby} próbach")
        self.lock = lock
        self.proby = proby


class BlokadaPliku:
    """Blokada plikowa pliku współdzielonego — context manager.

    Parametry:
        sciezka         — plik CHRONIONY (blokada powstaje obok: `<plik>.lock`)
                          albo wprost plik `.lock`, gdy `jawny_lock=True`;
        timeout_s       — limit oczekiwania JEDNEJ rundy (None = env/domyślny);
        stale_s         — wiek, po którym blokada jest uznana za osieroconą
                          i przejmowana;
        proby           — liczba rund zdobywania blokady (>=1);
        backoff_start_s — pierwszy odstęp między rundami; kolejne rosną
                          wykładniczo (x2) do sufitu `backoff_max_s`, każdy
                          z jitterem ±50% drugiej połowy odstępu.
    """

    def __init__(self, sciezka: "str | Path", *,
                 timeout_s: Optional[float] = None,
                 stale_s: float = _STALE_S,
                 proby: int = _PROBY,
                 backoff_start_s: float = _BACKOFF_START_S,
                 backoff_max_s: float = _BACKOFF_MAX_S,
                 jawny_lock: bool = False):
        sciezka = Path(sciezka)
        self.lock = sciezka if jawny_lock else sciezka_blokady(sciezka)
        self.timeout_s = timeout_s
        self.stale_s = float(stale_s)
        self.proby = max(1, int(proby))
        self.backoff_start_s = float(backoff_start_s)
        self.backoff_max_s = float(backoff_max_s)
        self._zajeta = False
        # token własności blokady (pid + losowy hex) — zapisywany do pliku
        # blokady przy zdobyciu; `zwolnij()` kasuje plik TYLKO przy zgodnym
        # tokenie (W1-lite: nie kasujemy blokady przejętej przez kogoś innego)
        self._token: Optional[str] = None

    def _przejmij_osierocona(self) -> None:
        """ATOMOWE przejęcie osieroconej blokady (poprawka B1): os.replace na
        unikalną nazwę — z konkurentów wygrywa wyłącznie ten, któremu rename
        się powiódł; on kasuje przejęty plik i wraca do próby O_CREAT|O_EXCL.
        Przegrany dostaje OSError (plik już zniknął) i też wraca do pętli —
        nigdy nie kasuje świeżej blokady zwycięzcy."""
        przejecie = Path(f"{self.lock}.przejecie-{os.getpid()}-{os.urandom(4).hex()}")
        try:
            os.replace(str(self.lock), str(przejecie))
        except OSError:
            return                       # ktoś inny przejął/zwolnił pierwszy
        try:
            przejecie.unlink()
        except OSError:
            pass

    # ── jedna runda protokołu O_CREAT|O_EXCL (ekstrakcja ze skrzynka.py) ──
    def _zajmij_runda(self, timeout_s: float) -> bool:
        """True gdy blokada zajęta przez nas; False po przekroczeniu rundy."""
        koniec = time.monotonic() + timeout_s
        while True:
            try:
                fd = os.open(str(self.lock), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
                token = f"{os.getpid()} {os.urandom(8).hex()} {_teraz()}"
                with os.fdopen(fd, "w", encoding="utf-8") as f:
                    f.write(token)
                self._token = token
                return True
            except FileExistsError:
                try:
                    if time.time() - self.lock.stat().st_mtime > self.stale_s:
                        self._przejmij_osierocona()   # atomowo (poprawka B1)
                        continue
                except OSError:
                    pass                 # zniknęła między próbami — pętla spróbuje znowu
                if time.monotonic() >= koniec:
                    return False
                time.sleep(_INTERWAL_SONDY_S)

    def zajmij(self) -> bool:
        """Zdobywa blokadę: `proby` rund z wykładniczym backoffem i jitterem.

        Zwraca True po sukcesie; False po wyczerpaniu prób (wariant «miękki»
        dla wołających, którzy mapują porażkę na własny kod błędu, np.
        VAULT_ZABLOKOWANY)."""
        timeout = lock_timeout_s() if self.timeout_s is None else self.timeout_s
        odstep = self.backoff_start_s
        for runda in range(self.proby):
            if self._zajmij_runda(timeout):
                self._zajeta = True
                return True
            if runda + 1 < self.proby:
                # jitter: losowo 50–100% odstępu — rozsynchronizowanie konkurentów
                pauza = odstep * (0.5 + random.random() * 0.5)
                _log.info("blokada %s zajęta (runda %d/%d) — ponowienie za %.2fs",
                          self.lock, runda + 1, self.proby, pauza)
                time.sleep(pauza)
                odstep = min(odstep * 2, self.backoff_max_s)
        return False

    def zwolnij(self) -> None:
        """Zwalnia blokadę — plik kasowany TYLKO gdy nadal zawiera nasz token
        (W1-lite): gdy ktoś przejął nas jako osieroconych (długi przestój
        procesu), nie wolno skasować JEGO świeżej blokady."""
        try:
            if self._token is not None:
                try:
                    nadal_nasza = (self.lock.read_text(encoding="utf-8")
                                   == self._token)
                except OSError:
                    nadal_nasza = False   # plik zniknął — nie ma czego kasować
                if nadal_nasza:
                    self.lock.unlink()
                else:
                    _log.warning("blokada %s przejęta przez inny proces — "
                                 "nie kasuję cudzej blokady", self.lock)
            else:
                self.lock.unlink()        # zwolnienie bez zdobycia (legacy)
        except OSError:
            pass
        self._zajeta = False
        self._token = None

    # ── context manager: wariant «twardy» (wyjątek po porażce) ──
    def __enter__(self) -> "BlokadaPliku":
        if not self.zajmij():
            raise BlokadaZajeta(self.lock, self.proby)
        return self

    def __exit__(self, *_exc) -> None:
        if self._zajeta:
            self.zwolnij()
