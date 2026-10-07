"""Kolejka biegów silnika z pierwszeństwem pakietów priorytetowych (od 07.10.2026).

Pakiet priorytetowy („Priorytet — wynik do 5 minut”) wyprzedza w kolejce każde
zlecenie zwykłe i ma do dyspozycji miejsca zarezerwowane ponad limit zwykłych
biegów, więc nie czeka na koniec trwającej, długiej analizy. Wśród zleceń tej
samej klasy obowiązuje kolejność przyjęcia.
"""

from __future__ import annotations

import heapq
import itertools
import threading


class KolejkaPriorytetowa:
    def __init__(self, limit: int, rezerwa_priorytetu: int = 1):
        self.limit = max(1, int(limit))
        self.rezerwa = max(0, int(rezerwa_priorytetu))
        self._warunek = threading.Condition()
        self._oczekujace: list = []
        self._numer = itertools.count()
        self.w_toku = 0
        self.w_toku_priorytet = 0

    def _miesci(self, priorytet: bool) -> bool:
        return self.w_toku < self.limit + (self.rezerwa if priorytet else 0)

    def zajmij(self, priorytet: bool) -> None:
        wpis = (0 if priorytet else 1, next(self._numer))
        with self._warunek:
            heapq.heappush(self._oczekujace, wpis)
            while not (self._oczekujace[0] == wpis and self._miesci(priorytet)):
                self._warunek.wait()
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
                "limit": self.limit,
                "rezerwa_priorytetu": self.rezerwa,
            }

    def miejsce(self, priorytet: bool):
        kolejka = self

        class _Miejsce:
            def __enter__(self):
                kolejka.zajmij(priorytet)
                return self

            def __exit__(self, *_):
                kolejka.zwolnij(priorytet)
                return False

        return _Miejsce()
