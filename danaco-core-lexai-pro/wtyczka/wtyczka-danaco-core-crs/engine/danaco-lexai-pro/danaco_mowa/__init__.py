"""DanacoMowa — plan przesłuchań, mowa końcowa i memorandum „na salę" (F5)."""
from danaco_mowa.mowa import (  # noqa
    MowaError,
    CELE_PRZESLUCHANIA,
    generuj_plan_przesluchan,
    generuj_mowe_koncowa,
    generuj_anti_cross,
    oblicz_punkty_kluczowe_swiadka,
    bank_ripost,
    memorandum_na_sale,
)
