# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Kolejka biegów engine z pierwszeństwem pakietów priorytetowych (od 07.10.2026).

Pakiet priorytetowy („Priorytet — wynik do 5 minut”) wyprzedza w kolejce każde
zlecenie zwykłe i ma do dyspozycji miejsca zarezerwowane ponad limit zwykłych
biegów, więc nie czeka na koniec trwającej, długiej analizy. Wśród zleceń tej
samej klasy obowiązuje kolejność przyjęcia.
"""

from __future__ import annotations

import heapq
import itertools
import threading
import time


class KolejkaPriorytetowa:
    def __init__(self, limit: int, rezerwa_priorytetu: int = 1):
        # limit 0 = bez limitu równoległych biegów (produkcja od decyzji właściciela 12.10.2026):
        # kolejka zachowuje tylko kolejność przyjęcia i pierwszeństwo priorytetu, nikt nie czeka na miejsce.
        self.limit = max(0, int(limit))
        self.rezerwa = max(0, int(rezerwa_priorytetu))
        self._warunek = threading.Condition()
        self._oczekujace: list = []
        self._numer = itertools.count()
        self.w_toku = 0
        self.w_toku_priorytet = 0

    def _miesci(self, priorytet: bool) -> bool:
        if self.limit == 0:
            return True
        return self.w_toku < self.limit + (self.rezerwa if priorytet else 0)

    def zajmij(self, priorytet: bool, czekanie_s: float | None = None) -> None:
        """Miejsce w kolejce; z czekanie_s oczekiwanie jest ograniczone (TimeoutError), żeby zlecenie
        nie czekało dłużej, niż wywołujący (proxy) na nie poczeka (audyt 08.10.2026, AI-06)."""
        wpis = (0 if priorytet else 1, next(self._numer))
        koniec = None if czekanie_s is None else time.monotonic() + czekanie_s
        with self._warunek:
            heapq.heappush(self._oczekujace, wpis)
            while not (self._oczekujace[0] == wpis and self._miesci(priorytet)):
                reszta = None if koniec is None else koniec - time.monotonic()
                if reszta is not None and reszta <= 0:
                    self._oczekujace.remove(wpis)
                    heapq.heapify(self._oczekujace)
                    self._warunek.notify_all()
                    raise TimeoutError("kolejka_przekroczona")
                self._warunek.wait(reszta)
            heapq.heappop(self._oczekujace)
            self.w_toku += 1
            if priorytet:
                self.w_toku_priorytet += 1
            self._warunek.notify_all()

    def zwolnij(self, priorytet: bool) -> None:
        with self._warunek:
            self.w_toku -= 1
            if priorytet:
                self.w_toku_priorytet -= 1
            self._warunek.notify_all()

    def stan(self) -> dict:
        with self._warunek:
            return {
                "w_toku": self.w_toku,
                "w_toku_priorytet": self.w_toku_priorytet,
                "czeka": len(self._oczekujace),
                "czeka_priorytet": sum(1 for p, _ in self._oczekujace if p == 0),
                "limit": self.limit or None,
                "rezerwa_priorytetu": self.rezerwa,
            }

    def miejsce(self, priorytet: bool, czekanie_s: float | None = None):
        kolejka = self

        class _Miejsce:
            def __enter__(self):
                kolejka.zajmij(priorytet, czekanie_s)
                return self

            def __exit__(self, *_):
                kolejka.zwolnij(priorytet)
                return False

        return _Miejsce()
