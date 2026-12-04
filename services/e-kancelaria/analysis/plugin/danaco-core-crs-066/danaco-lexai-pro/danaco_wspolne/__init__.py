# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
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
