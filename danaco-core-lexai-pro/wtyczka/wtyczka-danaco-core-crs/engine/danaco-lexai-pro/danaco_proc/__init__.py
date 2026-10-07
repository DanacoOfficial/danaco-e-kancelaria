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
