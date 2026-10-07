"""DanacoStrategia — plan długoterminowy sprawy + agent Strateg (selekcja armaty)."""
from danaco_strategia.strategia import (  # noqa
    StrategiaError,
    generuj_plan_pism,
    generuj_mape_decyzyjna,
    oblicz_kosztorys,
    generuj_timeline_klienta,
    generuj_strategie_pelna,
)
from danaco_strategia.strateg import selekcja_armaty  # noqa: F401
