# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""DanacoMowa — plan przesłuchań i mowa końcowa."""
from danaco_mowa.mowa import (  # noqa
    MowaError,
    CELE_PRZESLUCHANIA,
    generuj_plan_przesluchan,
    generuj_mowe_koncowa,
    generuj_anti_cross,
    oblicz_punkty_kluczowe_swiadka,
)
