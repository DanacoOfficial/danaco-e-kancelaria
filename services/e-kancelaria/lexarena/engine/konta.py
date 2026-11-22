# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Pomiar zużycia kont Claude Code i sloty biegów engine e-kancelaria.app (od 07.10.2026).

ZuzycieKont liczy biegi, czas i odmowy na konto w oknach 1 h, 24 h i 7 dni. Zdarzenia
trafiają też do pliku JSONL (bez treści spraw), z którego odtwarza je start usługi.
PulaSlotow pilnuje, ile biegów liczy się naraz na jednym koncie, i wydziela bieg
priorytetowy tak, żeby zwykłe analizy zawsze miały wolne miejsce.
"""

import collections
import itertools
import json
import os
import threading
import time

OKNA_S = (("1h", 3600), ("24h", 86400), ("7d", 604800))
# Rodzaje zdarzenia cooldown w dzienniku zużycia; "karencja" to zapisy sprzed zmiany nazw (12.10.2026), czytane nadal.
ZDARZENIA_COOLDOWN = ("cooldown", "karencja")
MAKS_OKNO_S = OKNA_S[-1][1]
WYNIKI_BIEGU = ("ok", "limit", "konto", "przerwany", "blad")
MAKS_PLIK_B = 20 * 1024 * 1024


def _iso(epoch: float) -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(epoch))


class ZuzycieKont:
    """Zdarzenia biegów i cooldown z podsumowaniem na konto. Bezpieczne wątkowo."""

    def __init__(self, sciezka: str = "", maks_zdarzen: int = 20000, zegar=time.time):
        self._zamek = threading.Lock()
        self._zdarzenia: collections.deque = collections.deque(maxlen=maks_zdarzen)
        self._sciezka = sciezka
        self._zegar = zegar

    def wczytaj(self) -> int:
        """Odtwarza zdarzenia z ostatnich 7 dni; starsze wiersze wypada z pliku. Zwraca liczbę wczytanych."""
        if not self._sciezka:
            return 0
        prog = self._zegar() - MAKS_OKNO_S
        zachowane, wszystkie = [], 0
        try:
            with open(self._sciezka, encoding="utf-8") as plik:
                for wiersz in plik:
                    wszystkie += 1
                    try:
                        zdarzenie = json.loads(wiersz)
                    except json.JSONDecodeError:
                        continue
                    if isinstance(zdarzenie, dict) and float(zdarzenie.get("t") or 0) >= prog:
                        zachowane.append(zdarzenie)
        except (OSError, ValueError):
            return 0
        with self._zamek:
            self._zdarzenia.extend(zachowane)
        if len(zachowane) < wszystkie:
            self._przepisz(zachowane)
        return len(zachowane)

    def _przepisz(self, zdarzenia: list) -> None:
        tymczasowy = self._sciezka + ".nowy"
        try:
            with open(os.open(tymczasowy, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as plik:
                for zdarzenie in zdarzenia:
                    plik.write(json.dumps(zdarzenie, ensure_ascii=False) + "\n")
            os.replace(tymczasowy, self._sciezka)
        except OSError:
            pass

    def _dopisz(self, zdarzenie: dict) -> None:
        with self._zamek:
            self._zdarzenia.append(zdarzenie)
        if not self._sciezka:
            return
        try:
            if os.path.exists(self._sciezka) and os.path.getsize(self._sciezka) > MAKS_PLIK_B:
                return
            with open(os.open(self._sciezka, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600), "a", encoding="utf-8") as plik:
                plik.write(json.dumps(zdarzenie, ensure_ascii=False) + "\n")
        except OSError:
            pass

    def bieg(self, konto: str, wynik: str, czas_s: float = 0.0, etykieta: str = "", tryb: str = "") -> None:
        """Jeden bieg CLI na koncie: wynik z WYNIKI_BIEGU, czas w sekundach."""
        if wynik not in WYNIKI_BIEGU:
            wynik = "blad"
        self._dopisz({"t": round(self._zegar(), 1), "k": konto, "z": "bieg", "w": wynik,
                      "s": round(max(0.0, czas_s), 1), "b": etykieta, "tryb": tryb})

    def cooldown(self, konto: str, powod: str, okres_s: float) -> None:
        """Odstawienie konta: powód "limit" albo "konto", okres w sekundach."""
        self._dopisz({"t": round(self._zegar(), 1), "k": konto, "z": "cooldown", "w": powod, "s": round(okres_s, 1)})

    def czas(self, konto: str, okno_s: float) -> float:
        """Łączny czas biegów konta (s) w ostatnim oknie — miara obciążenia limitu sesji konta."""
        prog = self._zegar() - okno_s
        with self._zamek:
            return sum(float(z.get("s") or 0) for z in self._zdarzenia
                       if z.get("k") == konto and z.get("z") == "bieg" and float(z.get("t") or 0) >= prog)

    def cooldowns(self) -> dict:
        """Cooldowns trwające teraz: {konto: (koniec epoch, powód)}; odtwarza je start usługi."""
        with self._zamek:
            zdarzenia = list(self._zdarzenia)
        return cooldowns_ze_zdarzen(zdarzenia, self._zegar())

    def podsumowanie(self, konto: str) -> dict:
        """Liczniki konta w oknach 1 h, 24 h i 7 d oraz czas ostatniego biegu i ostatniej odmowy limitu."""
        teraz = self._zegar()
        with self._zamek:
            zdarzenia = [z for z in self._zdarzenia if z.get("k") == konto]
        okna = {}
        for nazwa, dlugosc in OKNA_S:
            w = {"biegi": 0, "ok": 0, "czas_s": 0, "limity": 0, "odmowy_konta": 0, "bledy": 0,
                 "przerwane": 0, "cooldowns": 0}
            for z in zdarzenia:
                if teraz - float(z.get("t") or 0) > dlugosc:
                    continue
                if z.get("z") in ZDARZENIA_COOLDOWN:
                    w["cooldowns"] += 1
                    continue
                w["biegi"] += 1
                w["czas_s"] += float(z.get("s") or 0)
                klucz = {"ok": "ok", "limit": "limity", "konto": "odmowy_konta",
                         "przerwany": "przerwane"}.get(z.get("w"), "bledy")
                w[klucz] += 1
            w["czas_s"] = int(w["czas_s"])
            okna[nazwa] = w
        biegi = [float(z["t"]) for z in zdarzenia if z.get("z") == "bieg"]
        limity = [float(z["t"]) for z in zdarzenia if z.get("z") == "bieg" and z.get("w") == "limit"]
        return {"okna": okna, "ostatni_bieg": _iso(max(biegi)) if biegi else None,
                "ostatni_limit": _iso(max(limity)) if limity else None}


def cooldowns_ze_zdarzen(zdarzenia, teraz: float) -> dict:
    """{konto: (koniec, powód)} z najpóźniej kończącej się cooldown każdego konta, o ile jeszcze trwa."""
    wynik: dict = {}
    for z in zdarzenia:
        if not isinstance(z, dict) or z.get("z") not in ZDARZENIA_COOLDOWN or not z.get("k"):
            continue
        koniec = float(z.get("t") or 0) + float(z.get("s") or 0)
        if koniec > teraz and koniec > wynik.get(z["k"], (0, ""))[0]:
            wynik[z["k"]] = (koniec, str(z.get("w") or "limit"))
    return wynik


def cooldowns_z_pliku(sciezka: str, teraz: float) -> dict:
    """Cooldowns z dziennika zużycia innej instancji engine (te same konta, np. produkcja dla staging)."""
    zdarzenia = []
    try:
        with open(sciezka, encoding="utf-8") as plik:
            for wiersz in plik:
                try:
                    zdarzenia.append(json.loads(wiersz))
                except json.JSONDecodeError:
                    continue
    except OSError:
        return {}
    return cooldowns_ze_zdarzen(zdarzenia, teraz)


class BrakMiejsca(RuntimeError):
    """Brak slotu w terminie (powod "zajete") albo wszystkie konta na cooldown (powod "cooldown")."""

    def __init__(self, powod: str):
        super().__init__(powod)
        self.powod = powod


class Miejsce:
    """Zajęty slot konta; zwolnienie jest idempotentne i działa jako menedżer kontekstu."""

    def __init__(self, pula: "PulaSlotow", profil: str, priorytet: bool):
        self.pula, self.profil, self.priorytet = pula, profil, priorytet
        self._zwolnione = False

    def zwolnij(self) -> None:
        if not self._zwolnione:
            self._zwolnione = True
            self.pula._oddaj(self)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.zwolnij()
        return False


class PulaSlotow:
    """Przydział kont modelu do biegów CLI.

    Bez limitu (sloty_na_konto = 0, ustawienie produkcyjne od decyzji właściciela 12.10.2026): każdy bieg
    startuje od razu na najmniej obciążonym koncie bez cooldown; jedyne ograniczenia to wyczerpanie kont
    modelu (wszystkie na cooldown: BrakMiejsca "cooldown") i fizyczna pamięć serwera (pamiec_wystarczy:
    bieg czeka na wolną pamięć najwyżej czekanie_s, potem BrakMiejsca "pamiec").

    Z limitem (sloty_na_konto > 0, zachowane dla testów i ewentualnej decyzji właściciela): zwykły bieg
    czeka na wolny slot najwyżej czekanie_s; bieg priorytetowy zajmuje naraz najwyżej wszystkie sloty kont
    dostępnych minus rezerwa dla zwykłych analiz. Brak slotu w terminie: BrakMiejsca "zajete"."""

    def __init__(self, glowne: list, rezerwa: list, sloty_na_konto: int, rezerwa_zwyklych: int,
                 na_cooldown, zamek=None, zajete: dict = None, zegar=time.monotonic, obciazenie=None,
                 pamiec_wystarczy=None):
        self._glowne, self._rezerwa_kont = list(glowne), list(rezerwa)
        self._sloty = max(0, int(sloty_na_konto))
        self._bez_limitu = self._sloty == 0
        self._pamiec_wystarczy = pamiec_wystarczy or (lambda: True)
        self._rezerwa = max(1, int(rezerwa_zwyklych))
        self._na_cooldown = na_cooldown
        self._warunek = threading.Condition(zamek or threading.Lock())
        self._zajete = zajete if zajete is not None else {}
        self._ostatnio: dict = {}
        self._numer = itertools.count(1)
        self._zegar = zegar
        # Obciążenie konta (np. czas biegów w ostatnich 5 h): przy równej liczbie zajętych slotów
        # bierzemy konto najmniej zużyte. Sama kolejność ostatniego użycia ginęła przy restarcie
        # i wszystko szło na pierwsze konto z listy (07.10.2026).
        self._obciazenie = obciazenie or (lambda profil: 0.0)
        self._priorytet = self._zwykle = self._czeka_priorytet = self._czeka_zwykly = 0

    def _dostepne(self) -> list:
        glowne = [p for p in self._glowne if not self._na_cooldown(p)]
        return glowne or [p for p in self._rezerwa_kont if not self._na_cooldown(p)]

    def _limit(self, dostepne: list, zwykle: int = 0) -> int | None:
        """Najwięcej biegów priorytetowych naraz przy `zwykle` trwających biegach zwykłych; None = bez limitu."""
        if self._bez_limitu:
            return None
        return max(1, len(dostepne) * self._sloty - max(self._rezerwa, zwykle))

    def _wybierz(self, kandydaci: list, preferowane: str) -> str:
        if preferowane in kandydaci:
            return preferowane
        return min(kandydaci, key=lambda p: (self._zajete.get(p, 0), self._obciazenie(p), self._ostatnio.get(p, 0)))

    def limit_priorytetu(self) -> int | None:
        """Limit biegów priorytetowych przy samej rezerwie dla zwykłych (bez trwających biegów zwykłych);
        None = bez limitu."""
        with self._warunek:
            return self._limit(self._dostepne())

    def zajmij(self, priorytet: bool = False, preferowane: str = "", czekanie_s: float = 900.0) -> Miejsce:
        koniec = self._zegar() + max(0.0, czekanie_s)
        with self._warunek:
            if priorytet:
                self._czeka_priorytet += 1
            else:
                self._czeka_zwykly += 1
            try:
                while True:
                    dostepne = self._dostepne()
                    if not dostepne:
                        raise BrakMiejsca("cooldown")
                    if self._bez_limitu:
                        if self._pamiec_wystarczy():
                            profil = self._wybierz(dostepne, preferowane)
                            break
                    else:
                        wolne = [p for p in dostepne if self._zajete.get(p, 0) < self._sloty]
                        if wolne and (not priorytet or self._priorytet < self._limit(dostepne, self._zwykle)):
                            profil = self._wybierz(wolne, preferowane)
                            break
                    reszta = koniec - self._zegar()
                    if reszta <= 0:
                        raise BrakMiejsca("pamiec" if self._bez_limitu else "zajete")
                    # Wolna pamięć nie budzi warunku, więc bez limitu sprawdzamy ją co sekundę.
                    self._warunek.wait(min(reszta, 1.0 if self._bez_limitu else 5.0))
            finally:
                if priorytet:
                    self._czeka_priorytet -= 1
                else:
                    self._czeka_zwykly -= 1
            self._zajete[profil] = self._zajete.get(profil, 0) + 1
            self._ostatnio[profil] = next(self._numer)
            if priorytet:
                self._priorytet += 1
            else:
                self._zwykle += 1
            return Miejsce(self, profil, priorytet)

    def _oddaj(self, miejsce: Miejsce) -> None:
        with self._warunek:
            self._zajete[miejsce.profil] = max(0, self._zajete.get(miejsce.profil, 0) - 1)
            if miejsce.priorytet:
                self._priorytet -= 1
            else:
                self._zwykle -= 1
            self._warunek.notify_all()

    def stan(self) -> dict:
        with self._warunek:
            dostepne = self._dostepne()
            return {
                "sloty_na_konto": self._sloty or None,
                "bez_limitu": self._bez_limitu,
                "rezerwa_zwyklych": self._rezerwa,
                "konta_dostepne": len(dostepne),
                "sloty_wolne": None if self._bez_limitu
                else sum(max(0, self._sloty - self._zajete.get(p, 0)) for p in dostepne),
                "limit_priorytetu": self._limit(dostepne),
                "limit_priorytetu_teraz": self._limit(dostepne, self._zwykle),
                "priorytet_w_toku": self._priorytet,
                "zwykle_w_toku": self._zwykle,
                "czeka_priorytet": self._czeka_priorytet,
                "czeka_zwykly": self._czeka_zwykly,
            }
