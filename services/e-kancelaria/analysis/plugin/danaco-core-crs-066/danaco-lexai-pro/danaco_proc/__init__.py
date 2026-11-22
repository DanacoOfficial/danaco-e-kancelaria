# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""DanacoProc — walidator procedury procesowej (warstwa 1 diagnostyki)."""
from danaco_proc.proc import (  # noqa
    ProcError,
    wczytaj_mape_forum,
    ustal_wlasciwosc_rzeczowa,
    ustal_wlasciwosc_miejscowa,
    waliduj_dopuszczalnosc_srodka,
    waliduj_proc_wstepny,
    DOPUSZCZALNOSC_SRODKA,
    PROG_SR_SO_KPC,
)
