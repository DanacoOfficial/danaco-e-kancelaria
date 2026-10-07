"""Wspólne utility używane przez wiele modułów silnika."""

from .enumy import (
    normalizuj_rezim,
    normalizuj_role_strony,
    normalizuj_role_dokumentu,
    normalizuj_potencjal,
    normalizuj_tryb,
    podpowiedz_dla_enuma,
    NIEDOZWOLONA_WARTOSC,
)

__all__ = [
    'normalizuj_rezim',
    'normalizuj_role_strony',
    'normalizuj_role_dokumentu',
    'normalizuj_potencjal',
    'normalizuj_tryb',
    'podpowiedz_dla_enuma',
    'NIEDOZWOLONA_WARTOSC',
]
