"""
DanacoIntake — wstępna obróbka akt sądowych przed DanacoCompas.

Workflow:
  PDF/skan → wykryj rodzaj → wyciągnij tekst (OCR lub natywnie) → zwróć rekord dokumentu

Moduł jest helperem — nie wymusza nic, ale automatyzuje powtarzalny krok
przygotowania dokumentów do DanacoCompas. Operator może go pominąć i ręcznie
przygotować rekordy dokumentów, ale dla > 5 dokumentów to nieefektywne.

API:
    przygotuj_dokument(plik) → dict (rekord dla Compas)
    przygotuj_inwentarz(katalog) → list[dict] (rekordy dla wszystkich plików)
"""

from .intake import (
    przygotuj_dokument,
    przygotuj_inwentarz,
    wykryj_rodzaj,
    IntakeError,
)

__all__ = [
    'przygotuj_dokument',
    'przygotuj_inwentarz',
    'wykryj_rodzaj',
    'IntakeError',
]
